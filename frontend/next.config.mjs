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

const localizedPageRewrites = locales.flatMap((locale) =>
  pages.flatMap((page) => [
    { source: `/${locale}/${page}`, destination: `/${page}.html` },
    { source: `/${locale}/${page}.html`, destination: `/${page}.html` },
  ])
);

/** @type {import('next').NextConfig} */
const nextConfig = {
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
