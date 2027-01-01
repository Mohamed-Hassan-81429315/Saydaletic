(() => {
  const root = document.querySelector(".staff-signed-in");
  if (!root) return;

  const API = (window.HABBATY_API_BASE_URL || "/api/v1").replace(/\/+$/, "");
  const ORIGIN = new URL(API, location.href).origin;
  const MAX = 8 * 1024 * 1024, TARGET = 8;
  const svgUri = (b) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${b}</svg>`);
  const PH_USER = svgUri('<rect width="96" height="96" fill="#14407f"/><circle cx="48" cy="35" r="16" fill="#8fb4e8"/><path d="M15 90c2-19 15-29 33-29s31 10 33 29z" fill="#8fb4e8"/>');
  const PH_PHARM = svgUri('<rect width="96" height="96" fill="#0f4a5c"/><path d="M48 12v74" stroke="#d6eef7" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M48 76c-16 0-16-12 0-14s16-12 0-14-16-12 0-14" stroke="#1cdbba" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="52" cy="22" r="5" fill="#1cdbba"/><path d="M38 14h20" stroke="#d6eef7" stroke-width="4" stroke-linecap="round"/>');

  const T = {
    menu: ["القائمة", "Menu"], grpMain: ["عملي", "My work"], grpActivity: ["النشاط", "Activity"], grpAccount: ["الحساب", "Account"],
    overview: ["نظرة عامة", "Overview"], attendance: ["حضوري", "My attendance"], notifications: ["الإشعارات", "Notifications"], account: ["حسابي", "My account"],
    signout: ["تسجيل الخروج", "Sign out"], role: ["موظف صيدلية", "Pharmacy staff"],
    pos: ["نقطة البيع", "Point of sale"],
    gm: ["صباح الخير", "Good morning"], ga: ["نهارك سعيد", "Good afternoon"], ge: ["مساء الخير", "Good evening"],
    sub_overview: ["ملخص يومك وأدائك هذا الشهر", "Your day and your month at a glance"],
    sub_attendance: ["ساعات العمل وأيام الحضور", "Work hours and attendance days"],
    sub_notifications: ["رسائل وتنبيهات الصيدلية", "Messages and alerts from your pharmacy"],
    sub_account: ["بياناتك وصورتك الشخصية", "Your details and profile photo"],
    grpTools: ["أدواتي", "My tools"], inventory: ["المخزون", "Inventory"], messages: ["الرسائل", "Messages"],
    sub_inventory: ["أدوية الصيدلية حسب صلاحياتك", "Pharmacy products, based on your permissions"],
    sub_messages: ["إرسال رسالة مباشرة", "Send a direct message"],
    themeLight: ["الوضع الفاتح", "Light mode"], themeDark: ["الوضع الداكن", "Dark mode"],
    live: ["الجلسة نشطة", "Session active"], todayH: ["ساعات اليوم", "Hours today"], avgH: ["متوسط الساعات / يوم عمل", "Avg hours / work day"],
    days: ["أيام العمل هذا الشهر", "Work days this month"], ofTarget: ["من هدف 8 ساعات", "of an 8-hour target"],
    left: ["تبقّى %s لإكمال هدف اليوم", "%s left to reach today's target"], reached: ["أكملت هدف اليوم 🎉", "You've reached today's target 🎉"],
    nodata: ["لا توجد بيانات بعد", "No data yet"], latest: ["آخر الإشعارات", "Latest notifications"], viewAll: ["عرض الكل", "View all"],
    noNotifs: ["لا توجد إشعارات جديدة", "You're all caught up"], goNotifs: ["إشعاراتي", "My notifications"], goAtt: ["تفاصيل حضوري", "Attendance details"], goAcct: ["صورتي وبياناتي", "Photo and details"],
    dayPart: ["اليوم", "Today"], monthPart: ["هذا الشهر", "This month"], daysSoFar: ["من %s يوم مضى في الشهر", "of %s days so far this month"],
    policyT: ["كيف يُحتسب حضورك؟", "How is attendance counted?"],
    policy: ["يبدأ الحضور من لحظة تسجيل الدخول، ويُفحص نشاطك كل دقيقة، وتنتهي الجلسة بعد 15 دقيقة دون نشاط. عدم وجود تسجيل دخول لا يعني الغياب.",
             "Attendance starts when you sign in. Your activity is checked every minute and the session ends after 15 minutes of inactivity. “No sign-in recorded” does not mean absent."],
    cProfile: ["الملف الشخصي", "Profile"], photo: ["الصورة الشخصية", "Profile photo"],
    choose: ["اختيار صورة", "Choose image"], replace: ["تغيير الصورة", "Replace image"],
    drop: ["اسحب الصورة هنا أو اضغط للاختيار", "Drag an image here or click to choose"],
    hint: ["JPG / PNG / GIF / WEBP / BMP حتى 8 ميجا — تُحوَّل تلقائيًا إلى WebP", "JPG / PNG / GIF / WEBP / BMP up to 8 MB — converted to WebP automatically"],
    remove: ["حذف الصورة", "Remove image"], removed: ["تم حذف الصورة ✔", "Image removed ✔"],
    cfTitle: ["حذف الصورة", "Remove image"], cfMsg: ["سيتم حذف صورتك والعودة إلى الصورة الافتراضية. لا يمكن التراجع عن هذا الإجراء.", "Your photo will be deleted and the default shown instead. This can't be undone."],
    cfYes: ["نعم، احذف", "Yes, remove"], cancel: ["إلغاء", "Cancel"], save: ["حفظ", "Save"], pickAnother: ["اختر صورة", "Choose image"],
    adjHint: ["اسحب لتحريك الصورة، واستخدم الشريط للتكبير", "Drag to move the photo, use the slider to zoom"],
    fName: ["الاسم", "Name"], fEmail: ["البريد الإلكتروني", "Email"], fPhone: ["الهاتف", "Phone"], fPharmacy: ["الصيدلية", "Pharmacy"],
    uploading: ["جارٍ الرفع…", "Uploading…"], done: ["تم الحفظ بنجاح ✔", "Saved successfully ✔"], fail: ["فشل رفع الصورة", "Upload failed"],
    badType: ["الملف المختار ليس صورة", "That file isn't an image"], tooBig: ["حجم الصورة أكبر من 8 ميجا", "Image is larger than 8 MB"],
    fAll: ["الكل", "All"], fUnread: ["غير المقروءة", "Unread"], fRead: ["المقروءة", "Read"],
    markAll: ["تحديد الكل كمقروء", "Mark all as read"], refresh: ["تحديث", "Refresh"], markedAll: ["تم تحديد الكل كمقروء ✔", "All marked as read ✔"],
    caught: ["لا توجد إشعارات", "You're all caught up"], caughtSub: ["سنُعلمك فور وصول أي تنبيه جديد", "We'll let you know as soon as something arrives"],
    noUnread: ["لا توجد إشعارات غير مقروءة", "No unread notifications"], noRead: ["لا توجد إشعارات مقروءة", "No read notifications"],
    newNotif: ["وصلك إشعار جديد", "You have a new notification"], h: ["س", "h"], m: ["د", "m"]
  };
  const ar = () => (document.documentElement.lang || "ar").startsWith("ar");
  const t = (k) => (T[k] || [k, k])[ar() ? 0 : 1];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const abs = (u) => (!u ? "" : /^https?:/.test(u) ? u : ORIGIN + u);
  const $ = (s, r = document) => r.querySelector(s);
  const I = {
    box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    mail: '<path d="M3 5h18v14H3z"/><path d="M3 7l9 6 9-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
    moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
    pos: '<path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 1.9-1.4L21 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>', zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>', check: '<path d="M4 12l5 5L20 6"/>'
  };
  const ico = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  const PAGES = { overview: "home", attendance: "clock", notifications: "bell", account: "user", inventory: "box", messages: "mail" };
  // Sidebar tools appear only when the matching permission is granted.
  const TOOLS = { inventory: "medicines.view", pos: "pos.sell", messages: "messages.send" };
  const allowed = (p) => !TOOLS[p] || !!S.perms?.includes(TOOLS[p]);
  const route = () => { const h = location.hash.replace(/^#\/?/, ""); return PAGES[h] ? h : null; };

  /* ---------- styles (shell classes pp-* come from pharmacist-sidebar.js) ---------- */
  const css = document.createElement("style");
  css.textContent = `
  body.staff-on{padding-left:264px;background:var(--page)}
  body.staff-on.pp-rtl{padding-left:0;padding-right:264px}
  body.staff-on .site-header,body.staff-on .site-footer,body.staff-on .auth-back,body.staff-on .auth-brand,body.staff-on .auth-kicker,
  body.staff-on #auth-title,body.staff-on .auth-subtitle,body.staff-on .staff-signed-in > p[data-i18n="staffSignedIn"],
  body.staff-on .staff-signed-in > .staff-attendance-summary,body.staff-on .staff-signed-in > .auth-logout,body.staff-on .auth-screen::before{display:none!important}
  body.staff-on .auth-screen{display:block;min-height:100vh;padding:0 28px 40px}
  body.staff-on .auth-card{width:100%!important;max-width:1240px;margin:0 auto;padding:0;border:0;background:none;box-shadow:none;border-radius:0}
  body.staff-on .staff-signed-in{margin:0;padding:0;border:0}
  .sp-ov,.sp-att,.sp-acct{display:none;gap:16px}
  body[data-sp="overview"] .sp-ov{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
  body[data-sp="attendance"] .sp-att{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}
  body[data-sp="inventory"] .sp-tools,body[data-sp="messages"] .sp-tools{display:block}.sp-tools{display:none}
  body[data-sp="account"] .sp-acct{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr))}
  body:not([data-sp="notifications"]) .staff-signed-in > .account-notifications{display:none!important}
  .sp-full{grid-column:1/-1}
  .sp-hero{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:22px;border-radius:20px;color:#fff;
    background:linear-gradient(135deg,#0e3a7d,#0f8f8a);box-shadow:var(--shadow)}
  .sp-hero img{width:68px;height:68px;border-radius:50%;object-fit:cover;background:#ffffff26;border:2px solid #ffffff55}
  .sp-hero h2{margin:0;font-size:22px}.sp-hero p{margin:4px 0 0;opacity:.85;font-size:14px}
  .sp-live{margin-inline-start:auto;display:inline-flex;gap:8px;align-items:center;padding:7px 14px;border-radius:999px;background:#ffffff22;font-size:13px;font-weight:600}
  .sp-live i{width:9px;height:9px;border-radius:50%;background:#38e8a6;box-shadow:0 0 0 0 #38e8a688;animation:sppulse 1.8s infinite}
  @keyframes sppulse{70%{box-shadow:0 0 0 9px #38e8a600}100%{box-shadow:0 0 0 0 #38e8a600}}
  .sp-ring{display:flex;gap:18px;align-items:center}
  .sp-ring svg{width:120px;height:120px;flex:none;transform:rotate(-90deg)}
  .sp-ring circle{fill:none;stroke-width:10;stroke-linecap:round}
  .sp-ring .bg{stroke:var(--line)}.sp-ring .fg{stroke:var(--aqua);transition:stroke-dasharray .6s ease}
  .sp-ring b{display:block;font-size:26px;color:var(--ink)}.sp-ring small{display:block;color:var(--muted);margin-top:4px}
  .sp-ring .msg{margin-top:10px;font-size:13.5px;color:var(--ink)}
  .sp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
  .sp-kpi{padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--surface)}
  .sp-kpi small{display:block;color:var(--muted);font-size:12.5px;min-height:32px}.sp-kpi b{display:block;font-size:24px;color:var(--ink);margin-top:6px}
  .sp-nl{display:grid;gap:8px;margin:0;padding:0;list-style:none}
  .sp-n{all:unset;box-sizing:border-box;width:100%;display:flex;gap:10px;align-items:center;padding:11px 12px;border-radius:12px;border:1px solid var(--line);cursor:pointer;color:var(--ink);font-size:14px}
  .sp-n:hover{border-color:var(--aqua)}.sp-n.u b{font-weight:800}.sp-n.u::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--aqua);flex:none}
  .sp-n b{font-weight:500;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sp-n small{color:var(--muted);flex:none}
  .sp-empty{display:flex;gap:10px;align-items:center;color:var(--muted);padding:10px 0}.sp-empty svg{color:#19a469}
  .sp-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.sp-head h2{margin:0}.sp-head a{color:var(--teal);text-decoration:none;font-size:14px;font-weight:600}
  .sp-bar{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin:12px 0 8px}.sp-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,var(--aqua),var(--teal));transition:width .6s ease}
  .sp-big{font-size:32px;font-weight:800;color:var(--ink)}.sp-note{color:var(--muted);font-size:13.5px;margin:0}
  .staff-signed-in > .account-notifications{padding:0;border:0;background:none;box-shadow:none}
  .staff-signed-in > .account-notifications > h2,.staff-signed-in .notification-receipt{display:none!important}
  .staff-signed-in .account-notification-list{display:grid;gap:10px;list-style:none;margin:0;padding:0}
  .staff-signed-in .account-notification-card{position:relative;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--surface)}
  .staff-signed-in .account-notification-card.is-unread{border-inline-start:4px solid var(--aqua)}
  .staff-signed-in .account-notification-card.is-unread .account-notification-open{font-weight:800}
  .staff-signed-in .account-notification-card.is-read{opacity:.7}
  body.staff-on .sperm-page{padding:22px}
  body.staff-on .sperm-page :is(input,select,textarea){box-sizing:border-box;width:100%;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:11px 12px}
  body.staff-on .sperm-page :is(input,select,textarea):focus{outline:2px solid var(--aqua);outline-offset:1px}
  body.staff-on .sperm-page label{color:var(--muted);font-size:13px;font-weight:600}
  body.staff-on .sperm-page form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 14px;margin:14px 0}
  body.staff-on .sperm-page form label:has(textarea),body.staff-on .sperm-page form button{grid-column:1/-1;justify-self:stretch}
  body.staff-on .sperm-page .row{flex-wrap:wrap;margin-top:8px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;color:var(--ink)}
  body.staff-on .sperm-page .row:hover{border-color:var(--aqua)}
  body.staff-on .sperm-page button{background:var(--teal);border:0;border-radius:10px}
  .pp-badge.sp-b{background:#ff6b6b;color:#fff}`;
  document.head.append(css);

  /* ---------- DOM ---------- */
  const side = document.createElement("aside"); side.className = "pp-side"; side.hidden = true;
  const scrim = document.createElement("div"); scrim.className = "pp-scrim";
  const toastEl = document.createElement("div"); toastEl.className = "pp-toast"; toastEl.setAttribute("role", "status");
  document.body.append(side, scrim, toastEl);
  const top = document.createElement("header"); top.className = "pp-top";
  const ov = document.createElement("div"); ov.className = "sp-ov";
  const att = document.createElement("div"); att.className = "sp-att";
  const acct = document.createElement("div"); acct.className = "sp-acct";
  const tools = document.createElement("div"); tools.className = "sp-tools";
  root.prepend(tools); root.prepend(acct); root.prepend(att); root.prepend(ov); root.prepend(top);

  let S = { avatar: "", brand: "", name: "", email: "", phone: "", pharm: "", pid: "", perms: null };
  let originalTitle = document.title, toastTimer, prevUnread = null, loginAt = 0, nFilter = "all";

  const syncDir = () => document.body.classList.toggle("pp-rtl", ar());
  const toast = (msg, err) => { toastEl.textContent = msg; toastEl.className = "pp-toast show" + (err ? " err" : ""); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3800); };
  const call = async (path, body, method) => {
    const token = sessionStorage.getItem("habbaty_api_token");
    const r = await fetch(API + path, { method: method || (body ? "POST" : "GET"), body, cache: "no-store",
      headers: { Accept: "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(Object.values(j.errors || {}).flat()[0] || j.message || t("fail"));
    return j.data || j;
  };

  /* ---------- data helpers ---------- */
  const latin = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, ".");
  const num = (k) => { const v = parseFloat(latin($(`[data-staff-metric="${k}"]`, root)?.textContent)); return Number.isFinite(v) ? v : null; };
  const fmtH = (h) => { if (h == null) return "—"; const m = Math.round(h * 60); return `${Math.floor(m / 60)}${t("h")} ${String(m % 60).padStart(2, "0")}${t("m")}`; };
  const cards = () => [...root.querySelectorAll(":scope > .account-notifications .account-notification-card")];
  const unread = () => cards().filter((c) => c.classList.contains("is-unread")).length;
  const greeting = () => {
    const h = new Date().getHours(), g = t(h < 12 ? "gm" : h < 18 ? "ga" : "ge"), first = (S.name || "").split(/[\s_]+/)[0];
    return first ? `${g}${ar() ? "،" : ","} ${first}` : g;
  };

  /* ---------- builders ---------- */
  function buildSide() {
    side.dir = ar() ? "rtl" : "ltr";
    const locale = location.pathname.match(/^\/([a-z]{2})(?:\/|$)/)?.[1] || (ar() ? "ar" : "en");
    const link = (p, badge) => {
      const isPos = p === "pos";
      const href = isPos ? `/${locale}/pos.html` : `#/${p}`;
      const page = isPos ? "" : `data-p="${p}"`;
      return `<a class="pp-link" href="${href}" ${page}>${ico(isPos ? "pos" : PAGES[p])}<span>${t(p)}</span>${badge ? `<em class="pp-badge sp-b" data-b="${p}" hidden></em>` : ""}</a>`;
    };
    side.innerHTML = `
      <div class="pp-brand"><img data-brand src="${abs(S.brand) || PH_PHARM}" alt=""><div><b>Pharmora</b><small data-pname>${esc(S.pharm)}</small></div></div>
      <nav aria-label="${esc(t("menu"))}">
        <p class="pp-grp">${t("grpMain")}</p>${link("overview")}${link("attendance")}
        ${Object.keys(TOOLS).some(allowed) ? `<p class="pp-grp">${t("grpTools")}</p>${Object.keys(TOOLS).filter(allowed).map((p) => link(p)).join("")}` : ""}
        <p class="pp-grp">${t("grpActivity")}</p>${link("notifications", 1)}
        <p class="pp-grp">${t("grpAccount")}</p>${link("account")}
      </nav>
      <div class="pp-foot">
        <a class="pp-me" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span><b data-uname>${esc(S.name)}</b><small>${t("role")}</small></span></a>
        <button type="button" class="pp-theme"><span class="pp-sun">${ico("sun")}</span><span class="pp-moon">${ico("moon")}</span><span>${t(document.body.classList.contains("dark-mode") ? "themeLight" : "themeDark")}</span></button>
        <button type="button" class="pp-link pp-out auth-logout">${ico("logout")}<span>${t("signout")}</span></button>
      </div>`;
    $(".pp-theme", side).onclick = () => {
      const toggle = $(".theme-toggle");
      if (toggle) toggle.click(); else document.body.classList.toggle("dark-mode");
      buildSide();
    };
    markActive(); updateBadges(true);
  }

  function buildTop() {
    const p = route() || "overview";
    top.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center">
        <div><h1>${esc(p === "overview" ? greeting() : t(p))}</h1><p>${t("sub_" + p)}</p></div>
      </div>
      <div class="pp-top-r"><button type="button" class="pp-btn" data-sync${syncing ? " disabled" : ""}>⟳ ${ar() ? "تحديث" : "Update"}</button><a class="pp-chip" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span>${esc(S.name) || "…"}</span></a></div>`;
    const update = $("[data-sync]", top); if (update) update.onclick = updateAll;
    const burger = $(".pp-burger", top); if (burger) burger.onclick = () => document.body.classList.toggle("pp-open");
  }

  // Reloads everything on the staff pages from the database.
  let syncing = false;
  async function updateAll() {
    if (syncing) return;
    syncing = true; buildTop();
    try {
      await call("/me"); // Fails here when the server cannot be reached.
      await Promise.all([load(), window.pharmoraNotifications?.reload?.(), window.pharmoraStaff?.reloadSummary?.()]);
      toast(ar() ? "تم تحديث البيانات ✔" : "Data updated ✔");
    } catch (_) { toast(ar() ? "تعذر التحديث" : "Could not update", true); }
    finally { syncing = false; buildTop(); refreshAll(); }
  }

  function buildOverview() {
    const today = num("today-hours"), avg = num("month-average"), days = num("month-work-days");
    const pct = today == null ? 0 : Math.min(1, today / TARGET), C = 2 * Math.PI * 52;
    const msg = today == null ? t("nodata") : today >= TARGET ? t("reached") : t("left").replace("%s", fmtH(TARGET - today));
    const latest = cards().slice(0, 3).map((c) => {
      const b = $(".account-notification-open", c);
      return `<li><button type="button" class="sp-n${c.classList.contains("is-unread") ? " u" : ""}" data-account-notification-open="${esc(b?.dataset.accountNotificationOpen)}"><b>${esc(b?.textContent)}</b><small>${esc($("time", c)?.textContent)}</small></button></li>`;
    }).join("");
    ov.innerHTML = `
      <section class="sp-hero sp-full" data-pp-page>
        <img data-av src="${abs(S.avatar) || PH_USER}" alt="">
        <div><h2>${esc(greeting())}</h2><p>${esc(S.pharm)}${S.pharm ? " · " : ""}${t("role")}</p></div>
        <span class="sp-live"><i></i>${t("live")}</span>
      </section>
      <section class="pp-card" data-pp-page><h2>${t("todayH")}</h2>
        <div class="sp-ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}"/></svg>
          <div><b>${fmtH(today)}</b><small>${t("ofTarget")}</small><div class="msg">${msg}</div></div></div></section>
      <section class="pp-card" data-pp-page><div class="sp-kpis">
        <div class="sp-kpi"><small>${t("avgH")}</small><b>${fmtH(avg)}</b></div>
        <div class="sp-kpi"><small>${t("days")}</small><b>${days ?? "—"}</b></div>
        <div class="sp-kpi"><small>${t("notifications")}</small><b>${unread()}</b></div></div></section>
      <section class="pp-card" data-pp-page><div class="sp-head"><h2>${t("latest")}</h2><a href="#/notifications">${t("viewAll")}</a></div>
        ${latest ? `<ul class="sp-nl">${latest}</ul>` : `<div class="sp-empty">${ico("check", 22)}<span>${t("noNotifs")}</span></div>`}</section>
      <div class="pp-quick sp-full" style="display:grid" data-pp-page>
        ${[["notifications", "goNotifs", "bell"], ["attendance", "goAtt", "clock"], ["account", "goAcct", "user"]].map(([p, k, i]) =>
          `<a class="pp-qcard" href="#/${p}"><i>${ico(i, 22)}</i><span><b>${t(p)}</b><small>${t(k)}</small></span></a>`).join("")}</div>`;
  }

  function buildAttendance() {
    const today = num("today-hours"), avg = num("month-average"), days = num("month-work-days"), d = new Date().getDate();
    const bar = (title, big, p, sub) => `<section class="pp-card" data-pp-page><h2>${title}</h2><div class="sp-big">${big}</div>
      <div class="sp-bar"><i style="width:${Math.round(Math.min(1, p) * 100)}%"></i></div><p class="sp-note">${sub}</p></section>`;
    att.innerHTML =
      bar(`${t("dayPart")} — ${t("todayH")}`, fmtH(today), (today || 0) / TARGET, t("ofTarget")) +
      bar(`${t("monthPart")} — ${t("avgH")}`, fmtH(avg), (avg || 0) / TARGET, t("ofTarget")) +
      bar(`${t("monthPart")} — ${t("days")}`, days ?? "—", (days || 0) / d, t("daysSoFar").replace("%s", d)) +
      `<section class="pp-card sp-full" data-pp-page><h2>${t("policyT")}</h2><p class="sp-note">${t("policy")}</p></section>`;
  }

  function buildAccount() {
    acct.innerHTML = `
      <section class="pp-card" data-pp-page><h2>${t("cProfile")}</h2>
        <div class="pp-media"><img class="pp-pic round" data-av src="${abs(S.avatar) || PH_USER}" alt="${esc(t("photo"))}">
          <label class="pp-drop">${ico("upload", 22)}<strong>${S.avatar ? t("replace") : t("choose")}</strong><span>${t("drop")}</span>
          <input type="file" accept="image/*" hidden aria-label="${esc(t("photo"))}"></label></div>
        <p class="pp-hint">${t("hint")}</p>${S.avatar ? `<button type="button" class="st-rm">${t("remove")}</button>` : ""}
        <dl class="pp-dl">
          <div><dt>${t("fName")}</dt><dd>${esc(S.name) || "—"}</dd></div>
          <div><dt>${t("fEmail")}</dt><dd dir="ltr">${esc(S.email) || "—"}</dd></div>
          <div><dt>${t("fPhone")}</dt><dd dir="ltr">${esc(S.phone) || "—"}</dd></div>
          <div><dt>${t("fPharmacy")}</dt><dd>${esc(S.pharm) || "—"}</dd></div>
        </dl></section>`;
    const z = $(".pp-drop", acct), input = $("input", z);
    input.onchange = () => { const f = input.files[0]; input.value = ""; if (f) openEditor(f); };
    const rmBtn = $(".st-rm", acct);
    if (rmBtn) rmBtn.onclick = () => removeAvatar(rmBtn);
    ["dragenter", "dragover"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.remove("over"); }));
    z.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) openEditor(f); });
  }

  /* ---------- notifications page ---------- */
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
    const sec = root.querySelector(":scope > .account-notifications"); if (!sec) return;
    const list = $(".account-notification-list", sec); if (!list) return;
    const n = list.querySelectorAll(".account-notification-card").length;
    const un = list.querySelectorAll(".account-notification-card.is-unread").length, rd = n - un;
    let bar = $(".pp-nbar", sec), empty = $(".pp-nempty", sec);
    if (!bar) { bar = document.createElement("div"); bar.className = "pp-nbar"; sec.insertBefore(bar, sec.querySelector(".account-notifications-status")?.nextSibling || list); }
    if (!empty) { empty = document.createElement("div"); empty.className = "pp-nempty"; list.after(empty); }
    const tab = (k, c) => `<button type="button" class="pp-tab${nFilter === k ? " on" : ""}" data-nf="${k}">${t(k === "all" ? "fAll" : k === "unread" ? "fUnread" : "fRead")}<em>${c}</em></button>`;
    bar.innerHTML = `<div class="pp-tabs">${tab("all", n)}${tab("unread", un)}${tab("read", rd)}</div>
      <div class="pp-nact"><button type="button" class="pp-btn" data-nact="refresh">${t("refresh")}</button>
      <button type="button" class="pp-btn" data-nact="markall"${un ? "" : " disabled"}>${t("markAll")}</button>
      <button type="button" class="pp-btn" data-nact="deleteall"${n ? "" : " disabled"}>${ar() ? "حذف الكل" : "Delete all"}</button></div>`;
    list.dataset.f = nFilter;
    const none = !n ? ["caught", "caughtSub"] : nFilter === "unread" && !un ? ["noUnread", ""] : nFilter === "read" && !rd ? ["noRead", ""] : null;
    empty.classList.toggle("show", !!none);
    empty.innerHTML = none ? `<i>${ico(!n || nFilter === "unread" ? "check" : "bell", 30)}</i><b>${t(none[0])}</b>${none[1] ? `<span>${t(none[1])}</span>` : ""}` : "";
    relTimes(list);
  }

  root.addEventListener("click", async (e) => {
    const tb = e.target.closest?.(".pp-tab"); if (tb) { nFilter = tb.dataset.nf; enhanceNotifs(); return; }
    const act = e.target.closest?.("[data-nact]");
    if (act?.dataset.nact === "refresh") window.pharmoraNotifications?.reload?.();
    if (act?.dataset.nact === "deleteall" && !act.disabled) {
      const yes = await ask(ar() ? "حذف كل الإشعارات؟" : "Delete all notifications?", ar() ? "ستختفي من حسابك." : "They will disappear from your account.",
        ar() ? "حذف" : "Delete", ar() ? "إلغاء" : "Cancel");
      if (!yes) return;
      try { await window.pharmoraNotifications.deleteAll(); } catch (_) { toast(ar() ? "تعذر الحذف" : "Could not delete", true); }
      refreshAll();
    }
    if (act?.dataset.nact === "markall" && !act.disabled) {
      act.disabled = true;
      try { await window.pharmoraNotifications?.markAllRead?.(); toast(t("markedAll")); } catch (_) { toast(t("fail"), true); }
      refreshAll();
    }
  });

  /* ---------- state ---------- */
  function markActive() {
    const p = route() || "overview";
    side.querySelectorAll(".pp-link[data-p]").forEach((a) => {
      const on = a.dataset.p === p; a.classList.toggle("is-active", on);
      on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    });
  }
  function setTitle() { if (!root.hidden) { const n = unread(); document.title = `${n ? `(${n}) ` : ""}${t(route() || "overview")} · Pharmora`; } }

  function updateBadges(silent) {
    const n = unread(), b = $('[data-b="notifications"]', side);
    if (b) { b.textContent = n > 99 ? "99+" : n; b.hidden = !n; }
    if (!silent && prevUnread !== null && n > prevUnread && Date.now() - loginAt > 8000 && route() !== "notifications") toast(t("newNotif"));
    prevUnread = n; setTitle();
  }

  function refreshAll() {
    if (root.hidden) return;
    updateBadges(); enhanceNotifs();
    const p = route() || "overview";
    if (p === "overview") buildOverview();
    if (p === "attendance") buildAttendance();
  }

  function renderTools() {
    const p = route();
    if (!TOOLS[p] || !S.pid || !allowed(p)) return tools.replaceChildren();
    window.pharmoraStaffTools?.render(p, tools, S.pid, S.perms);
  }

  // Picks up permission changes made by the pharmacist.
  async function loadPerms() {
    try {
      const { permissions } = await call("/me/permissions");
      if (S.perms && S.perms.join() === permissions.join()) return;
      S.perms = permissions;
      buildSide();
      // Redraw only a tools page, so other pages are not disturbed.
      if (TOOLS[route()]) apply();
    } catch (e) { console.warn("Staff permissions:", e); }
  }

  function apply() {
    if (root.hidden) return;
    let p = route();
    if (!p || (S.perms && !allowed(p))) { history.replaceState(history.state, "", location.pathname + location.search + "#/overview"); p = "overview"; }
    document.body.dataset.sp = p; syncDir();
    buildTop(); markActive(); setTitle();
    document.body.classList.remove("pp-open");
    if (p === "overview") buildOverview();
    if (p === "attendance") buildAttendance();
    if (p === "account") buildAccount();
    renderTools();
    if (p === "notifications") window.pharmoraNotifications?.reload?.();
    enhanceNotifs();
    window.scrollTo({ top: 0 });
    root.querySelectorAll(":scope > .account-notifications").forEach((e) => e.setAttribute("data-pp-page", ""));
  }

  function sync() {
    const on = !root.hidden;
    side.hidden = !on;
    document.body.classList.toggle("staff-on", on);
    if (!on) { delete document.body.dataset.sp; S.perms = null; tools.replaceChildren(); document.body.classList.remove("pp-open", "pp-rtl"); document.title = originalTitle; prevUnread = null; return; }
    if (!/· Pharmora$/.test(document.title)) originalTitle = document.title;
    loginAt = Date.now(); syncDir(); buildSide(); apply(); load();
  }

  async function load() {
    try {
      const me = await call("/me"); const u = me.user || {}, ph = (me.pharmacies || [])[0] || {};
      S = { ...S, name: u.name || "", email: u.email || "", phone: u.phone || "", pharm: ph.name || "", pid: ph.id || "" };
      if (S.pid) { const im = await call("/me/images?pharmacy_id=" + S.pid).catch(() => ({})); S.avatar = im.avatar_url || ""; S.brand = im.brand_url || ""; }
      else { const im = await call("/me/images").catch(() => ({})); S.avatar = im.avatar_url || ""; }
    } catch (e) { console.warn("Staff shell:", e); }
    buildSide(); buildTop(); refreshAll(); if (route() === "account") buildAccount();
    await loadPerms();
    if (TOOLS[route()] && !tools.hasChildNodes()) apply(); // pharmacy id was not known yet
  }

  async function upload(file, zone) {
    if (!file.type.startsWith("image/")) { toast(t("badType"), true); return false; }
    if (file.size > MAX) { toast(t("tooBig"), true); return false; }
    const fd = new FormData(); fd.append("image", file);
    zone.classList.add("busy"); toast(t("uploading"));
    try {
      const d = await call("/me/avatar", fd);
      S.avatar = (d.avatar_url || "") + "?t=" + Date.now();
      buildSide(); buildTop(); buildAccount(); toast(t("done"));
      return true;
    } catch (e) { zone.classList.remove("busy"); toast(e.message || t("fail"), true); return false; }
  }

  const dark = () => document.body.classList.contains("dark-mode");
  const overlay = (cls) => { const o = document.createElement("div"); o.className = "st-ov " + cls; o.dir = ar() ? "rtl" : "ltr"; return o; };

  function ask(title, msg, yes, no) {
    return new Promise((res) => {
      const prev = document.activeElement, o = overlay("");
      o.innerHTML = `<div class="st-box st-sm" role="alertdialog" aria-modal="true"><div class="st-ico">${ico("trash", 26)}</div><h3>${esc(title)}</h3><p>${esc(msg)}</p>
        <div class="st-act"><button type="button" class="st-btn st-no">${esc(no)}</button><button type="button" class="st-btn st-danger st-yes">${esc(yes)}</button></div></div>`;
      const done = (v) => { document.removeEventListener("keydown", key, true); o.remove(); prev?.focus?.(); res(v); };
      const key = (e) => { if (e.key === "Escape") { e.preventDefault(); done(false); } };
      o.addEventListener("click", (e) => { if (e.target === o) done(false); });
      $(".st-no", o).onclick = () => done(false); $(".st-yes", o).onclick = () => done(true);
      document.addEventListener("keydown", key, true); document.body.append(o); $(".st-no", o).focus();
    });
  }

  async function removeAvatar(btn) {
    if (!(await ask(t("cfTitle"), t("cfMsg"), t("cfYes"), t("cancel")))) return;
    btn.disabled = true;
    try {
      await call("/me/avatar", null, "DELETE");
      S.avatar = ""; buildSide(); buildTop(); buildAccount(); toast(t("removed"));
    } catch (e) { btn.disabled = false; toast(e.message || t("fail"), true); }
  }

  function openEditor(file) {
    if (!file.type.startsWith("image/")) return toast(t("badType"), true);
    if (file.size > MAX) return toast(t("tooBig"), true);
    const VP = 260, OUT = 512, prev = document.activeElement, o = overlay("");
    o.innerHTML = `<div class="st-box" role="dialog" aria-modal="true" aria-label="${esc(t("photo"))}">
      <h3>${t("photo")}</h3>
      <div class="st-vp" style="width:${VP}px;height:${VP}px"><img alt="" draggable="false"></div>
      <p class="st-hint">${t("adjHint")}</p><p class="st-fn" dir="ltr"></p>
      <div class="st-zoom">${ico("zoomOut", 18)}<input type="range" min="1" max="4" step="0.01" value="1" aria-label="zoom">${ico("zoomIn", 18)}</div>
      <div class="st-act"><label class="st-btn st-out">${ico("upload", 16)}<span>${t("pickAnother")}</span><input type="file" accept="image/*" hidden></label>
        <button type="button" class="st-btn st-save">${t("save")}</button><button type="button" class="st-btn st-cancel">${t("cancel")}</button></div></div>`;
    const vp = $(".st-vp", o), img = $("img", vp), range = $("input[type=range]", o), saveBtn = $(".st-save", o);
    let url = "", nw = 1, nh = 1, base = 1, z = 1, x = 0, y = 0, ready = false;
    const clamp = () => { const w = nw * base * z, h = nh * base * z; x = Math.min(0, Math.max(VP - w, x)); y = Math.min(0, Math.max(VP - h, y)); };
    const paint = () => { const s = base * z; img.style.cssText = `width:${nw * s}px;height:${nh * s}px;transform:translate(${x}px,${y}px)`; };
    const setZoom = (nz) => {
      const old = base * z, cx = (VP / 2 - x) / old, cy = (VP / 2 - y) / old;
      z = Math.min(4, Math.max(1, nz)); range.value = z;
      x = VP / 2 - cx * base * z; y = VP / 2 - cy * base * z; clamp(); paint();
    };
    const load = (f) => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(f); ready = false; saveBtn.disabled = true; $(".st-fn", o).textContent = f.name;
      img.onload = () => {
        nw = img.naturalWidth; nh = img.naturalHeight; base = Math.max(VP / nw, VP / nh); z = 1; range.value = 1;
        x = (VP - nw * base) / 2; y = (VP - nh * base) / 2; paint(); ready = true; saveBtn.disabled = false;
      };
      img.src = url;
    };
    const close = () => { document.removeEventListener("keydown", key, true); if (url) URL.revokeObjectURL(url); o.remove(); prev?.focus?.(); };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    let drag = null;
    vp.addEventListener("pointerdown", (e) => { if (!ready) return; drag = { px: e.clientX, py: e.clientY, x, y }; vp.setPointerCapture(e.pointerId); vp.classList.add("grab"); });
    vp.addEventListener("pointermove", (e) => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; clamp(); paint(); });
    ["pointerup", "pointercancel"].forEach((ev) => vp.addEventListener(ev, () => { drag = null; vp.classList.remove("grab"); }));
    vp.addEventListener("wheel", (e) => { if (!ready) return; e.preventDefault(); setZoom(z - e.deltaY * 0.002); }, { passive: false });
    range.oninput = () => ready && setZoom(parseFloat(range.value));
    $("input[type=file]", o).onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (!f.type.startsWith("image/")) return toast(t("badType"), true); if (f.size > MAX) return toast(t("tooBig"), true); load(f); };
    $(".st-cancel", o).onclick = close;
    o.addEventListener("click", (e) => { if (e.target === o) close(); });
    saveBtn.onclick = async () => {
      if (!ready) return;
      const s = base * z, cv = document.createElement("canvas"); cv.width = cv.height = OUT;
      cv.getContext("2d").drawImage(img, -x / s, -y / s, VP / s, VP / s, 0, 0, OUT, OUT);
      const blob = await new Promise((r) => cv.toBlob(r, "image/webp", 0.9)) || await new Promise((r) => cv.toBlob(r, "image/png"));
      if (!blob) return toast(t("fail"), true);
      const out = new File([blob], "avatar." + (blob.type === "image/png" ? "png" : "webp"), { type: blob.type });
      saveBtn.disabled = true;
      if (await upload(out, saveBtn)) close(); else saveBtn.disabled = false;
    };
    document.addEventListener("keydown", key, true); document.body.append(o); load(file); $(".st-cancel", o).focus();
  }

  const stCss = document.createElement("style");
  stCss.textContent = `
  .st-rm{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;cursor:pointer;margin:0 0 8px;padding:7px 14px;border:1px solid rgb(192 57 43/45%);border-radius:10px;color:#e0584a;font-size:13.5px}
  .st-rm:hover{background:rgb(224 88 74/12%)}.st-rm:focus-visible{outline:2px solid #e0584a;outline-offset:2px}.st-rm[disabled]{opacity:.5;pointer-events:none}
  .st-ov{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:16px;background:rgb(5 20 45/58%);backdrop-filter:blur(5px);animation:stf .18s ease-out}
  .st-box{width:min(380px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:22px 22px 18px;border-radius:20px;background:#fff;color:#12305f;border:1px solid #dbe6f3;box-shadow:0 24px 60px rgb(0 0 0/35%);text-align:center;animation:stb .22s cubic-bezier(.2,.9,.3,1.2)}
  body.dark-mode .st-box{background:#10305e;color:#eaf2ff;border-color:#2a4d86}
  .st-box h3{margin:0 0 14px;font-size:17px}.st-box p{margin:0 0 14px;font-size:14px;line-height:1.7;color:#5d7499}body.dark-mode .st-box p{color:#a9c0e0}
  .st-vp{position:relative;margin:0 auto 12px;overflow:hidden;border-radius:22px;border:2px solid #2f63c4;background:#0f4a55;cursor:grab;touch-action:none;user-select:none;box-shadow:0 8px 24px rgb(0 0 0/22%)}
  .st-vp.grab{cursor:grabbing}.st-vp img{position:absolute;left:0;top:0;max-width:none;pointer-events:none}
  .st-box p.st-hint{margin:0 0 6px;font-size:12.5px}.st-box p.st-fn{margin:0 0 10px;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:inherit}
  .st-zoom{display:flex;align-items:center;gap:10px;margin:0 6px 16px;color:#6b82a8}.st-zoom input{flex:1;accent-color:#2f63c4;cursor:pointer}
  .st-act{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
  .st-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:84px;padding:9px 16px;border-radius:12px;cursor:pointer;font-size:14px;font-weight:700;border:1px solid #cfdcee;color:#27456f;transition:background .15s,transform .1s}
  body.dark-mode .st-btn{border-color:#3a5f9a;color:#dce8fb}.st-btn:hover{background:#eaf2fb}body.dark-mode .st-btn:hover{background:#ffffff14}
  .st-btn:active{transform:scale(.97)}.st-btn:focus-visible{outline:2px solid #1cdbba;outline-offset:2px}.st-btn[disabled]{opacity:.5;pointer-events:none}
  .st-out{border-color:#2f63c4;color:#2f63c4}.st-save{background:#13c9a8;border-color:#13c9a8;color:#05264f}.st-save:hover{background:#0fb597}
  .st-cancel{border-color:rgb(192 57 43/45%);color:#e0584a}.st-cancel:hover{background:rgb(224 88 74/12%)}
  .st-danger{background:#d9483b;border-color:#d9483b;color:#fff}.st-danger:hover{background:#bf3a2e}
  .st-sm .st-btn{flex:1}.st-ico{display:grid;place-items:center;width:56px;height:56px;margin:0 auto 12px;border-radius:50%;background:rgb(224 88 74/14%);color:#e0584a}
  @keyframes stf{from{opacity:0}to{opacity:1}}@keyframes stb{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}`;
  document.head.append(stCss);

  /* ---------- wiring ---------- */
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(() => { if (!root.hidden) { syncDir(); buildSide(); apply(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  const watch = (el, o) => el && new MutationObserver(refreshAll).observe(el, o);
  root.querySelectorAll("[data-staff-metric]").forEach((el) => watch(el, { childList: true, characterData: true, subtree: true }));
  watch($(".account-notification-list", root), { childList: true });
  window.addEventListener("hashchange", apply);
  scrim.onclick = () => document.body.classList.remove("pp-open");
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.body.classList.remove("pp-open"); });
  const poll = () => {
    if (root.hidden || document.visibilityState !== "visible") return;
    window.pharmoraNotifications?.reload?.(); window.pharmoraStaff?.reloadSummary?.(); loadPerms();
  };
  // The random delay stops every open browser from asking the server at the same moment.
  setInterval(poll, 60000 + Math.random() * 15000);
  document.addEventListener("visibilitychange", poll);
  window.addEventListener("online", poll);
  sync();
})();
