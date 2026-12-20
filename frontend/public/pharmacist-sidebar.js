(() => {
  const manager = document.querySelector(".staff-manager");
  if (!manager) return;

  const API = (window.HABBATY_API_BASE_URL || "/api/v1").replace(/\/+$/, "");
  const ORIGIN = new URL(API, location.href).origin;
  const svgUri = (b) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${b}</svg>`);
  // no photo -> man silhouette ; no pharmacy logo -> snake-on-staff pharmacy sign
  const PH_USER = svgUri('<rect width="96" height="96" fill="#14407f"/><circle cx="48" cy="35" r="16" fill="#8fb4e8"/><path d="M15 90c2-19 15-29 33-29s31 10 33 29z" fill="#8fb4e8"/>');
  const PH_PHARM = svgUri('<rect width="96" height="96" fill="#0f4a5c"/><path d="M48 12v74" stroke="#d6eef7" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M48 76c-16 0-16-12 0-14s16-12 0-14-16-12 0-14" stroke="#1cdbba" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="52" cy="22" r="5" fill="#1cdbba"/><path d="M38 14h20" stroke="#d6eef7" stroke-width="4" stroke-linecap="round"/>');
  const MAX = 8 * 1024 * 1024;

  /* ---------- i18n (ar / en) ---------- */
  const T = {
    menu: ["القائمة الرئيسية", "Main menu"], grpMain: ["الرئيسية", "Main"], grpActivity: ["النشاط", "Activity"], grpAccount: ["الحساب", "Account"],
    overview: ["نظرة عامة", "Overview"], inventory: ["مخزون الأدوية", "Inventory"], team: ["فريق العمل", "Team"],
    attendance: ["حضور الموظفين", "Attendance"], notifications: ["الإشعارات", "Notifications"], account: ["حسابي", "My account"],
    signout: ["تسجيل الخروج", "Sign out"], role: ["صيدلي", "Pharmacist"], welcome: ["أهلًا", "Welcome"],
    sub_overview: ["ملخص سريع لحالة صيدليتك", "A quick look at how your pharmacy is doing"],
    sub_inventory: ["تتبع الكميات وتواريخ الانتهاء وحدود إعادة الطلب", "Track stock, expiry dates and reorder points"],
    sub_team: ["إنشاء حسابات الموظفين وإصدار بطاقات QR", "Create staff accounts and issue QR badges"],
    sub_attendance: ["ساعات العمل وحضور الفريق", "Work hours and team attendance"],
    sub_notifications: ["إشعارات حسابك", "Your account notifications"],
    sub_account: ["بياناتك وهوية صيدليتك", "Your details and pharmacy identity"],
    q_inventory: ["إدارة المخزون وتواريخ الانتهاء", "Manage stock and expiry dates"],
    q_team: ["إضافة موظف وإصدار بطاقة", "Add staff and issue badges"],
    q_attendance: ["متابعة ساعات الحضور", "Follow attendance hours"],
    q_account: ["صورتك وشعار الصيدلية", "Your photo and pharmacy logo"],
    cProfile: ["الملف الشخصي", "Profile"], cBrand: ["هوية الصيدلية", "Pharmacy branding"],
    photo: ["الصورة الشخصية", "Profile photo"], logo: ["شعار الصيدلية", "Pharmacy logo"],
    choose: ["اختيار صورة", "Choose image"], replace: ["تغيير الصورة", "Replace image"],
    drop: ["اسحب الصورة هنا أو اضغط للاختيار", "Drag an image here or click to choose"],
    hint: ["JPG / PNG / GIF / WEBP / BMP حتى 8 ميجا — تُحوَّل تلقائيًا إلى WebP لسرعة التحميل", "JPG / PNG / GIF / WEBP / BMP up to 8 MB — converted to WebP automatically for fast loading"],
    fName: ["الاسم", "Name"], fEmail: ["البريد الإلكتروني", "Email"], fPhone: ["الهاتف", "Phone"], fPharmacy: ["الصيدلية", "Pharmacy"],
    uploading: ["جارٍ الرفع…", "Uploading…"], done: ["تم الحفظ بصيغة WebP ✔", "Saved as WebP ✔"], fail: ["فشل رفع الصورة", "Upload failed"],
    badType: ["الملف المختار ليس صورة", "That file isn't an image"], tooBig: ["حجم الصورة أكبر من 8 ميجا", "Image is larger than 8 MB"],
    pick: ["اختر صيدلية أولًا", "Choose a pharmacy first"], pharmacy: ["الصيدلية", "Pharmacy"]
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
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>'
  };
  const ico = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  /* ---------- pages ---------- */
  const SEL = { profile: ".pharmacist-profile", metrics: ".dashboard-metrics", inventory: ".inventory-section", team: ".team-section", attendance: ".attendance-section", notif: ".account-notifications" };
  const PAGES = {
    overview: { icon: "home", show: ["profile", "metrics"] },
    inventory: { icon: "pill", show: ["inventory"] },
    team: { icon: "users", show: ["team"] },
    attendance: { icon: "clock", show: ["attendance"] },
    notifications: { icon: "bell", show: ["notif"] },
    account: { icon: "user", show: [] }
  };
  const route = () => { const h = location.hash.replace(/^#\/?/, ""); return PAGES[h] ? h : null; };

  /* ---------- styles ---------- */
  const hideRules = Object.entries(PAGES).map(([p, c]) => {
    const hide = Object.keys(SEL).filter((k) => !c.show.includes(k)).map((k) => `body[data-pp="${p}"] .staff-manager > ${SEL[k]}`);
    return hide.join(",") + "{display:none!important}";
  }).join("\n");

  const css = document.createElement("style");
  css.textContent = `${hideRules}
  body.pharm-on{padding-left:264px;background:var(--page)}
  body.pharm-on .site-header,body.pharm-on .site-footer,body.pharm-on .auth-back,body.pharm-on .auth-brand,body.pharm-on .auth-kicker,
  body.pharm-on #auth-title,body.pharm-on .auth-subtitle,body.pharm-on .staff-manager > h2,body.pharm-on .staff-manager-intro,
  body.pharm-on .staff-manager > .auth-logout,body.pharm-on .auth-screen::before{display:none!important}
  body.pharm-on .auth-screen{display:block;min-height:100vh;padding:0 28px 40px}
  body.pharm-on .auth-card{width:100%!important;max-width:1240px;margin:0 auto;padding:0;border:0;background:none;box-shadow:none;border-radius:0}
  body.pharm-on .staff-manager{margin:0;padding:0;border:0}
  .pp-side{position:fixed;inset:0 auto 0 0;width:264px;z-index:60;display:flex;flex-direction:column;padding:18px 14px;color:#fff;
    background:linear-gradient(180deg,#0e3a7d 0%,#08265a 55%,#061b43 100%);box-shadow:4px 0 40px rgb(0 0 0/22%);overflow-y:auto;transition:transform .25s}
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
  .pp-badge[hidden]{display:none}
  .pp-foot{margin-top:auto;padding-top:14px;border-top:1px solid #ffffff1f}
  .pp-me{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;width:100%;padding:8px;border-radius:12px;cursor:pointer;color:#fff}
  .pp-me:hover{background:#ffffff14}.pp-me small{display:block;color:#a9c0e0;font-size:12px}
  .pp-me b{display:block;font-size:14px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pp-av{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#ffffff26;flex:none}
  .pp-out{margin-top:6px;color:#ffb4b4}.pp-out:hover{background:#ff6b6b26;color:#fff}
  .pp-scrim{position:fixed;inset:0;background:rgb(0 0 0/45%);z-index:55;display:none}
  .pp-top{position:sticky;top:0;z-index:40;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;
    padding:18px 0 16px;margin-bottom:20px;background:var(--page);border-bottom:1px solid var(--line)}
  .pp-top h1{margin:0;font-size:24px;color:var(--ink)}.pp-top p{margin:2px 0 0;color:var(--muted);font-size:14px}
  .pp-top-r{display:flex;gap:14px;align-items:center}
  .pp-burger{display:none;all:unset;cursor:pointer;padding:8px;border-radius:10px;border:1px solid var(--line);color:var(--ink)}
  .pp-top .staff-pharmacy-field{margin:0;min-width:200px}
  .pp-chip{display:flex;gap:10px;align-items:center;padding:4px 12px 4px 4px;border:1px solid var(--line);border-radius:999px;background:var(--surface);
    color:var(--ink);text-decoration:none;font-size:14px;font-weight:600}
  .pp-chip .pp-av{width:34px;height:34px;background:var(--mint)}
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
  .pp-drop.busy{opacity:.6;pointer-events:none}.pp-drop svg{color:var(--teal)}
  .pp-drop strong{color:var(--ink)}
  .pp-hint{margin:0;color:var(--muted);font-size:12.5px}
  .pp-dl{display:grid;gap:10px;margin:16px 0 0}.pp-dl div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--line)}
  .pp-dl dt{color:var(--muted)}.pp-dl dd{margin:0;color:var(--ink);font-weight:600;word-break:break-all}
  .pp-toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:90;padding:12px 20px;border-radius:12px;background:#0b2f6b;color:#fff;
    box-shadow:0 10px 30px rgb(0 0 0/30%);font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s}
  .pp-toast.show{opacity:1}.pp-toast.err{background:#b3261e}
  body.pharm-on [data-pp-page]{animation:ppfade .25s ease}
  @keyframes ppfade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
  .pharmacist-avatar.has-photo{color:transparent;background-size:cover;background-position:center}
  @media(max-width:900px){
    body.pharm-on{padding-left:0}
    body.pharm-on .auth-screen{padding:0 16px 32px}
    .pp-side{transform:translateX(-100%)}
    body.pp-open .pp-side{transform:none}body.pp-open .pp-scrim{display:block}
    .pp-burger{display:inline-flex}
    .pp-top .staff-pharmacy-field{min-width:0;flex:1}
    .pp-chip span{display:none}.pp-chip{padding:4px}
  }
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  document.head.append(css);

  /* ---------- DOM ---------- */
  const side = document.createElement("aside");
  side.className = "pp-side"; side.hidden = true;
  const scrim = document.createElement("div"); scrim.className = "pp-scrim";
  const toastEl = document.createElement("div"); toastEl.className = "pp-toast"; toastEl.setAttribute("role", "status");
  document.body.append(side, scrim, toastEl);

  const top = document.createElement("header"); top.className = "pp-top"; top.dataset.ppTop = "";
  const quick = document.createElement("div"); quick.className = "pp-quick";
  const acct = document.createElement("div"); acct.className = "pp-account";
  manager.prepend(acct); manager.prepend(quick); manager.prepend(top);

  let S = { avatar: "", brand: "", name: "", email: "", phone: "" };
  let originalTitle = document.title, toastTimer;

  const pid = () => $(".staff-pharmacy-select")?.value || "";
  const pharmacyName = () => { const s = $(".staff-pharmacy-select"); return s?.selectedOptions?.[0]?.textContent || ""; };

  const toast = (msg, err) => {
    toastEl.textContent = msg; toastEl.className = "pp-toast show" + (err ? " err" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3800);
  };

  const call = async (path, body) => {
    const token = sessionStorage.getItem("habbaty_api_token");
    const r = await fetch(API + path, {
      method: body ? "POST" : "GET", body, cache: "no-store",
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
      <div class="pp-brand"><img data-brand src="${abs(S.brand) || PH_PHARM}" alt=""><div><b>Pharmora</b><small data-pname></small></div></div>
      <nav aria-label="${esc(t("menu"))}">
        <p class="pp-grp">${t("grpMain")}</p>${link("overview")}${link("inventory", 1)}${link("team")}${link("attendance")}
        <p class="pp-grp">${t("grpActivity")}</p>${link("notifications", 1)}
        <p class="pp-grp">${t("grpAccount")}</p>${link("account")}
      </nav>
      <div class="pp-foot">
        <a class="pp-me" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span><b data-uname></b><small>${t("role")}</small></span></a>
        <button type="button" class="pp-link pp-out auth-logout">${ico("logout")}<span>${t("signout")}</span></button>
      </div>`;
    paintDynamic(); markActive(); updateBadges();
  }

  function buildTop() {
    const p = route() || "overview";
    const sel = $(".staff-pharmacy-field", manager);
    top.innerHTML = `
      <div style="display:flex;gap:12px;align-items:center">
        <button type="button" class="pp-burger" aria-label="${esc(t("menu"))}">${ico("menu")}</button>
        <div><h1 data-ptitle>${t(p)}</h1><p data-psub>${t("sub_" + p)}</p></div>
      </div>
      <div class="pp-top-r"><div class="pp-sel"></div>
        <a class="pp-chip" href="#/account"><img class="pp-av" data-av src="${abs(S.avatar) || PH_USER}" alt=""><span data-uname></span></a></div>`;
    if (sel) $(".pp-sel", top).append(sel);
    $(".pp-burger", top).onclick = () => document.body.classList.toggle("pp-open");
    paintDynamic();
  }

  function buildQuick() {
    quick.innerHTML = ["inventory", "team", "attendance", "account"].map((p) =>
      `<a class="pp-qcard" href="#/${p}"><i>${ico(PAGES[p].icon, 22)}</i><span><b>${t(p)}</b><small>${t("q_" + p)}</small></span></a>`).join("");
  }

  function buildAccount() {
    const dz = (kind, label) => `
      <label class="pp-drop" data-kind="${kind}">${ico("upload", 22)}
        <strong>${S[kind] ? t("replace") : t("choose")}</strong><span>${t("drop")}</span>
        <input type="file" accept="image/*" hidden aria-label="${esc(label)}"></label>`;
    acct.innerHTML = `
      <section class="pp-card" data-pp-page><h2>${t("cProfile")}</h2>
        <div class="pp-media"><img class="pp-pic round" data-av src="${abs(S.avatar) || PH_USER}" alt="${esc(t("photo"))}">${dz("avatar", t("photo"))}</div>
        <p class="pp-hint">${t("hint")}</p>
        <dl class="pp-dl">
          <div><dt>${t("fName")}</dt><dd>${esc(S.name) || "—"}</dd></div>
          <div><dt>${t("fEmail")}</dt><dd dir="ltr">${esc(S.email) || "—"}</dd></div>
          <div><dt>${t("fPhone")}</dt><dd dir="ltr">${esc(S.phone) || "—"}</dd></div>
        </dl></section>
      <section class="pp-card" data-pp-page><h2>${t("cBrand")}</h2>
        <div class="pp-media"><img class="pp-pic" data-brand src="${abs(S.brand) || PH_PHARM}" alt="${esc(t("logo"))}">${dz("brand", t("logo"))}</div>
        <p class="pp-hint">${t("hint")}</p>
        <dl class="pp-dl"><div><dt>${t("fPharmacy")}</dt><dd>${esc(pharmacyName()) || "—"}</dd></div></dl></section>`;
    acct.querySelectorAll(".pp-drop").forEach((z) => {
      const input = $("input", z);
      input.onchange = () => { if (input.files[0]) upload(z.dataset.kind, input.files[0], z); input.value = ""; };
      ["dragenter", "dragover"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.add("over"); }));
      ["dragleave", "drop"].forEach((ev) => z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.remove("over"); }));
      z.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) upload(z.dataset.kind, f, z); });
    });
  }

  /* ---------- state painting ---------- */
  function paintDynamic() {
    document.querySelectorAll("[data-uname]").forEach((e) => (e.textContent = S.name || "…"));
    document.querySelectorAll("img[data-av]").forEach((e) => { e.src = abs(S.avatar) || PH_USER; });
    document.querySelectorAll("img[data-brand]").forEach((e) => (e.src = abs(S.brand) || PH_PHARM));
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

  function updateBadges() {
    const set = (k, n) => { const b = $(`[data-b="${k}"]`, side); if (b) { b.textContent = n > 99 ? "99+" : n; b.hidden = !n; } };
    set("inventory", parseInt($('[data-dashboard-metric="low_stock_count"]')?.textContent, 10) || 0);
    set("notifications", manager.querySelectorAll(":scope > .account-notifications .account-notification-list > li").length);
  }

  /* ---------- routing ---------- */
  function apply() {
    if (manager.hidden) return;
    let p = route();
    if (!p) { history.replaceState(history.state, "", location.pathname + location.search + "#/overview"); p = "overview"; }
    document.body.dataset.pp = p;
    buildTop(); markActive();
    document.title = `${t(p)} · Pharmora`;
    document.body.classList.remove("pp-open");
    if (p === "account") buildAccount();
    window.scrollTo({ top: 0 });
    manager.querySelectorAll(":scope > section,:scope > .dashboard-metrics").forEach((e) => e.setAttribute("data-pp-page", ""));
  }

  function sync() {
    const on = !manager.hidden;
    side.hidden = !on;
    document.body.classList.toggle("pharm-on", on);
    if (!on) { delete document.body.dataset.pp; document.title = originalTitle; document.body.classList.remove("pp-open"); return; }
    originalTitle = document.title.replace(/^.*· Pharmora$/, originalTitle);
    buildSide(); buildQuick(); apply(); load();
  }

  /* ---------- data + uploads ---------- */
  async function load() {
    try {
      const [me, im] = (await Promise.allSettled([call("/me"), call("/me/images" + (pid() ? "?pharmacy_id=" + pid() : ""))])).map((r) => (r.status === "fulfilled" ? r.value : {}));
      const u = me.user || {};
      S = { avatar: im.avatar_url || "", brand: im.brand_url || "", name: u.name || "", email: u.email || "", phone: u.phone || "" };
    } catch (e) { console.warn("Pharmora shell:", e); }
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
  new MutationObserver(sync).observe(manager, { attributes: true, attributeFilter: ["hidden"] });
  new MutationObserver(() => { if (!manager.hidden) { buildSide(); buildQuick(); apply(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  const watch = (el, o) => el && new MutationObserver(updateBadges).observe(el, o);
  watch($('[data-dashboard-metric="low_stock_count"]'), { childList: true, characterData: true, subtree: true });
  watch($(".staff-manager > .account-notifications .account-notification-list"), { childList: true });
  const prof = $(".pharmacist-profile", manager);
  if (prof) new MutationObserver(paintDynamic).observe(prof, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("hashchange", apply);
  scrim.onclick = () => document.body.classList.remove("pp-open");
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.body.classList.remove("pp-open"); });
  document.addEventListener("change", (e) => { if (e.target.matches?.(".staff-pharmacy-select")) { load(); paintDynamic(); } });
  sync();
})();
