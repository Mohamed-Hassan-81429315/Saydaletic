import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Refreshes offline data so registration does not query Overpass at runtime.
const endpoints = [
  "https://maps.vk.com/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const outputPath = fileURLToPath(new URL("../assets/egypt-locations.json", import.meta.url));
const governorates = [
  ["ALX", "Alexandria Governorate", "محافظة الإسكندرية"],
  ["ASN", "Aswan Governorate", "محافظة أسوان"],
  ["AST", "Asyut Governorate", "محافظة أسيوط"],
  ["BH", "Beheira Governorate", "محافظة البحيرة"],
  ["BNS", "Beni Suef Governorate", "محافظة بني سويف"],
  ["C", "Cairo Governorate", "محافظة القاهرة"],
  ["DK", "Dakahlia Governorate", "محافظة الدقهلية"],
  ["DT", "Damietta Governorate", "محافظة دمياط"],
  ["FYM", "Faiyum Governorate", "محافظة الفيوم"],
  ["GH", "Gharbia Governorate", "محافظة الغربية"],
  ["GZ", "Giza Governorate", "محافظة الجيزة"],
  ["IS", "Ismailia Governorate", "محافظة الإسماعيلية"],
  ["KFS", "Kafr el-Sheikh Governorate", "محافظة كفر الشيخ"],
  ["LX", "Luxor Governorate", "محافظة الأقصر"],
  ["MT", "Matrouh Governorate", "محافظة مطروح"],
  ["MN", "Minya Governorate", "محافظة المنيا"],
  ["MNF", "Monufia Governorate", "محافظة المنوفية"],
  ["WAD", "New Valley Governorate", "محافظة الوادي الجديد"],
  ["SIN", "North Sinai Governorate", "محافظة شمال سيناء"],
  ["PTS", "Port Said Governorate", "محافظة بورسعيد"],
  ["KB", "Qalyubia Governorate", "محافظة القليوبية"],
  ["KN", "Qena Governorate", "محافظة قنا"],
  ["BA", "Red Sea Governorate", "محافظة البحر الأحمر"],
  ["SHR", "Sharqia Governorate", "محافظة الشرقية"],
  ["SHG", "Sohag Governorate", "محافظة سوهاج"],
  ["JS", "South Sinai Governorate", "محافظة جنوب سيناء"],
  ["SUZ", "Suez Governorate", "محافظة السويس"],
];

const cacheDir = fileURLToPath(new URL("./.cache/", import.meta.url));
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function isArabic(value) {
  return /[\u0600-\u06ff]/u.test(value);
}

// Rejects numeric/sector labels such as "1", "13", "Block 4" that are not real place names.
function isJunkName(value) {
  const text = value.trim();
  return text.length < 2 || !/\p{L}/u.test(text) || /^(block|sector|zone|حي|قطاع|منطقة)?\s*\d+$/iu.test(text);
}

function normalizeName(value) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[\u064b-\u065f\u0670\u0640]/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

async function runQuery(code, body, label) {
  const query = [
    "[out:json][timeout:120];",
    `area["ISO3166-2"="EG-${code}"]->.governorate;`,
    body,
    "out tags;",
  ].join("\n");

  for (let attempt = 1; attempt <= 8; attempt += 1) {
    const endpoint = endpoints[(attempt - 1) % endpoints.length];
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
          "User-Agent": "Pharmora-location-updater/1.0 (https://github.com/Mohamed-Hassan-81429315/Saydaletic)",
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(150000),
      });
      if (!response.ok) {
        if (response.status === 429) await sleep(30000 * attempt);
        throw new Error(`HTTP ${response.status}`);
      }
      const text = await response.text();
      let result;
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error("server returned an error page (query timed out or server busy)");
      }
      if (!Array.isArray(result.elements)) throw new Error("invalid response");
      return result.elements;
    } catch (error) {
      if (attempt === 8) throw error;
      console.warn(`EG-${code} ${label} attempt ${attempt} on ${new URL(endpoint).host} failed (${error.message}); retrying...`);
      await sleep(attempt * 5000);
    }
  }
  throw new Error(`Unable to query EG-${code} ${label}.`);
}

async function fetchPlaces(code) {
  // Base query (required): named settlements and urban districts.
  const elements = await runQuery(
    code,
    'nwr(area.governorate)[place~"^(city|town|village|suburb)$"];',
    "places",
  );
  // Admin boundaries (markaz/city/district) are best-effort: failure never stops the run.
  try {
    elements.push(...await runQuery(
      code,
      'rel(area.governorate)[boundary=administrative][admin_level~"^(6|7)$"][name];',
      "boundaries",
    ));
  } catch (error) {
    console.warn(`EG-${code} boundaries skipped (${error.message}).`);
  }

  const uniquePlaces = new Map();
  for (const element of elements) {
    const tags = element.tags || {};
    const sourceName = tags.name || tags["name:en"] || tags["name:ar"];
    if (typeof sourceName !== "string" || !sourceName.trim()) continue;
    if (isJunkName(sourceName)) continue;
    if (/^(governorate|محافظة)/iu.test(sourceName.trim())) continue;

    const englishName = tags["name:en"]
      || (!isArabic(sourceName) ? sourceName : tags["name:latin"])
      || "";
    const arabicName = tags["name:ar"] || (isArabic(sourceName) ? sourceName : "");
    const value = englishName || arabicName;
    if (!value) continue;

    const key = normalizeName(arabicName || englishName);
    if (!key || uniquePlaces.has(key)) continue;
    uniquePlaces.set(key, {
      value,
      name_en: englishName || value,
      name_ar: arabicName || value,
      type: tags.place || "district",
    });
  }

  if (uniquePlaces.size === 0) {
    throw new Error(`No named cities, towns, or villages found for EG-${code}.`);
  }
  return [...uniquePlaces.values()].sort((left, right) =>
    left.name_en.localeCompare(right.name_en, "en")
  );
}

await mkdir(cacheDir, { recursive: true });
const rows = [];
const failed = [];
for (const [code, name, nameAr] of governorates) {
  const cacheFile = `${cacheDir}${code}.json`;
  let places;
  try {
    places = JSON.parse(await readFile(cacheFile, "utf8"));
  } catch {
    try {
      places = await fetchPlaces(code);
    } catch (error) {
      console.error(`EG-${code} FAILED: ${error.message} (will be retried on the next run)`);
      failed.push(code);
      await sleep(15000);
      continue;
    }
    await writeFile(cacheFile, JSON.stringify(places));
    await sleep(8000);
  }
  rows.push({ code, name, name_ar: nameAr, places });
  console.log(`${name}: ${places.length} mapped places`);
  await sleep(500);
}

if (failed.length > 0) {
  console.error(`Incomplete: ${failed.join(", ")} failed. Run the script again; finished governorates are cached.`);
  process.exit(1);
}
if (rows.length !== 27) throw new Error(`Expected 27 Egyptian governorates, got ${rows.length}.`);

const dataset = {
  source: "OpenStreetMap contributors",
  license: "Open Database License (ODbL) 1.0",
  sourceUrl: "https://www.openstreetmap.org/copyright",
  retrievedAt: new Date().toISOString(),
  placeTypes: ["city", "town", "village", "suburb", "quarter", "district"],
  governorates: rows,
};

await writeFile(outputPath, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`Wrote ${rows.length} governorates to ${outputPath}`);
