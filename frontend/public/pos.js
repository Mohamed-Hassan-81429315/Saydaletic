(() => {
  const API = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
  const supportedLocales = ["en", "ar", "fr", "es", "de", "it", "pt", "ru", "zh", "ja", "ko", "hi", "tr", "nl", "ur", "id", "fa", "el", "pl", "vi", "th"];
  const pathLocale = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/)?.[1];
  const locale = supportedLocales.includes(pathLocale) ? pathLocale : "en";
  const isArabic = locale === "ar";
  const restorePageRequested = new URLSearchParams(window.location.search).get("view") === "restore";
  const applyTheme = (theme) => {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = isDark ? "#071d47" : "#f5fbf9";
  };
  applyTheme(localStorage.getItem("habbaty-theme") || (
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  ));
  window.addEventListener("storage", (event) => {
    if (event.key === "habbaty-theme") {
      applyTheme(event.newValue || (
        window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
      ));
      updateThemeLabel();
    }
  });
  const messages = {
    en: {
      title: "Point of sale | Pharmacy", description: "Private pharmacy point-of-sale workspace. Sign in to process sales.",
      brandTagline: "Pharmacy operations", back: "Back to dashboard", eyebrow: "PHARMACY WORKSPACE",
      navigation: "Pharmacy navigation", navMain: "Main", navOverview: "Overview",
      mainNavigation: "Main navigation",
      navAttendance: "Attendance", navOperations: "Operations", navInventory: "Inventory",
      navPos: "Point of sale", navRestoreInvoice: "Restore invoice", navActivity: "Activity",
      navNotifications: "Notifications", navActivityLog: "Activity log", navAccount: "Account",
      navProfile: "Profile", openMenu: "Open navigation", closeMenu: "Close navigation",
      themeDark: "Dark mode", themeLight: "Light mode", signOut: "Sign out",
      roleOwner: "Pharmacy owner", rolePharmacist: "Pharmacist", roleStaff: "Staff member",
      roleUser: "Account",
      pageTitle: "Point of sale", pageSubtitle: "Scan products, review the cart, and complete the sale.",
      staffKicker: "YOUR TEAM", staffTitle: "Staff", staffLoading: "Loading staff…",
      staffEmpty: "No staff members are assigned to this pharmacy yet.",
      staffLoadFailed: "The staff list could not be loaded.",
      pharmacyLabel: "Pharmacy location", loading: "Loading pharmacies…", currentSale: "CURRENT SALE",
      cartTitle: "Cart", clearCart: "Clear cart", scanLabel: "Barcode or product code",
      scanPlaceholder: "Scan or enter a barcode", camera: "Use camera", stopCamera: "Stop camera",
      cameraSelect: "Select camera", cameraOption: "Camera {number}",
      scanHint: "Center the barcode in frame. The camera closes after it reads a code.",
      cameraLabel: "Camera barcode preview",
      cameraPermission: "Allow camera access in your browser, then try again.",
      cameraNotFound: "No camera was found on this device.", cameraBusy: "The camera is busy in another app.",
      cameraError: "The camera could not start. Check browser permissions and try again.",
      pharmacyAccess: "You do not have permission to sell from this pharmacy. Select another pharmacy or contact your manager.",
      emptyTitle: "Your cart is ready", emptySubtitle: "Scan a product to start a new sale.",
      cartCaption: "Products in the current sale", product: "Product", unitPrice: "Unit price",
      quantity: "Quantity", lineTotal: "Line total", actions: "Actions", stockLeft: "Available in store: {count}",
      remove: "Remove {name}", orderSummary: "ORDER SUMMARY", checkoutTitle: "Checkout", secure: "Secure",
      subtotal: "Subtotal", discount: "Discount", discountAmount: "Discount amount", totalDue: "Total due",
      paymentMethod: "Payment method", cash: "Cash", card: "Card", amountReceived: "Amount received",
      enterAmount: "Enter the amount received.", amountCovered: "Amount received covers the total.", change: "Change", prescriptionChecked: "Prescription reviewed and verified",
      completeSale: "Complete sale", checkoutNote: "Check the items and payment details before completing this transaction.",
      activity: "ACTIVITY", salesHistory: "Sales & invoices", loadSales: "View invoices", hideSales: "Hide invoices",
      invoiceTotal: "Total for filtered invoices", sale: "Invoice", payment: "Payment", date: "Date", action: "Action",
      order: "No.", viewInvoice: "View invoice", refund: "Restore", refunded: "Restored", noSales: "No invoices have been recorded.",
      noRestoredInvoices: "No restored invoices match these filters.", cashier: "Cashier", restoredBy: "Restored by",
      salesView: "Sales", restoredView: "Restored invoices", invoiceSearch: "Search invoice number",
      period: "Period", today: "Today", last7Days: "Last 7 days", last30Days: "Last 30 days", allTime: "All time",
      paymentFilter: "Payment", allPayments: "All methods", refresh: "Refresh", previousPage: "Previous", nextPage: "Next",
      pageOf: "Page {page} of {pages}", staffTodayOnly: "Staff can view today’s invoices from all staff.",
      pharmacySafe: "Pharmacy safe", todaySales: "Today’s sales", previousSales: "Previous sales (before today)",
      salesOverview: "LIVE SALES SUMMARY", allTimeSales: "Total sales", safeUpdating: "Updating…", safeUpdated: "Updated {time}",
      doneByStaff: "Processed by {name} under pharmacist supervision", pharmacistProcessed: "Pharmacist: {name}",
      unknownCashier: "Staff member", unknownRestorer: "Staff member",
      footerNote: "For authorized pharmacy staff only.", authRequired: "Your session has expired. Please sign in again.",
      noPharmacies: "No pharmacy locations are available for this account.",
      itemAddedAnnouncement: "Added {name}, item {order}, quantity {quantity}.",
      expired: "{name} is expired.", stockLimit: "Only {count} of {name} are in stock.",
      invalidDiscount: "Discount must be between 0 and 100%.", amountTooLow: "Received amount is less than the total due.",
      selectPharmacy: "Select a pharmacy location first.", cartCleared: "Cart cleared.",
      saleComplete: "Sale completed successfully.", lowStock: "Low stock: {items}",
      restoreEyebrow: "INVOICE CONTROL", restoreTitle: "Restore this invoice?",
      restoreIntro: "Review the invoice details and inventory impact before continuing.",
      restoreInvoice: "Invoice number", restoreTotal: "Invoice total",
      restoreImpactTitle: "Inventory and audit",
      restoreImpact: "The invoice will be marked as restored, all recorded items returned to available stock, and this action logged under your account.",
      restorePaymentNote: "This action does not issue a payment refund.",
      restoreCancel: "Keep invoice", restoreConfirm: "Confirm restore",
      restoreDialogUnavailable: "This browser cannot open the secure restore confirmation.",
      restorePageTitle: "Restore invoice",
      restorePageSubtitle: "Scan the invoice barcode or enter its ID to restore its items to stock.",
      restorePageBack: "Back to POS",
      restoreInputLabel: "Invoice barcode or ID",
      restoreInputPlaceholder: "Scan INV-1042 or enter 1042",
      restoreInputHint: "Scan with a barcode reader or enter an invoice ID, then confirm the restore.",
      restoreStockNote: "All items on the invoice will be returned to available stock. This does not issue a payment refund.",
      restoreSubmit: "Continue to restore",
      restoreInvalidId: "Enter an invoice ID or scan a valid invoice barcode such as INV-1042.",
      restorePermissionDenied: "You do not have permission to restore invoices.",
      restoreProcessing: "Waiting for your confirmation…",
      restoreCanceled: "Invoice restoration canceled.",
      invoiceBarcodeLabel: "Scan this barcode to restore the invoice",
      invoiceBarcodeAria: "Restore invoice barcode {id}",
      invoiceBarcodeUnavailable: "The restore barcode could not be generated. Please try viewing the invoice again.",
      saleReceipt: "Invoice", receiptNumber: "Invoice #{id}", quantityShort: "Qty",
      paid: "Paid", print: "Print invoice", cashOption: "Cash", cardOption: "Card",
      printShortcutHint: "or press Ctrl+P (⌘P on Mac)",
      printInvoiceUnavailable: "Complete a sale before printing an invoice.",
      emptySearch: "No products in this sale.", refundDone: "Invoice restored successfully.",
      saleDate: "Date", cameraUnsupported: "Camera scanning is not available in this browser.",
      pharmacyGeneric: "Pharmacy", pharmacyPhone: "Phone", pharmacyAddress: "Address",
      pharmacyLicense: "License", pharmacyLogoUnavailable: "The pharmacy logo could not be loaded.",
    },
    ar: {
      title: "نقطة البيع | الصيدلية", description: "نظام نقطة بيع خاص بالصيدلية. سجّل الدخول لمعالجة المبيعات.",
      brandTagline: "إدارة الصيدلية", back: "العودة إلى لوحة التحكم", eyebrow: "مساحة عمل الصيدلية",
      navigation: "التنقل في الصيدلية", navMain: "الرئيسية", navOverview: "نظرة عامة",
      mainNavigation: "القائمة الرئيسية",
      navAttendance: "الحضور", navOperations: "العمليات", navInventory: "المخزون",
      navPos: "نقطة البيع", navRestoreInvoice: "استرجاع فاتورة", navActivity: "النشاط",
      navNotifications: "الإشعارات", navActivityLog: "سجل النشاط", navAccount: "الحساب",
      navProfile: "الملف الشخصي", openMenu: "فتح قائمة التنقل", closeMenu: "إغلاق قائمة التنقل",
      themeDark: "الوضع الداكن", themeLight: "الوضع الفاتح", signOut: "تسجيل الخروج",
      roleOwner: "مالك الصيدلية", rolePharmacist: "صيدلي", roleStaff: "موظف",
      roleUser: "الحساب",
      pageTitle: "نقطة البيع", pageSubtitle: "امسح المنتجات، راجع السلة، ثم أكمل عملية البيع.",
      staffKicker: "فريق الصيدلية", staffTitle: "الموظفون", staffLoading: "جارٍ تحميل الموظفين…",
      staffEmpty: "لا يوجد موظفون تابعون لهذه الصيدلية حتى الآن.",
      staffLoadFailed: "تعذّر تحميل قائمة الموظفين.",
      pharmacyLabel: "موقع الصيدلية", loading: "جارٍ تحميل الصيدليات…", currentSale: "عملية البيع الحالية",
      cartTitle: "السلة", clearCart: "إفراغ السلة", scanLabel: "الباركود أو رمز المنتج",
      scanPlaceholder: "امسح الباركود أو أدخله", camera: "استخدام الكاميرا", stopCamera: "إيقاف الكاميرا",
      cameraSelect: "اختر الكاميرا", cameraOption: "كاميرا {number}",
      scanHint: "ضع الباركود في منتصف الإطار. ستُغلق الكاميرا بعد قراءة الرمز.",
      cameraLabel: "معاينة كاميرا الباركود",
      cameraPermission: "اسمح باستخدام الكاميرا من إعدادات المتصفح ثم أعد المحاولة.",
      cameraNotFound: "لم يتم العثور على كاميرا في هذا الجهاز.", cameraBusy: "الكاميرا قيد الاستخدام في تطبيق آخر.",
      cameraError: "تعذّر تشغيل الكاميرا. تحقق من الأذونات ثم أعد المحاولة.",
      pharmacyAccess: "ليس لديك إذن البيع من هذه الصيدلية. اختر صيدلية أخرى أو تواصل مع المدير.",
      emptyTitle: "السلة جاهزة", emptySubtitle: "امسح منتجًا لبدء عملية بيع جديدة.",
      cartCaption: "المنتجات في عملية البيع الحالية", product: "المنتج", unitPrice: "سعر الوحدة",
      quantity: "الكمية", lineTotal: "الإجمالي", actions: "الإجراءات", stockLeft: "المتاح في المخزن: {count}",
      remove: "إزالة {name}", orderSummary: "ملخص الطلب", checkoutTitle: "إتمام البيع", secure: "آمن",
      subtotal: "المجموع الفرعي", discount: "الخصم", discountAmount: "قيمة الخصم", totalDue: "الإجمالي المستحق",
      paymentMethod: "طريقة الدفع", cash: "نقدًا", card: "بطاقة", amountReceived: "المبلغ المستلم",
      enterAmount: "أدخل المبلغ المستلم.", amountCovered: "المبلغ المستلم يغطي الإجمالي.", change: "الباقي", prescriptionChecked: "تمت مراجعة الروشتة والتحقق منها",
      completeSale: "إتمام البيع", checkoutNote: "راجع المنتجات وتفاصيل الدفع قبل إتمام العملية.",
      activity: "النشاط", salesHistory: "المبيعات والفواتير", loadSales: "عرض الفواتير", hideSales: "إخفاء الفواتير",
      invoiceTotal: "إجمالي الفواتير المحددة", sale: "الفاتورة", payment: "الدفع", date: "التاريخ", action: "الإجراء",
      order: "الترتيب", viewInvoice: "عرض الفاتورة", refund: "استرجاع", refunded: "مسترجع", noSales: "لا توجد فواتير مسجلة.",
      noRestoredInvoices: "لا توجد فواتير مسترجعة تطابق عوامل التصفية.", cashier: "الموظف", restoredBy: "استرجعها",
      salesView: "المبيعات", restoredView: "الفواتير المسترجعة", invoiceSearch: "ابحث برقم الفاتورة",
      period: "الفترة", today: "اليوم", last7Days: "آخر 7 أيام", last30Days: "آخر 30 يومًا", allTime: "كل الفترات",
      paymentFilter: "الدفع", allPayments: "كل الطرق", refresh: "تحديث", previousPage: "السابق", nextPage: "التالي",
      pageOf: "صفحة {page} من {pages}", staffTodayOnly: "يمكن للموظفين عرض فواتير اليوم التي أنشأها جميع الموظفين.",
      pharmacySafe: "خزنة الصيدلية", todaySales: "مبيعات اليوم", previousSales: "المبيعات السابقة (قبل اليوم)",
      salesOverview: "ملخص المبيعات المباشر", allTimeSales: "إجمالي المبيعات", safeUpdating: "جارٍ التحديث…", safeUpdated: "آخر تحديث {time}",
      doneByStaff: "تمت بواسطة {name} تحت إشراف الصيدلي", pharmacistProcessed: "الصيدلي: {name}",
      unknownCashier: "أحد الموظفين", unknownRestorer: "أحد الموظفين",
      footerNote: "للعاملين المصرح لهم في الصيدلية فقط.", authRequired: "انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.",
      noPharmacies: "لا توجد صيدليات متاحة لهذا الحساب.",
      itemAddedAnnouncement: "تمت إضافة {name}، رقم {order}، الكمية {quantity}.",
      expired: "المنتج {name} منتهي الصلاحية.", stockLimit: "المتاح من {name}: {count} فقط.",
      invalidDiscount: "يجب أن يكون الخصم بين 0 و100٪.", amountTooLow: "المبلغ المستلم أقل من الإجمالي المستحق.",
      selectPharmacy: "اختر موقع الصيدلية أولًا.", cartCleared: "تم إفراغ السلة.",
      saleComplete: "اكتملت عملية البيع بنجاح.", lowStock: "مخزون منخفض: {items}",
      restoreEyebrow: "إدارة الفواتير", restoreTitle: "تأكيد استرجاع الفاتورة",
      restoreIntro: "راجع بيانات الفاتورة وأثر العملية على المخزون قبل المتابعة.",
      restoreInvoice: "رقم الفاتورة", restoreTotal: "إجمالي الفاتورة",
      restoreImpactTitle: "تحديث المخزون وتوثيق الإجراء",
      restoreImpact: "ستُسجّل الفاتورة كمسترجعة، وتُعاد جميع الأصناف المسجلة إلى المخزون المتاح، مع توثيق الإجراء باسم حسابك.",
      restorePaymentNote: "هذه الخطوة لا تنفذ ردًا للمبلغ المدفوع.",
      restoreCancel: "إبقاء الفاتورة", restoreConfirm: "تأكيد الاسترجاع",
      restoreDialogUnavailable: "يتعذر فتح نافذة التأكيد الآمنة في هذا المتصفح.",
      restorePageTitle: "استرجاع فاتورة",
      restorePageSubtitle: "امسح باركود الفاتورة أو أدخل رقمها لإعادة أصنافها إلى المخزون.",
      restorePageBack: "العودة إلى نقطة البيع",
      restoreInputLabel: "باركود الفاتورة أو رقمها",
      restoreInputPlaceholder: "امسح INV-1042 أو أدخل 1042",
      restoreInputHint: "استخدم قارئ الباركود أو أدخل رقم الفاتورة، ثم أكّد الاسترجاع.",
      restoreStockNote: "ستُعاد جميع أصناف الفاتورة إلى المخزون المتاح. لا تنفذ هذه الخطوة ردًا للمبلغ المدفوع.",
      restoreSubmit: "متابعة الاسترجاع",
      restoreInvalidId: "أدخل رقم فاتورة صحيحًا أو امسح باركودًا مثل INV-1042.",
      restorePermissionDenied: "ليس لديك صلاحية استرجاع الفواتير.",
      restoreProcessing: "بانتظار تأكيدك…",
      restoreCanceled: "تم إلغاء استرجاع الفاتورة.",
      invoiceBarcodeLabel: "امسح هذا الباركود لاسترجاع الفاتورة",
      invoiceBarcodeAria: "باركود استرجاع الفاتورة {id}",
      invoiceBarcodeUnavailable: "تعذّر إنشاء باركود الاسترجاع. حاول عرض الفاتورة مرة أخرى.",
      saleReceipt: "فاتورة بيع", receiptNumber: "فاتورة رقم {id}", quantityShort: "الكمية",
      paid: "المدفوع", print: "طباعة الفاتورة", cashOption: "نقدًا", cardOption: "بطاقة",
      printShortcutHint: "أو اضغط Ctrl+P (⌘P على Mac)",
      printInvoiceUnavailable: "أكمل عملية بيع أولًا قبل طباعة الفاتورة.",
      emptySearch: "لا توجد منتجات في عملية البيع هذه.", refundDone: "تم استرجاع الفاتورة بنجاح.",
      saleDate: "التاريخ", cameraUnsupported: "مسح الباركود بالكاميرا غير متاح في هذا المتصفح.",
      pharmacyGeneric: "الصيدلية", pharmacyPhone: "الهاتف", pharmacyAddress: "العنوان",
      pharmacyLicense: "رقم الترخيص", pharmacyLogoUnavailable: "تعذّر تحميل شعار الصيدلية.",
    },
  };
  const text = messages[isArabic ? "ar" : "en"];
  const $ = (id) => document.getElementById(id);
  const cart = new Map();
  const pharmaciesById = new Map();
  const pharmacyBrandUrls = new Map();
  const pharmacyBrandRequests = new Map();
  const tokenKey = (sessionStorage.getItem("habbaty_api_token") || "").slice(-12);
  const cartStorageKey = (pharmacyId) => `habbaty_pos_cart_id:${tokenKey}:${pharmacyId}`;
  const validCartId = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value || "");
  const getOrCreateCartId = (pharmacyId) => {
    const key = cartStorageKey(pharmacyId);
    const saved = sessionStorage.getItem(key);
    if (validCartId(saved)) return saved;
    const created = crypto.randomUUID();
    sessionStorage.setItem(key, created);
    return created;
  };
  const createCartId = (pharmacyId) => {
    const created = crypto.randomUUID();
    sessionStorage.setItem(cartStorageKey(pharmacyId), created);
    return created;
  };
  let cartId = "";
  let ref = crypto.randomUUID();
  let busy = false;
  let camera;
  let cameraReader;
  let cameraActive = false;
  let lastCameraCode = "";
  let lastCameraResultAt = 0;
  let canViewInventory = false;
  let canViewSales = false;
  let canRefundSales = false;
  let canViewStaff = false;
  let isStaff = false;
  let canViewSafe = false;
  let invoiceView = "sales";
  let invoicePage = 1;
  let historyRequest = 0;
  let invoiceSearchTimer;
  let scanAudio = null;
  let activePharmacyId = "";
  let posUser = null;
  let profileImageUrl = "";

  document.documentElement.lang = isArabic ? "ar" : "en";
  document.documentElement.dir = isArabic ? "rtl" : "ltr";
  document.title = text.title;
  document.querySelector('meta[name="description"]').content = text.description;
  $("receipt").setAttribute("aria-label", text.saleReceipt);
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n;
    if (text[key]) node.textContent = text[key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    const key = node.dataset.i18nPlaceholder;
    if (text[key]) node.setAttribute("placeholder", text[key]);
  });
  $("code").placeholder = text.scanPlaceholder;
  $("code").setAttribute("aria-label", text.scanLabel);
  $("video").setAttribute("aria-label", text.cameraLabel);
  $("camera-device").setAttribute("aria-label", text.cameraSelect);
  $("discount").setAttribute("aria-label", `${text.discount} (%)`);
  $("language").textContent = isArabic ? "English" : "العربية";
  $("back").href = `/${locale}/index`;
  $("brand-link").href = `/${locale}/index`;
  $("pos-sidebar-brand").href = `/${locale}/index`;
  $("pos-sidebar").setAttribute("aria-label", text.navigation);
  $("pos-sidebar").querySelector("nav").setAttribute("aria-label", text.mainNavigation);
  $("pos-nav-toggle").setAttribute("aria-label", text.openMenu);
  $("pos-sidebar-scrim").setAttribute("aria-label", text.closeMenu);
  $("pos-sidebar-pos-link").href = `/${locale}/pos.html`;
  $("pos-sidebar-restore-link").href = `/${locale}/pos.html?view=restore`;
  $("restore-page-back").href = `/${locale}/pos.html`;
  $("pos-sidebar").querySelectorAll("[data-dashboard-page]").forEach((link) => {
    link.href = `/${locale}/index#/${link.dataset.dashboardPage}`;
  });
  $("pharmacy").options[0].textContent = text.loading;
  $("method").options[0].textContent = text.cashOption;
  $("method").options[1].textContent = text.cardOption;
  $("language").onclick = () => {
    const target = isArabic ? "en" : "ar";
    const prefix = pathLocale ? `/${pathLocale}` : "";
    const pathname = prefix ? window.location.pathname.replace(/^\/[a-z]{2}/, `/${target}`) : `/${target}${window.location.pathname}`;
    window.location.assign(`${pathname}${window.location.search}${window.location.hash}`);
  };

  const loginPath = `/${locale}/index?view=login`;
  const money = (value) => new Intl.NumberFormat(isArabic ? "ar-EG" : "en-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
  const format = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
  const el = (tag, ...children) => {
    const node = document.createElement(tag);
    node.append(...children);
    return node;
  };
  const button = (label, onclick, className = "button") => Object.assign(el("button", label), {
    type: "button",
    onclick,
    className,
  });
  function confirmInvoiceRestore(sale) {
    const dialog = el("dialog");
    dialog.className = "pos-restore-dialog";
    dialog.lang = locale;
    dialog.dir = isArabic ? "rtl" : "ltr";

    const titleId = `restore-title-${sale.id}`;
    const introId = `restore-intro-${sale.id}`;
    const card = el("section");
    card.className = "restore-dialog-card";

    const icon = el("span");
    icon.className = "restore-dialog-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 1 1-6.5 9"/></svg>';

    const heading = el("header");
    heading.className = "restore-dialog-header";
    const title = el("h2", text.restoreTitle);
    title.id = titleId;
    heading.append(icon, el("div", el("p", text.restoreEyebrow), title));

    const intro = el("p", text.restoreIntro);
    intro.className = "restore-dialog-intro";
    intro.id = introId;

    const invoiceNumber = el("bdi", `#${sale.id}`);
    invoiceNumber.dir = "ltr";
    const summary = el("dl");
    summary.className = "restore-invoice-summary";
    const summaryRows = [[text.restoreInvoice, invoiceNumber]];
    if (sale.payment_method) {
      summaryRows.push([text.payment, sale.payment_method === "card" ? text.card : text.cash]);
    }
    if (sale.total !== undefined && sale.total !== null) {
      const invoiceTotal = el("bdi", `${money(sale.total)} EGP`);
      invoiceTotal.dir = "ltr";
      summaryRows.push([text.restoreTotal, invoiceTotal]);
    }
    summaryRows.forEach(([label, value]) => {
      const item = el("div", el("dt", label), el("dd", value));
      summary.append(item);
    });

    const impactIcon = el("span");
    impactIcon.className = "restore-impact-icon";
    impactIcon.setAttribute("aria-hidden", "true");
    impactIcon.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 8v4m0 4h.01"/><circle cx="12" cy="12" r="9"/></svg>';
    const impact = el("div");
    impact.className = "restore-dialog-impact";
    const impactDescription = el("p", text.restoreImpact);
    impactDescription.id = `restore-impact-${sale.id}`;
    impact.append(
      impactIcon,
      el("div", el("strong", text.restoreImpactTitle), impactDescription),
    );

    const paymentNote = el("p", text.restorePaymentNote);
    paymentNote.className = "restore-dialog-payment-note";
    paymentNote.id = `restore-payment-note-${sale.id}`;

    const actions = el("div");
    actions.className = "restore-dialog-actions";
    const cancelButton = button(text.restoreCancel, () => dialog.close("cancel"), "button button-outline restore-dialog-cancel");
    const confirmButton = button(text.restoreConfirm, () => dialog.close("confirm"), "button button-primary restore-dialog-confirm");
    actions.append(cancelButton, confirmButton);
    card.append(heading, intro, summary, impact, paymentNote, actions);
    dialog.setAttribute("aria-labelledby", titleId);
    dialog.setAttribute("aria-describedby", `${introId} ${impactDescription.id} ${paymentNote.id}`);
    dialog.append(card);
    document.body.append(dialog);

    return new Promise((resolve, reject) => {
      dialog.addEventListener("close", () => {
        resolve(dialog.returnValue === "confirm");
        dialog.remove();
      }, { once: true });
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close("cancel");
      });

      try {
        if (typeof dialog.showModal !== "function") throw new Error(text.restoreDialogUnavailable);
        dialog.showModal();
        cancelButton.focus();
      } catch (error) {
        dialog.remove();
        reject(error);
      }
    });
  }
  const status = (message, isError = false) => {
    $("status").textContent = message;
    $("status").classList.toggle("is-error", isError);
    $("status").hidden = !message;
  };
  async function loadStaff() {
    if (!canViewStaff || !currentPharmacy()) return;
    const pharmacyId = currentPharmacy();
    const staffStatus = $("staff-list-status");
    const staffList = $("staff-list");
    staffList.replaceChildren();
    staffList.setAttribute("aria-busy", "true");
    staffStatus.hidden = false;
    staffStatus.textContent = text.staffLoading;

    try {
      const members = await api(`/pharmacies/${pharmacyId}/staff`);
      if (pharmacyId !== currentPharmacy()) return;
      if (!Array.isArray(members)) throw new Error(text.staffLoadFailed);
      staffList.replaceChildren(...members.map((member) => {
        const name = String(member.name || text.unknownCashier);
        const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("");
        const avatar = el("span", initials);
        avatar.className = "staff-avatar";
        avatar.setAttribute("aria-hidden", "true");
        const label = el("span", name);
        label.className = "staff-name";
        return el("li", avatar, label);
      }));
      $("staff-count").textContent = String(members.length);
      staffList.setAttribute("aria-busy", "false");
      staffStatus.hidden = members.length > 0;
      staffStatus.textContent = members.length ? "" : text.staffEmpty;
    } catch (error) {
      if (pharmacyId !== currentPharmacy()) return;
      staffList.setAttribute("aria-busy", "false");
      staffStatus.hidden = false;
      staffStatus.textContent = text.staffLoadFailed;
      status(error.message, true);
    }
  }
  const currentPharmacy = () => $("pharmacy").value;
  const base = () => `/pharmacies/${currentPharmacy()}`;
  const subtotalCents = () => [...cart.values()].reduce(
    (sum, line) => sum + Math.round(Number(line.selling_price) * 100) * line.qty,
    0,
  );
  const discountPercent = () => Math.min(100, Math.max(0, Number($("discount").value) || 0));
  const discountIsValid = () => $("discount").value === ""
    || (Number($("discount").value) >= 0 && Number($("discount").value) <= 100);
  const discountCents = () => Math.round(subtotalCents() * discountPercent() / 100);
  const totalCents = () => subtotalCents() - discountCents();
  const total = () => totalCents() / 100;
  const hasPrescriptionItem = () => [...cart.values()].some((line) => Number(line.requires_prescription));
  const orderedCartLines = () => [...cart.values()].sort((first, second) => first.entryOrder - second.entryOrder);

  function enableScanSound() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    try {
      scanAudio ??= new AudioContextConstructor();
      if (scanAudio.state === "suspended") {
        void scanAudio.resume().catch((error) => console.warn("POS scan sound could not be enabled.", error));
      }
    } catch (error) {
      console.warn("POS scan sound is unavailable.", error);
    }
  }

  function playScanSound() {
    if (!scanAudio || scanAudio.state !== "running") return;
    try {
      const start = scanAudio.currentTime;
      const oscillator = scanAudio.createOscillator();
      const volume = scanAudio.createGain();
      oscillator.frequency.setValueAtTime(880, start);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(0.06, start + 0.01);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
      oscillator.connect(volume);
      volume.connect(scanAudio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.11);
    } catch (error) {
      console.warn("POS scan sound failed.", error);
    }
  }

  async function api(path, method = "GET", body) {
    const token = sessionStorage.getItem("habbaty_api_token");
    if (!token) {
      window.location.replace(loginPath);
      throw new Error(text.authRequired);
    }
    const response = await fetch(API + path, {
      method,
      cache: "no-store",
      body: body && JSON.stringify(body),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 401) {
      sessionStorage.removeItem("habbaty_api_token");
      window.location.replace(loginPath);
      throw new Error(text.authRequired);
    }
    if (response.status === 403) throw new Error(text.pharmacyAccess);
    if (!response.ok) {
      throw new Error(Object.values(result.errors || {}).flat()[0] || result.message || response.status);
    }
    return result.data;
  }

  function updateThemeLabel() {
    const label = $("pos-theme-toggle").querySelector("span");
    label.textContent = document.documentElement.dataset.theme === "dark" ? text.themeLight : text.themeDark;
  }

  function renderSidebarProfile() {
    const name = posUser?.name?.trim() || text.roleUser;
    const roleKey = {
      owner: "roleOwner",
      pharmacist: "rolePharmacist",
      staff: "roleStaff",
    }[posUser?.role] || "roleUser";
    $("pos-user-name").textContent = name;
    $("pos-user-role").textContent = text[roleKey];
    $("pos-user-initial").textContent = Array.from(name)[0] || "P";
    const image = $("pos-user-image");
    const fallback = $("pos-user-initial");
    image.onerror = () => {
      image.hidden = true;
      fallback.hidden = false;
      console.warn("POS account avatar could not be loaded.");
    };
    if (profileImageUrl) {
      image.src = profileImageUrl;
      image.hidden = false;
      fallback.hidden = true;
    } else {
      image.removeAttribute("src");
      image.hidden = true;
      fallback.hidden = false;
    }
  }

  function renderPharmacyIdentity() {
    const id = String(currentPharmacy() || activePharmacyId || "");
    const pharmacy = pharmaciesById.get(id);
    const name = pharmacy?.name?.trim() || text.pharmacyGeneric;
    const location = [pharmacy?.city, pharmacy?.state]
      .filter((value) => typeof value === "string" && value.trim())
      .join(", ");
    const initial = Array.from(name)[0] || "P";
    $("pharmacy-brand-name").textContent = name;
    $("pharmacy-brand-subtitle").textContent = location || text.brandTagline;
    $("pos-sidebar-pharmacy").textContent = name;
    $("pos-sidebar-location").textContent = location || text.brandTagline;
    $("pharmacy-brand-mark").textContent = initial;
    $("pos-sidebar-mark").textContent = initial;
    document.title = `${name} | ${text.pageTitle}`;

    const url = pharmacyBrandUrls.get(id) || "";
    const showLogo = (image, fallback, reportError) => {
      image.onerror = () => {
        image.hidden = true;
        fallback.hidden = false;
        if (reportError) status(text.pharmacyLogoUnavailable, true);
      };
      if (url) {
        image.src = url;
        image.hidden = false;
        fallback.hidden = true;
      } else {
        image.removeAttribute("src");
        image.hidden = true;
        fallback.hidden = false;
      }
    };
    showLogo($("pharmacy-brand-logo"), $("pharmacy-brand-mark"), true);
    showLogo($("pos-sidebar-logo"), $("pos-sidebar-mark"), false);
  }

  function closeMobileNavigation() {
    document.body.classList.remove("pos-nav-open");
    $("pos-nav-toggle").setAttribute("aria-expanded", "false");
    $("pos-nav-toggle").setAttribute("aria-label", text.openMenu);
  }

  $("pos-nav-toggle").onclick = () => {
    const open = !document.body.classList.contains("pos-nav-open");
    document.body.classList.toggle("pos-nav-open", open);
    $("pos-nav-toggle").setAttribute("aria-expanded", String(open));
    $("pos-nav-toggle").setAttribute("aria-label", open ? text.closeMenu : text.openMenu);
  };
  $("pos-sidebar-scrim").onclick = closeMobileNavigation;
  $("pos-sidebar").querySelectorAll(".pos-nav-link").forEach((link) => {
    link.addEventListener("click", closeMobileNavigation);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMobileNavigation();
  });
  window.matchMedia("(min-width: 1101px)").addEventListener("change", (event) => {
    if (event.matches) closeMobileNavigation();
  });
  $("pos-theme-toggle").onclick = () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("habbaty-theme", nextTheme);
    applyTheme(nextTheme);
    updateThemeLabel();
  };
  $("pos-signout").onclick = async () => {
    const signout = $("pos-signout");
    signout.disabled = true;
    try {
      await api("/auth/logout", "POST");
      sessionStorage.removeItem("habbaty_api_token");
      window.location.assign(loginPath);
    } catch (error) {
      status(error.message, true);
      signout.disabled = false;
    }
  };
  updateThemeLabel();

  async function loadPharmacyBrand(pharmacyId) {
    const id = String(pharmacyId || "");
    if (!id) return "";
    if (pharmacyBrandUrls.has(id)) return pharmacyBrandUrls.get(id);
    if (pharmacyBrandRequests.has(id)) return pharmacyBrandRequests.get(id);

    const request = api(`/me/images?pharmacy_id=${encodeURIComponent(id)}`)
      .then(({ brand_url: brandUrl, avatar_url: avatarUrl } = {}) => {
        const pharmacy = pharmaciesById.get(id);
        const legacyPath = pharmacy?.brand_image_path;
        const url = brandUrl
          ? new URL(brandUrl, API).href
          : legacyPath
            ? new URL(`/storage/${legacyPath.split("/").map(encodeURIComponent).join("/")}`, API).href
            : "";
        pharmacyBrandUrls.set(id, url);
        profileImageUrl = avatarUrl ? new URL(avatarUrl, API).href : "";
        renderSidebarProfile();
        if (id === String(currentPharmacy())) renderPharmacyIdentity();
        return url;
      })
      .finally(() => pharmacyBrandRequests.delete(id));
    pharmacyBrandRequests.set(id, request);
    return request;
  }

  async function prepareReceiptBrand(pharmacyId) {
    try {
      await loadPharmacyBrand(pharmacyId);
      return null;
    } catch (error) {
      console.error("POS pharmacy logo could not be loaded.", error);
      return error;
    }
  }

  function updateCheckout() {
    const subtotal = subtotalCents() / 100;
    const discount = discountCents() / 100;
    const due = total();
    const cardPayment = $("method").value === "card";
    const received = cardPayment ? due : Math.max(0, Number($("paid").value) || 0);
    const hasCart = cart.size > 0;
    const discountValid = discountIsValid();
    const prescriptionValid = !hasPrescriptionItem() || $("rxok").checked;
    const amountValid = cardPayment || received >= due;

    $("subtotal").textContent = `${money(subtotal)} EGP`;
    $("discount-amount").textContent = `${money(discount)} EGP`;
    $("total").textContent = money(due);
    $("cart-count").textContent = String([...cart.values()].reduce((count, line) => count + line.qty, 0));
    $("change").textContent = `${money(Math.max(0, received - due))} EGP`;
    $("paid").disabled = cardPayment;
    $("paid-hint").textContent = cardPayment
      ? text.card
      : (hasCart && amountValid ? text.amountCovered : text.enterAmount);
    $("rx").hidden = !hasPrescriptionItem();
    $("pay").disabled = busy || !hasCart || !currentPharmacy() || !discountValid || !prescriptionValid || !amountValid;
    $("clear-cart").disabled = !hasCart;
  }

  function render() {
    const lines = orderedCartLines();
    $("empty-cart").hidden = lines.length > 0;
    $("cart-table-wrap").hidden = lines.length === 0;
    $("cart").replaceChildren(...lines.map((line, index) => {
      const name = el("span", line.name);
      name.className = "cart-product-name";
      const stock = el("span", format(text.stockLeft, { count: line.availableQuantity }));
      stock.className = "cart-product-stock";
      const qty = Object.assign(el("input"), {
        type: "number",
        min: 1,
        max: line.quantity,
        value: line.qty,
        className: "qty-input",
        inputMode: "numeric",
      });
      qty.setAttribute("aria-label", `${text.quantity}: ${line.name}`);
      qty.onchange = async () => {
        const nextQuantity = Math.min(line.quantity, Math.max(1, Math.floor(Number(qty.value)) || 1));
        if (nextQuantity === line.qty) return;
        qty.disabled = true;
        try {
          const state = await api(`${base()}/pos/cart/items`, "PATCH", {
            cart_id: cartId,
            barcode: line.barcode,
            quantity: nextQuantity,
          });
          replaceCart(state.cart_items);
        } catch (error) {
          try {
            await loadCart();
          } catch (loadError) {
            status(loadError.message, true);
            return;
          }
          status(error.message, true);
        }
      };
      const remove = button("×", async () => {
        remove.disabled = true;
        try {
          await api(`${base()}/pos/cart/items`, "DELETE", { cart_id: cartId, barcode: line.barcode });
          await loadCart();
        } catch (error) {
          try {
            await loadCart();
          } catch (loadError) {
            status(loadError.message, true);
            return;
          }
          status(error.message, true);
          remove.disabled = false;
        }
      }, "remove-button");
      const removeLabel = format(text.remove, { name: line.name });
      remove.setAttribute("aria-label", removeLabel);
      remove.title = removeLabel;
      const productDetails = el("div", name, stock);
      productDetails.className = "cart-product-copy";
      const product = el("div", productDetails, remove);
      product.className = "cart-product-info";
      const lineTotal = (Math.round(Number(line.selling_price) * 100) * line.qty) / 100;
      return el("tr",
        el("td", String(index + 1)),
        el("td", product),
        el("td", `${money(line.selling_price)} EGP`),
        el("td", qty),
        Object.assign(el("td", `${money(lineTotal)} EGP`), { className: "line-total" }),
      );
    }));
    updateCheckout();
  }

  function changed() {
    ref = crypto.randomUUID();
    render();
  }

  function replaceCart(items) {
    cart.clear();
    items.forEach((item, entryOrder) => {
      const quantity = Number(item.reserved_quantity);
      const availableQuantity = Number(item.available_quantity);
      cart.set(item.barcode, {
        ...item,
        qty: quantity,
        quantity: availableQuantity + quantity,
        availableQuantity,
        entryOrder,
      });
    });
    changed();
  }

  async function loadCart() {
    if (!cartId || !currentPharmacy()) return;
    const items = await api(`${base()}/pos/cart?cart_id=${encodeURIComponent(cartId)}`);
    replaceCart(items);
  }

  async function scan(raw) {
    const code = raw.trim().replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 0x660);
    if (!code) return;
    if (!currentPharmacy()) throw new Error(text.selectPharmacy);
    const state = await api(`${base()}/pos/cart/items`, "POST", { cart_id: cartId, barcode: code });
    const medicine = state.medicine;
    const quantity = state.reserved_quantity;
    replaceCart(state.cart_items);
    const order = orderedCartLines().findIndex((line) => line.barcode === medicine.barcode) + 1;
    $("scan-announcement").textContent = format(text.itemAddedAnnouncement, {
      name: medicine.name,
      order,
      quantity,
    });
    status("");
    playScanSound();
  }

  let scanQueue = Promise.resolve();
  const enqueue = (code) => {
    scanQueue = scanQueue.then(() => scan(code)).catch((error) => status(error.message, true));
  };
  $("code").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    enableScanSound();
    enqueue($("code").value);
    $("code").value = "";
  };

  function cameraConstraints(deviceId) {
    return {
      audio: false,
      video: {
        ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: "environment" } }),
        width: { ideal: 1280 },
        height: { ideal: 720 },
        advanced: [{ focusMode: "continuous" }],
      },
    };
  }

  function cameraErrorMessage(error) {
    if (error?.name === "NotAllowedError" || error?.name === "SecurityError") return text.cameraPermission;
    if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") return text.cameraNotFound;
    if (error?.name === "NotReadableError" || error?.name === "AbortError") return text.cameraBusy;
    return error?.message || text.cameraError;
  }

  function handleCameraResult(result) {
    if (!cameraActive) return;
    if (!result) {
      if (lastCameraCode && Date.now() - lastCameraResultAt >= 300) lastCameraCode = "";
      return;
    }
    const code = result.getText().trim();
    if (!code) return;
    lastCameraResultAt = Date.now();
    if (code === lastCameraCode) return;
    lastCameraCode = code;
    stopCamera();
    enqueue(code);
  }

  async function connectCamera(deviceId) {
    camera?.stop();
    camera = await cameraReader.decodeFromConstraints(cameraConstraints(deviceId), $("video"), handleCameraResult);
    if (!cameraActive) {
      camera.stop();
      camera = null;
    }
  }

  async function listCameras(activeDeviceId) {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = (await navigator.mediaDevices.enumerateDevices())
      .filter((device) => device.kind === "videoinput");
    $("camera-device").replaceChildren(...devices.map((device, index) => new Option(
      device.label || format(text.cameraOption, { number: index + 1 }),
      device.deviceId,
    )));
    $("camera-device").hidden = devices.length < 2;
    if (activeDeviceId) $("camera-device").value = activeDeviceId;

    const rearCamera = devices.find((device) => /\b(back|rear|environment|world)\b/i.test(device.label));
    if (rearCamera && rearCamera.deviceId !== activeDeviceId) {
      $("camera-device").value = rearCamera.deviceId;
      await connectCamera(rearCamera.deviceId);
    }
  }

  function stopCamera() {
    cameraActive = false;
    camera?.stop();
    camera = null;
    cameraReader = null;
    $("video").hidden = true;
    $("camera-device").hidden = true;
    $("camera").setAttribute("aria-pressed", "false");
    $("camera").querySelector("span").textContent = text.camera;
  }

  $("camera").onclick = async () => {
    enableScanSound();
    if (cameraActive) {
      stopCamera();
      return;
    }
    if (!window.HabbatyQr?.BrowserMultiFormatReader || !navigator.mediaDevices?.getUserMedia) {
      status(text.cameraUnsupported, true);
      return;
    }

    cameraActive = true;
    lastCameraCode = "";
    lastCameraResultAt = 0;
    cameraReader = new window.HabbatyQr.BrowserMultiFormatReader(undefined, {
      delayBetweenScanAttempts: 10,
      delayBetweenScanSuccess: 10,
    });
    $("video").hidden = false;
    $("camera").setAttribute("aria-pressed", "true");
    $("camera").querySelector("span").textContent = text.stopCamera;

    try {
      await connectCamera();
      if (!cameraActive) return;
      const activeDeviceId = $("video").srcObject?.getVideoTracks()[0]?.getSettings().deviceId;
      await listCameras(activeDeviceId);
      status("");
    } catch (error) {
      stopCamera();
      status(cameraErrorMessage(error), true);
    }
  };

  $("camera-device").onchange = async () => {
    if (!cameraActive) return;
    try {
      await connectCamera($("camera-device").value);
      status("");
    } catch (error) {
      stopCamera();
      status(cameraErrorMessage(error), true);
    }
  };

  $("discount").oninput = () => {
    status(discountIsValid() ? "" : text.invalidDiscount, !discountIsValid());
    updateCheckout();
  };
  $("paid").oninput = updateCheckout;
  $("method").onchange = updateCheckout;
  $("rxok").onchange = updateCheckout;
  $("clear-cart").onclick = () => {
    void (async () => {
      try {
        await api(`${base()}/pos/cart`, "DELETE", { cart_id: cartId });
        cart.clear();
        cartId = createCartId(currentPharmacy());
        changed();
        status(text.cartCleared);
        $("code").focus();
      } catch (error) {
        status(error.message, true);
      }
    })();
  };

  function createReceipt(sale, items) {
    const cashierName = sale.cashier_name || text.unknownCashier;
    const processor = sale.cashier_role === "staff"
      ? format(text.doneByStaff, { name: cashierName })
      : format(text.pharmacistProcessed, { name: cashierName });
    const pharmacyId = String(sale.pharmacy_id || activePharmacyId);
    const pharmacy = pharmaciesById.get(pharmacyId);
    const pharmacyName = pharmacy?.name?.trim() || text.pharmacyGeneric;
    const invoiceHeading = el("div",
      el("p", text.saleReceipt),
      Object.assign(el("strong", format(text.receiptNumber, { id: sale.id })), {
        className: "receipt-number",
        dir: "auto",
      }),
    );
    invoiceHeading.className = "receipt-invoice-heading";
    invoiceHeading.dir = isArabic ? "rtl" : "ltr";
    const pharmacyDetails = [];
    const countryCode = pharmacy?.country_code?.trim().toUpperCase();
    const countryName = countryCode
      ? new Intl.DisplayNames([locale], { type: "region" }).of(countryCode) || countryCode
      : "";
    const location = [...new Set([pharmacy?.city, pharmacy?.state, countryName])]
      .filter((value) => typeof value === "string" && value.trim())
      .join(", ");
    if (location) pharmacyDetails.push(`${text.pharmacyAddress}: ${location}`);
    if (pharmacy?.phone) pharmacyDetails.push(`${text.pharmacyPhone}: ${pharmacy.phone}`);
    if (pharmacy?.license_number) pharmacyDetails.push(`${text.pharmacyLicense}: ${pharmacy.license_number}`);
    const pharmacyCopy = el("div", el("h2", pharmacyName), ...pharmacyDetails.map((detail) => el("span", detail)));
    pharmacyCopy.className = "receipt-pharmacy-copy";
    pharmacyCopy.dir = isArabic ? "rtl" : "ltr";
    const pharmacyBrand = el("div", pharmacyCopy);
    pharmacyBrand.className = "receipt-pharmacy";
    const brandUrl = pharmacyBrandUrls.get(pharmacyId);
    if (brandUrl) {
      const logo = el("img");
      logo.className = "receipt-logo";
      logo.src = brandUrl;
      logo.alt = pharmacyName;
      pharmacyBrand.prepend(logo);
    }
    const header = el("header", invoiceHeading, pharmacyBrand);
    header.className = "receipt-header";
    const barcodePayload = `INV-${sale.id}`;
    const barcodeSvg = typeof window.PharmoraCode128?.toSvg === "function"
      ? window.PharmoraCode128.toSvg(barcodePayload)
      : null;
    let barcodeBlock = null;
    if (barcodeSvg) {
      barcodeSvg.setAttribute("aria-hidden", "true");
      barcodeSvg.setAttribute("focusable", "false");
      barcodeBlock = el("div",
        el("span", text.invoiceBarcodeLabel),
        barcodeSvg,
        el("span", barcodePayload),
      );
      barcodeBlock.className = "receipt-barcode";
      barcodeBlock.setAttribute("aria-label", format(text.invoiceBarcodeAria, { id: sale.id }));
      barcodeBlock.children[0].className = "receipt-barcode-label";
      barcodeBlock.children[2].className = "receipt-barcode-value";
      barcodeBlock.children[2].dir = "ltr";
    }
    const metaItems = [];
    const addMetaItem = (label, value) => {
      const row = el("div", el("dt", label), el("dd", value));
      row.className = "receipt-meta-row";
      metaItems.push(row);
    };
    const saleDate = el("bdi", new Date(sale.created_at || Date.now())
      .toLocaleString(isArabic ? "ar-EG" : "en-EG"));
    saleDate.dir = "auto";
    addMetaItem(text.saleDate, saleDate);
    addMetaItem(text.payment, sale.payment_method === "card" ? text.card : text.cash);
    addMetaItem(text.cashier, processor);
    if (sale.restored_at || sale.refunded_at) {
      addMetaItem(text.restoredBy, sale.restored_by_name || text.unknownRestorer);
    }
    const meta = el("dl", ...metaItems);
    meta.className = "receipt-meta";
    const table = el("table");
    table.className = "receipt-items";
    table.append(el("thead", el("tr",
      el("th", text.order),
      el("th", text.product),
      el("th", text.quantityShort),
      el("th", text.lineTotal),
    )));
    const body = el("tbody");
    items.forEach((item, index) => {
      const position = el("bdi", String(index + 1));
      position.dir = "ltr";
      const quantity = el("bdi", String(item.quantity));
      quantity.dir = "ltr";
      const lineTotal = el("bdi", `${money(Number(item.unit_price) * item.quantity)} EGP`);
      lineTotal.dir = "ltr";
      body.append(el("tr",
        el("td", position),
        el("td", item.name),
        el("td", quantity),
        el("td", lineTotal),
      ));
    });
    table.append(body);
    const totals = el("div");
    totals.className = "receipt-totals";
    const addTotal = (label, amount, className = "") => {
      const value = el("bdi", `${money(amount)} EGP`);
      value.dir = "ltr";
      const row = el("div", el("span", label), value);
      row.className = `receipt-total-row ${className}`.trim();
      totals.append(row);
    };
    addTotal(text.subtotal, sale.subtotal);
    addTotal(text.discount, sale.discount, "receipt-discount");
    addTotal(text.totalDue, sale.total, "receipt-total");
    addTotal(text.paid, sale.paid);
    addTotal(text.change, Number(sale.paid) - Number(sale.total), "receipt-change");
    const print = button(text.print, printReceipt, "button button-outline");
    const printHint = el("span", text.printShortcutHint);
    printHint.className = "receipt-print-hint";
    const actions = el("div", print, printHint);
    actions.className = "receipt-actions";
    $("receipt").replaceChildren(...[header, barcodeBlock, meta, table, totals, actions].filter(Boolean));
    $("receipt").hidden = false;
    return !barcodeSvg;
  }

  function printReceipt() {
    if ($("receipt").hidden) {
      status(text.printInvoiceUnavailable, true);
      return;
    }
    window.print();
  }

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "p") return;
    event.preventDefault();
    printReceipt();
  });

  $("pay").onclick = async () => {
    if (busy || !cart.size) return;
    if (discountPercent() !== Number($("discount").value) && $("discount").value !== "") {
      status(text.invalidDiscount, true);
      return;
    }
    if (!currentPharmacy()) {
      status(text.selectPharmacy, true);
      return;
    }
    if ($("method").value === "cash" && Number($("paid").value) < total()) {
      status(text.amountTooLow, true);
      return;
    }
    if (hasPrescriptionItem() && !$("rxok").checked) return;

    busy = true;
    updateCheckout();
    try {
      const { sale, items, low_stock: lowStock } = await api(`${base()}/sales`, "POST", {
        client_ref: ref,
        cart_id: cartId,
        payment_method: $("method").value,
        discount_percent: discountPercent(),
        paid: $("method").value === "card" ? total() : Number($("paid").value),
        prescription_checked: $("rxok").checked,
        items: orderedCartLines().map((line) => ({ barcode: line.barcode, quantity: line.qty })),
      });
      const logoError = await prepareReceiptBrand(sale.pharmacy_id || activePharmacyId);
      const barcodeError = createReceipt(sale, items);
      cart.clear();
      cartId = createCartId(currentPharmacy());
      $("paid").value = "";
      $("discount").value = "0";
      $("rxok").checked = false;
      changed();
      const saleStatus = lowStock.length ? format(text.lowStock, { items: lowStock.join(", ") }) : text.saleComplete;
      const receiptWarnings = [
        ...(logoError ? [text.pharmacyLogoUnavailable] : []),
        ...(barcodeError ? [text.invoiceBarcodeUnavailable] : []),
      ];
      status(receiptWarnings.length ? `${saleStatus} ${receiptWarnings.join(" ")}` : saleStatus, receiptWarnings.length > 0);
      if (canViewSafe) void loadSafe();
      if (canViewSales && !$("sales-content").hidden) {
        void loadHistory(invoicePage).catch((error) => status(error.message, true));
      }
    } catch (error) {
      status(error.message, true);
    } finally {
      busy = false;
      updateCheckout();
      $("code").focus();
    }
  };

  async function loadHistory(page = invoicePage) {
    if (!canViewSales) return;
    invoicePage = page;
    const requestId = ++historyRequest;
    const filters = new URLSearchParams({
      view: invoiceView,
      period: isStaff ? "today" : $("invoice-period").value,
      page: String(invoicePage),
    });
    const search = $("invoice-search").value.trim();
    if (search) filters.set("search", search);
    if ($("invoice-payment").value) filters.set("payment_method", $("invoice-payment").value);
    const data = await api(`${base()}/sales?${filters}`);
    if (requestId !== historyRequest) return;
    const overview = el("div",
      el("span", `${text.invoiceTotal}:`),
      el("strong", `${money(data.filtered_total)} EGP`),
    );
    overview.className = "sales-overview";
    if (!data.sales.length) {
      const empty = el("p", invoiceView === "restored" ? text.noRestoredInvoices : text.noSales);
      empty.className = "sales-empty";
      $("sales").replaceChildren(overview, empty);
    } else {
      const table = el("table");
      table.className = "sales-table";
      const headings = [text.sale, text.cashier, text.date, text.payment, text.totalDue];
      if (invoiceView === "restored") headings.push(text.restoredBy);
      headings.push(text.action);
      table.append(el("thead", el("tr", ...headings.map((heading) => el("th", heading)))));
      const body = el("tbody");
      data.sales.forEach((sale) => {
        const cells = [
          el("td", `#${sale.id}`),
          el("td", sale.cashier_name || text.unknownCashier),
          el("td", new Date(sale.created_at).toLocaleString(isArabic ? "ar-EG" : "en-EG")),
          el("td", sale.payment_method === "card" ? text.card : text.cash),
          el("td", `${money(sale.total)} EGP`),
        ];
        if (invoiceView === "restored") {
          cells.push(el("td", `${text.restoredBy}: ${sale.restored_by_name || text.unknownRestorer}`));
        }
        const actionCell = el("td");
        actionCell.className = "sales-actions";
        actionCell.append(button(text.viewInvoice, () => {
          void viewInvoice(sale.id);
        }, "invoice-view-button"));
        if (invoiceView === "sales" && canRefundSales) {
          actionCell.append(button(text.refund, () => {
            void confirmInvoiceRestore(sale)
              .then((confirmed) => {
                if (confirmed) return restoreSale(sale.id);
              })
              .catch((error) => status(error.message, true));
          }, "refund-button"));
        }
        cells.push(actionCell);
        body.append(el("tr", ...cells));
      });
      table.append(body);
      $("sales").replaceChildren(overview, table);
    }

    const pagination = data.pagination;
    $("invoice-pagination").hidden = pagination.last_page <= 1;
    $("invoice-page").textContent = format(text.pageOf, { page: pagination.page, pages: pagination.last_page });
    $("invoice-previous").disabled = pagination.page <= 1;
    $("invoice-next").disabled = pagination.page >= pagination.last_page;
  }

  async function loadSafe() {
    if (!canViewSafe || !currentPharmacy()) return;
    try {
      const safe = await api(`${base()}/sales/safe`);
      $("safe-today").textContent = `${money(safe.today_sales)} EGP`;
      $("safe-previous").textContent = `${money(safe.previous_sales)} EGP`;
      $("safe-total").textContent = `${money(safe.total_sales)} EGP`;
      $("safe-updated").textContent = format(text.safeUpdated, {
        time: new Date(safe.updated_at).toLocaleTimeString(isArabic ? "ar-EG" : "en-EG"),
      });
    } catch (error) {
      status(error.message, true);
    }
  }

  function setInvoiceView(view) {
    invoiceView = view;
    invoicePage = 1;
    document.querySelectorAll(".invoice-tab").forEach((tab) => {
      const selected = tab.dataset.view === view;
      tab.setAttribute("aria-selected", String(selected));
    });
  }

  async function refreshHistory() {
    try {
      await loadHistory(1);
    } catch (error) {
      status(error.message, true);
    }
  }

  $("sales-tab").onclick = () => {
    setInvoiceView("sales");
    void refreshHistory();
  };
  $("restored-tab").onclick = () => {
    setInvoiceView("restored");
    void refreshHistory();
  };
  $("invoice-period").onchange = () => { void refreshHistory(); };
  $("invoice-payment").onchange = () => { void refreshHistory(); };
  $("invoice-search").oninput = () => {
    window.clearTimeout(invoiceSearchTimer);
    invoiceSearchTimer = window.setTimeout(() => { void refreshHistory(); }, 250);
  };
  $("invoice-refresh").onclick = () => { void refreshHistory(); };
  $("invoice-previous").onclick = () => {
    if (invoicePage > 1) void loadHistory(invoicePage - 1).catch((error) => status(error.message, true));
  };
  $("invoice-next").onclick = () => {
    void loadHistory(invoicePage + 1).catch((error) => status(error.message, true));
  };
  $("safe-refresh").onclick = () => { void loadSafe(); };

  async function viewInvoice(saleId) {
    try {
      const { sale, items } = await api(`${base()}/sales/${saleId}`);
      const logoError = await prepareReceiptBrand(sale.pharmacy_id || activePharmacyId);
      const barcodeError = createReceipt(sale, items);
      $("receipt").scrollIntoView({ behavior: "smooth", block: "nearest" });
      const receiptWarnings = [
        ...(logoError ? [text.pharmacyLogoUnavailable] : []),
        ...(barcodeError ? [text.invoiceBarcodeUnavailable] : []),
      ];
      if (receiptWarnings.length) status(receiptWarnings.join(" "), true);
    } catch (error) {
      status(error.message, true);
    }
  }

  async function restoreSale(saleId) {
    if (!canRefundSales) throw new Error(text.restorePermissionDenied);
    await api(`${base()}/sales/${saleId}/restore`, "POST");
    if (canViewSales) {
      setInvoiceView("restored");
      void loadHistory(1).catch((error) => status(error.message, true));
    }
    if (canViewSafe) void loadSafe();
    status(text.refundDone);
  }

  function parseInvoiceId(value) {
    const match = value.trim().match(/^(?:INV-?|#)?\s*(\d+)$/i);
    if (!match) return null;
    const id = Number(match[1]);
    return Number.isSafeInteger(id) && id > 0 ? String(id) : null;
  }

  function setRestorePageStatus(message, isError = false) {
    const restoreStatus = $("restore-invoice-status");
    restoreStatus.textContent = message;
    restoreStatus.classList.toggle("is-error", isError);
    restoreStatus.hidden = !message;
  }

  function activateRestorePage() {
    if (!canRefundSales) {
      status(text.restorePermissionDenied, true);
      return;
    }
    document.body.classList.add("pos-restore-page-active");
    $("invoice-restore-page").hidden = false;
    $("pos-sidebar-pos-link").classList.remove("is-active");
    $("pos-sidebar-pos-link").removeAttribute("aria-current");
    $("pos-sidebar-restore-link").classList.add("is-active");
    $("pos-sidebar-restore-link").setAttribute("aria-current", "page");
    document.title = `${text.restorePageTitle} | ${text.pageTitle}`;
    window.requestAnimationFrame(() => $("restore-invoice-code").focus());
  }

  $("invoice-restore-form").onsubmit = async (event) => {
    event.preventDefault();
    if ($("restore-invoice-submit").disabled) return;
    const input = $("restore-invoice-code");
    const invoiceId = parseInvoiceId(input.value);
    if (!canRefundSales) {
      setRestorePageStatus(text.restorePermissionDenied, true);
      return;
    }
    if (!invoiceId) {
      setRestorePageStatus(text.restoreInvalidId, true);
      input.focus();
      return;
    }

    const submit = $("restore-invoice-submit");
    submit.disabled = true;
    setRestorePageStatus(text.restoreProcessing);
    try {
      const confirmed = await confirmInvoiceRestore({ id: invoiceId });
      if (!confirmed) {
        setRestorePageStatus(text.restoreCanceled);
        return;
      }
      await restoreSale(invoiceId);
      input.value = "";
      setRestorePageStatus(text.refundDone);
      input.focus();
    } catch (error) {
      status(error.message, true);
      setRestorePageStatus(error.message, true);
      input.focus();
    } finally {
      submit.disabled = false;
    }
  };

  $("history").onclick = async () => {
    if (!canViewSales) return;
    const expanded = $("history").getAttribute("aria-expanded") !== "true";
    $("history").setAttribute("aria-expanded", String(expanded));
    $("sales-content").hidden = !expanded;
    $("history").querySelector("span").textContent = expanded ? text.hideSales : text.loadSales;
    if (!expanded) return;
    try {
      await loadHistory(1);
    } catch (error) {
      status(error.message, true);
    }
  };

  $("pharmacy").onchange = async () => {
    const previousPharmacyId = activePharmacyId;
    if (previousPharmacyId && cart.size) {
      try {
        await api(`/pharmacies/${previousPharmacyId}/pos/cart`, "DELETE", { cart_id: cartId });
      } catch (error) {
        status(error.message, true);
      }
    }
    cart.clear();
    activePharmacyId = currentPharmacy();
    cartId = getOrCreateCartId(activePharmacyId);
    renderPharmacyIdentity();
    void loadPharmacyBrand(activePharmacyId).catch((error) => status(error.message, true));
    void loadStaff();
    $("receipt").replaceChildren();
    $("receipt").hidden = true;
    $("sales").replaceChildren();
    $("sales-content").hidden = true;
    $("invoice-pagination").hidden = true;
    $("history").setAttribute("aria-expanded", "false");
    $("history").querySelector("span").textContent = text.loadSales;
    historyRequest++;
    setInvoiceView("sales");
    status("");
    try {
      await loadCart();
    } catch (error) {
      status(error.message, true);
    }
    changed();
    if (canViewSafe) void loadSafe();
    if (!restorePageRequested) $("code").focus();
  };

  (async () => {
    try {
      const { user, pharmacies } = await api("/me");
      posUser = user;
      renderSidebarProfile();
      isStaff = user?.role === "staff";
      canViewSafe = user?.role === "pharmacist";
      canViewStaff = user?.role === "owner" || user?.role === "pharmacist";
      $("staff-panel").hidden = !canViewStaff;
      if (isStaff) {
        try {
          const { permissions } = await api("/me/permissions");
          canViewInventory = permissions.includes("medicines.view");
          canViewSales = permissions.includes("sales.view");
          canRefundSales = permissions.includes("sales.refund");
        } catch (error) {
          status(error.message, true);
        }
      } else {
        canViewInventory = true;
        canViewSales = true;
        canRefundSales = true;
      }
      $("history").hidden = !canViewSales;
      $("history").disabled = !canViewSales;
      $("pos-sidebar-inventory-link").hidden = isStaff && !canViewInventory;
      $("pos-sidebar-restore-link").hidden = !canRefundSales;
      $("pos-sidebar-activity-link").hidden = isStaff;
      if (restorePageRequested && !canRefundSales) status(text.restorePermissionDenied, true);
      $("safe-panel").hidden = !canViewSafe;
      $("staff-today-note").hidden = !isStaff || !canViewSales;
      $("invoice-period").disabled = isStaff;
      $("invoice-period").value = isStaff ? "today" : "all";
      $("pharmacy").replaceChildren();
      if (!pharmacies.length) {
        $("pharmacy").add(new Option(text.noPharmacies, ""));
        $("pharmacy").disabled = true;
        status(text.noPharmacies, true);
        return;
      }
      $("pharmacy").append(...pharmacies.map((pharmacy) => new Option(pharmacy.name, pharmacy.id)));
      $("pharmacy").disabled = pharmacies.length < 2;
      pharmaciesById.clear();
      pharmacies.forEach((pharmacy) => pharmaciesById.set(String(pharmacy.id), pharmacy));
      activePharmacyId = currentPharmacy();
      cartId = getOrCreateCartId(activePharmacyId);
      renderPharmacyIdentity();
      void loadPharmacyBrand(activePharmacyId).catch((error) => status(error.message, true));
      void loadStaff();
      await loadCart();
      if (restorePageRequested && canRefundSales) activateRestorePage();
      window.setInterval(() => {
        if (document.hidden || !cart.size || !currentPharmacy()) return;
        void api(`${base()}/pos/cart/heartbeat`, "POST", { cart_id: cartId }).catch(async (error) => {
          try {
            await loadCart();
          } catch (loadError) {
            status(loadError.message, true);
            return;
          }
          status(error.message, true);
        });
      }, 5 * 60 * 1000);
      updateCheckout();
      if (canViewSafe) {
        void loadSafe();
        window.setInterval(() => {
          if (!document.hidden) void loadSafe();
        }, 30000);
      }
      if (!restorePageRequested) $("code").focus();
    } catch (error) {
      status(error.message, true);
    }
  })();
})();
