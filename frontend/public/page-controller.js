class LanguagePageController {
  constructor() {
    this.languages = [
      "en", "ar", "fr", "es", "de", "it", "pt", "ru", "zh", "ja", "ko",
      "hi", "tr", "nl", "ur", "id", "fa", "el", "pl", "vi", "th"
    ];
    this.languageNames = {
      en: "English",
      ar: "العربية",
      fr: "Français",
      es: "Español",
      de: "Deutsch",
      it: "Italiano",
      pt: "Português",
      ru: "Русский",
      zh: "简体中文",
      ja: "日本語",
      ko: "한국어",
      hi: "हिन्दी",
      tr: "Türkçe",
      nl: "Nederlands",
      ur: "اردو",
      id: "Bahasa Indonesia",
      fa: "فارسی",
      el: "Ελληνικά",
      pl: "Polski",
      vi: "Tiếng Việt",
      th: "ไทย"
    };
    this.openMenuLabels = {
      en: "Open menu",
      ar: "فتح القائمة",
      fr: "Ouvrir le menu",
      es: "Abrir menú",
      de: "Menü öffnen",
      it: "Apri menu",
      pt: "Abrir menu",
      ru: "Открыть меню",
      zh: "打开菜单",
      ja: "メニューを開く",
      ko: "메뉴 열기",
      hi: "मेनू खोलें",
      tr: "Menüyü aç",
      nl: "Menu openen",
      ur: "مینو کھولیں",
      id: "Buka menu",
      fa: "باز کردن منو",
      el: "Άνοιγμα μενού",
      pl: "Otwórz menu",
      vi: "Mở menu",
      th: "เปิดเมนู"
    };
    this.rtlLanguages = new Set(["ar", "fa", "ur"]);
    this.activeLanguageMenu = null;
    this.languageMenuSequence = 0;
    this.popStateListeners = new Set();
    this.countryLookup = null;
    this.confirmationSequence = 0;
    const indexableLanguages = document.body?.dataset.indexableLanguages
      ?.split(",")
      .map((language) => language.trim())
      .filter((language) => this.languages.includes(language));
    const currentLanguage = this.getCurrentLanguage();
    const initialLanguage = indexableLanguages?.includes(currentLanguage)
      ? currentLanguage
      : indexableLanguages?.[0] || currentLanguage;
    this.autoDetectLanguage = !this.getLanguageFromPath()
      && !this.getSavedLanguagePreference()
      && !indexableLanguages
      && initialLanguage === currentLanguage;
    this.syncLanguagePath(initialLanguage, true);
    window.addEventListener("popstate", () => {
      const language = this.getCurrentLanguage();
      this.popStateListeners.forEach((listener) => listener(language));
    });
    if (this.autoDetectLanguage) {
      void this.applyIpLanguage();
    }
  }

  getLanguageFromPath(pathname = window.location.pathname) {
    const language = pathname.match(/^\/([a-z]{2})(?:\/|$)/i)?.[1].toLowerCase();
    return this.languages.includes(language) ? language : null;
  }

  getCurrentLanguage() {
    const documentLanguage = document.documentElement.lang.toLowerCase().split("-")[0];
    return this.getLanguageFromPath()
      || this.getSavedLanguagePreference()
      || (this.languages.includes(documentLanguage) ? documentLanguage : "en");
  }

  getSavedLanguagePreference() {
    const language = localStorage.getItem("habbaty-language");
    return this.languages.includes(language) ? language : null;
  }

  localizedPath(language, pathname = window.location.pathname) {
    if (!this.languages.includes(language)) {
      throw new RangeError(`Unsupported language: ${language}`);
    }

    const segments = pathname.split("/").filter(Boolean);
    if (this.languages.includes(segments[0]?.toLowerCase())) segments.shift();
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
    if (!this.languages.includes(language)) {
      throw new RangeError(`Unsupported language: ${language}`);
    }
    localStorage.setItem("habbaty-language", language);
  }

  getLanguageDirection(language) {
    return this.rtlLanguages.has(language) ? "rtl" : "ltr";
  }

  getLanguageTag(language) {
    return language === "zh" ? "zh-CN" : language;
  }

  getLanguagePickerLabel(language) {
    return window.PHARMORA_LOCALES?.[language]?.app?.languageAria
      || (language === "ar" ? "اختر اللغة" : "Choose language");
  }

  getOpenMenuLabel(language) {
    return this.openMenuLabels[language] || this.openMenuLabels.en;
  }

  attachLanguagePicker(button, getCurrentLanguage, onSelect, ariaLabel) {
    const updateButton = () => {
      const language = getCurrentLanguage();
      const label = button.querySelector(".language-label");
      if (label) label.textContent = language.toUpperCase();
      else button.textContent = language.toUpperCase();
      button.setAttribute("aria-label", ariaLabel || this.getLanguagePickerLabel(language));
      button.setAttribute("aria-haspopup", "menu");
      button.setAttribute("aria-expanded", String(this.activeLanguageMenu?.button === button));
    };
    updateButton();
    if (button.dataset.languagePickerAttached) return;

    button.dataset.languagePickerAttached = "true";
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (this.activeLanguageMenu?.button === button) {
        this.activeLanguageMenu.close();
        return;
      }
      this.activeLanguageMenu?.close();

      const menu = document.createElement("div");
      menu.id = `language-picker-menu-${++this.languageMenuSequence}`;
      menu.className = "language-picker-menu";
      menu.setAttribute("role", "menu");
      menu.setAttribute("aria-label", this.getLanguagePickerLabel(getCurrentLanguage()));
      const closeMenu = () => {
        if (!menu.isConnected) return;
        menu.remove();
        button.setAttribute("aria-expanded", "false");
        button.removeAttribute("aria-controls");
        document.removeEventListener("pointerdown", handleOutsidePointer, true);
        document.removeEventListener("keydown", handleMenuKeydown);
        document.removeEventListener("scroll", closeMenu, true);
        window.removeEventListener("resize", closeMenu);
        if (this.activeLanguageMenu?.button === button) this.activeLanguageMenu = null;
      };
      const handleOutsidePointer = (pointerEvent) => {
        if (!menu.contains(pointerEvent.target) && pointerEvent.target !== button) closeMenu();
      };
      const handleMenuKeydown = (keyEvent) => {
        if (keyEvent.key === "Escape") {
          keyEvent.preventDefault();
          closeMenu();
          button.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(keyEvent.key)) return;
        keyEvent.preventDefault();
        const options = [...menu.querySelectorAll("button")];
        const currentIndex = options.indexOf(document.activeElement);
        const nextIndex = keyEvent.key === "Home" ? 0
          : keyEvent.key === "End" ? options.length - 1
            : (currentIndex + (keyEvent.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
        options[nextIndex].focus();
      };

      const availableLanguages = button.dataset.languageOptions
        ? button.dataset.languageOptions.split(",").map((language) => language.trim())
          .filter((language) => this.languages.includes(language))
        : this.languages;
      for (const language of availableLanguages) {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "language-picker-option";
        option.setAttribute("role", "menuitemradio");
        option.setAttribute("lang", this.getLanguageTag(language));
        option.setAttribute("dir", this.getLanguageDirection(language));
        option.setAttribute("aria-checked", String(language === getCurrentLanguage()));
        option.textContent = this.languageNames[language];
        option.addEventListener("click", () => {
          closeMenu();
          onSelect(language);
          button.focus();
        });
        menu.append(option);
      }

      const bounds = button.getBoundingClientRect();
      menu.style.insetBlockStart = `${bounds.bottom + 8}px`;
      menu.style.insetInlineEnd = `${document.documentElement.dir === "rtl"
        ? bounds.left
        : window.innerWidth - bounds.right}px`;
      document.body.append(menu);
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-controls", menu.id);
      this.activeLanguageMenu = { button, close: closeMenu };
      document.addEventListener("pointerdown", handleOutsidePointer, true);
      document.addEventListener("keydown", handleMenuKeydown);
      document.addEventListener("scroll", closeMenu, true);
      window.addEventListener("resize", closeMenu);
      menu.querySelector('[aria-checked="true"]')?.focus();
    });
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
      || this.getSavedLanguagePreference()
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

  confirm({ title, message, confirmLabel, cancelLabel, destructive = false, onConfirm = null }) {
    const dialog = document.createElement("dialog");
    const titleId = `pharmora-confirm-title-${++this.confirmationSequence}`;
    const card = document.createElement("section");
    card.className = "pharmora-confirm-card";
    const heading = document.createElement("h2");
    heading.id = titleId;
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = message;
    const actions = document.createElement("div");
    actions.className = "pharmora-confirm-actions";
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.className = "button button-outline pharmora-confirm-cancel";
    cancelButton.textContent = cancelLabel;
    const confirmButton = document.createElement("button");
    confirmButton.type = "button";
    confirmButton.className = `button button-primary pharmora-confirm-accept${destructive ? " is-danger" : ""}`;
    confirmButton.textContent = confirmLabel;
    actions.append(cancelButton, confirmButton);
    card.append(heading, description, actions);
    dialog.className = "pharmora-confirm-dialog";
    dialog.setAttribute("aria-labelledby", titleId);
    dialog.setAttribute("aria-describedby", `${titleId}-description`);
    description.id = `${titleId}-description`;
    dialog.append(card);
    document.body.append(dialog);

    return new Promise((resolve, reject) => {
      dialog.addEventListener("close", () => {
        resolve(dialog.returnValue === "confirm");
        dialog.remove();
      }, { once: true });
      cancelButton.addEventListener("click", () => dialog.close("cancel"));
      confirmButton.addEventListener("click", () => {
        try {
          onConfirm?.();
          dialog.close("confirm");
        } catch (error) {
          dialog.close("cancel");
          reject(error);
        }
      });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close("cancel");
      });

      try {
        if (typeof dialog.showModal !== "function") {
          throw new Error("This browser does not support accessible confirmation dialogs.");
        }
        dialog.showModal();
        cancelButton.focus();
      } catch (error) {
        dialog.remove();
        reject(error);
      }
    });
  }

  onPopState(listener) {
    this.popStateListeners.add(listener);
    return () => this.popStateListeners.delete(listener);
  }
}

window.habbatyPageController = new LanguagePageController();
