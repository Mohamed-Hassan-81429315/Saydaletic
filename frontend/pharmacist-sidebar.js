(() => {
  const manager = document.querySelector(".staff-manager");
  if (!manager) return;

  const API = (window.HABBATY_API_BASE_URL || "/api/v1").replace(/\/+$/, "");
  const ORIGIN = new URL(API, location.href).origin;
  const MAX = 8 * 1024 * 1024;
  const svgUri = (b) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${b}</svg>`);
  const PH_USER = svgUri('<rect width="96" height="96" fill="#14407f"/><circle cx="48" cy="35" r="16" fill="#8fb4e8"/><path d="M15 90c2-19 15-29 33-29s31 10 33 29z" fill="#8fb4e8"/>');
  const PH_PHARM = svgUri('<rect width="96" height="96" fill="#0f4a55"/><g transform="scale(.1875)"><path d="M318 200C350 130 292 76 236 104" fill="none" stroke="#2de2c0" stroke-width="16" stroke-linecap="round"/><ellipse cx="228" cy="106" rx="17" ry="12" transform="rotate(-25 228 106)" fill="#2de2c0"/><circle cx="224" cy="102" r="3.5" fill="#0f4a55"/><path d="M142 192H370C370 252 322 286 256 286C190 286 142 252 142 192Z" fill="#fff"/><rect x="249" y="282" width="14" height="148" rx="5" fill="#fff"/><path d="M190 436C190 412 322 412 322 436Z" fill="#fff"/><path d="M200 306C326 294 322 350 256 354C190 358 190 404 312 396" fill="none" stroke="#2de2c0" stroke-width="15" stroke-linecap="round"/></g>');

  /* ---------- i18n ---------- */
  const T = {
    activity: ["سجل التعديلات", "Change log"], sub_activity: ["من قام بكل تعديل ومتى", "Who changed what, and when"],
    menu: ["القائمة الرئيسية", "Main menu"], grpMain: ["الرئيسية", "Main"], grpReports: ["تقارير الصيدلية", "Pharmacy reports"], grpActivity: ["النشاط", "Activity"], grpAccount: ["الحساب", "Account"],
    overview: ["نظرة عامة", "Overview"], inventory: ["مخزون الأدوية", "Inventory"],
    attendance: ["حضور الموظفين", "Attendance"], notifications: ["الإشعارات", "Notifications"], account: ["حسابي", "My account"],
    "pharmacy-sales": ["مبيعات الصيدلية", "Pharmacy sales"],
    "restored-invoices": ["الفواتير المسترجعة", "Restored invoices"],
    "pharmacy-store": ["خزنة الصيدلية", "Pharmacy store"],
    "staff-revenue": ["إيرادات الموظفين", "Staff revenue"],
    "staff-timetable": ["جدول الموظفين", "Staff timetable"],
    "staff-discounts": ["خصومات الموظفين", "Staff discounts"],
    "expiring-medicines": ["الأدوية القريبة من الانتهاء", "Expiring medicines"],
    update: ["تحديث", "Update"], updating: ["جارٍ التحديث…", "Updating…"], updated: ["تم تحديث البيانات", "Data updated"], updateFail: ["تعذّر تحديث بعض البيانات", "Some data could not be updated"],
    signout: ["تسجيل الخروج", "Sign out"], role: ["صيدلي", "Pharmacist"],
    gm: ["صباح الخير", "Good morning"], ga: ["نهارك سعيد", "Good afternoon"], ge: ["مساء الخير", "Good evening"],
    sub_overview: ["ملخص سريع لحالة صيدليتك", "A quick look at how your pharmacy is doing"],
    sub_inventory: ["تتبع الكميات وتواريخ الانتهاء وحدود إعادة الطلب", "Track stock, expiry dates and reorder points"],
    sub_attendance: ["ساعات العمل وحضور الفريق", "Work hours and team attendance"],
    sub_notifications: ["كل ما يخص حسابك في مكان واحد", "Everything about your account in one place"],
    sub_account: ["بياناتك وهوية صيدليتك", "Your details and pharmacy identity"],
    "sub_pharmacy-sales": ["فواتير المبيعات ضمن الفترة المحددة", "Sales invoices for the selected period"],
    "sub_restored-invoices": ["فواتير الاسترجاع منفصلة عن المبيعات", "Restored invoices kept separate from sales"],
    "sub_pharmacy-store": ["صافي المبيعات مع استبعاد الفواتير المسترجعة", "Net sales excluding restored invoices"],
    "sub_staff-revenue": ["مقارنة إيرادات المبيعات حسب الموظف", "Compare sales revenue by staff member"],
    "sub_staff-timetable": ["مواعيد الدوام والحضور اليومي", "Work schedules and today’s attendance"],
    "sub_staff-discounts": ["مراجعة تقديرات خصومات التأخير", "Review lateness-based discount estimates"],
    "sub_expiring-medicines": ["الأدوية التي تقترب من تاريخ الانتهاء", "Medicines approaching expiration"],
    q_inventory: ["إدارة المخزون وتواريخ الانتهاء", "Manage stock and expiry dates"],
    q_attendance: ["متابعة ساعات الحضور", "Follow attendance hours"],
    q_account: ["صورتك وشعار الصيدلية", "Your photo and pharmacy logo"],
    cProfile: ["الملف الشخصي", "Profile"], cBrand: ["هوية الصيدلية", "Pharmacy branding"],
    photo: ["الصورة الشخصية", "Profile photo"], logo: ["شعار الصيدلية", "Pharmacy logo"],
    choose: ["اختيار صورة", "Choose image"], replace: ["تغيير الصورة", "Replace image"],
    drop: ["اسحب الصورة هنا أو اضغط للاختيار", "Drag an image here or click to choose"],
    hint: ["JPG / PNG / GIF / WEBP / BMP حتى 8 ميجا — تُحوَّل تلقائيًا إلى WebP لسرعة التحميل", "JPG / PNG / GIF / WEBP / BMP up to 8 MB — converted to WebP automatically for fast loading"],
    fName: ["الاسم", "Name"], fEmail: ["البريد الإلكتروني", "Email"], fPhone: ["الهاتف", "Phone"], fPharmacy: ["الصيدلية", "Pharmacy"],
    uploading: ["جارٍ الرفع…", "Uploading…"], done: ["تم الحفظ بنجاح ✔", "Saved successfully ✔"], fail: ["فشل رفع الصورة", "Upload failed"],
    badType: ["الملف المختار ليس صورة", "That file isn't an image"], tooBig: ["حجم الصورة أكبر من 8 ميجا", "Image is larger than 8 MB"],
    themeDark: ["الوضع الداكن", "Dark mode"], themeLight: ["الوضع الفاتح", "Light mode"],
    remove: ["حذف الصورة", "Remove image"], removed: ["تم حذف الصورة ✔", "Image removed ✔"], confirmRm: ["هل تريد حذف هذه الصورة؟", "Remove this image?"],
    confirmTitle: ["حذف الصورة", "Remove image"], confirmMsg: ["سيتم حذف الصورة والعودة إلى الصورة الافتراضية. لا يمكن التراجع عن هذا الإجراء.", "The image will be deleted and the default will be shown instead. This can't be undone."],
    cancel: ["إلغاء", "Cancel"], yesRemove: ["نعم، احذف", "Yes, remove"],
    pharmacy: ["الصيدلية", "Pharmacy"], pPlace: ["المكان", "Location"], pCreated: ["تاريخ الإنشاء", "Created on"], pSwitch: ["تبديل الصيدلية", "Switch pharmacy"],
    pClose: ["إغلاق", "Close"], pLoading: ["جارٍ التحميل…", "Loading…"],
    delAll: ["حذف الكل", "Delete all"], delAllTitle: ["حذف جميع الإشعارات", "Delete all notifications"],
    delAllMsg: ["سيتم حذف جميع الإشعارات ({n}) نهائيًا. لا يمكن التراجع عن هذا الإجراء.", "All {n} notifications will be permanently deleted. This can't be undone."],
    delAllYes: ["نعم، احذف الكل", "Yes, delete all"], delAllDone: ["تم حذف جميع الإشعارات ✔", "All notifications deleted ✔"],
    pick: ["اختر صيدلية أولًا", "Choose a pharmacy first"],
    fAll: ["الكل", "All"], fUnread: ["غير المقروءة", "Unread"], fRead: ["المقروءة", "Read"],
    markAll: ["تحديد الكل كمقروء", "Mark all as read"], refresh: ["تحديث", "Refresh"], markedAll: ["تم تحديد الكل كمقروء ✔", "All marked as read ✔"],
    caught: ["لا توجد إشعارات", "You're all caught up"], caughtSub: ["سنُعلمك فور وصول أي تنبيه جديد", "We'll let you know as soon as something arrives"],
    noUnread: ["لا توجد إشعارات غير مقروءة", "No unread notifications"], noRead: ["لا توجد إشعارات مقروءة", "No read notifications"],
    newNotif: ["وصلك إشعار جديد", "You have a new notification"],
    alertLow: ["أدوية قاربت على النفاد", "medicines running low"], alertExp: ["أدوية تنتهي خلال 90 يومًا", "medicines expiring within 90 days"],
    review: ["مراجعة", "Review"], allGood: ["كل شيء على ما يرام — لا شيء يحتاج انتباهك الآن", "All good — nothing needs your attention right now"]
  };
  const ar = () => (document.documentElement.lang || "ar").startsWith("ar");
  const t = (k) => (T[k] || [k, k])[ar() ? 0 : 1];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const abs = (u) => (!u ? "" : /^https?:/.test(u) ? u : ORIGIN + u);
  const $ = (s, r = document) => r.querySelector(s);

  const I = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    pill: '<path d="M10.5 20.5l-7-7a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7z"/><path d="M8.5 8.5l7 7"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M18 14.5a5 5 0 0 1 3.5 5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    moon: '<path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z"/>'
  };
  const ico = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  /* ---------- pages ---------- */
  const SEL = {
    profile: ".pharmacist-profile",
    metrics: ".dashboard-metrics",
    inventory: ".inventory-section",
    team: ".team-section",
    attendance: ".attendance-section",
    notif: ".account-notifications",
    reportControls: ".dashboard-report-controls",
    reportStatus: ".dashboard-report-status",
    invoicesReport: ".dashboard-invoices-report",
    storeReport: ".dashboard-store-report",
    revenueReport: ".dashboard-staff-revenue-report",
    timetableReport: ".dashboard-staff-timetable-report",
    discountsReport: ".dashboard-staff-discounts-report",
    expiryReport: ".dashboard-expiry-report"
  };
  const PAGES = {
    overview: { icon: "home", show: ["profile", "metrics"] },
    inventory: { icon: "pill", show: ["inventory"] },
    attendance: { icon: "clock", show: ["attendance"] },
    notifications: { icon: "bell", show: ["notif"] },
    activity: { icon: "clock", show: [] },
    account: { icon: "user", show: [] },
    "pharmacy-sales": { icon: "cal", show: ["reportControls", "reportStatus", "invoicesReport"] },
    "restored-invoices": { icon: "check", show: ["reportControls", "reportStatus", "invoicesReport"] },
    "pharmacy-store": { icon: "pill", show: ["reportControls", "reportStatus", "storeReport"] },
    "staff-revenue": { icon: "users", show: ["reportControls", "reportStatus", "revenueReport"] },
    "staff-timetable": { icon: "clock", show: ["reportStatus", "timetableReport"] },
    "staff-discounts": { icon: "warn", show: ["reportControls", "reportStatus", "discountsReport"] },
    "expiring-medicines": { icon: "warn", show: ["reportStatus", "expiryReport"] }
  };
  const route = () => { const h = location.hash.replace(/^#\/?/, ""); return PAGES[h] ? h : null; };

  /* ---------- styles ---------- */
  const hideRules = Object.entries(PAGES).map(([p, c]) =>
    Object.keys(SEL).filter((k) => !c.show.includes(k)).map((k) => `body[data-pp="${p}"] .staff-manager > ${SEL[k]}`).join(",") + "{display:none!important}").join("\n");

  const css = document.createElement("style");
  css.textContent = `${hideRules}
  .pp-log{display:none}body[data-pp="activity"] .pp-log{display:block}
  .pp-log-row{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--line);color:var(--ink)}
  .pp-log-row small{color:var(--muted)}
  body.pharm-on{padding-left:264px;background:var(--page)}
  html[lang^="ar"] body.pharm-on{padding-left:0;padding-right:264px}
  body.pharm-on .site-header,body.pharm-on .site-footer,body.pharm-on .auth-back,body.pharm-on .auth-brand,body.pharm-on .auth-kicker,
  body.pharm-on #auth-title,body.pharm-on .auth-subtitle,body.pharm-on .staff-manager > h2,body.pharm-on .staff-manager-intro,
  body.pharm-on .staff-manager > .auth-logout,body.pharm-on .auth-screen::before{display:none!important}
  body.pharm-on .auth-screen{display:block;min-height:100vh;padding:0 28px 40px}
  body.pharm-on .auth-card{width:100%!important;max-width:1240px;margin:0 auto;padding:0;border:0;background:none;box-shadow:none;border-radius:0}
  body.pharm-on .staff-manager{margin:0;padding:0;border:0}
  .pp-side{position:fixed;top:0;bottom:0;left:0;width:264px;z-index:60;display:flex;flex-direction:column;padding:18px 14px;color:#fff;
    background:linear-gradient(180deg,#0e3a7d 0%,#08265a 55%,#061b43 100%);box-shadow:4px 0 40px rgb(0 0 0/22%);overflow-y:auto;transition:transform .25s}
  html[lang^="ar"] .pp-side{left:auto;right:0;box-shadow:-4px 0 40px rgb(0 0 0/22%)}
  html[lang^="ar"] body:not(.dark-mode) .pp-side{box-shadow:-4px 0 30px rgb(15 40 90/10%)}
  .pp-side[hidden]{display:none}
  .pp-brand{display:flex;gap:12px;align-items:center;padding:6px 8px 18px;border-bottom:1px solid #ffffff1f;margin-bottom:6px}
  .pp-brand img{width:42px;height:42px;border-radius:12px;object-fit:cover;background:#ffffff26;flex:none}
  .pp-brand b{display:block;font-size:16px}.pp-brand small{display:block;color:#a9c0e0;font-size:12px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pp-grp{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#8fa9cf;margin:18px 10px 6px}
  .pp-link{all:unset;box-sizing:border-box;position:relative;display:flex;gap:12px;align-items:center;width:100%;padding:11px 12px;margin-bottom:2px;
    border-radius:12px;cursor:pointer;color:#dce8fb;font-size:14.5px;transition:background .15s}
  .pp-link:hover{background:#ffffff17;color:#fff}
  .pp-link:focus-visible{outline:2px solid #1cdbba;outline-offset:2px}
  .pp-link.is-active{background:#13c9a8;color:#05264f;font-weight:700}
  .pp-badge{margin-inline-start:auto;min-width:20px;padding:1px 7px;border-radius:999px;background:#ff6b6b;color:#fff;font-size:11px;font-style:normal;text-align:center;font-weight:700}
  .pp-badge[data-b="inventory"]{background:#f5a524;color:#241600}
  .pp-badge[hidden]{display:none}
  .pp-foot{margin-top:auto;padding-top:14px;border-top:1px solid #ffffff1f}
  .pp-me{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;width:100%;padding:8px;border-radius:12px;cursor:pointer;color:#fff}
  .pp-me:hover{background:#ffffff14}.pp-me small{display:block;color:#a9c0e0;font-size:12px}
  .pp-me b{display:block;font-size:14px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pp-av{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#ffffff26;flex:none}
  .pp-out{margin-top:6px;color:#ffb4b4}.pp-out:hover{background:#ff6b6b26;color:#fff}
  .pp-theme{all:unset;box-sizing:border-box;display:flex;gap:12px;align-items:center;width:100%;padding:11px 12px;margin-top:6px;border-radius:12px;cursor:pointer;color:#dce8fb;font-size:14.5px}
  .pp-theme:hover{background:#ffffff17;color:#fff}.pp-theme:focus-visible{outline:2px solid #1cdbba;outline-offset:2px}
  .pp-theme .pp-sun{display:none}body.dark-mode .pp-theme .pp-sun{display:block}body.dark-mode .pp-theme .pp-moon{display:none}
  body:not(.dark-mode) .pp-side{background:#fff;color:#12305f;box-shadow:4px 0 30px rgb(15 40 90/10%);border-inline-end:1px solid #dbe6f3}
  body:not(.dark-mode) .pp-brand,body:not(.dark-mode) .pp-foot{border-color:#dbe6f3}
  body:not(.dark-mode) .pp-brand small,body:not(.dark-mode) .pp-me small{color:#5d7499}
  body:not(.dark-mode) .pp-grp{color:#6b82a8}
  body:not(.dark-mode) .pp-link,body:not(.dark-mode) .pp-theme,body:not(.dark-mode) .pp-me{color:#27456f}
  body:not(.dark-mode) .pp-link:hover,body:not(.dark-mode) .pp-theme:hover,body:not(.dark-mode) .pp-me:hover{background:#eaf2fb;color:#0b2f6b}
  body:not(.dark-mode) .pp-link.is-active{background:#13c9a8;color:#05264f}
  body:not(.dark-mode) .pp-out{color:#c0392b}body:not(.dark-mode) .pp-out:hover{background:#fdeaea;color:#a12a1f}
  .pp-scrim{position:fixed;inset:0;background:rgb(0 0 0/45%);z-index:55;display:none}
  .pp-top{position:sticky;top:0;z-index:40;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;
    padding:18px 0 16px;margin-bottom:20px;background:var(--page);border-bottom:1px solid var(--line)}
  .pp-top h1{margin:0;font-size:24px;color:var(--ink)}.pp-top p{margin:2px 0 0;color:var(--muted);font-size:14px}
  .pp-top-r{display:flex;gap:14px;align-items:center}
  .pp-burger{all:unset;display:none;cursor:pointer;padding:8px;border-radius:10px;border:1px solid var(--line);color:var(--ink)}
  .pp-top .staff-pharmacy-field{margin:0;min-width:200px}
  .pp-chip{display:flex;gap:10px;align-items:center;padding:4px 12px 4px 4px;border:1px solid var(--line);border-radius:999px;background:var(--surface);
    color:var(--ink);text-decoration:none;font-size:14px;font-weight:600}
  .pp-chip .pp-av{width:34px;height:34px;background:var(--mint)}
  .pp-alerts{display:none;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;margin-bottom:18px}
  body[data-pp="overview"] .pp-alerts{display:grid}
  .pp-alert{display:flex;gap:10px;align-items:center;padding:12px 16px;border-radius:14px;border:1px solid;text-decoration:none;color:var(--ink);font-size:14px}
  .pp-alert.warn{background:rgb(245 165 36/12%);border-color:rgb(245 165 36/45%)}.pp-alert.warn svg{color:#f5a524}
  .pp-alert b{font-size:18px}
  .pp-alert u{margin-inline-start:auto;color:var(--teal);text-decoration:none;font-weight:700}
  .pp-alert.ok{grid-column:1/-1;background:rgb(25 164 105/12%);border-color:rgb(25 164 105/40%)}.pp-alert.ok svg{color:#19a469}
  .pp-quick{display:none;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-bottom:22px}
  body[data-pp="overview"] .pp-quick{display:grid}
  .pp-qcard{display:flex;gap:14px;align-items:center;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface);
    color:var(--ink);text-decoration:none;box-shadow:var(--shadow);transition:transform .15s,border-color .15s}
  .pp-qcard:hover{transform:translateY(-2px);border-color:var(--aqua)}
  .pp-qcard i{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--mint);color:var(--teal);flex:none}
  .pp-qcard b{display:block}.pp-qcard small{color:var(--muted)}
  .pp-account{display:none;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px}
  body[data-pp="account"] .pp-account{display:grid}
  .pp-card{padding:22px;border:1px solid var(--line);border-radius:18px;background:var(--surface);box-shadow:var(--shadow)}
  .pp-card h2{margin:0 0 16px;font-size:17px;color:var(--ink)}
  .pp-media{display:flex;gap:18px;align-items:center;margin-bottom:14px}
  .pp-pic{width:104px;height:104px;border-radius:22px;object-fit:cover;background:var(--mint);border:1px solid var(--line);flex:none}
  .pp-pic.round{border-radius:50%}
  .pp-drop{display:flex;flex-direction:column;gap:6px;align-items:center;justify-content:center;text-align:center;padding:18px;flex:1;cursor:pointer;
    border:2px dashed var(--line);border-radius:14px;color:var(--muted);font-size:13.5px;transition:border-color .15s,background .15s}
  .pp-drop:hover,.pp-drop.over{border-color:var(--aqua);background:var(--mint)}
  .pp-drop.busy{opacity:.6;pointer-events:none}.pp-drop svg{color:var(--teal)}.pp-drop strong{color:var(--ink)}
  .pp-rm{all:unset;box-sizing:border-box;display:inline-flex;gap:8px;align-items:center;cursor:pointer;margin:0 0 6px;padding:7px 12px;border:1px solid rgb(192 57 43/45%);border-radius:10px;color:#e0584a;font-size:13.5px}
  .pp-rm:hover{background:rgb(224 88 74/12%)}.pp-rm:focus-visible{outline:2px solid #e0584a;outline-offset:2px}.pp-rm[disabled]{opacity:.5;pointer-events:none}.pp-rm[hidden]{display:none}
  .pp-cf{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:16px;background:rgb(5 20 45/58%);backdrop-filter:blur(5px);animation:ppcf .18s ease-out}
  .pp-cf-box{width:min(420px,100%);padding:26px 24px 20px;border-radius:20px;background:#fff;color:#12305f;border:1px solid #dbe6f3;box-shadow:0 24px 60px rgb(0 0 0/35%);text-align:center;animation:ppcfb .22s cubic-bezier(.2,.9,.3,1.2)}
  body.dark-mode .pp-cf-box{background:#10305e;color:#eaf2ff;border-color:#2a4d86}
  .pp-cf-ico{display:grid;place-items:center;width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:rgb(224 88 74/14%);color:#e0584a}
  .pp-cf-box h3{margin:0 0 8px;font-size:18px}.pp-cf-box p{margin:0 0 22px;font-size:14px;line-height:1.7;color:#5d7499}
  body.dark-mode .pp-cf-box p{color:#a9c0e0}
  .pp-cf-act{display:flex;gap:10px}
  .pp-cf-act button{all:unset;box-sizing:border-box;flex:1;padding:11px 14px;border-radius:12px;cursor:pointer;font-size:14.5px;font-weight:700;text-align:center;transition:background .15s,transform .1s}
  .pp-cf-act button:active{transform:scale(.97)}.pp-cf-act button:focus-visible{outline:2px solid #1cdbba;outline-offset:2px}
  .pp-cf-no{border:1px solid #cfdcee!important;color:#27456f}.pp-cf-no:hover{background:#eaf2fb}
  body.dark-mode .pp-cf-no{border-color:#3a5f9a!important;color:#dce8fb}body.dark-mode .pp-cf-no:hover{background:#ffffff14}
  .pp-cf-yes{background:#d9483b;color:#fff}.pp-cf-yes:hover{background:#bf3a2e}
  @keyframes ppcf{from{opacity:0}to{opacity:1}}@keyframes ppcfb{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
  .pp-sel .staff-pharmacy-field{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);opacity:0;pointer-events:none;margin:0}
  .pp-pchip{all:unset;box-sizing:border-box;display:inline-flex;gap:9px;align-items:center;max-width:240px;padding:4px 12px 4px 4px;border-radius:999px;cursor:pointer;
    background:rgb(19 201 168/14%);border:1px solid rgb(19 201 168/55%);color:#0c8f78;font-size:14px;font-weight:700;transition:background .15s,transform .1s}
  body.dark-mode .pp-pchip{color:#4fe6c6}
  .pp-pchip:hover{background:rgb(19 201 168/24%)}.pp-pchip:active{transform:scale(.97)}.pp-pchip:focus-visible{outline:2px solid #1cdbba;outline-offset:2px}
  .pp-pchip img{width:30px;height:30px;border-radius:9px;object-fit:cover;flex:none;background:#0f4a55}
  .pp-pchip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:4px}
  .pp-pchip svg{flex:none;opacity:.8}
  .pp-pd-pic{width:96px;height:96px;border-radius:22px;object-fit:cover;margin:0 auto 12px;display:block;background:#0f4a55;border:1px solid #dbe6f3}
  body.dark-mode .pp-pd-pic{border-color:#2a4d86}
  .pp-pd-rows{display:grid;gap:10px;margin:0 0 20px;text-align:start}
  .pp-pd-row{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:12px;background:#f1f6fc;font-size:14px}
  body.dark-mode .pp-pd-row{background:#ffffff12}
  .pp-pd-row svg{color:#13c9a8;flex:none}.pp-pd-row small{display:block;color:#6b82a8;font-size:12px}.pp-pd-row b{display:block;word-break:break-word}
  .pp-pd-sw{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:0 0 18px}
  .pp-pd-sw button{all:unset;cursor:pointer;padding:6px 12px;border-radius:999px;font-size:13px;border:1px solid #cfdcee;color:#27456f}
  body.dark-mode .pp-pd-sw button{border-color:#3a5f9a;color:#dce8fb}
  .pp-pd-sw button.on{background:#13c9a8;border-color:#13c9a8;color:#05264f;font-weight:700}
  .pp-pd-ok{background:#13c9a8;color:#05264f}.pp-pd-ok:hover{background:#0fb597}
  .pp-hint{margin:0;color:var(--muted);font-size:12.5px}
  .pp-dl{display:grid;gap:10px;margin:16px 0 0}.pp-dl div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line)}
  .pp-dl dt{color:var(--muted)}.pp-dl dd{margin:0;color:var(--ink);font-weight:600;word-break:break-all}
  /* notifications page */
  .staff-manager > .account-notifications{padding:0;border:0;background:none;box-shadow:none}
  .staff-manager > .account-notifications > h3,.account-notification-empty{display:none!important}
  .pp-nbar{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:16px}
  .pp-tabs{display:inline-flex;padding:4px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}
  .pp-tab{all:unset;cursor:pointer;padding:8px 14px;border-radius:9px;font-size:14px;color:var(--muted)}
  .pp-tab.on{background:var(--aqua);color:#05264f;font-weight:700}.pp-tab em{font-style:normal;opacity:.75;margin-inline-start:6px;font-size:12px}
  .pp-nact{display:flex;gap:8px}
  .pp-btn{all:unset;cursor:pointer;padding:8px 14px;border:1px solid var(--line);border-radius:10px;color:var(--ink);font-size:14px}
  .pp-btn.pp-danger{border-color:rgb(192 57 43/45%);color:#e0584a}.pp-btn.pp-danger:hover:not([disabled]){border-color:#e0584a;background:rgb(224 88 74/12%)}
  .pp-btn:hover:not([disabled]){border-color:var(--aqua)}.pp-btn[disabled]{opacity:.4;cursor:default}
  .staff-manager .account-notification-list{display:grid;gap:10px;list-style:none;margin:0;padding:0}
  .staff-manager .account-notification-card{position:relative;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
  .staff-manager .account-notification-card.is-unread{border-inline-start:4px solid var(--aqua)}
  .staff-manager .account-notification-card.is-unread .account-notification-open{font-weight:800}
  .staff-manager .account-notification-card.is-read{opacity:.7}
  .account-notification-card .account-notification-state.is-received{display:none}
  .account-notification-list[data-f="unread"] .is-read,.account-notification-list[data-f="read"] .is-unread{display:none}
  .pp-nempty{display:none;flex-direction:column;align-items:center;gap:8px;padding:56px 20px;text-align:center;border:1px dashed var(--line);border-radius:18px;color:var(--muted)}
  .pp-nempty.show{display:flex}.pp-nempty i{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:var(--mint);color:var(--teal)}
  .pp-nempty b{color:var(--ink);font-size:17px}
  .pp-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:90;padding:12px 20px;border-radius:12px;background:#0b2f6b;color:#fff;
    box-shadow:0 10px 30px rgb(0 0 0/30%);font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s}
  .pp-toast.show{opacity:1}.pp-toast.err{background:#b3261e}
  body.pharm-on [data-pp-page]{animation:ppfade .25s ease}
  @keyframes ppfade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  .pharmacist-avatar.has-photo{color:transparent;background-size:cover;background-position:center}
  @media(max-width:900px){
    body.pharm-on,html[lang^="ar"] body.pharm-on{padding-left:0;padding-right:0}
    body.pharm-on .auth-screen{padding:0 16px 32px}
    .pp-side{transform:translateX(-100%)}html[lang^="ar"] .pp-side{transform:translateX(100%)}
    body.pp-open .pp-side,html[lang^="ar"] body.pp-open .pp-side{transform:none}body.pp-open .pp-scrim{display:block}
    .pp-burger{display:inline-flex}
    .pp-top .staff-pharmacy-field{min-width:0;flex:1}
    .pp-chip span{display:none}.pp-chip{padding:4px}
  }
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  document.head.append(css);

  /* ---------- DOM ---------- */
  const side = document.createElement("aside"); side.className = "pp-side"; side.hidden = true;
  const scrim = document.createElement("div"); scrim.className = "pp-scrim";
  const toastEl = document.createElement("div"); toastEl.className = "pp-toast"; toastEl.setAttribute("role", "status");
  document.body.append(side, scrim, toastEl);

  const top = document.createElement("header"); top.className = "pp-top";
  const alerts = document.createElement("div"); alerts.className = "pp-alerts";
  const quick = document.createElement("div"); quick.className = "pp-quick";
  const acct = document.createElement("div"); acct.className = "pp-account";
  manager.prepend(acct); manager.prepend(quick); manager.prepend(alerts); manager.prepend(top);

  let S = { avatar: "", brand: "", name: "", email: "", phone: "" };
  let originalTitle = document.title, toastTimer, pendingFilter = null, prevUnread = null, loginAt = 0, nFilter = "all";

  const pid = () => $(".staff-pharmacy-select")?.value || "";
  const pharmacyName = () => $(".staff-pharmacy-select")?.selectedOptions?.[0]?.textContent || "";
  const metric = (k) => parseInt($(`[data-dashboard-metric="${k}"]`)?.textContent, 10) || 0;
  const unread = () => manager.querySelectorAll(":scope > .account-notifications .account-notification-card.is-unread").length;
  const BN = { ar: "فارمورا", en: "Pharmora" };
  const brandName = () => {
    const l = (document.documentElement.lang || "ar").toLowerCase();
    const base = l.split("-")[0];
    try { const tr = typeof translations !== "undefined" ? translations : null; const v = tr && (tr[l]?.brandName || tr[base]?.brandName); if (v) return v; } catch (e) {}
    return BN[base] || BN.en;
  };
  const isDark = () => document.body.classList.contains("dark-mode");
  const paintTheme = () => document.querySelectorAll("[data-pp-theme-label]").forEach((e) => (e.textContent = t(isDark() ? "themeLight" : "themeDark")));
  const toggleTheme = () => {
    const b = document.querySelector(".theme-toggle");
    if (b) b.click();
    else { const d = !isDark(); document.body.classList.toggle("dark-mode", d); try { localStorage.setItem("habbaty-theme", d ? "dark" : "light"); } catch (e) {} }
    paintTheme();
  };
  const syncDir = () => document.body.classList.toggle("pp-rtl", ar());

  const toast = (msg, err) => {
    toastEl.textContent = msg; toastEl.className = "pp-toast show" + (err ? " err" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3800);
  };

  const call = async (path, body, method) => {
    const token = sessionStorage.getItem("habbaty_api_token");
    const r = await fetch(API + path, {
      method: method || (body ? "POST" : "GET"), body, cache: "no-store",
      headers: { Accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(Object.values(j.errors || {}).flat()[0] || j.message || t("fail"));
    return j.data || j;
  };

  /* ---------- builders ---------- */
  function buildSide() {
    side.dir = ar() ? "rtl" : "ltr";
    const link = (p, badge) => `<a class="pp-link" href="#/${p}" data-p="${p}">${ico(PAGES[p].icon)}<span>${t(p)}</span>${badge ? `<em class="pp-badge" data-b="${p}" hidden></em>` : ""}</a>`;
    side.innerHTML = `
      <div class="pp-brand"><img data-brand src="${abs(S.brand) || PH_PHARM}" alt=""><div><b data-bname>${esc(brandName())}</b><small data-pname></small></div></div>
      <nav aria-label="${esc(t("menu"))}">
        <p class="pp-grp">${t("grpMain")}</p>${link("overview")}${link("inventory", 1)}${link("attendance")}
        <p class="pp-grp">${t("grpReports")}</p>${link("pharmacy-sales")}${link("restored-invoices")}${link("pharmacy-store")}${link("staff-revenue")}${link("staff-timetable")}${link("staff-discounts")}${link("expiring-medicines")}
        <p class="pp-grp">${t("grpActivity")}</p>${link("notifications", 1)}${link("activity")}
        <p class="pp-grp">${t("grpAccount")}</p>${link("account")}
      </nav>
      <div class="pp-foot">
        <a class="pp-me" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span><b data-uname></b><small>${t("role")}</small></span></a>
        <button type="button" class="pp-theme" data-pp-theme>${ico("sun").replace("<svg ","<svg class=\"pp-sun\" ")}${ico("moon").replace("<svg ","<svg class=\"pp-moon\" ")}<span data-pp-theme-label></span></button>
        <button type="button" class="pp-link pp-out auth-logout">${ico("logout")}<span>${t("signout")}</span></button>
      </div>`;
    paintDynamic(); markActive(); updateBadges();
  }

  function greeting() {
    const h = new Date().getHours();
    const g = t(h < 12 ? "gm" : h < 18 ? "ga" : "ge");
    const first = (S.name || "").split(/[\s_]+/)[0];
    return first ? `${g}، ${first}` .replace("،", ar() ? "،" : ",") : g;
  }

  function buildTop() {
    const p = route() || "overview";
    const sel = $(".staff-pharmacy-field", manager);
    top.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center">
        <button type="button" class="pp-burger" aria-label="${esc(t("menu"))}">${ico("menu")}</button>
        <div><h1>${esc(p === "overview" ? greeting() : t(p))}</h1><p>${t("sub_" + p)}</p></div>
      </div>
      <div class="pp-top-r"><div class="pp-sel"></div>
        <button type="button" class="pp-btn pp-update"${updating ? " disabled" : ""}>${t(updating ? "updating" : "update")}</button>
        <button type="button" class="pp-pchip" data-pchip aria-haspopup="dialog" title="${esc(t("pharmacy"))}"><img data-brand src="${abs(S.brand) || PH_PHARM}" alt=""><span data-pchip-name></span>${ico("chev", 16)}</button>
        <a class="pp-chip" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span data-uname></span></a></div>`;
    if (sel) $(".pp-sel", top).append(sel);
    $("[data-pchip]", top).onclick = openPharmacy;
    $(".pp-update", top).onclick = updateData;
    const ps = $(".staff-pharmacy-select", top);
    if (ps && !ps.dataset.ppw) { ps.dataset.ppw = "1"; new MutationObserver(paintDynamic).observe(ps, { childList: true }); }
    $(".pp-burger", top).onclick = () => document.body.classList.toggle("pp-open");
    paintDynamic();
  }

  let updating = false;
  async function updateData() {
    if (updating) return;
    updating = true; buildTop();
    let ok = false;
    try {
      ok = await window.pharmoraRefreshData();
      await load();
      updateBadges();
      if (route() === "activity") await buildLog();
    } catch (e) { ok = false; console.error("Pharmora update failed.", e); }
    updating = false; buildTop();
    toast(t(ok ? "updated" : "updateFail"), !ok);
  }

  function buildQuick() {
    quick.innerHTML = ["inventory", "attendance", "account"].map((p) =>
      `<a class="pp-qcard" href="#/${p}"><i>${ico(PAGES[p].icon, 22)}</i><span><b>${t(p)}</b><small>${t("q_" + p)}</small></span></a>`).join("");
  }

  function buildAlerts() {
    const low = metric("low_stock_count"), exp = metric("expiring_soon_count");
    const a = (f, n, k) => `<a class="pp-alert warn" href="#/inventory" data-f="${f}">${ico("pill", 20)}<b>${n}</b><span>${t(k)}</span><u>${t("review")}</u></a>`;
    alerts.innerHTML = (low ? a("low_stock", low, "alertLow") : "") + (exp ? a("expiring", exp, "alertExp") : "")
      || `<div class="pp-alert ok">${ico("check", 20)}<span>${t("allGood")}</span></div>`;
  }

  function buildAccount() {
    const dz = (kind, label) => `
      <label class="pp-drop" data-kind="${kind}">${ico("upload", 22)}
        <strong>${S[kind] ? t("replace") : t("choose")}</strong><span>${t("drop")}</span>
        <input type="file" accept="image/*" hidden aria-label="${esc(label)}"></label>`;
    const rm = (kind) => S[kind] ? `<button type="button" class="pp-rm" data-rm="${kind}">${ico("trash", 16)}<span>${t("remove")}</span></button>` : "";
    acct.innerHTML = `
      <section class="pp-card" data-pp-page><h2>${t("cProfile")}</h2>
        <div class="pp-media"><img class="pp-pic round" data-av src="${abs(S.avatar) || PH_USER}" alt="${esc(t("photo"))}">${dz("avatar", t("photo"))}</div>
        <p class="pp-hint">${t("hint")}</p>${rm("avatar")}
        <dl class="pp-dl">
          <div><dt>${t("fName")}</dt><dd>${esc(S.name) || "—"}</dd></div>
          <div><dt>${t("fEmail")}</dt><dd dir="ltr">${esc(S.email) || "—"}</dd></div>
          <div><dt>${t("fPhone")}</dt><dd dir="ltr">${esc(S.phone) || "—"}</dd></div>
        </dl></section>
      <section class="pp-card" data-pp-page><h2>${t("cBrand")}</h2>
        <div class="pp-media"><img class="pp-pic" data-brand src="${abs(S.brand) || PH_PHARM}" alt="${esc(t("logo"))}">${dz("brand", t("logo"))}</div>
        <p class="pp-hint">${t("hint")}</p>${rm("brand")}
        <dl class="pp-dl"><div><dt>${t("fPharmacy")}</dt><dd>${esc(pharmacyName()) || "—"}</dd></div></dl></section>`;
    acct.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => removeImage(b.dataset.rm, b)));
    acct.querySelectorAll(".pp-drop").forEach((z) => {
      const input = $("input", z);
      input.onchange = () => { if (input.files[0]) upload(z.dataset.kind, input.files[0], z); input.value = ""; };
      ["dragenter", "dragover"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.add("over"); }));
      ["dragleave", "drop"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.remove("over"); }));
      z.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) upload(z.dataset.kind, f, z); });
    });
  }

  const fmtDate = (v) => {
    if (!v) return "—";
    const d = new Date(String(v).replace(" ", "T"));
    if (isNaN(d)) return String(v);
    try { return new Intl.DateTimeFormat(document.documentElement.lang || "ar", { year: "numeric", month: "long", day: "numeric" }).format(d); } catch (e) { return d.toLocaleDateString(); }
  };
  const placeOf = (p) => {
    const parts = [p.address, p.street, p.city, p.state, p.governorate, p.region, p.country, p.location].filter((x) => x && typeof x === "string");
    return [...new Set(parts)].join("، ").replace(/،/g, ar() ? "،" : ",") || "—";
  };

  async function openPharmacy() {
    const sel = $(".staff-pharmacy-select");
    if (!sel || !sel.value) return toast(t("pick"), true);
    const prev = document.activeElement;
    const o = document.createElement("div"); o.className = "pp-cf"; o.dir = ar() ? "rtl" : "ltr";
    let list = [];
    const close = () => { document.removeEventListener("keydown", key, true); o.remove(); prev?.focus?.(); };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    const render = async () => {
      const id = sel.value;
      o.innerHTML = `<div class="pp-cf-box" role="dialog" aria-modal="true" aria-label="${esc(t("pharmacy"))}"><p>${t("pLoading")}</p></div>`;
      const [pr, im] = await Promise.allSettled([list.length ? Promise.resolve(list) : call("/pharmacies?limit=100"), call("/me/images?pharmacy_id=" + id)]);
      if (pr.status === "fulfilled") list = Array.isArray(pr.value) ? pr.value : pr.value.data || [];
      const ph = list.find((x) => String(x.id) === String(id)) || {};
      const brand = im.status === "fulfilled" && im.value.brand_url ? abs(im.value.brand_url) : "";
      const name = ph.name || pharmacyName();
      const others = [...sel.options];
      o.innerHTML = `<div class="pp-cf-box" role="dialog" aria-modal="true" aria-labelledby="pp-pd-t">
        <img class="pp-pd-pic" src="${brand || PH_PHARM}" alt="">
        <h3 id="pp-pd-t">${esc(name)}</h3>
        <div class="pp-pd-rows" style="margin-top:16px">
          <div class="pp-pd-row">${ico("pin", 20)}<span><small>${t("pPlace")}</small><b>${esc(placeOf(ph))}</b></span></div>
          <div class="pp-pd-row">${ico("cal", 20)}<span><small>${t("pCreated")}</small><b>${esc(fmtDate(ph.created_at))}</b></span></div>
        </div>
        ${others.length > 1 ? `<div class="pp-pd-sw" aria-label="${esc(t("pSwitch"))}">${others.map((op) => `<button type="button" data-v="${esc(op.value)}" class="${op.value === id ? "on" : ""}">${esc(op.textContent)}</button>`).join("")}</div>` : ""}
        <div class="pp-cf-act"><button type="button" class="pp-pd-ok">${t("pClose")}</button></div></div>`;
      $(".pp-pd-ok", o).onclick = close; $(".pp-pd-ok", o).focus();
      o.querySelectorAll(".pp-pd-sw button").forEach((b) => (b.onclick = () => {
        if (b.dataset.v === sel.value) return;
        sel.value = b.dataset.v; sel.dispatchEvent(new Event("change", { bubbles: true })); render();
      }));
    };
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    document.addEventListener("keydown", key, true);
    document.body.append(o);
    render();
  }

  function ppConfirm(title, msg, yes, no) {
    return new Promise((res) => {
      const prev = document.activeElement;
      const o = document.createElement("div"); o.className = "pp-cf"; o.dir = ar() ? "rtl" : "ltr";
      o.innerHTML = `<div class="pp-cf-box" role="alertdialog" aria-modal="true" aria-labelledby="pp-cf-t" aria-describedby="pp-cf-m">
        <div class="pp-cf-ico">${ico("trash", 26)}</div><h3 id="pp-cf-t">${esc(title)}</h3><p id="pp-cf-m">${esc(msg)}</p>
        <div class="pp-cf-act"><button type="button" class="pp-cf-no">${esc(no)}</button><button type="button" class="pp-cf-yes">${esc(yes)}</button></div></div>`;
      const done = (v) => { document.removeEventListener("keydown", key, true); o.remove(); prev?.focus?.(); res(v); };
      const key = (e) => { if (e.key === "Escape") { e.preventDefault(); done(false); } };
      o.addEventListener("click", (e) => { if (e.target === o) done(false); });
      o.querySelector(".pp-cf-no").onclick = () => done(false);
      o.querySelector(".pp-cf-yes").onclick = () => done(true);
      document.addEventListener("keydown", key, true);
      document.body.append(o); o.querySelector(".pp-cf-no").focus();
    });
  }

  async function removeImage(kind, btn) {
    if (kind === "brand" && !pid()) return toast(t("pick"), true);
    if (!(await ppConfirm(t("confirmTitle"), t("confirmMsg"), t("yesRemove"), t("cancel")))) return;
    btn.disabled = true;
    try {
      await call(kind === "avatar" ? "/me/avatar" : `/pharmacies/${pid()}/brand-image`, null, "DELETE");
      S[kind] = "";
      const av = $(".pharmacist-avatar");
      if (kind === "avatar" && av) { av.classList.remove("has-photo"); av.style.backgroundImage = ""; }
      buildSide(); buildTop(); buildAccount(); paintDynamic(); toast(t("removed"));
    } catch (e) { btn.disabled = false; toast(e.message || t("fail"), true); }
  }

  /* ---------- smart notifications page ---------- */
  function relTimes(list) {
    const rtf = new Intl.RelativeTimeFormat(document.documentElement.lang || "ar", { numeric: "auto" });
    list.querySelectorAll("time[datetime]:not([data-rel])").forEach((tm) => {
      const d = new Date(tm.dateTime); if (isNaN(d)) return;
      tm.dataset.rel = "1"; tm.title = tm.textContent;
      const s = (d - Date.now()) / 1000, a = Math.abs(s);
      if (a < 60) tm.textContent = rtf.format(0, "second");
      else if (a < 3600) tm.textContent = rtf.format(Math.round(s / 60), "minute");
      else if (a < 86400) tm.textContent = rtf.format(Math.round(s / 3600), "hour");
      else if (a < 604800) tm.textContent = rtf.format(Math.round(s / 86400), "day");
    });
  }

  function enhanceNotifs() {
    const sec = manager.querySelector(":scope > .account-notifications"); if (!sec) return;
    const list = $(".account-notification-list", sec); if (!list) return;
    const cards = list.querySelectorAll(".account-notification-card").length;
    const un = list.querySelectorAll(".account-notification-card.is-unread").length, rd = cards - un;
    let bar = $(".pp-nbar", sec), empty = $(".pp-nempty", sec);
    if (!bar) { bar = document.createElement("div"); bar.className = "pp-nbar"; sec.insertBefore(bar, sec.querySelector("h3")?.nextSibling || list); }
    if (!empty) { empty = document.createElement("div"); empty.className = "pp-nempty"; list.after(empty); }
    const tab = (k, n) => `<button type="button" class="pp-tab${nFilter === k ? " on" : ""}" data-nf="${k}">${t(k === "all" ? "fAll" : k === "unread" ? "fUnread" : "fRead")}<em>${n}</em></button>`;
    bar.innerHTML = `<div class="pp-tabs" role="tablist">${tab("all", cards)}${tab("unread", un)}${tab("read", rd)}</div>
      <div class="pp-nact"><button type="button" class="pp-btn" data-nact="refresh">${t("refresh")}</button>
      <button type="button" class="pp-btn" data-nact="markall"${un ? "" : " disabled"}>${t("markAll")}</button>
       <button type="button" class="pp-btn pp-danger" data-nact="delall"${cards ? "" : " disabled"}>${t("delAll")}</button></div>`;
    list.dataset.f = nFilter;
    const none = !cards ? ["caught", "caughtSub"] : nFilter === "unread" && !un ? ["noUnread", ""] : nFilter === "read" && !rd ? ["noRead", ""] : null;
    empty.classList.toggle("show", !!none);
    empty.innerHTML = none ? `<i>${ico(!cards || nFilter === "unread" ? "check" : "bell", 30)}</i><b>${t(none[0])}</b>${none[1] ? `<span>${t(none[1])}</span>` : ""}` : "";
    relTimes(list);
  }

  manager.addEventListener("click", async (e) => {
    const tabBtn = e.target.closest?.(".pp-tab");
    if (tabBtn) { nFilter = tabBtn.dataset.nf; enhanceNotifs(); return; }
    const act = e.target.closest?.("[data-nact]");
    if (act?.dataset.nact === "refresh") window.pharmoraNotifications?.reload?.();
    if (act?.dataset.nact === "markall" && !act.disabled) {
      act.disabled = true;
      try { await window.pharmoraNotifications?.markAllRead?.(); toast(t("markedAll")); } catch (_) { toast(t("fail"), true); }
      enhanceNotifs(); updateBadges();
    }
    if (act?.dataset.nact === "delall" && !act.disabled) {
      const n = manager.querySelectorAll(":scope > .account-notifications .account-notification-card").length;
      if (!n) return;
      if (!(await ppConfirm(t("delAllTitle"), t("delAllMsg").replace("{n}", n), t("delAllYes"), t("cancel")))) return;
      act.disabled = true;
      try {
        await call("/notifications", null, "DELETE");
        await window.pharmoraNotifications?.reload?.();
        toast(t("delAllDone"));
      } catch (err) { act.disabled = false; toast(err.message || t("fail"), true); }
      enhanceNotifs(); updateBadges();
    }
    const al = e.target.closest?.(".pp-alert[data-f]");
    if (al) pendingFilter = al.dataset.f;
  });

  /* ---------- state painting ---------- */
  function paintDynamic() {
    document.querySelectorAll("[data-uname]").forEach((e) => (e.textContent = S.name || "…"));
    document.querySelectorAll("img[data-av]").forEach((e) => (e.src = abs(S.avatar) || PH_USER));
    document.querySelectorAll("img[data-brand]").forEach((e) => (e.src = abs(S.brand) || PH_PHARM));
    document.querySelectorAll("[data-bname]").forEach((e) => (e.textContent = brandName()));
    paintTheme();
    document.querySelectorAll("[data-pchip-name]").forEach((e) => (e.textContent = pharmacyName() || "…"));
    document.querySelectorAll("[data-pname]").forEach((e) => (e.textContent = pharmacyName()));
    const av = $(".pharmacist-avatar");
    if (av && S.avatar) { av.classList.add("has-photo"); av.style.backgroundImage = `url("${abs(S.avatar)}")`; }
  }

  function markActive() {
    const p = route() || "overview";
    side.querySelectorAll(".pp-link[data-p]").forEach((a) => {
      const on = a.dataset.p === p; a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
  }

  function setTitle() {
    if (manager.hidden) return;
    const n = unread();
    document.title = `${n ? `(${n}) ` : ""}${t(route() || "overview")} · Pharmora`;
  }

  function updateBadges() {
    const n = unread();
    const set = (k, v) => { const b = $(`[data-b="${k}"]`, side); if (b) { b.textContent = v > 99 ? "99+" : v; b.hidden = !v; } };
    set("inventory", metric("low_stock_count") + metric("expiring_soon_count"));
    set("notifications", n);
    if (prevUnread !== null && n > prevUnread && Date.now() - loginAt > 8000 && route() !== "notifications") toast(t("newNotif"));
    prevUnread = n; setTitle(); buildAlerts(); enhanceNotifs();
  }

  /* ---------- routing ---------- */
  const log = document.createElement("div"); log.className = "pp-log";
  manager.append(log);
  const ACT = {
    "medicine.created": ["أضاف منتجًا", "added a product"], "medicine.updated": ["عدّل منتجًا", "edited a product"],
    "medicine.deleted": ["حذف منتجًا", "deleted a product"], "staff.created": ["أضاف موظفًا", "added a staff member"],
    "staff.account_deleted": ["حذف موظفًا", "removed a staff member"], "staff.permissions_updated": ["عدّل صلاحيات", "changed permissions of"],
    "staff_attendance_settings_updated": ["عدّل إعدادات الحضور", "updated attendance settings"],
    "staff_schedule_updated": ["حدّث جدول", "updated the schedule for"],
    "staff.qr_badge_issued": ["أصدر بطاقة QR", "issued a QR badge for"], "staff.qr_badge_reissued": ["أعاد إصدار بطاقة QR", "reissued a QR badge for"],
    "staff.qr_badge_revoked": ["ألغى بطاقة QR", "revoked a QR badge of"],
    "sale.restored": ["استرجع فاتورة", "restored invoice"],
    "sale.refunded": ["استرجع فاتورة", "restored invoice"]
  };
  async function buildLog() {
    const id = typeof selectedPharmacyId !== "undefined" ? selectedPharmacyId : null;
    const card = document.createElement("section"); card.className = "pp-card";
    log.replaceChildren(card);
    if (!id) return;
    const add = (tag, text, parent) => { const n = document.createElement(tag); n.textContent = text; parent.append(n); return n; };
    try {
      const rows = await call(`/pharmacies/${id}/activity`);
      if (!rows.length) return void add("p", ar() ? "لا توجد تعديلات بعد" : "No changes yet", card);
      rows.forEach((r) => {
        const row = add("div", "", card); row.className = "pp-log-row";
        const what = add("span", "", row);
        add("b", r.actor || (ar() ? "حساب محذوف" : "Deleted account"), what);
        what.append(` ${(ACT[r.action] || [r.action, r.action])[ar() ? 0 : 1]} ${r.subject || ""}`);
        add("small", new Date(r.at).toLocaleString(ar() ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }), row);
      });
    } catch (e) { add("p", e.message, card); }
  }
  manager.addEventListener("change", (e) => { if (route() === "activity" && e.target.matches(".staff-pharmacy-select")) setTimeout(buildLog); });
  document.addEventListener("change", (e) => { if (route() === "activity" && e.target.closest(".pp-top .staff-pharmacy-select")) setTimeout(buildLog); });

  function apply() {
    if (manager.hidden) return;
    let p = route();
    if (!p) { history.replaceState(history.state, "", location.pathname + location.search + "#/overview"); p = "overview"; }
    document.body.dataset.pp = p; syncDir();
    buildTop(); markActive(); setTitle();
    document.body.classList.remove("pp-open");
    if (p === "account") buildAccount();
    if (p === "activity") buildLog();
    if (p === "inventory" && pendingFilter) {
      const sel = $(".inventory-status");
      if (sel) { sel.value = pendingFilter; sel.dispatchEvent(new Event("change", { bubbles: true })); }
      pendingFilter = null;
    }
    if (p === "notifications") window.pharmoraNotifications?.reload?.();
    window.scrollTo({ top: 0 });
    manager.querySelectorAll(":scope > section,:scope > .dashboard-metrics").forEach((e) => e.setAttribute("data-pp-page", ""));
  }

  function sync() {
    const on = !manager.hidden;
    side.hidden = !on;
    document.body.classList.toggle("pharm-on", on);
    if (!on) {
      delete document.body.dataset.pp; document.body.classList.remove("pp-open", "pp-rtl");
      document.title = originalTitle; prevUnread = null; return;
    }
    if (!/· Pharmora$/.test(document.title)) originalTitle = document.title;
    loginAt = Date.now(); syncDir(); buildSide(); buildQuick(); apply(); load();
  }

  /* ---------- data + uploads ---------- */
  async function load() {
    const [me, im] = (await Promise.allSettled([call("/me"), call("/me/images" + (pid() ? "?pharmacy_id=" + pid() : ""))]))
      .map((r) => (r.status === "fulfilled" ? r.value : {}));
    const u = me.user || {};
    S = { avatar: im.avatar_url || "", brand: im.brand_url || "", name: u.name || S.name, email: u.email || S.email, phone: u.phone || S.phone };
    buildSide(); buildTop(); if (route() === "account") buildAccount(); paintDynamic();
  }

  async function upload(kind, file, zone) {
    if (!file.type.startsWith("image/")) return toast(t("badType"), true);
    if (file.size > MAX) return toast(t("tooBig"), true);
    if (kind === "brand" && !pid()) return toast(t("pick"), true);
    const fd = new FormData(); fd.append("image", file);
    zone.classList.add("busy"); toast(t("uploading"));
    try {
      const d = await call(kind === "avatar" ? "/me/avatar" : `/pharmacies/${pid()}/brand-image`, fd);
      S[kind] = (d[kind === "avatar" ? "avatar_url" : "brand_url"] || "") + "?t=" + Date.now();
      buildSide(); buildTop(); buildAccount(); paintDynamic(); toast(t("done"));
    } catch (e) { zone.classList.remove("busy"); toast(e.message || t("fail"), true); }
  }

  /* ---------- wiring ---------- */
  side.addEventListener("click", (e) => { if (e.target.closest("[data-pp-theme]")) toggleTheme(); });
  new MutationObserver(paintTheme).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(sync).observe(manager, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(() => { if (!manager.hidden) { syncDir(); buildSide(); buildQuick(); apply(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  const watch = (el, o) => el && new MutationObserver(updateBadges).observe(el, o);
  watch($(".dashboard-metrics", manager), { childList: true, characterData: true, subtree: true });
  watch($(".staff-manager > .account-notifications .account-notification-list"), { childList: true });
  const prof = $(".pharmacist-profile", manager);
  if (prof) new MutationObserver(paintDynamic).observe(prof, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("hashchange", apply);
  scrim.onclick = () => document.body.classList.remove("pp-open");
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.body.classList.remove("pp-open"); });
  document.addEventListener("change", (e) => { if (e.target.matches?.(".staff-pharmacy-select")) { load(); paintDynamic(); } });
  const poll = () => { if (!manager.hidden && document.visibilityState === "visible") window.pharmoraNotifications?.reload?.(); };
  setInterval(poll, 60000);
  document.addEventListener("visibilitychange", poll);
  sync();
})();
