import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

// Refreshes offline data so registration does not query Overpass at runtime.
const endpoint = "https://maps.vk.com/osm/tools/overpass/api/interpreter";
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

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function isArabic(value) {
  return /[\u0600-\u06ff]/u.test(value);
}

function normalizeName(value) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/[\u064b-\u065f\u0670\u0640]/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

async function fetchPlaces(code) {
  const query = [
    "[out:json][timeout:60];",
    `area["ISO3166-2"="EG-${code}"]->.governorate;`,
    "nwr(area.governorate)[place~\"^(city|town|village)$\"];",
    "out center tags;",
  ].join("\n");

  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(90000),
      });
      if (!response.ok) throw new Error(`OpenStreetMap query returned ${response.status}.`);
      const result = await response.json();
      if (!Array.isArray(result.elements)) {
        throw new Error(`OpenStreetMap returned invalid place data for EG-${code}.`);
      }

      const uniquePlaces = new Map();
      for (const element of result.elements) {
        const tags = element.tags || {};
        const sourceName = tags.name || tags["name:en"] || tags["name:ar"];
        if (typeof sourceName !== "string" || !sourceName.trim()) continue;

        const englishName = tags["name:en"]
          || (!isArabic(sourceName) ? sourceName : tags["name:latin"])
          || "";
        const arabicName = tags["name:ar"] || (isArabic(sourceName) ? sourceName : "");
        const value = englishName || arabicName;
        if (!value) continue;

        const key = normalizeName(englishName || arabicName);
        if (!key || uniquePlaces.has(key)) continue;
        uniquePlaces.set(key, {
          value,
          name_en: englishName || value,
          name_ar: arabicName || value,
          type: tags.place,
        });
      }

      if (uniquePlaces.size === 0) {
        throw new Error(`No named cities, towns, or villages found for EG-${code}.`);
      }
      return [...uniquePlaces.values()].sort((left, right) =>
        left.name_en.localeCompare(right.name_en, "en")
      );
    } catch (error) {
      if (attempt === 4) throw error;
      await sleep(attempt * 2000);
    }
  }
  throw new Error(`Unable to retrieve mapped places for EG-${code}.`);
}

const rows = [];
for (const [code, name, nameAr] of governorates) {
  const places = await fetchPlaces(code);
  rows.push({ code, name, name_ar: nameAr, places });
  console.log(`${name}: ${places.length} mapped places`);
  await sleep(500);
}

const dataset = {
  source: "OpenStreetMap contributors",
  license: "Open Database License (ODbL) 1.0",
  sourceUrl: "https://www.openstreetmap.org/copyright",
  retrievedAt: new Date().toISOString(),
  placeTypes: ["city", "town", "village"],
  governorates: rows,
};

await writeFile(outputPath, `${JSON.stringify(dataset, null, 2)}\n`);
console.log(`Wrote ${rows.length} governorates to ${outputPath}`);
