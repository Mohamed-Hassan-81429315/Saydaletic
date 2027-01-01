// Collects each article's translated title and description, so that the server can
// put them in the HTML that WhatsApp (and other apps) read to build a link preview.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));

const appSource = await readFile(join(root, "app.js"), "utf8");
const baseTranslations = appSource.match(/^const translations = (\{[\s\S]*?^\});/m)?.[1];
if (!baseTranslations) throw new Error("Could not find the translations object in app.js.");
const translations = vm.runInNewContext(`(${baseTranslations})`);

const sandbox = { window: {} };
for (const region of ["west", "east", "south", "other"]) {
  vm.runInNewContext(await readFile(join(root, `locales-${region}.js`), "utf8"), sandbox);
}
for (const [locale, bundle] of Object.entries(sandbox.window.PHARMORA_LOCALES)) {
  translations[locale] = bundle.app;
}

const previews = {};
const slugs = (await readdir(root)).filter((name) => /^article-.+\.html$/.test(name)).map((name) => name.slice(0, -5)).sort();
for (const slug of slugs) {
  const html = await readFile(join(root, `${slug}.html`), "utf8");
  const titleKey = html.match(/data-page-title-key="([^"]+)"/)?.[1];
  const descriptionKey = html.match(/data-page-description-key="([^"]+)"/)?.[1];
  for (const [locale, strings] of Object.entries(translations)) {
    const title = strings[titleKey] || translations.en[titleKey];
    const description = strings[descriptionKey] || translations.en[descriptionKey];
    if (!title || !description) throw new Error(`Missing preview text for ${slug} (${locale}).`);
    (previews[locale] ||= {})[slug] = { title, description };
  }
}

await writeFile(join(root, "app/article-preview/previews.json"), `${JSON.stringify(previews, null, 1)}\n`);
