class LanguagePageController {
  constructor() {
    this.popStateListeners = new Set();
    this.countryLookup = null;
    this.autoDetectLanguage = !this.getLanguageFromPath()
      && !localStorage.getItem("habbaty-language");
    this.syncLanguagePath(this.getCurrentLanguage(), true);
    window.addEventListener("popstate", () => {
      const language = this.getCurrentLanguage();
      this.popStateListeners.forEach((listener) => listener(language));
    });
    if (this.autoDetectLanguage) {
      void this.applyIpLanguage();
    }
  }

  getLanguageFromPath(pathname = window.location.pathname) {
    return pathname.match(/^\/(en|ar)(?:\/|$)/i)?.[1].toLowerCase() || null;
  }

  getCurrentLanguage() {
    return this.getLanguageFromPath()
      || (document.documentElement.lang === "ar" ? "ar" : "en");
  }

  localizedPath(language, pathname = window.location.pathname) {
    if (language !== "en" && language !== "ar") {
      throw new RangeError(`Unsupported language: ${language}`);
    }

    const segments = pathname.split("/").filter(Boolean);
    if (["en", "ar"].includes(segments[0]?.toLowerCase())) segments.shift();
    const pagePath = segments.join("/").replace(/\.html$/i, "");
    return pagePath ? `/${language}/${pagePath}` : `/${language}/`;
  }

  syncLanguagePath(language, replace = false) {
    const url = new URL(window.location.href);
    const localizedPath = this.localizedPath(language);
    if (url.pathname === localizedPath) return;
    url.pathname = localizedPath;
    window.history[replace ? "replaceState" : "pushState"](window.history.state, "", url);
  }

  rememberLanguagePreference(language) {
    if (language !== "en" && language !== "ar") {
      throw new RangeError(`Unsupported language: ${language}`);
    }
    localStorage.setItem("habbaty-language", language);
  }

  getIpCountry() {
    if (!this.countryLookup) this.countryLookup = this.lookupIpCountry();
    return this.countryLookup;
  }

  async lookupIpCountry() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch("https://ipapi.co/json/", {
        signal: controller.signal,
        credentials: "omit",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`IP geolocation returned ${response.status}.`);
      const result = await response.json();
      const countryCode = result.country_code;
      if (typeof countryCode !== "string" || !/^[A-Za-z]{2}$/.test(countryCode)) {
        throw new Error("IP geolocation returned an invalid country code.");
      }
      return countryCode.toUpperCase();
    } catch (error) {
      console.warn("Could not detect the visitor's country from their IP address.", error);
      return null;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  async applyIpLanguage() {
    const countryCode = await this.getIpCountry();
    if (
      countryCode !== "EG"
      || localStorage.getItem("habbaty-language")
      || this.getCurrentLanguage() === "ar"
    ) return;

    this.syncLanguagePath("ar", true);
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
    this.popStateListeners.forEach((listener) => listener("ar"));
  }

  localizedCanonicalPath(language, pathname) {
    return this.localizedPath(language, pathname);
  }

  onPopState(listener) {
    this.popStateListeners.add(listener);
    return () => this.popStateListeners.delete(listener);
  }
}

window.habbatyPageController = new LanguagePageController();
