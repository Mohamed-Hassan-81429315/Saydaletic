const resetTranslations = {
  en: {
    brandName: "Pharmora",
    brandTagline: "Smarter Pharmacy Management",
    pageTitle: "Reset your password | Pharmora",
    backHome: "Back to home",
    kicker: "ACCOUNT RECOVERY",
    title: "Forgot your password?",
    intro: "Enter the email linked to your pharmacy account. We’ll send you a one-time code to reset your password.",
    emailLabel: "Email address",
    emailPlaceholder: "name@example.com",
    sendCode: "Send verification code",
    codeSent: "Enter the 6-digit code sent to",
    codeLabel: "Verification code",
    codePlaceholder: "123456",
    passwordLabel: "New password",
    passwordPlaceholder: "At least 8 characters",
    showPassword: "Show password",
    hidePassword: "Hide password",
    confirmLabel: "Confirm new password",
    confirmPasswordPlaceholder: "Re-enter your new password",
    resetPassword: "Reset password",
    resend: "Send a new code",
    backToSignIn: "Back to sign in",
    sent: "If an account exists for this email, a verification code has been sent.",
    updated: "Your password has been updated successfully. You can use it to sign in now and in the future.",
    loginNow: "Login now",
    mismatch: "The passwords do not match.",
    invalid: "That code is invalid or has expired. Request a new code and try again.",
    unavailable: "Email delivery is temporarily unavailable. Please try again later.",
    connectionError: "We couldn’t connect to Pharmora. Please try again.",
    wait: "Send a new code in {seconds}s",
    language: "عربي",
    languageAria: "Change language",
    themeToDark: "Switch to dark mode",
    themeToLight: "Switch to light mode"
  },
  ar: {
    brandName: "فارمورا",
    brandTagline: "إدارة أذكى للصيدليات",
    pageTitle: "إعادة تعيين كلمة المرور | فارمورا",
    backHome: "العودة للرئيسية",
    kicker: "استعادة الحساب",
    title: "هل نسيت كلمة المرور؟",
    intro: "أدخل البريد الإلكتروني المرتبط بحساب الصيدلية، وسنرسل رمزاً لمرة واحدة لإعادة تعيين كلمة المرور.",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "name@example.com",
    sendCode: "إرسال رمز التحقق",
    codeSent: "أدخل الرمز المكوّن من ٦ أرقام الذي أرسلناه إلى",
    codeLabel: "رمز التحقق",
    codePlaceholder: "٦ أرقام",
    passwordLabel: "كلمة المرور الجديدة",
    passwordPlaceholder: "٨ أحرف على الأقل",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    confirmLabel: "تأكيد كلمة المرور الجديدة",
    confirmPasswordPlaceholder: "أعد كتابة كلمة المرور الجديدة",
    resetPassword: "إعادة تعيين كلمة المرور",
    resend: "إرسال رمز جديد",
    backToSignIn: "العودة لتسجيل الدخول",
    sent: "إذا كان البريد مرتبطاً بحساب، فسيصلك رمز التحقق.",
    updated: "تم تحديث كلمة مرورك بنجاح. يمكنك استخدامها لتسجيل الدخول الآن وفي المرات القادمة.",
    loginNow: "تسجيل الدخول الآن",
    mismatch: "كلمتا المرور غير متطابقتين.",
    invalid: "الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً وحاول مرة أخرى.",
    unavailable: "إرسال البريد غير متاح مؤقتاً. حاول مرة أخرى لاحقاً.",
    connectionError: "تعذّر الاتصال بفارمورا. حاول مرة أخرى.",
    wait: "يمكنك إرسال رمز جديد خلال {seconds} ثانية",
    language: "EN",
    languageAria: "Change language",
    themeToDark: "تفعيل الوضع الداكن",
    themeToLight: "تفعيل الوضع الفاتح"
  }
};

for (const [locale, bundle] of Object.entries(window.PHARMORA_LOCALES || {})) {
  if (!bundle.reset) throw new Error(`Missing password-reset translations for locale: ${locale}`);
  resetTranslations[locale] = {
    ...bundle.reset,
    loginNow: bundle.reset.backToSignIn,
  };
}

const apiBaseUrl = window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1";
const requestForm = document.querySelector("#request-code-form");
const verifyForm = document.querySelector("#verify-code-form");
const emailInput = document.querySelector("#reset-email");
const verifyEmail = document.querySelector("#verify-email");
const notice = document.querySelector("#reset-notice");
const resendButton = document.querySelector("#resend-code");
const successPanel = document.querySelector("#reset-success");
let language = window.habbatyPageController.getCurrentLanguage();
let resendTimer;

function translate(key, values = {}) {
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replace(`{${name}}`, value),
    resetTranslations[language][key]
  );
}

function setLanguage(nextLanguage, updateUrl = true) {
  if (!resetTranslations[nextLanguage]) {
    throw new RangeError(`Missing password-reset translations for locale: ${nextLanguage}`);
  }
  const previousLanguage = language;
  language = nextLanguage;
  if (updateUrl) {
    window.habbatyPageController.rememberLanguagePreference(language);
    window.habbatyPageController.syncLanguagePath(language);
  }
  document.documentElement.lang = window.habbatyPageController.getLanguageTag(language);
  document.documentElement.dir = window.habbatyPageController.getLanguageDirection(language);
  document.title = resetTranslations[language].pageTitle;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = resetTranslations[language][element.dataset.i18n];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = resetTranslations[language][element.dataset.i18nPlaceholder];
  });
  document.querySelectorAll(".reset-brand").forEach((brand) => {
    brand.setAttribute("aria-label", resetTranslations[language].brandName);
  });
  if (!verifyForm.hidden) {
    document.querySelector("#reset-title").textContent = resetTranslations[language].codeSent;
  }
  if (notice.textContent) {
    const noticeKey = Object.keys(resetTranslations[previousLanguage]).find(
      (key) => resetTranslations[previousLanguage][key] === notice.textContent
    );
    if (noticeKey) notice.textContent = resetTranslations[language][noticeKey];
  }
  const toggle = document.querySelector(".reset-language");
  window.habbatyPageController.attachLanguagePicker(
    toggle,
    () => language,
    setLanguage,
    resetTranslations[language].languageAria
  );
  document.querySelectorAll(".reset-password-toggle").forEach((passwordToggle) => {
    const input = passwordToggle.parentElement.querySelector("input");
    const isVisible = input.type !== "password";
    passwordToggle.setAttribute("aria-label", resetTranslations[language][isVisible ? "hidePassword" : "showPassword"]);
    passwordToggle.setAttribute("aria-pressed", String(isVisible));
  });
  updateThemeToggle();
  if (resendButton.disabled) {
    resendButton.textContent = translate("wait", { seconds: resendButton.dataset.remaining });
  }
}

function updateThemeToggle() {
  const isDark = document.body.classList.contains("dark-mode");
  const toggle = document.querySelector(".theme-toggle");
  toggle.setAttribute("aria-label", resetTranslations[language][isDark ? "themeToLight" : "themeToDark"]);
  toggle.setAttribute("aria-pressed", String(isDark));
}

function setTheme(isDark) {
  document.body.classList.toggle("dark-mode", isDark);
  localStorage.setItem("habbaty-theme", isDark ? "dark" : "light");
  updateThemeToggle();
}

function startResendCountdown() {
  clearInterval(resendTimer);
  let seconds = 60;
  resendButton.disabled = true;
  resendButton.dataset.remaining = String(seconds);
  resendButton.textContent = translate("wait", { seconds });
  resendTimer = setInterval(() => {
    seconds -= 1;
    resendButton.dataset.remaining = String(seconds);
    if (seconds <= 0) {
      clearInterval(resendTimer);
      resendButton.disabled = false;
      resendButton.textContent = resetTranslations[language].resend;
    } else {
      resendButton.textContent = translate("wait", { seconds });
    }
  }, 1000);
}

function showPasswordUpdated() {
  requestForm.hidden = true;
  verifyForm.hidden = true;
  document.querySelector(".reset-icon").hidden = true;
  document.querySelector(".auth-kicker").hidden = true;
  document.querySelector("#reset-title").hidden = true;
  document.querySelector(".reset-description").hidden = true;
  document.querySelector(".reset-signin").hidden = true;
  notice.textContent = "";
  notice.hidden = true;
  document.querySelector(".reset-card").setAttribute("aria-labelledby", "reset-success-message");
  successPanel.hidden = false;
  document.querySelector("#reset-login-now").focus();
}

async function sendCode(email) {
  notice.textContent = "";
  const response = await fetch(`${apiBaseUrl}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, locale: language })
  });
  const result = await response.json();
  if (response.status === 202) {
    verifyEmail.value = email;
    document.querySelector("#email-summary").textContent = email;
    requestForm.hidden = true;
    verifyForm.hidden = false;
    document.querySelector("#reset-title").textContent = resetTranslations[language].codeSent;
    notice.textContent = resetTranslations[language].sent;
    startResendCountdown();
    return;
  }
  notice.textContent = response.status === 503
    ? resetTranslations[language].unavailable
    : result.message || resetTranslations[language].connectionError;
  resendButton.disabled = false;
  resendButton.textContent = resetTranslations[language].resend;
}

requestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!requestForm.reportValidity()) return;
  const button = requestForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await sendCode(emailInput.value.trim());
  } catch (error) {
    console.error("Pharmora password reset request failed.", error);
    notice.textContent = resetTranslations[language].connectionError;
  } finally {
    button.disabled = false;
  }
});

verifyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!verifyForm.reportValidity()) return;
  if (document.querySelector("#new-password").value !== document.querySelector("#confirm-password").value) {
    notice.textContent = resetTranslations[language].mismatch;
    return;
  }

  const button = verifyForm.querySelector('button[type="submit"]');
  button.disabled = true;
  notice.textContent = "";
  try {
    const response = await fetch(`${apiBaseUrl}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email: verifyEmail.value,
        code: document.querySelector("#reset-code").value,
        password: document.querySelector("#new-password").value
      })
    });
    const result = await response.json();
    if (response.ok) {
      clearInterval(resendTimer);
      showPasswordUpdated();
      return;
    }
    notice.textContent = response.status === 422
      ? resetTranslations[language].invalid
      : result.message || resetTranslations[language].connectionError;
  } catch (error) {
    console.error("Pharmora password reset confirmation failed.", error);
    notice.textContent = resetTranslations[language].connectionError;
  } finally {
    button.disabled = false;
  }
});

resendButton.addEventListener("click", async () => {
  resendButton.disabled = true;
  try {
    await sendCode(verifyEmail.value);
  } catch (error) {
    console.error("Pharmora password reset resend failed.", error);
    notice.textContent = resetTranslations[language].connectionError;
    resendButton.disabled = false;
  }
});

window.habbatyPageController.onPopState((urlLanguage) => {
  if (urlLanguage !== language) setLanguage(urlLanguage, false);
});

document.querySelector(".theme-toggle").addEventListener("click", () => {
  setTheme(!document.body.classList.contains("dark-mode"));
});

document.querySelectorAll(".reset-password-toggle").forEach((passwordToggle) => {
  passwordToggle.addEventListener("click", () => {
    const input = passwordToggle.parentElement.querySelector("input");
    input.type = input.type === "password" ? "text" : "password";
    const isVisible = input.type !== "password";
    passwordToggle.setAttribute("aria-label", resetTranslations[language][isVisible ? "hidePassword" : "showPassword"]);
    passwordToggle.setAttribute("aria-pressed", String(isVisible));
  });
});

setLanguage(language, false);
const savedTheme = localStorage.getItem("habbaty-theme");
setTheme(savedTheme ? savedTheme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
