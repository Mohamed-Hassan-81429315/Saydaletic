import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = join(frontendRoot, "public");
const locales = [
  "en", "ar", "fr", "es", "de", "it", "pt", "ru", "zh", "ja", "ko",
  "hi", "tr", "nl", "ur", "id", "fa", "el", "pl", "vi", "th",
];
const localeTags = { zh: "zh-CN" };
const configuredSiteUrl = process.env.PHARMORA_SITE_URL;
let siteOrigin = "https://YOUR-PUBLIC-DOMAIN";

if (configuredSiteUrl) {
  const parsedSiteUrl = new URL(configuredSiteUrl);
  if (parsedSiteUrl.protocol !== "https:" || parsedSiteUrl.pathname !== "/" || parsedSiteUrl.search || parsedSiteUrl.hash) {
    throw new Error("PHARMORA_SITE_URL must be the HTTPS origin only, such as https://www.example.com");
  }
  siteOrigin = parsedSiteUrl.origin;
}

const pages = [];
for (const entry of await readdir(frontendRoot, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
  const html = await readFile(join(frontendRoot, entry.name), "utf8");
  const robotsTag = html.match(/<meta\b(?=[^>]*\bname=["']robots["'])([^>]*)>/i)?.[1];
  if (!robotsTag || /\bnoindex\b/i.test(robotsTag)) continue;

  const configuredLanguages = html.match(/<body\b[^>]*\bdata-indexable-languages=["']([^"']+)["']/i)?.[1];
  const pageLocales = configuredLanguages
    ? configuredLanguages.split(",").map((locale) => locale.trim()).filter((locale) => locales.includes(locale))
    : locales;
  if (!pageLocales.length) throw new Error(`No supported indexable languages found for ${entry.name}`);

  pages.push({
    slug: entry.name === "index.html" ? "" : entry.name.slice(0, -5),
    locales: pageLocales,
  });
}

pages.sort((left, right) => left.slug.localeCompare(right.slug));
const localizedUrl = (locale, slug) => `${siteOrigin}/${locale}/${slug ? `${slug}` : ""}`;
const urls = [];

for (const page of pages) {
  const alternates = page.locales.map((locale) => {
    const tag = localeTags[locale] || locale;
    return `<xhtml:link rel="alternate" hreflang="${tag}" href="${localizedUrl(locale, page.slug)}"/>`;
  });
  const defaultLocale = page.locales.includes("en") ? "en" : page.locales[0];
  alternates.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${localizedUrl(defaultLocale, page.slug)}"/>`);

  for (const locale of page.locales) {
    urls.push(`  <url><loc>${localizedUrl(locale, page.slug)}</loc>${alternates.join("")}</url>`);
  }
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls,
  "</urlset>",
  "",
].join("\n");
await Promise.all([
  writeFile(join(frontendRoot, "sitemap.xml"), sitemap),
  writeFile(join(publicRoot, "sitemap.xml"), sitemap),
]);

const robotsPath = join(frontendRoot, "robots.txt");
const robots = await readFile(robotsPath, "utf8");
const sitemapDirective = `Sitemap: ${siteOrigin}/sitemap.xml`;
const updatedRobots = /^Sitemap:.*$/mi.test(robots)
  ? robots.replace(/^Sitemap:.*$/mi, sitemapDirective)
  : `${robots.trimEnd()}\n${sitemapDirective}\n`;
await Promise.all([
  writeFile(robotsPath, updatedRobots),
  writeFile(join(publicRoot, "robots.txt"), updatedRobots),
]);

console.log(`Generated sitemap with ${urls.length} URLs for ${pages.length} public pages at ${siteOrigin}.`);
