const copy = {
  en: {
    brandName: "Pharmora", brandTagline: "Smarter Pharmacy Management",
    brandSubtitle: "Owner console", ownerName: "Platform owner", ownerRole: "Platform administrator",
    navOverview: "Overview", navPharmacies: "Pharmacies", navAccounts: "Accounts", navRequests: "Join requests",
    navLicenses: "Licenses", navReports: "Reports", navActivity: "Activity log", navMessages: "Contact inbox",
    restrictedLabel: "Owner access", restrictedText: "Live, protected data", globalSearch: "Search pharmacy or owner...",
    demoChip: "Live data", backHome: "Back to website", notificationsTitle: "Notifications",
    notificationOne: "License expiry alerts", notificationOneTemplate: "{count} licenses expire within 30 days.",
    notificationTwo: "Registration requests", notificationTwoTemplate: "{count} requests await review.",
    demoBanner: "Connected to the database.", dateLine: "Live database overview",
    overviewTitle: "Pharmacy administration", overviewSubtitle: "Monitor registrations, account status, and licenses.",
    export: "Export current page", insightsTitle: "Needs attention", insightsSubtitle: "Current database indicators",
    insightLicenses: "Licenses expiring within 30 days", insightReady: "Applications under review",
    insightQuiet: "Recent owner actions", viewDetails: "View activity", metricTotal: "Total pharmacies",
    metricGrowth: "New registrations this month", metricGrowthTemplate: "{count} registered this month",
    metricActive: "Active pharmacies", metricShare: "Share of all pharmacies",
    metricShareTemplate: "{percent}% of all pharmacies", metricPending: "Requests under review",
    metricResponse: "Current database count", metricExpiring: "Licenses expiring within 30 days",
    metricReminder: "Review these pharmacy records", growthTitle: "Registration growth",
    growthSubtitle: "New pharmacies over the last 12 months", monthly: "Monthly", quarterly: "Quarterly",
    distributionTitle: "Account distribution", distributionSubtitle: "Current pharmacy statuses",
    pharmaciesLabel: "pharmacies", legendActive: "Active", legendPending: "Under review",
    legendRejected: "Rejected", legendPaused: "Suspended", requestsTitle: "Requests needing review",
    requestsSubtitle: "Latest applications from the database", seeAll: "View all",
    activityTitle: "Activity log", activitySubtitle: "Latest recorded actions",
    pharmacyCount: "Registered pharmacies", pharmacyCountTemplate: "{count} registered pharmacies", pharmaciesTitle: "All pharmacies",
    pharmaciesSubtitle: "Search and manage pharmacy accounts.", filterAll: "All", filterActive: "Active",
    filterReview: "Under review", filterSuspended: "Suspended", filterRejected: "Rejected",
    tableSearch: "Search by pharmacy or owner...", tablePharmacy: "Pharmacy and pharmacist", tableCity: "City",
    tablePlan: "Plan", tableLicense: "License expiry", tableStatus: "Status", tableAction: "Action",
    tableDate: "Registered", requestsPageTitle: "Registration requests",
    requestsPageSubtitle: "Review new pharmacy registrations.", requestsPendingDate: "Registration requests",
    requestsPendingDateTemplate: "{count} pending requests",
    requestsHint: "Applications currently in the database", licenseDate: "License monitoring",
    licensesTitle: "Licenses", licensesSubtitle: "Pharmacies whose licenses expire within 60 days.",
    refreshData: "Refresh data", licenseSoon: "Expiring within 30 days",
    licenseLater: "Expiring in 31–60 days", licenseOk: "Outside the alert window",
    licenseTableTitle: "Licenses needing attention", licenseTableSubtitle: "Nearest expiry dates first",
    reportsDate: "Live report", reportsTitle: "Network reports",
    reportsSubtitle: "Registration and pharmacy status from the database.", thisMonth: "this month",
    activityFullSubtitle: "Recorded owner actions and account changes.", backToRegistry: "Back to pharmacies",
    detailCaption: "Pharmacy record · Owner console", suspendAccount: "Suspend account",
    registryTitle: "Pharmacies", pharmacyRecord: "Pharmacy record", pharmacistLabel: "Pharmacist",
    ordersMonth: "Orders this month", rating: "Average rating", employees: "Employees",
    staffMembersTitle: "Staff members", staffMembersSubtitle: "Attendance and working hours for this month.",
    staffColumnName: "Staff member", staffColumnEmail: "Email", staffColumnPhone: "Phone",
    staffWorkDays: "Work days", staffTotalHours: "Hours this month",
    staffAverageHours: "Average hours / workday", staffEmpty: "No staff members are registered for this pharmacy.",
    lastActivity: "Last activity", licenseDetails: "License details",
    licenseRecordSubtitle: "Values stored in the database", licenseNumber: "License number",
    actionDetails: "View details", actionAccept: "Approve", actionReject: "Reject",
    actionPause: "Suspend", activityApproved: "Approved", activityRejected: "Rejected",
    activitySuspended: "Suspended", activityRegistered: "Registered",
    activityLogin: "Signed in", activityLicense: "Updated license",
    activityStaffDeleted: "Deleted a staff account",
    activityTimeNow: "Just now", emptyResults: "No records match this search.",
    tableShowing: "Showing {start}–{end} of {total}", noRequests: "No applications in this view.",
    statusActive: "Active", statusReview: "Under review", statusSuspended: "Suspended",
    statusRejected: "Rejected", gateTag: "Restricted access · Owner only",
    gateTitle: "Owner sign in", gateDescription: "Sign in with a platform owner account to access live data and administrative actions.",
    gateEmail: "Owner email address", gateEmailPlaceholder: "name@example.com",
    gatePassword: "Password", gatePasswordPlaceholder: "Enter your password", gateShowPassword: "Show password",
    gateHidePassword: "Hide password", gateSubmit: "Sign in", gateSession: "Only accounts with the owner role can access this console.",
    loginInvalid: "The email or password is incorrect.", ownerRequired: "This account does not have platform owner access.",
    apiUnavailable: "Could not connect to the API. Check the backend and database services.",
    loginRequired: "Sign in to continue.",     signOut: "Signed out.", signOutLabel: "Sign out", actionSaved: "The pharmacy status was updated.",
    actionFailed: "The action could not be completed.", exportDone: "CSV report downloaded.",
    nextPage: "Next page", previousPage: "Previous page", loading: "Loading database records…",
    statusError: "Database request failed. Check the API connection and try again.",
    chartPeriod: "Time range", pharmacyFilters: "Filter pharmacies", activityOpen: "View activity",
    messagesTitle: "Contact inbox", messagesSubtitle: "Messages submitted from the public contact form.",
    messagesEmpty: "There are no contact messages yet.",
    messagesCount: "Showing {start}–{end} of {total} messages",
    accountsDate: "Platform account directory", accountsTitle: "Accounts",
    accountsSubtitle: "Manage account access and send account notifications.",
    accountsSearch: "Search name, email, phone, or role...", accountName: "Account",
    accountEmail: "Email", accountPhone: "Phone", accountRole: "Role", accountStatus: "Access",
    roleOwner: "Platform owner", rolePharmacist: "Pharmacist", roleStaff: "Staff",
    accountActive: "Active", accountInactive: "Deactivated", deactivateAccount: "Deactivate",
    reactivateAccount: "Reactivate", sendNotification: "Notify", accountsEmpty: "No accounts match your search.",
    accountCountTemplate: "Showing {start}–{end} of {total} accounts",
    confirmDeactivateTitle: "Deactivate account",
    confirmDeactivateAccount: "Deactivate this account? It will be signed out and can be reactivated later.",
    accountChanged: "Account access updated.", notificationDialogTitle: "Send a notification",
    notificationSubject: "Subject", notificationMessage: "Message", notificationCancel: "Cancel",
    notificationSend: "Send notification",
    notificationRecipientTemplate: "To: {name} ({email})",
    notificationSent: "In-app notification sent.",
    notificationInAppOnly: "In-app notification saved; Pharmora does not email generated staff addresses.",
    notificationEmailFailed: "The in-app notification was saved, but email delivery failed.",
    notificationNeedEmail: "This account does not have an email address.",
    notificationOwnerDisabled: "Notifications can't be sent to the platform owner account.",
    notifiedSuccessfully: "{name} notified successfully",
    notifOk: "OK", notifSentLabel: "Sent", notifReadLabel: "Read",
    notificationDefaultSubject: "A message from the Pharmora team",
    notificationDefaultBody: "Hello {name},\n\n\n\nKind regards,\nPharmora team",
    ownerNotificationsEmpty: "No account notifications yet.",
    ownerNotificationsFailed: "Could not load your account notifications.",
    ownerNotificationMarkRead: "Mark as read",
    themeToDark: "Switch to dark mode", themeToLight: "Switch to light mode"
  },
  ar: {
    brandName: "فارمورا", brandTagline: "إدارة أذكى للصيدليات",
    brandSubtitle: "لوحة المالك", ownerName: "مالك المنصة", ownerRole: "مسؤول المنصة",
    navOverview: "نظرة عامة", navPharmacies: "الصيدليات", navAccounts: "الحسابات", navRequests: "طلبات التسجيل",
    navLicenses: "التراخيص", navReports: "التقارير", navActivity: "سجل النشاط", navMessages: "صندوق التواصل",
    restrictedLabel: "وصول المالك", restrictedText: "بيانات مباشرة ومحمية", globalSearch: "ابحث عن صيدلية أو مالك...",
    demoChip: "بيانات مباشرة", backHome: "العودة للموقع", notificationsTitle: "الإشعارات",
    notificationOne: "تنبيهات انتهاء الترخيص", notificationOneTemplate: "{count} ترخيصاً تنتهي خلال ٣٠ يوماً.",
    notificationTwo: "طلبات التسجيل", notificationTwoTemplate: "{count} طلبات بانتظار المراجعة.",
    demoBanner: "متصل بقاعدة البيانات.", dateLine: "نظرة مباشرة على قاعدة البيانات",
    overviewTitle: "إدارة الصيدليات", overviewSubtitle: "تابع التسجيلات وحالة الحسابات والتراخيص.",
    export: "تصدير الصفحة الحالية", insightsTitle: "بحاجة إلى متابعة", insightsSubtitle: "مؤشرات قاعدة البيانات الحالية",
    insightLicenses: "تراخيص تنتهي خلال ٣٠ يوماً", insightReady: "طلبات تسجيل قيد المراجعة",
    insightQuiet: "أحدث إجراءات المالك", viewDetails: "عرض النشاط", metricTotal: "إجمالي الصيدليات",
    metricGrowth: "تسجيلات هذا الشهر", metricGrowthTemplate: "{count} تسجيل هذا الشهر",
    metricActive: "الصيدليات النشطة", metricShare: "من إجمالي الصيدليات",
    metricShareTemplate: "{percent}٪ من إجمالي الصيدليات", metricPending: "طلبات قيد المراجعة",
    metricResponse: "العدد المسجل حالياً", metricExpiring: "تراخيص تنتهي خلال ٣٠ يوماً",
    metricReminder: "راجع سجلات هذه الصيدليات", growthTitle: "نمو التسجيلات",
    growthSubtitle: "صيدليات جديدة خلال آخر ١٢ شهراً", monthly: "شهري", quarterly: "ربع سنوي",
    distributionTitle: "توزيع الحالات", distributionSubtitle: "حالات الصيدليات المسجلة",
    pharmaciesLabel: "صيدلية", legendActive: "نشطة", legendPending: "قيد المراجعة",
    legendRejected: "مرفوضة", legendPaused: "موقوفة", requestsTitle: "طلبات تحتاج إلى مراجعة",
    requestsSubtitle: "أحدث الطلبات المسجلة", seeAll: "عرض الكل",
    activityTitle: "سجل النشاط", activitySubtitle: "أحدث الإجراءات المسجلة",
    pharmacyCount: "الصيدليات المسجلة", pharmacyCountTemplate: "{count} صيدلية مسجلة", pharmaciesTitle: "كل الصيدليات",
    pharmaciesSubtitle: "ابحث عن حسابات الصيدليات وأدرها.", filterAll: "الكل", filterActive: "نشطة",
    filterReview: "قيد المراجعة", filterSuspended: "موقوفة", filterRejected: "مرفوضة",
    tableSearch: "ابحث بالاسم أو المالك...", tablePharmacy: "الصيدلية والصيدلي", tableCity: "المحافظة",
    tablePlan: "الخطة", tableLicense: "انتهاء الترخيص", tableStatus: "الحالة", tableAction: "الإجراء",
    tableDate: "تاريخ التسجيل", requestsPageTitle: "طلبات التسجيل",
    requestsPageSubtitle: "راجع تسجيلات الصيدليات الجديدة.", requestsPendingDate: "طلبات التسجيل",
    requestsPendingDateTemplate: "{count} طلبات قيد المراجعة",
    requestsHint: "الطلبات المسجلة حالياً", licenseDate: "متابعة التراخيص",
    licensesTitle: "التراخيص", licensesSubtitle: "الصيدليات التي تنتهي تراخيصها خلال ٦٠ يوماً.",
    refreshData: "تحديث البيانات", licenseSoon: "تنتهي خلال ٣٠ يوماً",
    licenseLater: "تنتهي خلال ٣١ إلى ٦٠ يوماً", licenseOk: "خارج فترة التنبيه",
    licenseTableTitle: "تراخيص تحتاج متابعة", licenseTableSubtitle: "الأقرب انتهاءً في الأعلى",
    reportsDate: "تقرير مباشر", reportsTitle: "تقارير الشبكة",
    reportsSubtitle: "التسجيلات وحالات الصيدليات من قاعدة البيانات.", thisMonth: "هذا الشهر",
    activityFullSubtitle: "إجراءات المالك وتغييرات الحسابات المسجلة.", backToRegistry: "العودة إلى الصيدليات",
    detailCaption: "سجل الصيدلية · لوحة المالك", suspendAccount: "تعليق الحساب",
    registryTitle: "الصيدليات", pharmacyRecord: "سجل الصيدلية", pharmacistLabel: "الصيدلي المسؤول",
    ordersMonth: "طلبات هذا الشهر", rating: "متوسط التقييم", employees: "عدد الموظفين",
    staffMembersTitle: "أعضاء فريق العمل", staffMembersSubtitle: "الحضور وساعات العمل خلال هذا الشهر.",
    staffColumnName: "الموظف", staffColumnEmail: "البريد الإلكتروني", staffColumnPhone: "الهاتف",
    staffWorkDays: "أيام العمل", staffTotalHours: "ساعات هذا الشهر",
    staffAverageHours: "متوسط الساعات لكل يوم عمل", staffEmpty: "لا يوجد موظفون مسجلون لهذه الصيدلية.",
    lastActivity: "آخر نشاط", licenseDetails: "بيانات الترخيص",
    licenseRecordSubtitle: "القيم المسجلة في قاعدة البيانات", licenseNumber: "رقم الترخيص",
    actionDetails: "عرض التفاصيل", actionAccept: "قبول", actionReject: "رفض",
    actionPause: "تعليق", activityApproved: "تم اعتماد", activityRejected: "تم رفض",
    activitySuspended: "تم تعليق", activityRegistered: "تم تسجيل",
    activityLogin: "تسجيل دخول", activityLicense: "تم تحديث الترخيص",
    activityStaffDeleted: "تم حذف حساب موظف",
    activityTimeNow: "الآن", emptyResults: "لا توجد نتائج تطابق البحث.",
    tableShowing: "عرض {start}–{end} من {total}", noRequests: "لا توجد طلبات في هذا العرض.",
    statusActive: "نشطة", statusReview: "قيد المراجعة", statusSuspended: "موقوفة",
    statusRejected: "مرفوضة", gateTag: "وصول مقيّد · للمالك فقط",
    gateTitle: "تسجيل دخول المالك", gateDescription: "سجّل الدخول بحساب مالك المنصة لعرض البيانات والإجراءات الإدارية.",
    gateEmail: "البريد الإلكتروني للمالك", gateEmailPlaceholder: "name@example.com",
    gatePassword: "كلمة المرور", gatePasswordPlaceholder: "أدخل كلمة المرور", gateShowPassword: "إظهار كلمة المرور",
    gateHidePassword: "إخفاء كلمة المرور", gateSubmit: "تسجيل الدخول", gateSession: "يقتصر الوصول إلى هذه اللوحة على حسابات مالك المنصة.",
    loginInvalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.", ownerRequired: "هذا الحساب ليس لديه صلاحية مالك المنصة.",
    apiUnavailable: "تعذر الاتصال بواجهة API. تحقق من تشغيل الخادم وقاعدة البيانات.",
    loginRequired: "سجّل الدخول للمتابعة.",     signOut: "تم تسجيل الخروج.", signOutLabel: "تسجيل الخروج",
    actionSaved: "تم تحديث حالة الصيدلية.", actionFailed: "تعذر تنفيذ الإجراء.",
    exportDone: "تم تنزيل تقرير CSV.", nextPage: "الصفحة التالية",
    previousPage: "الصفحة السابقة", loading: "جارٍ تحميل السجلات…",
    statusError: "تعذر جلب البيانات. تحقق من اتصال API ثم حاول مجدداً.",
    chartPeriod: "الفترة الزمنية", pharmacyFilters: "تصفية الصيدليات", activityOpen: "عرض سجل النشاط",
    messagesTitle: "صندوق التواصل", messagesSubtitle: "الرسائل الواردة من نموذج التواصل بالموقع.",
    messagesEmpty: "لا توجد رسائل تواصل حتى الآن.",
    messagesCount: "عرض {start}–{end} من {total} رسالة",
    accountsDate: "إدارة حسابات المنصة", accountsTitle: "الحسابات",
    accountsSubtitle: "أدر صلاحيات الحسابات وأرسل إشعارات إليها.",
    accountsSearch: "ابحث بالاسم أو البريد أو الهاتف أو الدور...", accountName: "الحساب",
    accountEmail: "البريد الإلكتروني", accountPhone: "الهاتف", accountRole: "الدور", accountStatus: "الوصول",
    roleOwner: "مالك المنصة", rolePharmacist: "صيدلي", roleStaff: "موظف",
    accountActive: "نشط", accountInactive: "معطّل", deactivateAccount: "تعطيل",
    reactivateAccount: "إعادة التفعيل", sendNotification: "إشعار", accountsEmpty: "لا توجد حسابات تطابق البحث.",
    accountCountTemplate: "عرض {start}–{end} من {total} حساب",
    confirmDeactivateTitle: "تعطيل الحساب",
    confirmDeactivateAccount: "هل تريد تعطيل هذا الحساب؟ سيتم تسجيل خروجه ويمكن إعادة تفعيله لاحقاً.",
    accountChanged: "تم تحديث صلاحية الحساب.", notificationDialogTitle: "إرسال إشعار",
    notificationSubject: "العنوان", notificationMessage: "الرسالة", notificationCancel: "إلغاء",
    notificationSend: "إرسال الإشعار",
    notificationRecipientTemplate: "إلى: {name} ({email})",
    notificationSent: "تم إرسال الإشعار داخل الحساب.",
    notificationInAppOnly: "تم حفظ الإشعار داخل الحساب؛ فارمورا لا ترسل بريداً للعناوين المُنشأة للموظفين.",
    notificationEmailFailed: "تم حفظ الإشعار داخل الحساب لكن تعذر إرسال البريد.",
    notificationNeedEmail: "لا يوجد بريد إلكتروني لهذا الحساب.",
    notificationOwnerDisabled: "لا يمكن إرسال إشعارات إلى حساب مالك المنصة.",
    notifiedSuccessfully: "تم إرسال الإشعار إلى {name} بنجاح",
    notifOk: "حسناً", notifSentLabel: "المُرسلة", notifReadLabel: "المقروءة",
    notificationDefaultSubject: "رسالة من فريق فارمورا",
    notificationDefaultBody: "مرحباً {name}،\n\n\n\nمع خالص التحية،\nفريق فارمورا",
    ownerNotificationsEmpty: "لا توجد إشعارات للحساب حتى الآن.",
    ownerNotificationsFailed: "تعذر تحميل إشعارات الحساب.",
    ownerNotificationMarkRead: "تحديد كمقروء",
    themeToDark: "تفعيل الوضع الداكن", themeToLight: "تفعيل الوضع الفاتح"
  }
};

for (const [locale, bundle] of Object.entries(window.PHARMORA_LOCALES || {})) {
  if (!bundle.admin) throw new Error(`Missing admin translations for locale: ${locale}`);
  copy[locale] = bundle.admin;
}

const apiBaseUrl = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
const tokenKey = "habbaty_owner_api_token";
const pageSize = 20;
const state = {
  language: window.habbatyPageController.getCurrentLanguage(),
  section: "overview",
  filters: { pharmacies: "all", requests: "review" },
  pages: { pharmacies: 1, requests: 1, licenses: 1, messages: 1, accounts: 1 },
  search: "",
  accountSearch: "",
  accountRole: "all",
  detailSearch: "",
  detailFilter: "all",
  selectedId: null,
  summary: null,
  pharmacies: [],
  requests: [],
  licenses: [],
  pickerPharmacies: [],
  activities: [],
  contactMessages: [],
  accounts: [],
  ownerNotifications: [],
  notificationAccountId: null,
  notifLocal: {},
  detailActivities: [],
  detailStaff: [],
  monthlyRegistrations: [],
  currentPageData: [],
  metas: {
    pharmacies: { page: 1, limit: pageSize, total: 0, pages: 0 },
    requests: { page: 1, limit: pageSize, total: 0, pages: 0 },
    licenses: { page: 1, limit: pageSize, total: 0, pages: 0 },
    messages: { page: 1, limit: pageSize, total: 0, pages: 0 },
    accounts: { page: 1, limit: pageSize, total: 0, pages: 0 }
  }
};

const app = document.querySelector(".admin-app");
const sidebar = document.querySelector(".admin-sidebar");
const adminMain = document.querySelector(".admin-main");
const gateOverlay = document.querySelector(".gate-overlay");
const gateForm = document.querySelector(".gate-form");
const gateStatus = document.querySelector(".gate-status");
const toastElement = document.querySelector(".admin-toast");
let toastTimer;
let searchTimer;

function text(key, values = {}) {
  let value = copy[state.language][key] || copy.en[key] || key;
  for (const [name, replacement] of Object.entries(values)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }
  return value;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function setLanguage(language, updateUrl = true) {
  if (!copy[language]) throw new RangeError(`Missing admin translations for locale: ${language}`);
  state.language = language;
  if (updateUrl) {
    window.habbatyPageController.rememberLanguagePreference(language);
    window.habbatyPageController.syncLanguagePath(language);
  }
  document.documentElement.lang = window.habbatyPageController.getLanguageTag(language);
  document.documentElement.dir = window.habbatyPageController.getLanguageDirection(language);
  document.title = `${copy[language].brandName} | ${copy[language].brandSubtitle}`;
  document.querySelector('meta[name="description"]').setAttribute("content", text("overviewSubtitle"));
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    if (!element.dataset.arText) element.dataset.arText = element.textContent;
    element.textContent = copy[language][element.dataset.i18n]
      || copy.en[element.dataset.i18n]
      || element.dataset.arText;
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    if (!element.dataset.arPlaceholder) element.dataset.arPlaceholder = element.placeholder;
    element.placeholder = copy[language][element.dataset.i18nPlaceholder]
      || copy.en[element.dataset.i18nPlaceholder]
      || element.dataset.arPlaceholder;
  });
  document.querySelectorAll(".language-button").forEach((button) => {
    window.habbatyPageController.attachLanguagePicker(
      button,
      () => state.language,
      setLanguage,
      window.habbatyPageController.getLanguagePickerLabel(language)
    );
  });
  document.querySelectorAll(".admin-brand, .gate-brand").forEach((brand) => {
    brand.setAttribute("aria-label", `${text("brandName")} · ${text("backHome")}`);
  });
  document.querySelector(".admin-sidebar").setAttribute("aria-label", text("navOverview"));
  document.querySelector(".admin-nav").setAttribute("aria-label", text("navOverview"));
  document.querySelector(".metric-grid").setAttribute("aria-label", text("overviewTitle"));
  document.querySelector(".mobile-menu").setAttribute(
    "aria-label",
    window.habbatyPageController.getOpenMenuLabel(language)
  );
  document.querySelector(".notification-button").setAttribute("aria-label", text("notificationsTitle"));
  const passwordVisible = document.querySelector('[name="owner-password"]').type !== "password";
  document.querySelectorAll(".gate-password-toggle").forEach((button) => {
    button.setAttribute("aria-label", text(passwordVisible ? "gateHidePassword" : "gateShowPassword"));
    button.setAttribute("aria-pressed", String(passwordVisible));
  });
  document.querySelector("[data-logout]").setAttribute("aria-label", text("signOutLabel"));
  document.querySelectorAll(".chart-controls").forEach((group) => group.setAttribute("aria-label", text("chartPeriod")));
  document.querySelectorAll(".filter-tabs").forEach((group) => group.setAttribute("aria-label", text("pharmacyFilters")));
  document.querySelectorAll(".activity-panel .more-button").forEach((button) => button.setAttribute("aria-label", text("activityOpen")));
  document.querySelectorAll(".distribution-panel .more-button").forEach((button) => button.setAttribute("aria-label", text("seeAll")));
  document.querySelectorAll(".line-chart").forEach((chart) => chart.setAttribute("aria-label", text("growthTitle")));
  document.querySelectorAll(".owner-lock").forEach((button) => button.title = text("signOutLabel"));
  document.querySelectorAll('[data-page="prev"]').forEach((button) => button.setAttribute("aria-label", text("previousPage")));
  document.querySelectorAll('[data-page="next"]').forEach((button) => button.setAttribute("aria-label", text("nextPage")));
  updateThemeToggle();
  renderVisibleData();
  renderAccounts();
  renderOwnerNotifications();
  updateEmptyGrowthChartLabels();
}

function updateEmptyGrowthChartLabels() {
  if (state.monthlyRegistrations.length) return;
  const locale = state.language === "ar"
    ? "ar-EG"
    : window.habbatyPageController.getLanguageTag(state.language);
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const months = [0, 2, 4, 6, 8, 10, 11].map((month) =>
    monthFormatter.format(new Date(Date.UTC(2024, month, 1)))
  );
  document.querySelectorAll(".line-chart").forEach((chart) => {
    chart.querySelectorAll(".chart-y-labels span").forEach((label, index) => {
      label.textContent = [150, 100, 50, 0][index].toLocaleString(state.language);
    });
    chart.querySelectorAll(".chart-x-labels span").forEach((label, index) => {
      label.textContent = months[index] || "";
    });
  });
}

function updateThemeToggle() {
  const isDark = document.body.classList.contains("admin-dark");
  document.querySelectorAll(".theme-button").forEach((toggle) => {
    toggle.setAttribute("aria-label", text(isDark ? "themeToLight" : "themeToDark"));
    toggle.setAttribute("aria-pressed", String(isDark));
  });
}

function setTheme(isDark) {
  document.body.classList.toggle("admin-dark", isDark);
  localStorage.setItem("habbaty-theme", isDark ? "dark" : "light");
  updateThemeToggle();
}

function setGate(open) {
  gateOverlay.hidden = !open;
  sidebar.inert = open;
  adminMain.inert = open;
  if (open) {
    gateStatus.textContent = "";
    document.querySelector('[name="owner-email"]').focus();
  }
}

function setStatus(message, isError = false) {
  document.querySelector("#admin-status-text").textContent = message;
  document.querySelector("#admin-status").classList.toggle("is-error", isError);
}

function toast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastElement.classList.remove("is-visible"), 3200);
}

async function request(path, { token = sessionStorage.getItem(tokenKey), ...options } = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });
  } catch (error) {
    throw new Error(text("apiUnavailable"), { cause: error });
  }
  const raw = await response.text();
  let result = {};
  if (raw) {
    try {
      result = JSON.parse(raw);
    } catch (error) {
      throw new Error(`API returned an invalid response (${response.status}).`, { cause: error });
    }
  }
  if (!response.ok) {
    if (token && [401, 403].includes(response.status)) {
      sessionStorage.removeItem(tokenKey);
      setGate(true);
    }
    const error = new Error(result.message || text("statusError"));
    error.status = response.status;
    throw error;
  }
  return result;
}

function normalizePharmacy(record) {
  return {
    ...record,
    id: Number(record.id),
    name: record.name || "",
    owner_name: record.owner_name || "",
    owner_email: record.owner_email || "",
    city: record.city || "",
    status: record.status || "review",
    plan: record.plan || "Basic",
    employees: Number(record.employees || 0),
    orders_this_month: Number(record.orders_this_month || 0)
  };
}

function dateValue(value, options = {}) {
  if (!value) return "—";
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return escapeHtml(value);
  const dateLocale = state.language === "ar" ? "ar-EG" : window.habbatyPageController.getLanguageTag(state.language);
  return new Intl.DateTimeFormat(dateLocale, {
    year: "numeric", month: "short", day: "numeric", ...options
  }).format(parsed);
}

function dateTimeValue(value) {
  if (!value) return text("activityTimeNow");
  const normalized = String(value).replace(" ", "T");
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized) ? normalized : `${normalized}Z`;
  const date = new Date(withZone);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  const minutes = Math.round((date.getTime() - Date.now()) / 60000);
  return new Intl.RelativeTimeFormat(window.habbatyPageController.getLanguageTag(state.language), { numeric: "auto" })
    .format(minutes, "minute");
}

function statusLabel(status) {
  return text(`status${status[0].toUpperCase()}${status.slice(1)}`);
}

function pharmacyMarkup(pharmacy, options = {}) {
  const name = escapeHtml(pharmacy.name);
  const owner = escapeHtml(pharmacy.owner_name);
  const city = escapeHtml(pharmacy.city || "—");
  const plan = escapeHtml(pharmacy.plan);
  const expiry = dateValue(pharmacy.license_expires_at);
  const status = escapeHtml(pharmacy.status);
  const id = Number(pharmacy.id);
  let actions = `<button type="button" class="table-action detail-action" data-action="details" data-id="${id}">${text("actionDetails")}</button>`;
  if (options.actions !== false) {
    if (pharmacy.status === "review") {
      actions += `<button type="button" class="table-action" data-action="accept" data-id="${id}">${text("actionAccept")}</button><button type="button" class="table-action" data-action="reject" data-id="${id}">${text("actionReject")}</button>`;
    } else if (pharmacy.status === "active") {
      actions += `<button type="button" class="table-action" data-action="suspend" data-id="${id}">${text("actionPause")}</button>`;
    }
  }
  return `<tr>
    <td><div class="pharmacy-cell"><span class="table-avatar">${escapeHtml(name.trim()[0] || "?")}</span><span><strong>${name}</strong><small>${escapeHtml(text("pharmacistLabel"))}: ${owner || "—"}</small></span></div></td>
    <td>${city}</td><td><span class="plan-badge">${plan}</span></td><td>${expiry}</td>
    <td><span class="status-badge status-${status}">${escapeHtml(statusLabel(pharmacy.status))}</span></td>
    <td><div class="table-actions">${actions}</div></td>
  </tr>`;
}

function renderPharmacyRows() {
  const records = state.pharmacies;
  document.querySelector("#pharmacy-rows").innerHTML = records.length
    ? records.map((pharmacy) => pharmacyMarkup(pharmacy)).join("")
    : `<tr><td colspan="6" class="empty-row">${text("emptyResults")}</td></tr>`;
  const meta = state.metas.pharmacies;
  document.querySelector("#table-count").textContent = text("tableShowing", {
    start: records.length ? (meta.page - 1) * pageSize + 1 : 0,
    end: (meta.page - 1) * pageSize + records.length,
    total: meta.total
  });
  updatePagination("pharmacies", meta);
}

function renderRequestRows() {
  const records = state.requests;
  document.querySelector("#request-rows").innerHTML = records.length
    ? records.map((pharmacy) => pharmacyMarkup(pharmacy)).join("")
    : `<tr><td colspan="6" class="empty-row">${text("noRequests")}</td></tr>`;
  const meta = state.metas.requests;
  document.querySelector("#request-count").textContent = text("tableShowing", {
    start: records.length ? (meta.page - 1) * pageSize + 1 : 0,
    end: (meta.page - 1) * pageSize + records.length,
    total: meta.total
  });
  updatePagination("requests", meta);
}

function renderLicenseRows() {
  const records = state.licenses;
  document.querySelector("#license-rows").innerHTML = records.length
    ? records.map((pharmacy) => `<tr>
        <td><div class="pharmacy-cell"><span class="table-avatar">${escapeHtml(pharmacy.name.trim()[0] || "?")}</span><span><strong>${escapeHtml(pharmacy.name)}</strong><small>${escapeHtml(text("pharmacistLabel"))}: ${escapeHtml(pharmacy.owner_name || "—")}</small></span></div></td>
        <td>${escapeHtml(pharmacy.city || "—")}</td><td>${dateValue(pharmacy.license_expires_at)}</td>
        <td><span class="status-badge status-${escapeHtml(pharmacy.status)}">${escapeHtml(statusLabel(pharmacy.status))}</span></td>
        <td><button type="button" class="table-action detail-action" data-action="details" data-id="${Number(pharmacy.id)}">${text("actionDetails")}</button></td>
      </tr>`).join("")
    : `<tr><td colspan="5" class="empty-row">${text("emptyResults")}</td></tr>`;
  const meta = state.metas.licenses;
  document.querySelector("#license-count").textContent = text("tableShowing", {
    start: records.length ? (meta.page - 1) * pageSize + 1 : 0,
    end: (meta.page - 1) * pageSize + records.length,
    total: meta.total
  });
  updatePagination("licenses", meta);
}

function activityType(action) {
  const type = String(action || "").split(".").at(-1);
  return ({
    approved: "activityApproved",
    rejected: "activityRejected",
    suspended: "activitySuspended",
    registered: "activityRegistered",
    login: "activityLogin",
    license: "activityLicense",
    account_deleted: "activityStaffDeleted"
  })[type] || null;
}

function renderActivityList(container, entries) {
  container.innerHTML = entries.length ? entries.map((entry) => {
    const phrase = activityType(entry.action);
    const pharmacy = escapeHtml(entry.pharmacy_name || "");
    const actor = escapeHtml(entry.actor_name || "");
    const message = phrase
      ? `${text(phrase)}${pharmacy ? ` ${pharmacy}` : ""}`
      : escapeHtml(entry.action || "");
    return `<li><span class="activity-icon">${entry.action?.endsWith("approved") ? "✓" : entry.action?.endsWith("rejected") ? "×" : "↻"}</span>
      <span class="activity-copy"><strong>${message}</strong><small>${actor}</small></span>
      <time datetime="${escapeHtml(entry.created_at || "")}">${dateTimeValue(entry.created_at)}</time></li>`;
  }).join("") : `<li class="empty-row">${text("emptyResults")}</li>`;
}

function renderRequestPreview() {
  const records = state.requests.slice(0, 3);
  document.querySelector("#request-preview").innerHTML = records.length ? records.map((pharmacy) => `
    <div class="request-row"><span class="request-avatar">${escapeHtml(pharmacy.name.trim()[0] || "?")}</span>
      <div><strong>${escapeHtml(pharmacy.name)}</strong><small>${escapeHtml(pharmacy.city || "—")} · ${escapeHtml(text("pharmacistLabel"))}: ${escapeHtml(pharmacy.owner_name || "—")}</small></div>
      <div class="request-actions"><button type="button" class="mini-action accept" data-action="accept" data-id="${Number(pharmacy.id)}">${text("actionAccept")}</button>
      <button type="button" class="mini-action reject" data-action="reject" data-id="${Number(pharmacy.id)}">${text("actionReject")}</button></div></div>`).join("")
    : `<p class="empty-row">${text("noRequests")}</p>`;
}

function renderDetailList() {
  const query = state.detailSearch.trim().toLocaleLowerCase();
  const records = state.pickerPharmacies.filter((pharmacy) => {
    const matchesStatus = state.detailFilter === "all" || pharmacy.status === state.detailFilter;
    const matchesSearch = `${pharmacy.name} ${pharmacy.owner_name} ${pharmacy.city}`.toLocaleLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });
  document.querySelector("#detail-pharmacy-list").innerHTML = records.length ? records.map((pharmacy) => `
    <li><button type="button" class="${pharmacy.id === state.selectedId ? "is-selected" : ""}" data-action="select-detail" data-id="${Number(pharmacy.id)}">
      <span class="table-avatar">${escapeHtml(pharmacy.name.trim()[0] || "?")}</span><span class="picker-copy"><strong>${escapeHtml(pharmacy.name)}</strong><small>${escapeHtml(pharmacy.owner_name)} · ${escapeHtml(pharmacy.city || "—")}</small></span>
      <i class="picker-indicator ${pharmacy.status === "review" ? "review" : ""}"></i></button></li>`).join("")
    : `<li class="empty-row">${text("emptyResults")}</li>`;
}

function renderDetail(pharmacy) {
  if (!pharmacy) return;
  const name = pharmacy.name || "";
  const owner = pharmacy.owner_name || "";
  const city = pharmacy.city || "—";
  const subtitle = `${text("pharmacistLabel")}: ${owner || "—"}${city ? ` · ${city}` : ""}`;
  document.querySelector("#detail-title").textContent = name;
  document.querySelector("#detail-subtitle").textContent = subtitle;
  document.querySelector("#detail-name").textContent = name;
  document.querySelector("#detail-owner").textContent = subtitle;
  document.querySelector("#detail-avatar").textContent = name.trim()[0] || "?";
  document.querySelector("#detail-plan").textContent = pharmacy.plan || "Basic";
  const statusElement = document.querySelector("#detail-status");
  statusElement.className = `status-badge status-${pharmacy.status}`;
  statusElement.textContent = statusLabel(pharmacy.status);
  document.querySelector("#detail-orders").textContent = Number(pharmacy.orders_this_month || 0).toLocaleString(state.language);
  document.querySelector("#detail-rating").textContent = pharmacy.rating === null || pharmacy.rating === undefined
    ? "—"
    : Number(pharmacy.rating).toLocaleString(state.language, { maximumFractionDigits: 2 });
  document.querySelector("#detail-employees").textContent = Number(pharmacy.employees || 0).toLocaleString(state.language);
  document.querySelector("#detail-last-activity").textContent = state.detailActivities[0]
    ? dateTimeValue(state.detailActivities[0].created_at)
    : "—";
  document.querySelector("#smart-summary-text").textContent = pharmacy.owner_email || pharmacy.phone || "—";
  document.querySelector("#detail-license-number").textContent = pharmacy.license_number || "—";
  document.querySelector("#detail-license-expiry").textContent = dateValue(pharmacy.license_expires_at);
  document.querySelector("#detail-created").textContent = dateValue(pharmacy.created_at);
  document.querySelector("[data-suspend-selected]").hidden = pharmacy.status !== "active";
  document.querySelector("[data-detail-accept]").hidden = pharmacy.status !== "review";
  document.querySelector("[data-detail-reject]").hidden = pharmacy.status !== "review";
  renderDetailList();
  renderActivityList(document.querySelector("#detail-activity"), state.detailActivities);
  renderDetailStaff();
}

function renderDetailStaff() {
  const rows = document.querySelector("#detail-staff-rows");
  if (!rows) return;
  rows.replaceChildren();

  if (!state.detailStaff.length) {
    const row = document.createElement("tr");
    const empty = document.createElement("td");
    empty.colSpan = 6;
    empty.className = "account-empty";
    empty.textContent = text("staffEmpty");
    row.append(empty);
    rows.append(row);
    return;
  }

  const locale = window.habbatyPageController.getLanguageTag(state.language);
  const countFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const hoursFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  state.detailStaff.forEach((staff) => {
    const attendance = staff.monthly || {};
    const row = document.createElement("tr");
    const name = document.createElement("strong");
    name.className = "staff-member-name";
    name.textContent = staff.name || "—";
    const nameCell = document.createElement("td");
    nameCell.append(name);
    row.append(nameCell);

    [staff.email || "—", staff.phone || "—"].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    });

    [
      countFormat.format(Number(attendance.work_days || 0)),
      hoursFormat.format(Number(attendance.total_hours || 0)),
      hoursFormat.format(Number(attendance.average_hours_per_work_day || 0))
    ].forEach((value) => {
      const cell = document.createElement("td");
      cell.className = "staff-hours-value";
      cell.textContent = value;
      row.append(cell);
    });
    rows.append(row);
  });
}

function renderSummary() {
  if (!state.summary) return;
  const summary = state.summary;
  const numberFormat = new Intl.NumberFormat(
    window.habbatyPageController.getLanguageTag(state.language),
    { maximumFractionDigits: 0 }
  );
  const number = (value) => numberFormat.format(Number(value || 0));
  document.querySelector("#metric-total").textContent = number(summary.total);
  document.querySelector("#metric-active").textContent = number(summary.active);
  document.querySelector("#metric-pending").textContent = number(summary.pending);
  document.querySelector("#metric-expiring").textContent = number(summary.licenses_expiring_30_days);
  document.querySelector("#distribution-total").textContent = number(summary.total);
  document.querySelectorAll("[data-stat]").forEach((element) => {
    element.textContent = number(summary[element.dataset.stat]);
  });
  document.querySelectorAll('[data-count="total"]').forEach((element) => { element.textContent = number(summary.total); });
  document.querySelectorAll('[data-count="pending"]').forEach((element) => { element.textContent = number(summary.pending); });
  document.querySelectorAll('[data-count="licenses_expiring_30_days"]').forEach((element) => {
    element.textContent = number(summary.licenses_expiring_30_days);
  });
  document.querySelector("#insight-license-count").textContent = number(summary.licenses_expiring_30_days);
  document.querySelector("#insight-pending-count").textContent = number(summary.pending);
  document.querySelector("#licenses-30").textContent = number(summary.licenses_expiring_30_days);
  document.querySelector("#licenses-31-60").textContent = number(Math.max(0, summary.licenses_expiring_60_days - summary.licenses_expiring_30_days));
  document.querySelector("#licenses-current").textContent = number(Math.max(0, summary.total - summary.licenses_expiring_60_days));
  document.querySelectorAll('[data-i18n="metricShare"]').forEach((element) => {
    const percent = summary.total ? Math.round((summary.active / summary.total) * 100) : 0;
    element.textContent = text("metricShareTemplate", { percent: number(percent) });
  });
  const currentMonth = (summary.monthly_registrations || []).at(-1)?.count || 0;
  document.querySelectorAll('[data-i18n="metricGrowth"]').forEach((element) => {
    element.textContent = text("metricGrowthTemplate", { count: number(currentMonth) });
  });
  document.querySelectorAll('[data-report-total]').forEach((element) => { element.textContent = number(summary.total); });
  document.querySelectorAll('[data-report-expiring]').forEach((element) => {
    element.textContent = number(summary.licenses_expiring_30_days);
  });
  document.querySelectorAll('[data-i18n="distributionSubtitle"]').forEach((element) => {
    element.textContent = text("distributionSubtitle");
  });
  document.querySelectorAll('[data-i18n="requestsPendingDate"]').forEach((element) => {
    element.textContent = text("requestsPendingDateTemplate", { count: number(summary.pending) });
  });
  document.querySelectorAll('[data-i18n="notificationOne"]').forEach((element) => {
    element.textContent = text("notificationOneTemplate", { count: number(summary.licenses_expiring_30_days) });
  });
  document.querySelectorAll('[data-i18n="notificationTwo"]').forEach((element) => {
    element.textContent = text("notificationTwoTemplate", { count: number(summary.pending) });
  });
  document.querySelectorAll(".donut-chart").forEach((chart) => {
    chart.querySelector("strong").textContent = number(summary.total);
    const values = [summary.active, summary.pending, summary.rejected, summary.suspended].map(Number);
    const total = values.reduce((sum, value) => sum + value, 0);
    const percents = values.map((value) => total ? value / total * 100 : 0);
    let cursor = 0;
    const colors = ["#219a83", "#f2a76f", "#37c6b3", "#f3d37e"];
    const segments = percents.map((percent, index) => {
      const start = cursor;
      cursor += percent;
      return `${colors[index]} ${start}% ${cursor}%`;
    });
    chart.style.background = `conic-gradient(${segments.join(", ")})`;
  });
  state.monthlyRegistrations = summary.monthly_registrations || [];
  updateGrowthChart();
}

function updateGrowthChart() {
  const chartPanels = document.querySelectorAll('.admin-view[data-view="overview"] .chart-panel, .admin-view[data-view="reports"] .chart-panel');
  const source = state.monthlyRegistrations;
  if (!source.length) return;
  const selected = document.querySelector(".chart-range.is-active")?.dataset.range || "monthly";
  const values = selected === "quarterly"
    ? [0, 1, 2, 3].map((quarter) => source.slice(quarter * 3, quarter * 3 + 3).reduce((sum, item) => sum + Number(item.count), 0))
    : source.map((item) => Number(item.count));
  const max = Math.max(...values, 1);
  const points = values.map((value, index) => ({
    x: values.length === 1 ? 360 : index * 720 / (values.length - 1),
    y: 160 - (value / max) * 130
  }));
  const path = points.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const area = `${path} L720 180 L0 180 Z`;
  const labels = selected === "quarterly"
    ? ["Q1", "Q2", "Q3", "Q4"]
    : source.map((item) => new Intl.DateTimeFormat(state.language === "ar" ? "ar-EG" : window.habbatyPageController.getLanguageTag(state.language), { month: "short", timeZone: "UTC" })
      .format(new Date(`${item.month}-01T00:00:00Z`)));
  chartPanels.forEach((panel) => {
    const line = panel.querySelector(".chart-line");
    const fill = panel.querySelector(".chart-area");
    if (line) line.setAttribute("d", path);
    if (fill) fill.setAttribute("d", area);
    panel.querySelectorAll(".chart-y-labels span").forEach((label, index) => {
      label.textContent = Math.round(max * (3 - index) / 3).toLocaleString(state.language);
    });
    const xLabels = panel.querySelector(".chart-x-labels");
    if (xLabels) {
      const sampleCount = Math.min(7, labels.length);
      xLabels.innerHTML = Array.from({ length: sampleCount }, (_, index) => {
        const labelIndex = Math.round(index * (labels.length - 1) / Math.max(1, sampleCount - 1));
        return `<span>${escapeHtml(labels[labelIndex])}</span>`;
      }).join("");
    }
    const caption = panel.querySelector(".chart-caption");
    if (caption && panel.closest('[data-view="reports"]')) {
      caption.innerHTML = `${Number(source.at(-1)?.count || 0).toLocaleString(state.language)} <small>${text("thisMonth")}</small>`;
    }
  });
}

function renderVisibleData() {
  renderSummary();
  renderPharmacyRows();
  renderRequestRows();
  renderLicenseRows();
  renderRequestPreview();
  renderActivityList(document.querySelector("#activity-preview"), state.activities);
  renderActivityList(document.querySelector("#activity-full"), state.activities);
  renderDetailList();
  if (state.summary) {
    document.querySelectorAll('[data-i18n="pharmacyCount"]').forEach((element) => {
      element.textContent = text("pharmacyCountTemplate", { count: Number(state.summary.total || 0).toLocaleString(state.language) });
    });
  }
}

function renderContactMessages() {
  const list = document.querySelector("#contact-message-list");
  const count = document.querySelector("#contact-message-count");
  const meta = state.metas.messages;
  const start = meta.total ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = Math.min(meta.page * meta.limit, meta.total);
  const numberFormat = new Intl.NumberFormat(window.habbatyPageController.getLanguageTag(state.language));
  count.textContent = text("messagesCount", {
    start: numberFormat.format(start),
    end: numberFormat.format(end),
    total: numberFormat.format(meta.total)
  });
  list.replaceChildren();

  if (!state.contactMessages.length) {
    const empty = document.createElement("p");
    empty.className = "contact-message-empty";
    empty.textContent = text("messagesEmpty");
    list.append(empty);
    return;
  }

  state.contactMessages.forEach((message) => {
    const card = document.createElement("article");
    card.className = "contact-message-card";
    const heading = document.createElement("div");
    heading.className = "contact-message-heading";
    const subject = document.createElement("h2");
    subject.textContent = message.subject;
    const sentAt = document.createElement("time");
    sentAt.dateTime = message.created_at;
    sentAt.textContent = dateTimeValue(message.created_at);
    heading.append(subject, sentAt);

    const sender = document.createElement("p");
    sender.className = "contact-message-sender";
    sender.textContent = `${message.name} · ${message.email}`;
    const body = document.createElement("p");
    body.className = "contact-message-body";
    body.textContent = message.message;
    card.append(heading, sender, body);
    list.append(card);
  });
}

async function applyNotificationStats() {
  try {
    const result = await request("/accounts/notification-stats");
    const stats = result.data || {};
    state.accounts.forEach((account) => {
      const entry = stats[account.id];
      account.notifications_sent = entry ? Number(entry.sent) : 0;
      account.notifications_read = entry ? Number(entry.read) : 0;
    });
    return true;
  } catch (error) {
    return false;
  }
}

function notificationCounts(account) {
  const local = state.notifLocal[account.id] || {};
  const pick = (serverValue, localValue) => Number(serverValue ?? localValue ?? 0) || 0;
  return {
    sent: pick(account.notifications_sent, local.sent),
    read: pick(account.notifications_read, local.read)
  };
}

function notificationCountsMarkup(account) {
  const { sent, read } = notificationCounts(account);
  return `<span class="notif-counts"><span class="notif-pill" title="${escapeHtml(text("notifSentLabel"))}">${escapeHtml(text("notifSentLabel"))} <b>${sent}</b></span><span class="notif-pill is-read" title="${escapeHtml(text("notifReadLabel"))}">${escapeHtml(text("notifReadLabel"))} <b>${read}</b></span></span>`;
}

function showNotifiedPopup(account, note) {
  const { sent, read } = notificationCounts(account);
  const previous = document.activeElement;
  const overlay = document.createElement("div");
  overlay.className = "notified-overlay";
  overlay.innerHTML = `<div class="notified-box" role="alertdialog" aria-modal="true" aria-labelledby="notified-title">
    <div class="notified-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg></div>
    <h3 id="notified-title">${escapeHtml(text("notifiedSuccessfully", { name: account.name }))}</h3>
    <p class="notified-note">${escapeHtml(note)}</p>
    <div class="notified-stats">
      <div><b>${sent}</b><span>${escapeHtml(text("notifSentLabel"))}</span></div>
      <div class="is-read"><b>${read}</b><span>${escapeHtml(text("notifReadLabel"))}</span></div>
    </div>
    <button type="button" class="button button-primary notified-ok">${escapeHtml(text("notifOk"))}</button>
  </div>`;
  const close = () => {
    document.removeEventListener("keydown", onKey, true);
    overlay.remove();
    previous?.focus?.();
  };
  const onKey = (event) => {
    if (event.key === "Escape" || event.key === "Enter") {
      event.preventDefault();
      close();
    }
  };
  overlay.addEventListener("click", (event) => { if (event.target === overlay) close(); });
  overlay.querySelector(".notified-ok").addEventListener("click", close);
  document.addEventListener("keydown", onKey, true);
  document.body.append(overlay);
  overlay.querySelector(".notified-ok").focus();
}

function renderAccounts() {
  const rows = document.querySelector("#account-rows");
  if (!rows) return;
  const meta = state.metas.accounts;
  const start = meta.total ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = Math.min(meta.page * meta.limit, meta.total);
  const numberFormat = new Intl.NumberFormat(window.habbatyPageController.getLanguageTag(state.language));
  document.querySelector("#account-count").textContent = text("accountCountTemplate", {
    start: numberFormat.format(start),
    end: numberFormat.format(end),
    total: numberFormat.format(meta.total)
  });
  rows.replaceChildren();

  if (!state.accounts.length) {
    const row = document.createElement("tr");
    const empty = document.createElement("td");
    empty.colSpan = 6;
    empty.className = "account-empty";
    empty.textContent = text("accountsEmpty");
    row.append(empty);
    rows.append(row);
    return;
  }

  state.accounts.forEach((account) => {
    const row = document.createElement("tr");
    const roleLabels = {
      owner: "roleOwner",
      pharmacist: "rolePharmacist",
      staff: "roleStaff"
    };
    const values = [
      account.name,
      account.email || "—",
      account.phone || "—",
      text(roleLabels[account.role] || "accountRole")
    ];
    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index === 0 && account.role !== "owner") cell.insertAdjacentHTML("beforeend", notificationCountsMarkup(account));
      row.append(cell);
    });

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = `status-badge ${account.is_active ? "status-active" : "status-inactive"}`;
    status.textContent = text(account.is_active ? "accountActive" : "accountInactive");
    statusCell.append(status);
    row.append(statusCell);

    const actionCell = document.createElement("td");
    const actions = document.createElement("div");
    actions.className = "account-actions";
    const notify = document.createElement("button");
    notify.type = "button";
    notify.className = "mini-action";
    notify.dataset.action = "account-notify";
    notify.dataset.id = String(account.id);
    notify.textContent = text("sendNotification");
    const isOwnerAccount = account.role === "owner";
    notify.disabled = !account.email || isOwnerAccount;
    if (isOwnerAccount) notify.title = text("notificationOwnerDisabled");
    else if (!account.email) notify.title = text("notificationNeedEmail");

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = account.is_active ? "mini-action account-deactivate" : "mini-action accept";
    toggle.dataset.action = "account-toggle";
    toggle.dataset.id = String(account.id);
    toggle.textContent = text(account.is_active ? "deactivateAccount" : "reactivateAccount");
    toggle.disabled = Boolean(account.is_last_owner && account.is_active);
    if (toggle.disabled) toggle.title = text("confirmDeactivateAccount");

    actions.append(notify, toggle);
    actionCell.append(actions);
    row.append(actionCell);
    rows.append(row);
  });
}

function updatePagination(section, meta) {
  const view = document.querySelector(`.admin-view[data-view="${section}"]`);
  if (!view) return;
  const current = Number(meta.page || 1);
  const totalPages = Number(meta.pages || 0);
  const label = view.querySelector(`#${section === "pharmacies" ? "page-label" : `${section.slice(0, -1)}-page-label`}`);
  const previous = view.querySelector('[data-page="prev"]');
  const next = view.querySelector('[data-page="next"]');
  if (!label || !previous || !next) return;
  label.textContent = `${current} / ${Math.max(totalPages, 1)}`;
  previous.disabled = current <= 1;
  next.disabled = current >= totalPages;
  previous.setAttribute("aria-label", text("previousPage"));
  next.setAttribute("aria-label", text("nextPage"));
}

async function loadSummary() {
  const result = await request("/dashboard/summary");
  state.summary = result.data;
  renderSummary();
}

async function loadActivities(pharmacyId) {
  const query = pharmacyId ? `?pharmacy_id=${encodeURIComponent(pharmacyId)}` : "";
  const result = await request(`/activities${query}`);
  return result.data || [];
}

async function loadPharmacyPage(section) {
  const params = new URLSearchParams({ page: String(state.pages[section] || 1), limit: String(pageSize) });
  if (section === "pharmacies") {
    const filter = state.filters.pharmacies;
    if (filter !== "all") params.set("status", filter);
    if (state.search.trim()) params.set("search", state.search.trim());
  } else if (section === "requests") {
    const filter = state.filters.requests;
    if (filter !== "all") params.set("status", filter);
  } else if (section === "licenses") {
    params.set("license_within_days", "60");
  }
  const result = await request(`/pharmacies?${params}`);
  const records = (result.data || []).map(normalizePharmacy);
  state.metas[section] = result.meta || { page: 1, limit: pageSize, total: records.length, pages: 1 };
  if (section === "pharmacies") state.pharmacies = records;
  if (section === "requests") state.requests = records;
  if (section === "licenses") state.licenses = records;
  renderVisibleData();
}

async function loadContactMessages() {
  const result = await request(`/contact-messages?page=${state.pages.messages}`);
  state.contactMessages = result.data || [];
  state.metas.messages = result.meta || { page: 1, limit: pageSize, total: 0, pages: 0 };
  renderContactMessages();
  updatePagination("messages", state.metas.messages);
}

async function loadAccounts() {
  const params = new URLSearchParams({
    page: String(state.pages.accounts),
    limit: String(pageSize)
  });
  if (state.accountSearch.trim()) params.set("search", state.accountSearch.trim());
  if (state.accountRole !== "all") params.set("role", state.accountRole);
  const result = await request(`/accounts?${params}`);
  state.accounts = result.data || [];
  await applyNotificationStats();
  state.metas.accounts = result.meta || { page: 1, limit: pageSize, total: state.accounts.length, pages: 1 };
  renderAccounts();
  updatePagination("accounts", state.metas.accounts);
}

function renderOwnerNotifications(errorMessage = "") {
  const list = document.querySelector("#owner-notification-list");
  if (!list) return;
  list.replaceChildren();

  if (errorMessage) {
    const error = document.createElement("li");
    error.className = "owner-notification-empty";
    error.textContent = errorMessage;
    list.append(error);
    return;
  }
  if (!state.ownerNotifications.length) {
    const empty = document.createElement("li");
    empty.className = "owner-notification-empty";
    empty.textContent = text("ownerNotificationsEmpty");
    list.append(empty);
    return;
  }

  state.ownerNotifications.forEach((notification) => {
    const item = document.createElement("li");
    item.className = `owner-notification${notification.read_at ? "" : " is-unread"}`;
    const title = document.createElement("strong");
    title.textContent = notification.title;
    const body = document.createElement("p");
    body.textContent = notification.body;
    item.append(title, body);
    if (!notification.read_at) {
      const markRead = document.createElement("button");
      markRead.type = "button";
      markRead.dataset.ownerNotificationRead = String(notification.id);
      markRead.textContent = text("ownerNotificationMarkRead");
      item.append(markRead);
    }
    list.append(item);
  });
}

async function loadOwnerNotifications() {
  try {
    const result = await request("/notifications");
    state.ownerNotifications = result.data || [];
    renderOwnerNotifications();
  } catch (error) {
    console.error("Could not load owner account notifications.", error);
    state.ownerNotifications = [];
    renderOwnerNotifications(error.message || text("ownerNotificationsFailed"));
  }
}

async function markOwnerNotificationRead(notificationId) {
  try {
    await request(`/notifications/${encodeURIComponent(notificationId)}/read`, { method: "PATCH" });
    await loadOwnerNotifications();
  } catch (error) {
    console.error("Could not mark owner notification as read.", error);
    toast(error.message || text("statusError"));
  }
}

async function loadPicker() {
  const result = await request("/pharmacies?page=1&limit=100");
  state.pickerPharmacies = (result.data || []).map(normalizePharmacy);
  renderDetailList();
}

async function loadDetail(id) {
  const result = await request(`/pharmacies/${encodeURIComponent(id)}`);
  const pharmacy = normalizePharmacy(result.data);
  state.selectedId = pharmacy.id;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const [activities, staffResult, attendanceResult] = await Promise.all([
    loadActivities(pharmacy.id),
    request(`/pharmacies/${encodeURIComponent(pharmacy.id)}/staff`),
    request(`/pharmacies/${encodeURIComponent(pharmacy.id)}/attendance?timezone=${encodeURIComponent(timezone)}`)
  ]);
  state.detailActivities = activities;
  const attendanceByStaff = new Map(
    (attendanceResult.data?.month?.staff || []).map((staff) => [Number(staff.user_id), staff])
  );
  state.detailStaff = (staffResult.data || []).map((staff) => ({
    ...staff,
    monthly: attendanceByStaff.get(Number(staff.id)) || {}
  }));
  renderDetail(pharmacy);
}

async function loadSection(section) {
  setStatus(text("loading"));
  try {
    if (section === "overview" || section === "reports") {
      await Promise.all([loadSummary(), loadPharmacyPage("requests")]);
      state.activities = await loadActivities();
      renderVisibleData();
    } else if (section === "pharmacies" || section === "requests" || section === "licenses") {
      await Promise.all([loadSummary(), loadPharmacyPage(section)]);
    } else if (section === "activity") {
      state.activities = await loadActivities();
      await loadSummary();
      renderVisibleData();
    } else if (section === "messages") {
      await loadContactMessages();
    } else if (section === "accounts") {
      await loadAccounts();
    } else if (section === "detail") {
      const selected = state.selectedId;
      if (!selected) {
        setStatus(text("statusError"), true);
        return;
      }
      await Promise.all([loadSummary(), loadPicker(), loadDetail(selected)]);
      renderVisibleData();
    }
    setStatus(text("demoBanner"));
  } catch (error) {
    console.error("Pharmora owner console data request failed.", error);
    setStatus(error.message || text("statusError"), true);
    toast(error.message || text("statusError"));
  }
}

function showSection(section, { load = true } = {}) {
  if (!document.querySelector(`.admin-view[data-view="${section}"]`)) return;
  if (section === "requests" && state.section !== "requests") state.filters.requests = "review";
  state.section = section;
  document.querySelectorAll(".admin-view").forEach((view) => {
    view.hidden = view.dataset.view !== section;
  });
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.dataset.section === section || (section === "detail" && item.dataset.section === "pharmacies");
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  app.classList.remove("sidebar-open");
  document.querySelector(".mobile-menu").setAttribute("aria-expanded", "false");
  if (load) void loadSection(section);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openAccountNotification(accountId) {
  const account = state.accounts.find((item) => Number(item.id) === accountId);
  if (account && account.role === "owner") {
    toast(text("notificationOwnerDisabled"));
    return;
  }
  if (!account || !account.email) {
    toast(text("notificationNeedEmail"));
    return;
  }

  state.notificationAccountId = accountId;
  document.querySelector("#notification-recipient").textContent = text("notificationRecipientTemplate", {
    name: account.name,
    email: account.email
  });
  document.querySelector("#notification-dialog-status").textContent = "";
  const notificationForm = document.querySelector("#account-notification-form");
  notificationForm.reset();
  notificationForm.elements.title.value = text("notificationDefaultSubject");
  const defaultBody = text("notificationDefaultBody", { name: account.name });
  notificationForm.elements.body.value = defaultBody;
  document.querySelector("#account-notification-dialog").showModal();
  const blankLine = defaultBody.indexOf("\n\n") + 2;
  notificationForm.elements.body.focus();
  notificationForm.elements.body.setSelectionRange(blankLine, blankLine);
}

async function updateAccountStatus(accountId, isActive) {
  if (!isActive) {
    const confirmed = await window.habbatyPageController.confirm({
      title: text("confirmDeactivateTitle"),
      message: text("confirmDeactivateAccount"),
      confirmLabel: text("deactivateAccount"),
      cancelLabel: text("notificationCancel"),
      destructive: true
    });
    if (!confirmed) return;
  }
  try {
    await request(`/accounts/${accountId}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: isActive })
    });
    await loadAccounts();
    toast(text("accountChanged"));
    setStatus(text("demoBanner"));
  } catch (error) {
    console.error("Could not update account access.", error);
    toast(error.message || text("statusError"));
    setStatus(error.message || text("statusError"), true);
  }
}

async function sendAccountNotification(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  const status = document.querySelector("#notification-dialog-status");
  if (!state.notificationAccountId || !form.reportValidity()) return;

  submit.disabled = true;
  status.textContent = "";
  try {
    const result = await request(`/accounts/${state.notificationAccountId}/notifications`, {
      method: "POST",
      body: JSON.stringify({
        title: form.elements.title.value.trim(),
        body: form.elements.body.value.trim()
      })
    });
    const notifiedAccount = state.accounts.find((item) => Number(item.id) === Number(state.notificationAccountId));
    document.querySelector("#account-notification-dialog").close();
    form.reset();
    state.notificationAccountId = null;
    const note = text("notificationSent");
    if (notifiedAccount) {
      const before = notificationCounts(notifiedAccount);
      if (!(await applyNotificationStats())) {
        notifiedAccount.notifications_sent = before.sent + 1;
        notifiedAccount.notifications_read = before.read;
      }
      renderAccounts();
      showNotifiedPopup(notifiedAccount, note);
    } else {
      toast(note);
    }
    setStatus(text("demoBanner"));
  } catch (error) {
    console.error("Could not send account notification.", error);
    status.textContent = error.message || text("statusError");
  } finally {
    submit.disabled = false;
  }
}

async function updatePharmacy(id, action) {
  try {
    await request(`/pharmacies/${encodeURIComponent(id)}/review`, {
      method: "PATCH",
      body: JSON.stringify({ action })
    });
    await loadSummary();
    state.activities = await loadActivities();
    if (state.section === "detail") {
      await Promise.all([loadPicker(), loadDetail(id)]);
    }
    if (["pharmacies", "requests", "licenses"].includes(state.section)) {
      await loadPharmacyPage(state.section);
    } else if (state.section === "overview" || state.section === "reports") {
      await loadPharmacyPage("requests");
    }
    if (state.section === "detail") renderDetailList();
    renderVisibleData();
    toast(text("actionSaved"));
    setStatus(text("demoBanner"));
  } catch (error) {
    console.error("Pharmora pharmacy review action failed.", error);
    toast(error.message || text("actionFailed"));
    setStatus(error.message || text("actionFailed"), true);
  }
}

function exportCsv() {
  const rows = state.section === "requests" ? state.requests
    : state.section === "licenses" ? state.licenses : state.pharmacies;
  const columns = [
    text("navPharmacies"), text("ownerName"), text("gateEmail"), text("tableCity"),
    text("tablePlan"), text("tableLicense"), text("tableStatus")
  ];
  const data = rows.map((pharmacy) => [
    pharmacy.name, pharmacy.owner_name, pharmacy.owner_email, pharmacy.city,
    pharmacy.plan, pharmacy.license_expires_at || "", statusLabel(pharmacy.status)
  ]);
  const csv = `\uFEFF${[columns, ...data].map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `habbaty-${state.section}-page-${state.pages[state.section] || 1}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(text("exportDone"));
}

async function login(email, password) {
  const result = await request("/auth/platform-login", {
    token: null,
    method: "POST",
    body: JSON.stringify({ identifier: email, password })
  });
  const user = result.data?.user;
  const token = result.data?.token;
  if (!user || !token) throw new Error(text("statusError"));
  if (user.role !== "owner") {
    try {
      await request("/auth/logout", { token, method: "POST" });
    } catch (error) {
      console.error("Could not revoke a non-owner login token.", error);
    }
    throw new Error(text("ownerRequired"));
  }
  sessionStorage.setItem(tokenKey, token);
  document.querySelector("#owner-name").textContent = user.name;
  document.querySelector("#owner-role").textContent = text("ownerRole");
  setGate(false);
  void loadOwnerNotifications();
  showSection("overview");
}

async function verifySession() {
  const token = sessionStorage.getItem(tokenKey);
  if (!token) {
    setGate(true);
    setStatus(text("loginRequired"));
    return;
  }
  try {
    const result = await request("/me", { token });
    if (result.data?.user?.role !== "owner") {
      if (error.status === 401) sessionStorage.removeItem(tokenKey);
      throw new Error(text("ownerRequired"));
    }
    document.querySelector("#owner-name").textContent = result.data.user.name;
    document.querySelector("#owner-role").textContent = text("ownerRole");
    setGate(false);
    void loadOwnerNotifications();
    showSection("overview");
  } catch (error) {
    sessionStorage.removeItem(tokenKey);
    console.error("Pharmora owner session verification failed.", error);
    setGate(true);
    gateStatus.textContent = error.status === 401 ? text("loginRequired") : error.message;
  }
}

async function logout() {
  const token = sessionStorage.getItem(tokenKey);
  sessionStorage.removeItem(tokenKey);
  if (token) {
    try {
      await request("/auth/logout", { token, method: "POST" });
    } catch (error) {
      console.error("Pharmora owner sign-out request failed.", error);
    }
  }
  setGate(true);
  toast(text("signOut"));
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const notificationButton = target.closest("[data-owner-notification-read]");
  if (notificationButton) {
    void markOwnerNotificationRead(notificationButton.dataset.ownerNotificationRead);
    return;
  }
  const sectionButton = target.closest("[data-section]");
  if (sectionButton) {
    showSection(sectionButton.dataset.section);
    return;
  }
  const actionButton = target.closest("[data-action]");
  if (actionButton) {
    const { action, id } = actionButton.dataset;
    if (action === "details" || action === "select-detail") {
      state.selectedId = Number(id);
      showSection("detail");
    } else if (action === "account-notify") {
      openAccountNotification(Number(id));
    } else if (action === "account-toggle") {
      const account = state.accounts.find((item) => Number(item.id) === Number(id));
      if (account) void updateAccountStatus(Number(id), !account.is_active);
    } else {
      void updatePharmacy(Number(id), action);
    }
    return;
  }
  if (target.closest("[data-detail-accept]")) {
    void updatePharmacy(state.selectedId, "accept");
    return;
  }
  if (target.closest("[data-detail-reject]")) {
    void updatePharmacy(state.selectedId, "reject");
    return;
  }
  if (target.closest("[data-suspend-selected]")) {
    void updatePharmacy(state.selectedId, "suspend");
    return;
  }
  const pageButton = target.closest("[data-page]");
  if (pageButton && !pageButton.disabled) {
    const view = pageButton.closest(".admin-view")?.dataset.view;
    if (view === "messages") {
      state.pages.messages = Math.max(1, state.pages.messages + (pageButton.dataset.page === "next" ? 1 : -1));
      void loadSection("messages");
    } else if (view === "accounts") {
      state.pages.accounts = Math.max(1, state.pages.accounts + (pageButton.dataset.page === "next" ? 1 : -1));
      void loadAccounts();
    } else if (["pharmacies", "requests", "licenses"].includes(view)) {
      state.pages[view] = Math.max(1, (state.pages[view] || 1) + (pageButton.dataset.page === "next" ? 1 : -1));
      void loadPharmacyPage(view);
    }
    return;
  }
  const filterButton = target.closest("[data-filter]");
  if (filterButton) {
    const view = filterButton.closest(".admin-view")?.dataset.view;
    if (view === "pharmacies" || view === "requests") {
      state.filters[view] = filterButton.dataset.filter;
      state.pages[view] = 1;
      filterButton.closest(".filter-tabs").querySelectorAll("[data-filter]").forEach((button) => {
        button.classList.toggle("is-active", button === filterButton);
      });
      void loadPharmacyPage(view);
    }
    return;
  }
  const detailFilter = target.closest("[data-detail-filter]");
  if (detailFilter) {
    state.detailFilter = detailFilter.dataset.detailFilter;
    document.querySelectorAll("[data-detail-filter]").forEach((button) => {
      button.classList.toggle("is-active", button === detailFilter);
    });
    renderDetailList();
    return;
  }
  const insight = target.closest("[data-insight]");
  if (insight) {
    showSection(insight.dataset.insight === "licenses" ? "licenses"
      : insight.dataset.insight === "requests" ? "requests" : "activity");
    return;
  }
  const range = target.closest("[data-range]");
  if (range) {
    document.querySelectorAll(".chart-range").forEach((button) => button.classList.toggle("is-active", button === range));
    updateGrowthChart();
    return;
  }
  if (target.closest("[data-export]")) exportCsv();
  if (target.closest("[data-refresh]")) void loadSection(state.section);
  if (target.closest("[data-close-notification]")) {
    document.querySelector("#account-notification-dialog").close();
    state.notificationAccountId = null;
  }
  if (target.closest(".theme-button")) setTheme(!document.body.classList.contains("admin-dark"));
  if (target.closest("[data-logout]")) void logout();
  if (target.closest(".notification-button")) {
    const popover = document.querySelector(".notification-popover");
    popover.hidden = !popover.hidden;
    document.querySelector(".notification-button").setAttribute("aria-expanded", String(!popover.hidden));
    if (!popover.hidden) void loadOwnerNotifications();
  }
  if (target.closest(".mobile-menu")) {
    app.classList.toggle("sidebar-open");
    document.querySelector(".mobile-menu").setAttribute("aria-expanded", String(app.classList.contains("sidebar-open")));
  } else if (app.classList.contains("sidebar-open") && !target.closest(".admin-sidebar")) {
    app.classList.remove("sidebar-open");
  }
});

document.querySelector(".gate-password-toggle").addEventListener("click", () => {
  const input = document.querySelector('[name="owner-password"]');
  input.type = input.type === "password" ? "text" : "password";
  const toggle = document.querySelector(".gate-password-toggle");
  toggle.setAttribute("aria-label", text(input.type === "password" ? "gateShowPassword" : "gateHidePassword"));
  toggle.setAttribute("aria-pressed", String(input.type !== "password"));
});

document.querySelector("#account-notification-form").addEventListener("submit", sendAccountNotification);

window.habbatyPageController.onPopState((urlLanguage) => {
  if (urlLanguage !== state.language) setLanguage(urlLanguage, false);
});

gateForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!gateForm.reportValidity()) return;
  const submit = gateForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  gateStatus.textContent = "";
  try {
    await login(gateForm.elements["owner-email"].value.trim(), gateForm.elements["owner-password"].value);
    gateForm.reset();
  } catch (error) {
    console.error("Pharmora owner sign-in failed.", error);
    gateStatus.textContent = error.status === 401 ? text("loginInvalid") : (error.message || text("statusError"));
  } finally {
    submit.disabled = false;
  }
});

for (const searchId of ["pharmacy-search", "global-search"]) {
  document.querySelector(`#${searchId}`).addEventListener("input", (event) => {
    state.search = event.target.value;
    document.querySelector("#pharmacy-search").value = state.search;
    document.querySelector("#global-search").value = state.search;
    state.pages.pharmacies = 1;
    if (searchId === "global-search" && state.section !== "pharmacies") showSection("pharmacies", { load: false });
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => void loadPharmacyPage("pharmacies"), 250);
  });
}

document.querySelector("#account-search").addEventListener("input", (event) => {
  state.accountSearch = event.target.value;
  state.pages.accounts = 1;
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => void loadAccounts(), 250);
});

document.querySelector("#account-role-filter").addEventListener("change", (event) => {
  state.accountRole = event.target.value;
  state.pages.accounts = 1;
  void loadAccounts();
});

document.querySelector("#detail-search").addEventListener("input", (event) => {
  state.detailSearch = event.target.value;
  renderDetailList();
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search").focus();
  }
  if (event.key === "Escape") {
    document.querySelector(".notification-popover").hidden = true;
    app.classList.remove("sidebar-open");
  }
});

document.querySelectorAll("[data-i18n]").forEach((element) => {
  element.dataset.arText = element.textContent;
});
document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
  if (!element.dataset.arPlaceholder) element.dataset.arPlaceholder = element.placeholder;
});
setLanguage(state.language, false);
const savedTheme = localStorage.getItem("habbaty-theme");
setTheme(savedTheme ? savedTheme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
void verifySession();
