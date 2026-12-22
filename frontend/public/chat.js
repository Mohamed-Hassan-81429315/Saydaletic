/* Direct messages. Access is enforced by the API; the UI appears only when it allows. */
(() => {
  const API = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
  const ar = () => (document.documentElement.lang || "ar").startsWith("ar");
  const t = (a, e) => (ar() ? a : e);
  const token = () => sessionStorage.getItem("habbaty_api_token");
  const pharmacy = () => (typeof selectedPharmacyId !== "undefined" && selectedPharmacyId) || "";
  let contacts = [], peer = null, msgs = new Map(), pending = [], cursor = 0, meta = {}, allowed = false,
    session = "", sig = "", listBusy = false, threadBusy = false, typedAt = 0, older = false;
  const drafts = {};

  async function api(path, body, method) {
    const url = API + path + (path.includes("?") ? "&" : "?") + "pharmacy_id=" + pharmacy();
    const res = await fetch(url, {
      method: method || (body ? "POST" : "GET"), cache: "no-store", body: body instanceof FormData ? body : body && JSON.stringify(body),
      headers: { Accept: "application/json", ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }), Authorization: `Bearer ${token()}` },
    });
    if (!res.ok) throw Object.assign(new Error(res.status), { status: res.status });
    return res.json();
  }
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };

  document.head.append(Object.assign(document.createElement("style"), { textContent: `
  .dm-fab{position:fixed;bottom:20px;inset-inline-end:20px;z-index:9000;background:#00a884;color:#fff;border:0;border-radius:30px;padding:13px 18px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px #0006}
  .dm-count{display:inline-block;min-width:22px;margin-inline-start:8px;padding:0 6px;border-radius:11px;background:#e53935;color:#fff;font-size:12px;line-height:22px;text-align:center;box-sizing:border-box}
  .dm-fab.ping{animation:dm-ping .6s ease 3}@keyframes dm-ping{50%{transform:scale(1.08)}}
  .dm-toast{position:fixed;bottom:84px;inset-inline-end:20px;z-index:9002;width:min(300px,90vw);display:grid;gap:2px;text-align:start;padding:12px 14px;border:0;border-inline-start:4px solid #00a884;border-radius:10px;background:#202c33;color:#e9edef;box-shadow:0 6px 20px #0007;cursor:pointer}
  .dm-toast[hidden]{display:none}.dm-toast span{color:#8696a0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  .dm{position:fixed;inset:4vh 4vw;z-index:9001;display:grid;grid-template-columns:320px 1fr;grid-template-rows:minmax(0,1fr);background:#111b21;color:#e9edef;border-radius:12px;overflow:hidden;box-shadow:0 10px 40px #000a}
  .dm.inline{position:static;height:75vh;box-shadow:none}.dm[hidden],.dm-fab[hidden]{display:none}
  .dm aside,.dm main{display:flex;flex-direction:column;min-width:0;min-height:0}.dm aside{border-inline-end:1px solid #2a3942}
  .dm header{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#202c33;min-height:60px}
  .dm h3{margin:0;font-size:15px;flex:1;color:inherit}.dm small{color:#8696a0;display:block}
  .dm button{background:none;border:0;color:inherit;cursor:pointer;font:inherit}
  .dm input,.dm textarea{background:#2a3942;color:#e9edef;border:0;border-radius:8px;padding:10px 12px;font:inherit;outline:none}
  .dm aside input{margin:8px}.dm-list,.dm-body{overflow-y:auto;flex:1}
  .dm .dm-row{display:flex;gap:12px;width:100%;padding:10px 14px;text-align:start;border-bottom:1px solid #222d34}.dm .dm-row:hover,.dm .dm-row.on{background:#2a3942}
  .dm-av{width:42px;height:42px;border-radius:50%;background:#6a7f8c;display:grid;place-items:center;font-weight:700;flex:none;position:relative}
  .dm-av.online::after{content:"";position:absolute;bottom:0;inset-inline-end:0;width:11px;height:11px;border-radius:50%;background:#00d95f;border:2px solid #111b21}
  .dm-info{flex:1;min-width:0}.dm-info small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dm-badge{background:#00a884;color:#111;border-radius:12px;padding:0 7px;font-size:12px;font-weight:700}
  .dm-body{padding:14px 6%;background:#0b141a;display:flex;flex-direction:column;gap:4px}
  .dm-msg{max-width:75%;padding:6px 9px;border-radius:8px;background:#202c33;align-self:flex-start;white-space:pre-wrap;overflow-wrap:anywhere}
  .dm-msg.mine{align-self:flex-end;background:#005c4b}.dm-msg small{text-align:end;font-size:11px}.dm-read{color:#53bdeb}
  .dm-day{align-self:center;background:#182229;border-radius:8px;padding:3px 10px;font-size:12px;color:#8696a0}
  .dm footer{display:flex;gap:8px;padding:10px;background:#202c33}.dm textarea{flex:1;resize:none;max-height:120px}
  .dm-empty{margin:auto;color:#8696a0;text-align:center;padding:20px}.dm .dm-back{display:none}
  .dm.inline{position:relative}.dm .dm-x{position:absolute;top:14px;inset-inline-end:12px;z-index:2;font-size:18px;padding:4px 8px}
  .dm main header{padding-inline-end:52px}.dm footer{align-items:center}.dm footer button{padding:6px}.dm .dm-rec{color:#f15c6d}.dm footer [hidden]{display:none}
  .dm-msg audio,.dm-msg img{display:block;max-width:260px;width:100%}.dm-msg a{color:#53bdeb}
  @media(max-width:700px){.dm aside header{padding-inline-end:52px}.dm{inset:0;grid-template-columns:100%;border-radius:0}.dm main,.dm.chatting aside{display:none}.dm.chatting main{display:flex}.dm .dm-back{display:block}}` }));

  const fab = el("button", "dm-fab"), title = el("h3"), search = el("input"), list = el("div", "dm-list");
  const closeBtn = el("button", "", "✕"), back = el("button", "dm-back", "←"), head = el("div", "dm-info");
  const body = el("div", "dm-body"), input = el("textarea"), sendBtn = el("button", "", "➤"), attachBtn = el("button", "", "📎"), micBtn = el("button", "", "🎤"), cancelBtn = el("button", "", "🗑"), picker = el("input");
  const foot = el("footer", "", attachBtn, micBtn, cancelBtn, input, sendBtn, picker);
  attachBtn.type = micBtn.type = cancelBtn.type = "button"; picker.type = "file"; picker.hidden = cancelBtn.hidden = true;
  picker.accept = "image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt";
  const root = el("div", "dm", el("aside", "", el("header", "", title), search, list),
    el("main", "", el("header", "", back, head), body, foot), closeBtn);
  closeBtn.className = "dm-x";
  fab.type = closeBtn.type = back.type = sendBtn.type = "button";
  search.type = "search"; input.rows = 1; input.maxLength = 5000;
  fab.hidden = root.hidden = true;
  document.body.append(fab, root);

  const isOpen = () => root.isConnected && !root.hidden;
  const loggedIn = () => !!token() && [...document.querySelectorAll(".staff-manager, .staff-signed-in, [data-pp-page]")]
    .some((n) => n.getClientRects().length > 0);
  const time = (d) => new Date(d).toLocaleTimeString(ar() ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = (d) => new Date(d).toLocaleDateString(ar() ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  const role = (r) => (r === "pharmacist" ? t("الصيدلي", "Pharmacist") : t("موظف", "Staff"));
  const avatar = (c) => el("span", "dm-av" + (c.online ? " online" : ""), (c.name.trim()[0] || "?").toUpperCase());

  function labels() {
    const total = contacts.reduce((n, c) => n + c.unread, 0);
    title.textContent = t("الرسائل المباشرة", "DIRECT MESSAGES");
    search.placeholder = t("بحث", "Search");
    input.placeholder = t("اكتب رسالة", "Type a message");
    const name = (b, text) => { b.title = text; b.setAttribute("aria-label", text); };
    name(attachBtn, t("إرفاق ملف", "Attach file")); name(cancelBtn, t("إلغاء التسجيل", "Cancel recording"));
    name(micBtn, recorder ? t("إيقاف وإرسال", "Stop and send") : t("تسجيل رسالة صوتية", "Record voice message"));
    name(closeBtn, t("إغلاق", "Close"));
    root.dir = ar() ? "rtl" : "ltr";
    fab.hidden = !allowed || !loggedIn() || isOpen();
    const count = total > 99 ? "99+" : String(total);
    fab.replaceChildren(`💬 ${title.textContent}`, ...(total ? [el("span", "dm-count", count)] : []));
    fab.setAttribute("aria-label", total ? `${title.textContent} (${count})` : title.textContent);
    const base = document.title.replace(/^\(\d+\+?\) /, "");
    const next = allowed && total ? `(${count}) ${base}` : base;
    if (document.title !== next) document.title = next;
    if (!allowed || !loggedIn()) toast.hidden = true;
  }

  function drawList() {
    labels();
    const q = search.value.trim().toLowerCase();
    list.replaceChildren(...contacts.filter((c) => c.name.toLowerCase().includes(q)).map((c) => {
      const preview = c.typing ? t("يكتب…", "typing…") : c.last ? (c.last.mine ? "✓ " : "") + c.last.body : role(c.role);
      const side = el("span", "", el("small", "", c.last ? time(c.last.at) : ""));
      if (c.unread) side.append(el("span", "dm-badge", String(c.unread)));
      const row = el("button", "dm-row" + (c.id === peer ? " on" : ""), avatar(c),
        el("span", "dm-info", el("b", "", c.name), el("small", "", preview)), side);
      row.type = "button"; row.onclick = () => openChat(c.id);
      return row;
    }));
    if (!contacts.length) list.append(el("p", "dm-empty", t("لا توجد جهات اتصال", "No contacts yet")));
  }

  function drawThread(force) {
    const c = contacts.find((x) => x.id === peer);
    foot.hidden = !c;
    if (!c) { sig = ""; head.replaceChildren(); body.replaceChildren(el("p", "dm-empty", t("اختر محادثة", "Select a chat"))); return; }
    const status = meta.typing ? t("يكتب…", "typing…") : meta.online ? t("متصل الآن", "online")
      : meta.last_seen ? `${t("آخر ظهور", "last seen")} ${day(meta.last_seen)} ${time(meta.last_seen)}` : role(c.role);
    head.replaceChildren(el("b", "", c.name), el("small", "", status));
    const next = [peer, msgs.size, pending.length, pending.filter((p) => p.failed).length, meta.read_up_to, meta.delivered_up_to, older, ar()].join();
    if (next === sig && !force) return;
    sig = next;
    const bottom = body.scrollHeight - body.scrollTop - body.clientHeight < 80;
    const nodes = []; let last = "";
    const all = [...msgs.values()].sort((a, b) => a.id - b.id);
    if (older && all.length) {
      const more = el("button", "dm-day", t("رسائل أقدم", "Load earlier")); more.type = "button";
      more.onclick = () => loadOlder(all[0].id); nodes.push(more);
    }
    [...all, ...pending].forEach((m) => {
      if (day(m.at) !== last) nodes.push(el("div", "dm-day", (last = day(m.at))));
      const read = m.id && m.id <= meta.read_up_to;
      const tick = !m.mine ? "" : m.failed ? t("⚠ اضغط لإعادة الإرسال", "⚠ tap to retry") : !m.id ? "🕓" : read || m.id <= meta.delivered_up_to ? "✓✓" : "✓";
      const bubble = el("div", "dm-msg" + (m.mine ? " mine" : ""), content(m),
        el("small", "", time(m.at) + " ", el("span", read ? "dm-read" : "", tick)));
      if (m.failed) bubble.onclick = () => deliver(m);
      nodes.push(bubble);
    });
    body.replaceChildren(...(nodes.length ? nodes : [el("p", "dm-empty", t("ابدأ المحادثة 👋", "Say hello 👋"))]));
    if (bottom || force) body.scrollTop = body.scrollHeight;
  }

  function openChat(id) {
    abort();
    if (peer) drafts[peer] = input.value;
    peer = id; msgs = new Map(); pending = []; cursor = 0; meta = {}; sig = ""; older = false; threadBusy = false;
    input.value = drafts[id] || "";
    root.classList.add("chatting");
    body.replaceChildren();
    drawList(); drawThread(); pollThread(); input.focus();
  }

  async function pollThread() {
    if (!peer || !isOpen() || threadBusy) return;
    const id = peer, first = !cursor;
    threadBusy = true;
    try {
      const r = await api(`/chat/${id}/messages?after=${cursor}`);
      if (id !== peer) return;
      r.data.forEach((m) => { msgs.set(m.id, m); cursor = Math.max(cursor, m.id); });
      if (first) older = r.data.length === 50;
      meta = r;
      drawThread(first && r.data.length > 0);
    } catch (e) { if (e.status === 403) deny(); } finally { if (id === peer) threadBusy = false; }
  }

  async function loadOlder(before) {
    const id = peer;
    const r = await api(`/chat/${id}/messages?before=${before}`).catch(() => null);
    if (!r || id !== peer) return;
    r.data.forEach((m) => msgs.set(m.id, m));
    older = r.data.length === 50;
    drawThread();
  }

  async function deliver(m) {
    const id = peer;
    m.failed = false; sig = ""; drawThread();
    try {
      const { data } = await api(`/chat/${id}/messages`, m.file ? form(m.file) : { body: m.body });
      if (id !== peer) return;
      pending = pending.filter((p) => p !== m); msgs.set(data.id, data); sig = ""; drawThread(); pollList();
    } catch { m.failed = true; sig = ""; if (id === peer) drawThread(); }
  }

  const media = new Map();
  let recorder = null, asking = false;
  const form = (file) => { const f = new FormData(); f.append("file", file); return f; };

  // Attachments need the Bearer token, so they are fetched and shown through a blob URL.
  function content(m) {
    if (m.file) return "📎 " + m.file.name;
    const a = m.attachment;
    if (!a) return m.body;
    if (media.has(m.id)) return media.get(m.id);
    const box = el("div", "", "⏳ " + a.name);
    media.set(m.id, box);
    const load = () => fetch(`${API}/chat/attachments/${m.id}?pharmacy_id=${pharmacy()}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((blob) => {
        if (media.get(m.id) !== box) return;
        const url = (box.dataset.url = URL.createObjectURL(blob));
        const audio = a.type.startsWith("audio/") || a.name.startsWith("voice-");
        const node = el(audio ? "audio" : a.type.startsWith("image/") ? "img" : "a");
        if (node.tagName === "A") { node.href = url; node.download = a.name; node.append("📄 " + a.name); }
        else { node.src = url; node.controls = audio; node.alt = a.name; }
        box.replaceChildren(node); box.onclick = null;
      })
      .catch(() => { box.textContent = "⚠ " + a.name; box.onclick = load; });
    load();
    return box;
  }

  function sendFile(file) {
    if (file.size > 10 * 1024 * 1024) return alert(t("الحد الأقصى ١٠ ميجابايت", "Files must be 10 MB or smaller"));
    const m = { mine: true, body: file.name, file, at: new Date().toISOString() };
    pending.push(m); drawThread(true); deliver(m);
  }

  let pickedFor = null;
  attachBtn.onclick = () => { pickedFor = peer; picker.click(); };
  picker.onchange = () => { if (picker.files[0] && peer && peer === pickedFor) sendFile(picker.files[0]); picker.value = ""; };

  function resetMic() { recorder = null; micBtn.textContent = "🎤"; micBtn.classList.remove("dm-rec"); cancelBtn.hidden = true; labels(); }
  function abort() { if (recorder) { recorder.discard = true; recorder.stop(); resetMic(); } }
  cancelBtn.onclick = abort;
  micBtn.onclick = async () => {
    if (recorder) return recorder.stop();
    if (asking || !peer) return;
    const target = peer;
    asking = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (peer !== target || !isOpen()) return stream.getTracks().forEach((x) => x.stop());
      const chunks = [], rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        if (rec.discard) return;
        resetMic();
        const type = rec.mimeType.split(";")[0];
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        sendFile(new File(chunks, `voice-${Date.now()}.${ext}`, { type }));
      };
      rec.start(); recorder = rec;
      micBtn.textContent = "⏹"; micBtn.classList.add("dm-rec"); cancelBtn.hidden = false; labels();
    } catch {
      stream?.getTracks().forEach((x) => x.stop());
      alert(t("تعذر استخدام الميكروفون", "Could not use the microphone"));
    } finally { asking = false; }
  };

  function submit() {
    const text = input.value.trim();
    if (!text || !peer) return;
    const m = { mine: true, body: text, at: new Date().toISOString() };
    pending.push(m); input.value = ""; drafts[peer] = ""; typedAt = 0;
    drawThread(true); deliver(m);
  }

  function deny() { abort(); media.forEach((n) => n.dataset.url && URL.revokeObjectURL(n.dataset.url)); media.clear(); seen = null; toast.hidden = true; allowed = false; peer = null; root.classList.remove("chatting"); contacts = []; root.hidden = true; fab.hidden = true; }

  async function pollList() {
    const now = loggedIn() ? token() + "|" + pharmacy() : "";
    if (now !== session) {
      session = now; deny(); msgs = new Map(); pending = [];
      Object.keys(drafts).forEach((k) => delete drafts[k]);
      body.replaceChildren();
    }
    if (!now || listBusy) return;
    listBusy = true;
    try {
      const { data } = await api("/chat/contacts");
      if (now !== session) return;
      contacts = data; allowed = true; announce();
      if (root.classList.contains("inline")) root.hidden = false;
      drawList(); if (isOpen()) drawThread();
    } catch (e) { if (e.status === 401 || e.status === 403) deny(); } finally { listBusy = false; }
  }

  const toast = el("button", "dm-toast");
  toast.type = "button"; toast.hidden = true; toast.setAttribute("aria-live", "polite");
  document.body.append(toast);
  let seen = null, toastTimer;
  function announce() {
    const fresh = seen && contacts.find((c) => c.unread && c.last && !c.last.mine && c.last.id > (seen[c.id] || 0));
    seen = Object.fromEntries(contacts.map((c) => [c.id, c.last?.id || 0]));
    if (!fresh || (isOpen() && fresh.id === peer)) return;
    toast.replaceChildren(el("b", "", fresh.name), el("span", "", fresh.last.body.slice(0, 80)));
    toast.dir = ar() ? "rtl" : "ltr"; toast.hidden = false;
    toast.onclick = () => { toast.hidden = true; if (!isOpen()) show(null); openChat(fresh.id); };
    fab.classList.remove("ping"); void fab.offsetWidth; fab.classList.add("ping");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (toast.hidden = true), 5000);
  }

  function show(host) {
    root.classList.toggle("inline", !!host);
    (host || document.body).append(root);
    root.hidden = false;
    sig = ""; drawList(); drawThread(); pollList(); pollThread();
  }

  fab.onclick = () => show(null);
  closeBtn.onclick = () => { abort(); root.hidden = true; labels(); };
  back.onclick = () => { abort(); drafts[peer] = input.value; peer = null; root.classList.remove("chatting"); drawList(); drawThread(); };
  search.oninput = drawList;
  sendBtn.onclick = submit;
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } };
  input.oninput = () => {
    if (peer && input.value && Date.now() - typedAt > 3000) { typedAt = Date.now(); api(`/chat/${peer}/typing`, null, "POST").catch(() => {}); }
  };

  // The staff sidebar "messages" page now shows the chat.
  const tools = window.pharmoraStaffTools;
  if (tools) {
    const original = tools.render;
    tools.render = (page, host, ...rest) => {
      if (page !== "messages") return original(page, host, ...rest);
      const box = el("section"); box.setAttribute("data-pp-page", "");
      host.replaceChildren(box); show(box);
    };
  }

  setInterval(() => { if (!loggedIn()) { if (session) pollList(); } else if (!document.hidden) pollThread(); labels(); }, 1000 * 2.5);
  setInterval(() => { if (!document.hidden || allowed) pollList(); }, 5000);
  pollList();
})();
