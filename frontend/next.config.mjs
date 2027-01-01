import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const locales = [
  "en", "ar", "fr", "es", "de", "it", "pt", "ru", "zh", "ja", "ko",
  "hi", "tr", "nl", "ur", "id", "fa", "el", "pl", "vi", "th",
];

const pages = [
  "about",
  "admin",
  "article-create-account",
  "article-daily-routines",
  "article-expiry-waste",
  "article-inventory-checklist",
  "article-pharmacy-software",
  "article-cycle-counts",
  "article-pharmacy-delivery-checklist",
  "article-prevent-stockouts",
  "article-sign-in-password",
  "article-website-tour",
  "articles",
  "faq",
  "features",
  "forget_password",
  "how-it-works",
];

const apiOrigin = (process.env.PHARMORA_API_ORIGIN || "http://127.0.0.1:8000").replace(/\/+$/, "");

// Articles go through a route that adds link-preview tags for WhatsApp and other apps.
const localePattern = locales.join("|");
const articlePattern = pages.filter((page) => page.startsWith("article-")).join("|");
const articlePreviewRewrites = ["", ".html"].flatMap((suffix) => [
  { source: `/:slug(${articlePattern})${suffix}`, destination: "/article-preview/en/:slug" },
  { source: `/:locale(${localePattern})/:slug(${articlePattern})${suffix}`, destination: "/article-preview/:locale/:slug" },
]);

const localizedPageRewrites = locales.flatMap((locale) =>
  pages.flatMap((page) => [
    { source: `/${locale}/${page}`, destination: `/${page}.html` },
    { source: `/${locale}/${page}.html`, destination: `/${page}.html` },
  ])
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The article preview route reads these pages at run time.
  outputFileTracingIncludes: {
    "/article-preview/[locale]/[slug]": ["./public/article-*.html"],
  },
  turbopack: {
    root: projectRoot,
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/index.html" },
        { source: "/admin", destination: "/admin.html" },
        { source: "/storage/:path*", destination: `${apiOrigin}/storage/:path*` },
        ...locales.map((locale) => ({ source: `/${locale}`, destination: "/index.html" })),
        ...locales.map((locale) => ({ source: `/${locale}/index`, destination: "/index.html" })),
        ...articlePreviewRewrites,
        ...localizedPageRewrites,
        ...locales.map((locale) => ({ source: `/${locale}/:path*`, destination: "/:path*" })),
        {
          source: "/api/v1/:path*",
          destination: `${apiOrigin}/api/v1/:path*`,
        },
      ],
    };
  },
};

export default nextConfig;
