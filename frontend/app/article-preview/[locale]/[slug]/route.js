// Serves an article page with link-preview tags in the language of the shared link.
// WhatsApp does not run JavaScript, so these tags must already be in the HTML.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import previews from "../../previews.json";

const localeTags = { zh: "zh-CN" };
const rtlLocales = new Set(["ar", "fa", "ur"]);

const escapeHtml = (value) => value
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// WhatsApp needs absolute URLs. PHARMORA_SITE_URL wins; otherwise use the visited host.
function siteOrigin(request) {
  if (process.env.PHARMORA_SITE_URL) return new URL(process.env.PHARMORA_SITE_URL).origin;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0] === "http" ? "http" : "https";
  return new URL(`${protocol}://${host.split(",")[0].trim()}`).origin;
}

export async function GET(request, { params }) {
  const { locale, slug } = await params;
  if (!Object.hasOwn(previews, locale) || !Object.hasOwn(previews[locale], slug)) {
    return new Response("Not found", { status: 404 });
  }

  const { title, description } = previews[locale][slug];
  const origin = siteOrigin(request);
  const url = `${origin}/${locale}/${slug}`;
  const image = `${origin}/assets/og/${slug}.jpg`;
  let html = await readFile(join(process.cwd(), "public", `${slug}.html`), "utf8");

  // Drop the static (English, relative) tags, then add the localized, absolute ones.
  html = html
    .replace(/<meta\s+(?:property="og:|name="twitter:|name="description")[^>]*>\s*/g, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/g, "")
    .replace(/<title>[^<]*<\/title>/, "")
    .replace(/<html[^>]*>/, `<html lang="${localeTags[locale] || locale}" dir="${rtlLocales.has(locale) ? "rtl" : "ltr"}">`);

  const meta = (attribute, name, content) => `<meta ${attribute}="${name}" content="${escapeHtml(content)}" />`;
  const tags = [
    `<title>${escapeHtml(title)}</title>`,
    meta("name", "description", description),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    meta("property", "og:type", "article"),
    meta("property", "og:site_name", "Pharmora"),
    meta("property", "og:locale", localeTags[locale]?.replace("-", "_") || locale),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:url", url),
    meta("property", "og:image", image),
    meta("property", "og:image:type", "image/jpeg"),
    meta("property", "og:image:width", "1200"),
    meta("property", "og:image:height", "630"),
    meta("property", "og:image:alt", title),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
    meta("name", "twitter:image", image),
  ];
  html = html.replace("</head>", () => `  ${tags.join("\n    ")}\n  </head>`);

  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}
