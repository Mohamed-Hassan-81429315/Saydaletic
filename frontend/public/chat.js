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
  let canCreate = false, creating = false;
  // Groups have negative ids.
  const chatPath = (id) => (id < 0 ? `/chat/groups/${-id}` : `/chat/${id}`);
  let reactVersion = 0, replyTo = null, editing = null, stash = "";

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
  // Line-drawn microphone used in place of the 🎤 emoji. It follows the surrounding text color.
  const micIcon = () => {
    const t = document.createElement("template");
    t.innerHTML = '<svg viewBox="0 0 512 512" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.25em"><rect x="164" y="16" width="184" height="291" rx="92"/><path d="M98 233c8 80 76 141 158 141s150-61 158-141M256 374v122M208 496h96"/></svg>';
    return t.content.firstChild;
  };
  const withMic = (text) => text.split("🎤").flatMap((part, i) => (i ? [micIcon(), part] : [part]));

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
  .dm .dm-row.dm-create,.dm .dm-row.dm-cancel{justify-content:center;width:calc(100% - 16px);margin:8px 8px 0;border:1px solid transparent;border-radius:8px;font-weight:700}
  .dm .dm-row.dm-create{background:#00a884;color:#111b21}.dm .dm-row.dm-create:hover{background:#06cf9c}
  .dm .dm-row.dm-create:disabled{background:#2a3942;color:#8696a0;cursor:not-allowed}
  .dm .dm-row.dm-cancel{border-color:#f15c6d;color:#f15c6d}.dm .dm-row.dm-cancel:hover{background:#f15c6d22}
  .dm .dm-member{align-items:center;box-sizing:border-box;cursor:pointer}.dm .dm-member input{margin:0;flex:none}
  .dm-av{width:42px;height:42px;border-radius:50%;background:#6a7f8c;display:grid;place-items:center;font-weight:700;flex:none;position:relative}
  .dm-av img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover}
  .dm-role{color:#00d95f;font-size:11px;font-weight:700;letter-spacing:.03em}
  .dm-av.online::after{content:"";position:absolute;bottom:0;inset-inline-end:0;width:11px;height:11px;border-radius:50%;background:#00d95f;border:2px solid #111b21}
  .dm-info{flex:1;min-width:0}.dm-info small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dm-badge{background:#00a884;color:#111;border-radius:12px;padding:0 7px;font-size:12px;font-weight:700}
  .dm-body{padding:14px 6%;background:#0b141a;display:flex;flex-direction:column;gap:4px}
  .dm-msg{max-width:75%;padding:6px 9px;border-radius:8px;background:#202c33;align-self:flex-start;white-space:pre-wrap;overflow-wrap:anywhere}
  .dm-msg.mine{align-self:flex-end;background:#005c4b}.dm-msg small{text-align:end;font-size:11px}.dm-read{color:#53bdeb}
  .dm-day{align-self:center;background:#182229;border-radius:8px;padding:3px 10px;font-size:12px;color:#8696a0}
  .dm footer{display:flex;align-items:center;gap:8px;padding:8px;background:#111b21}
  .dm-composer{position:relative;display:flex;align-items:center;gap:3px;flex:1;min-width:0;min-height:46px;padding:4px 7px;border-radius:28px;background:#2a3942}
  .dm .dm-composer>button{display:grid;place-items:center;flex:none;width:38px;height:38px;padding:0;border-radius:50%;color:#aebac1;font-size:20px}
  .dm .dm-composer>button[hidden]{display:none}
  .dm .dm-composer>button:hover{background:#3b4a54}
  .dm .dm-composer .dm-send{background:#00a884;color:#111b21}
  .dm .dm-composer .dm-send:hover{background:#06cf9c}
  .dm .dm-composer textarea{box-sizing:border-box;flex:1;min-width:0;min-height:40px;max-height:120px;resize:none;padding:9px 6px;border:0;border-radius:0;background:transparent}
  .dm-compose-emojis[hidden]{display:none!important}
  .dm-compose-emojis{position:absolute;bottom:calc(100% + 10px);inset-inline-start:4px;display:grid;grid-template-columns:repeat(6,38px);gap:2px;max-width:min(94vw,250px);padding:6px;border-radius:14px;background:#233138;box-shadow:0 6px 20px #0009}
  .dm .dm-compose-emojis button{display:grid;place-items:center;width:38px;height:38px;padding:0;border-radius:50%;font-size:21px}
  .dm .dm-cancel{flex:none;padding:6px;color:#f15c6d}
  .dm-empty{margin:auto;color:#8696a0;text-align:center;padding:20px}.dm .dm-back{display:none}
  .dm.inline{position:relative}.dm .dm-x{position:absolute;top:14px;inset-inline-end:12px;z-index:2;font-size:18px;padding:4px 8px}
  .dm main header{padding-inline-end:52px}.dm footer{align-items:center}.dm footer button{padding:6px}.dm .dm-rec{color:#f15c6d}.dm footer [hidden]{display:none}
  .dm main{position:relative}.dm-voice{display:flex;align-items:center;gap:8px;width:250px;max-width:100%;direction:ltr;white-space:normal}
  .dm .dm-voice button{flex:none;padding:2px 4px;font-size:18px}.dm .dm-voice .dm-speed{font-size:11px;background:#0003;border-radius:10px;padding:2px 6px}
  .dm-track{flex:1;min-width:0}.dm-wave{display:flex;align-items:center;gap:2px;height:28px;cursor:pointer}
  .dm-wave i{flex:1;border-radius:2px;background:#8696a0}.dm-wave i.on{background:#53bdeb}.dm-track small{font-size:11px}
  .dm-compose{position:absolute;inset:60px 0 0;z-index:3;display:flex;flex-direction:column;gap:12px;padding:16px;background:#0b141a}.dm-compose[hidden]{display:none}
  .dm-preview{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;overflow-wrap:anywhere}
  .dm-preview img{max-width:100%;max-height:100%;min-height:0;object-fit:contain}.dm-caption{display:flex;gap:8px}.dm-caption input{flex:1;min-width:0}
  .dm .dm-caption .dm-send{display:grid;place-items:center;flex:none;width:40px;height:40px;padding:0;border-radius:50%;background:#00a884;color:#111b21}
  .dm .dm-caption .dm-send:hover{background:#06cf9c}
  .dm-msg audio,.dm-msg img{display:block;max-width:260px;width:100%}.dm-msg a{color:#53bdeb}
  .dm-msg{position:relative}.dm-msg.reacted{margin-bottom:18px}
  .dm .dm-add{position:absolute;top:50%;transform:translateY(-50%);inset-inline-start:calc(100% + 6px);width:28px;height:28px;border-radius:50%;background:#202c33;opacity:0;padding:0;line-height:28px;white-space:normal}
  .dm .dm-msg.mine .dm-add{inset-inline-start:auto;inset-inline-end:calc(100% + 6px)}
  .dm-msg:hover .dm-add,.dm .dm-add:focus-visible{opacity:1}
  .dm .dm-pill{position:absolute;bottom:-17px;inset-inline-start:8px;display:flex;align-items:center;gap:2px;padding:1px 7px;border-radius:12px;background:#202c33;border:2px solid #0b141a;font-size:13px;line-height:18px;white-space:nowrap}
  .dm-pill small{font-size:11px;margin-inline-start:2px}
  .dm-picker[hidden]{display:none!important}
  .dm-picker{position:fixed;z-index:9003;display:grid;justify-items:center;gap:6px;max-height:92vh;overflow-y:auto}
  .dm-emojis{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;width:max-content;max-width:min(300px,94vw);padding:5px;border-radius:24px;background:#233138;box-shadow:0 6px 20px #0009}
  .dm-menu{display:grid;min-width:200px;padding:6px 0;border-radius:12px;background:#233138;box-shadow:0 6px 20px #0009}
  .dm .dm-picker .dm-menu button{width:auto;height:auto;border-radius:0;font-size:14px;padding:9px 16px;text-align:start}
  .dm-menu b{padding:6px 16px;font-size:13px}
  .dm-quote{display:block;margin-bottom:4px;padding:4px 8px;border-radius:6px;border-inline-start:4px solid #00d95f;background:#0003;text-align:start;cursor:pointer;white-space:normal}
  .dm-quote b{display:block;font-size:12px;color:#00d95f}.dm-quote span{display:block;font-size:13px;color:#aebac1;max-height:2.8em;overflow:hidden}
  .dm-gone{color:#8696a0;font-style:italic}.dm-msg.flash{filter:brightness(1.6)}.dm-msg{touch-action:pan-y}
  .dm-bar{display:flex;align-items:center;gap:8px;padding:8px 10px 0;background:#202c33}.dm-bar[hidden]{display:none}.dm-bar .dm-quote{flex:1;min-width:0;margin:0}
  .dm .dm-picker button{width:38px;height:38px;border-radius:50%;font-size:22px;padding:0}
  .dm .dm-picker button:hover,.dm .dm-picker button.on{background:#3b4a54}
  @media(hover:none){.dm-msg{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.dm .dm-add{pointer-events:none}}
  @media(max-width:700px){.dm aside header{padding-inline-end:52px}.dm{inset:0;grid-template-columns:100%;border-radius:0}.dm main,.dm.chatting aside{display:none}.dm.chatting main{display:flex}.dm .dm-back{display:block}}` }));

  const fab = el("button", "dm-fab"), title = el("h3"), search = el("input"), list = el("div", "dm-list");
  const closeBtn = el("button", "", "✕"), back = el("button", "dm-back", "←"), head = el("div", "dm-info");
  const body = el("div", "dm-body"), input = el("textarea"), sendBtn = el("button", "dm-send", "➤"),
    attachBtn = el("button", "dm-attach", "📎"), emojiBtn = el("button", "dm-emoji", "🙂"),
    micBtn = el("button", "dm-mic", micIcon()), cancelBtn = el("button", "dm-cancel", "🗑"),
    picker = el("input"), emojiMenu = el("div", "dm-compose-emojis");
  const composer = el("div", "dm-composer", attachBtn, emojiBtn, input, micBtn, sendBtn, picker, emojiMenu);
  const foot = el("footer", "", composer, cancelBtn);
  attachBtn.type = emojiBtn.type = micBtn.type = cancelBtn.type = sendBtn.type = "button";
  picker.type = "file"; picker.hidden = cancelBtn.hidden = sendBtn.hidden = emojiMenu.hidden = true;
  picker.accept = "image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt";
  const root = el("div", "dm", el("aside", "", el("header", "", title), search, list),
    el("main", "", el("header", "", back, head), body, foot), closeBtn);
  closeBtn.className = "dm-x";
  fab.type = closeBtn.type = back.type = sendBtn.type = "button";
  search.type = "search"; input.rows = 1; input.maxLength = 5000;
  fab.hidden = root.hidden = true;
  document.body.append(fab, root);

  function updateComposer() {
    const hasText = !!input.value.trim();
    const recording = !!recorder;
    sendBtn.hidden = !hasText || recording;
    micBtn.hidden = !!editing || (hasText && !recording);
    attachBtn.hidden = emojiBtn.hidden = !!editing || recording;
    input.disabled = recording;
  }

  const composeEmojis = ["😀", "😂", "😍", "🥰", "😊", "😎", "👍", "🙏", "❤️", "🎉", "🔥", "✅"];
  emojiMenu.replaceChildren(...composeEmojis.map((emoji) => {
    const choice = el("button", "", emoji);
    choice.type = "button";
    choice.setAttribute("aria-label", emoji);
    choice.onclick = () => {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.setRangeText(emoji, start, end, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
      emojiMenu.hidden = true;
    };
    return choice;
  }));

  const isOpen = () => root.isConnected && !root.hidden;
  const loggedIn = () => !!token() && [...document.querySelectorAll(".staff-manager, .staff-signed-in, [data-pp-page]")]
    .some((n) => n.getClientRects().length > 0);
  const time = (d) => new Date(d).toLocaleTimeString(ar() ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = (d) => new Date(d).toLocaleDateString(ar() ? "ar-EG" : "en-GB", { weekday: "short", day: "numeric", month: "short" });
  const role = (r) => (r === "group" ? t("مجموعة", "Group") : r === "pharmacist" ? t("الصيدلي", "Pharmacist") : t("موظف", "Staff"));
  const letter = (c) => (c.name.trim()[0] || "?").toUpperCase();
  // Personal photo when the person has one; the first letter otherwise (also if the image fails to load).
  const avatar = (c) => {
    const node = el("span", "dm-av" + (c.online ? " online" : ""), letter(c));
    if (c.avatar_url) {
      const img = Object.assign(el("img"), { src: c.avatar_url, alt: "", loading: "lazy" });
      img.onerror = () => img.remove();
      img.onload = () => { node.firstChild?.nodeType === 3 && node.firstChild.remove(); };
      node.append(img);
    }
    return node;
  };
  // "Name (PHARMACIST)" for pharmacists.
  const nameLine = (c) => [c.name, ...(c.role === "pharmacist" ? [" ", el("span", "dm-role", "(PHARMACIST)")] : [])];

  function labels() {
    const total = contacts.reduce((n, c) => n + c.unread, 0);
    title.textContent = t("الرسائل المباشرة", "DIRECT MESSAGES");
    search.placeholder = t("بحث", "Search");
    input.placeholder = t("اكتب رسالة", "Type a message");
    const name = (b, text) => { b.title = text; b.setAttribute("aria-label", text); };
    name(attachBtn, t("إرفاق ملف", "Attach file")); name(cancelBtn, t("إلغاء التسجيل", "Cancel recording"));
    name(emojiBtn, t("إدراج رمز تعبيري", "Insert emoji"));
    name(sendBtn, t("إرسال", "Send"));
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
    updateComposer();
  }

  function drawList() {
    labels();
    newGroup.hidden = !canCreate;
    newGroup.textContent = t("＋ مجموعة", "＋ Group");
    if (creating) return;
    const q = search.value.trim().toLowerCase();
    list.replaceChildren(...contacts.filter((c) => c.name.toLowerCase().includes(q)).map((c, index) => {
      const preview = c.typing ? t("يكتب…", "typing…") : c.reaction ? reacted(c.reaction) : c.last ? (c.last.mine && !c.last.event ? "✓ " : c.last.sender && !c.last.event ? `${c.last.sender}: ` : "") + summary(c.last) : role(c.role);
      const side = el("span", "", el("small", "", c.reaction ? time(c.reaction.at) : c.last ? time(c.last.at) : ""));
      if (c.unread) side.append(el("span", "dm-badge", String(c.unread)));
      const row = el("button", "dm-row" + (c.id === peer ? " on" : ""), avatar(c),
        el("span", "dm-info", el("b", "", ...nameLine(c)), el("small", "", ...(c.last && !c.typing && !c.reaction && c.last.attachment && isVoice(c.last.attachment.name) ? withMic(preview) : [preview]))), side);
      row.type = "button"; row.onclick = () => openChat(c.id);
      animateRow(row, c, index);
      return row;
    }));
    if (!contacts.length) list.append(el("p", "dm-empty", t("لا توجد جهات اتصال", "No contacts yet")));
  }

  const newGroup = el("button");
  newGroup.type = "button"; newGroup.hidden = true;
  title.after(newGroup);
  newGroup.onclick = () => {
    creating = true;
    const name = el("input");
    name.maxLength = 80; name.placeholder = t("اسم المجموعة", "Group name");
    const boxes = contacts.filter((c) => c.id > 0).map((c) => {
      const box = Object.assign(el("input"), { type: "checkbox", value: c.id });
      return el("label", "dm-row dm-member", box, avatar(c), el("span", "dm-info", el("b", "", ...nameLine(c))));
    });
    const close = () => { creating = false; drawList(); };
    const create = el("button", "dm-row dm-create", t("إنشاء", "Create")), cancel = el("button", "dm-row dm-cancel", t("إلغاء", "Cancel"));
    create.type = cancel.type = "button"; cancel.onclick = close;
    const picked = () => boxes.map((b) => b.firstChild).filter((b) => b.checked).map((b) => Number(b.value));
    // "Create" stays disabled until there is a name and at least one member, and while the request is running.
    let sending = false;
    const validate = () => { create.disabled = sending || !name.value.trim() || !picked().length; };
    name.oninput = validate;
    boxes.forEach((b) => { b.firstChild.onchange = validate; });
    validate();
    create.onclick = async () => {
      const ids = picked();
      sending = true; validate();
      try {
        const { data } = await api("/chat/groups", { name: name.value.trim(), member_ids: ids });
        close(); await pollList(); openChat(data.id);
      } catch { sending = false; validate(); alert(t("تعذر إنشاء المجموعة", "Could not create the group")); }
    };
    list.replaceChildren(name, ...boxes, create, cancel);
  };

  // Group info, members and admin controls.
  document.head.append(el("style", "", ".dm-event{align-self:center;text-align:center;font-size:.8em;opacity:.7;margin:4px 0}"));
  const eventText = (m) => {
    const by = m.mine ? t("أنت", "You") : m.sender || "";
    return m.event === "added" ? `${by} ${t("أضاف", "added")} ${m.body}`
      : m.event === "removed" ? `${by} ${t("أزال", "removed")} ${m.body}`
      : m.event === "left" ? `${by} ${t("غادر المجموعة", "left")}`
      : `${by} ${t("حدّث بيانات المجموعة", "updated the group info")}`;
  };
  document.head.append(el("style", "", `
  .dm dialog.dm-modal{width:min(440px,94vw);max-height:88vh;padding:0;border:1px solid #2a3942;border-radius:16px;background:#111b21;color:#e9edef;box-shadow:0 24px 70px #0009;overflow:auto}
  .dm-modal::backdrop{background:#000a;backdrop-filter:blur(3px)}
  .dm-modal[open]{animation:dm-pop .18s ease}@keyframes dm-pop{from{opacity:0;transform:scale(.96)}}
  .dm-modal header{position:sticky;top:0;z-index:1;justify-content:space-between}
  .dm-hero{display:grid;justify-items:center;gap:6px;padding:20px;text-align:center}
  .dm-face{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:50%;background:#2a3942;font-weight:700}
  .dm-hero .dm-face{width:84px;height:84px;font-size:34px;background:#00a884;color:#111b21}
  .dm-card{margin:0 12px 12px;border-radius:12px;background:#202c33;overflow:hidden}
  .dm-card h4{margin:0;padding:12px 14px 4px;font-size:13px;color:#00a884}
  .dm-line{display:flex;align-items:center;gap:10px;padding:10px 14px}.dm-line>span:nth-child(-n+2):not(.dm-face){flex:1;min-width:0;text-align:start}
  .dm .dm-line input{flex:1;min-width:0}
  .dm dialog button.dm-chip{padding:4px 10px;border:1px solid #3b4a54;border-radius:20px;font-size:12px}
  .dm dialog button.dm-danger{color:#f15c6d;border-color:#f15c6d55}
  .dm dialog button.dm-wide{width:100%;padding:12px;text-align:center;font-weight:700}
  .dm dialog button.dm-switch{width:38px;height:22px;flex:none;border-radius:11px;background:#3b4a54;padding:3px;display:flex}
  .dm-switch::after{content:"";width:16px;height:16px;border-radius:50%;background:#fff}
  .dm dialog button.dm-switch.on{background:#00a884;justify-content:flex-end}
  .dm-error{margin:0 14px 12px;color:#f15c6d;text-align:center}`));
  // In-app confirmation card. Resolves with the chosen value, or null if dismissed.
  document.head.append(el("style", "", `
  .dm dialog.dm-ask{width:min(340px,90vw);padding:22px;text-align:center}
  .dm-ask .dm-face{margin:0 auto 12px;width:56px;height:56px;font-size:24px;background:#f15c6d22;color:#f15c6d}
  .dm-ask p{margin:8px 0 20px;color:#8696a0;line-height:1.6}
  .dm-actions{display:flex;gap:10px}
  .dm dialog .dm-actions button{flex:1;padding:11px;border-radius:24px;border:1px solid #3b4a54;font-weight:700}
  .dm dialog .dm-actions button.dm-yes{background:#00a884;border-color:#00a884;color:#111b21}
  .dm dialog .dm-actions button.dm-red{background:#f15c6d;border-color:#f15c6d;color:#111b21}`));
  const askBox = el("dialog", "dm-modal dm-ask");
  root.append(askBox);
  function ask(icon, heading, text, choices) {
    return new Promise((resolve) => {
      let answer = null;
      const buttons = choices.map(([label, value, cls]) => tap(cls || "", label, () => { answer = value; askBox.close(); }));
      askBox.replaceChildren(el("span", "dm-face", icon), el("b", "", heading), el("p", "", text), el("div", "dm-actions", ...buttons));
      askBox.onclick = (e) => { if (e.target === askBox) askBox.close(); };
      askBox.addEventListener("close", () => resolve(answer), { once: true });
      askBox.showModal();
      buttons[0].focus(); // The safe choice has the focus.
    });
  }

  const modal = el("dialog", "dm-modal");
  root.append(modal);
  // A click on the dimmed backdrop closes the popup.
  modal.onclick = (e) => { if (e.target === modal) modal.close(); };
  async function groupInfo(id) {
    const path = `/chat/groups/${-id}`;
    let g;
    try { g = (await api(path)).data; } catch { return; }
    if (id !== peer) return;
    const error = el("p", "dm-error"), failed = () => { error.textContent = t("تعذر تنفيذ الطلب", "That did not work"); error.scrollIntoView({ block: "nearest" }); };
    const run = async (sub, data, method) => {
      try { await api(path + sub, data, method); await pollList(); pollThread(); if (modal.open) groupInfo(id); }
      catch { failed(); }
    };
    const face = (name) => el("span", "dm-face", Array.from(name.trim())[0] || "👥");
    const card = (heading, ...kids) => el("section", "dm-card", ...(heading ? [el("h4", "", heading)] : []), ...kids);
    const person = (name, note, ...actions) => el("div", "dm-line", face(name), el("span", "", el("b", "", name), el("small", "", note)), ...actions);
    const close = tap("", "✕", () => modal.close());
    close.setAttribute("aria-label", t("إغلاق", "Close"));
    const nodes = [el("header", "", el("h3", "", t("معلومات المجموعة", "Group info")), close),
      el("div", "dm-hero", face(g.name), el("b", "", g.name), el("small", "", `${t("الأعضاء", "Members")}: ${g.members.length}`), ...(g.description ? [el("span", "", g.description)] : []))];
    if (g.am_admin || !g.only_admins_edit) {
      const field = (key, value, label, max) => {
        const box = Object.assign(el("input"), { value, maxLength: max, placeholder: label });
        box.setAttribute("aria-label", label);
        const save = () => { const next = box.value.trim(); if (next !== value && (next || key !== "name")) run("", { [key]: next }, "PATCH"); };
        box.onkeydown = (e) => { if (e.key === "Enter") save(); };
        return el("div", "dm-line", box, tap("dm-chip", t("حفظ", "Save"), save));
      };
      nodes.push(card(t("التفاصيل", "Details"), field("name", g.name, t("اسم المجموعة", "Group name"), 80), field("description", g.description, t("الوصف", "Description"), 512)));
    }
    if (g.am_admin) nodes.push(card(t("الصلاحيات", "Permissions"), ...[["only_admins_send", t("المشرفون فقط يرسلون", "Only admins send")],
      ["only_admins_edit", t("المشرفون فقط يعدّلون البيانات", "Only admins edit info")],
      ["only_admins_add", t("المشرفون فقط يضيفون أعضاء", "Only admins add members")]].map(([key, label]) => {
      const toggle = tap(g[key] ? "dm-switch on" : "dm-switch", "", () => run("", { [key]: !g[key] }, "PATCH"));
      toggle.setAttribute("role", "switch"); toggle.setAttribute("aria-checked", String(!!g[key])); toggle.setAttribute("aria-label", label);
      return el("div", "dm-line", el("span", "", label), toggle);
    })));
    nodes.push(card(t("الأعضاء", "Members"), ...g.members.map((u) => person(u.me ? t("أنت", "You") : u.name, u.admin ? t("مشرف", "Admin") : "",
      ...(g.am_admin && !u.me ? [
        tap("dm-chip", u.admin ? t("إلغاء الإشراف", "Dismiss admin") : t("تعيين مشرفًا", "Make admin"), () => run(`/members/${u.id}/admin`, { admin: !u.admin })),
        tap("dm-chip dm-danger", t("إزالة", "Remove"), async () => {
          const yes = await ask("🗑", `${t("إزالة", "Remove")} ${u.name}؟`.replace("؟", t("؟", "?")), t("لن يتمكن من رؤية هذه المجموعة بعد الآن.", "They will no longer see this group."),
            [[t("إلغاء", "Cancel"), false], [t("إزالة", "Remove"), true, "dm-red"]]);
          if (yes) run(`/members/${u.id}`, null, "DELETE");
        })] : [])))));
    const others = contacts.filter((c) => c.id > 0 && !g.members.some((u) => u.id === c.id));
    if (others.length && (g.am_admin || !g.only_admins_add)) nodes.push(card(t("إضافة أعضاء", "Add members"), ...others.map((c) =>
      person(c.name, "", tap("dm-chip", t("＋ إضافة", "＋ Add"), async () => {
        const share = await ask("💬", `${t("إضافة", "Add")} ${c.name}`, t("هل تريد مشاركة آخر 100 رسالة معه؟", "Share the last 100 messages with them?"),
          [[t("بدون السجل", "Don't share"), false], [t("مشاركة", "Share"), true, "dm-yes"]]);
        if (share !== null) run("/members", { member_ids: [c.id], share_history: share });
      })))));
    const me = g.members.find((u) => u.me);
    nodes.push(card("", tap("dm-wide dm-danger", t("مغادرة المجموعة", "Leave group"), async () => {
      if (!await ask("🚪", t("مغادرة المجموعة؟", "Leave this group?"), t("لن تتمكن من رؤية رسائلها بعد الآن.", "You will no longer see its messages."),
        [[t("إلغاء", "Cancel"), false], [t("مغادرة", "Leave"), true, "dm-red"]])) return;
      try { await api(`${path}/members/${me.id}`, null, "DELETE"); } catch { return failed(); }
      abort(); peer = null; root.classList.remove("chatting"); drawList(); drawThread(); pollList();
    })), error);
    const top = modal.open ? modal.scrollTop : 0;
    modal.replaceChildren(...nodes);
    if (!modal.open) modal.showModal();
    modal.scrollTop = top;
  }

  // Reactions: one per person per message, as in WhatsApp.
  const QUICK = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  const MORE = ["🔥", "👏", "🎉", "✅", "👌", "💯", "😍", "🥰", "😊", "😅", "🤔", "😎", "😭", "😡", "🤝", "💪", "👀", "👎"];
  const picks = el("div", "dm-picker");
  picks.hidden = true;
  const closePicker = () => (picks.hidden = true);
  const mineOn = (id) => (meta.reactions?.[id] || []).find((r) => r.mine)?.emoji;

  const tap = (cls, label, run) => { const b = el("button", cls, label); b.type = "button"; b.onclick = run; return b; };
  function place(bubble) {
    picks.hidden = false;
    // Above the message when there is room, otherwise below; always inside the screen.
    const r = bubble.getBoundingClientRect(), w = picks.offsetWidth, h = picks.offsetHeight;
    const x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8));
    const y = r.top - h - 6 > 8 ? r.top - h - 6 : Math.max(8, Math.min(r.bottom + 6, innerHeight - h - 8));
    picks.style.left = `${x}px`; picks.style.top = `${y}px`;
    picks.querySelector("button")?.focus({ preventScroll: true });
  }

  function openPicker(m, bubble, emojis = QUICK) {
    const current = mineOn(m.id), age = Date.now() - new Date(m.at);
    const item = (label, run) => tap("", label, () => { closePicker(); run(); });
    const rows = [];
    if (!m.deleted) {
      const row = el("div", "dm-emojis", ...emojis.map((e) => {
        const b = tap(e === current ? "on" : "", e, () => { closePicker(); react(m.id, e === current ? null : e); });
        b.setAttribute("aria-label", e);
        return b;
      }));
      if (emojis === QUICK) {
        const more = tap("", "＋", () => openPicker(m, bubble, [...QUICK, ...MORE]));
        more.setAttribute("aria-label", t("المزيد", "More reactions"));
        row.append(more);
      }
      rows.push(row);
    }
    const menu = el("div", "dm-menu");
    if (!m.deleted) {
      menu.append(item(t("رد", "Reply"), () => startReply(m)));
      if (!m.attachment) menu.append(item(t("نسخ", "Copy"), () => navigator.clipboard?.writeText(m.body).catch(() => {})));
      // Same limits as the server, which has the final say.
      if (m.mine && !m.attachment && age < 15 * 60e3) menu.append(item(t("تعديل", "Edit"), () => startEdit(m)));
    }
    if (m.mine) menu.append(tap("", t("حذف", "Delete"), () => askDelete(m)));
    if (!rows.length && !menu.childElementCount) return closePicker();
    picks.replaceChildren(...rows, menu);
    place(bubble);
  }

  // Delete card, stacked like WhatsApp's.
  document.head.append(el("style", "", `
  .dm-stack .dm-actions{flex-direction:column}
  .dm dialog.dm-stack .dm-actions button{flex:none;width:100%}
  .dm dialog .dm-actions button{transition:transform .12s,filter .12s}
  .dm dialog .dm-actions button:hover{filter:brightness(1.15)}.dm dialog .dm-actions button:active{transform:scale(.97)}
  .dm-row.dm-in{animation:dm-in .32s ease both}@keyframes dm-in{from{opacity:0;transform:translateY(10px)}}
  .dm-row.dm-news{animation:dm-news 1.2s ease}@keyframes dm-news{30%{background:#00a88440}}
  .dm-row.dm-news .dm-badge{animation:dm-badge .5s ease}@keyframes dm-badge{50%{transform:scale(1.4)}}
  .dm .dm-row{transition:background .2s}.dm-row .dm-av{transition:transform .2s}.dm-row:hover .dm-av{transform:scale(1.08)}
  @media (prefers-reduced-motion:reduce){.dm *{animation:none!important;transition:none!important}}`));
  // The list is rebuilt on every check, so only new or changed rows are animated.
  const rowStamps = new Map();
  function animateRow(row, c, index) {
    const stamp = `${c.unread}|${c.last?.id}|${c.reaction?.at}`, before = rowStamps.get(c.id);
    rowStamps.set(c.id, stamp);
    if (before === undefined) { row.classList.add("dm-in"); row.style.animationDelay = `${Math.min(index, 10) * 35}ms`; }
    else if (before !== stamp) row.classList.add("dm-news");
  }
  async function askDelete(m) {
    closePicker();
    const choices = [];
    if (m.mine && !m.deleted && Date.now() - new Date(m.at) < 48 * 3600e3) choices.push([t("الحذف لدى الجميع", "Delete for everyone"), "everyone", "dm-red"]);
    choices.push([t("الحذف لدي", "Delete for me"), "me"], [t("إلغاء", "Cancel"), null]);
    const answer = ask("🗑", t("حذف الرسالة؟", "Delete message?"), m.deleted ? "" : `“${summary(m).slice(0, 80)}”`, choices);
    askBox.classList.add("dm-stack");
    askBox.querySelector(".dm-actions").lastChild.focus();
    const scope = await answer;
    askBox.classList.remove("dm-stack");
    if (scope) remove(m, scope);
  }

  // Drop a downloaded attachment that should no longer be shown.
  function forget(id) {
    const box = media.get(id);
    if (!box) return;
    playing?.pause();
    if (box.dataset.url) URL.revokeObjectURL(box.dataset.url);
    media.delete(id);
  }
  function update(m) {
    if (m.deleted) forget(m.id);
    if ((m.deleted && (replyTo?.id === m.id || editing?.id === m.id))) endMode();
    msgs.set(m.id, m);
  }
  function drop(id) {
    if (replyTo?.id === id || editing?.id === id) endMode();
    forget(id); msgs.delete(id);
  }

  async function remove(m, scope) {
    const chat = peer;
    try {
      const { data } = await api(`/chat/messages/${m.id}/delete`, { for: scope });
      if (chat !== peer) return;
      reactVersion++;
      if (scope === "me") drop(m.id); else update(data);
      sig = ""; drawThread(); pollList();
    } catch { alert(t("تعذر حذف الرسالة", "Could not delete the message")); }
  }

  // The bar above the text box while replying or editing.
  const bar = el("div", "dm-bar");
  bar.hidden = true;
  const who = (mine, sender) => (mine ? t("أنت", "You") : sender || contacts.find((c) => c.id === peer)?.name || "");
  const quote = (q) => el("span", "dm-quote", el("b", "", who(q.mine, q.sender)),
    el("span", "", ...(q.deleted ? [goneText()] : q.file && isVoice(q.file) ? withMic(t("🎤 رسالة صوتية", "🎤 Voice message")) : [(q.file ? "📎 " : "") + q.body])));
  const asQuote = (m) => ({ id: m.id, mine: m.mine, body: m.body, deleted: m.deleted, sender: m.sender, file: m.attachment?.name });

  function showBar(head, q) {
    const card = quote(q);
    if (head) card.firstChild.textContent = head;
    const x = tap("", "✕", () => { endMode(); input.focus(); });
    x.setAttribute("aria-label", t("إلغاء", "Cancel"));
    bar.replaceChildren(card, x); bar.dir = ar() ? "rtl" : "ltr"; bar.hidden = false;
  }
  function endMode() {
    if (editing) input.value = stash;
    replyTo = editing = null; bar.hidden = true;
    updateComposer();
  }
  function startReply(m) { endMode(); replyTo = asQuote(m); showBar("", replyTo); input.focus(); }
  function startEdit(m) {
    abort(); stash = input.value; editing = m; input.value = m.body;
    updateComposer();
    showBar(t("تعديل الرسالة", "Edit message"), asQuote(m)); input.focus();
  }
  async function saveEdit(text) {
    const m = editing, chat = peer;
    if (text === m.body) return endMode();
    try {
      const { data } = await api(`/chat/messages/${m.id}/edit`, { body: text });
      if (chat !== peer) return;
      reactVersion++; update(data);
      if (editing === m) endMode();
      sig = ""; drawThread(); pollList();
    } catch { alert(t("تعذر تعديل الرسالة", "Could not edit the message")); }
  }

  async function react(id, emoji) {
    const chat = peer, before = meta.reactions?.[id] || [];
    const show = (list) => { meta.reactions = { ...meta.reactions, [id]: list }; reactVersion++; drawThread(); };
    show([...before.filter((r) => !r.mine), ...(emoji ? [{ emoji, mine: true }] : [])]);
    try {
      const { data } = await api(`/chat/messages/${id}/reaction`, { emoji });
      if (chat === peer) show(data);
    } catch {
      if (chat === peer) show(before);
      alert(t("تعذر حفظ التفاعل", "Could not save the reaction"));
    }
  }

  // Who reacted, as in WhatsApp: a tab for each emoji and a list of people.
  document.head.append(el("style", "", `
  .dm dialog.dm-reacts{width:min(380px,100vw);max-width:100vw;height:min(420px,70vh);padding:0;overflow:hidden}
  .dm dialog.dm-reacts[open]{display:flex;flex-direction:column}
  .dm-tabs{display:flex;gap:4px;overflow-x:auto;flex:none;padding:8px 10px 0;border-bottom:1px solid #2a3942}
  .dm dialog .dm-tabs button{padding:8px 14px;white-space:nowrap;border-bottom:3px solid transparent}
  .dm dialog .dm-tabs button.on{border-bottom-color:#00a884;color:#00a884;font-weight:700}
  .dm-people{flex:1;overflow-y:auto}
  .dm dialog .dm-people button,.dm-people>div{display:flex;align-items:center;gap:12px;width:100%;padding:10px 16px;text-align:start}
  .dm-people .dm-who{flex:1;min-width:0}.dm-emoji{font-size:22px}
  @media (max-width:600px){.dm dialog.dm-reacts{margin:auto 0 0;width:100vw;border-radius:16px 16px 0 0}}`));
  const reactBox = el("dialog", "dm-modal dm-reacts");
  root.append(reactBox);
  reactBox.onclick = (e) => { if (e.target === reactBox) reactBox.close(); };
  let shownFor = 0, tab = "";
  function renderReactors() {
    if (!reactBox.open) return;
    const all = meta.reactions?.[shownFor] || [];
    if (!all.length || msgs.get(shownFor)?.deleted) return reactBox.close();
    const emojis = [...new Set(all.map((r) => r.emoji))];
    if (!emojis.includes(tab)) tab = "";
    const chip = (value, label) => tap(tab === value ? "on" : "", label, () => { tab = value; renderReactors(); });
    const people = all.filter((r) => !tab || r.emoji === tab).sort((a, b) => b.mine - a.mine).map((r) => {
      const person = contacts.find((c) => c.id === r.user_id);
      const name = r.mine ? t("أنت", "You") : r.name || "";
      const parts = [avatar({ name, avatar_url: person?.avatar_url }),
        el("span", "dm-who", el("b", "", ...nameLine({ name, role: person?.role })), el("small", "", r.mine ? t("اضغط للإزالة", "Tap to remove") : "")),
        el("span", "dm-emoji", r.emoji)];
      if (!r.mine) return el("div", "", ...parts);
      const id = shownFor, row = tap("", "", () => { reactBox.close(); react(id, null); });
      row.replaceChildren(...parts);
      return row;
    });
    reactBox.replaceChildren(el("div", "dm-tabs", chip("", `${t("الكل", "All")} ${all.length}`),
      ...emojis.map((e) => chip(e, `${e} ${all.filter((r) => r.emoji === e).length}`))), el("div", "dm-people", ...people));
  }
  function showReactors(id) {
    closePicker(); shownFor = id; tab = "";
    reactBox.showModal(); renderReactors();
  }

  function reactable(bubble, m) {
    const id = m.id;
    const add = el("button", "dm-add", "🙂");
    add.type = "button"; add.setAttribute("aria-label", t("خيارات الرسالة", "Message options"));
    add.onclick = () => openPicker(m, bubble);
    bubble.append(add);
    const list = m.deleted ? [] : meta.reactions?.[id] || [];
    if (list.length) {
      const pill = el("button", "dm-pill", ...new Set(list.map((r) => r.emoji)), ...(list.length > 1 ? [el("small", "", String(list.length))] : []));
      pill.type = "button";
      pill.title = list.map((r) => `${r.mine ? t("أنت", "You") : r.name} ${r.emoji}`).join("، ");
      pill.setAttribute("aria-label", pill.title);
      pill.onclick = () => showReactors(id);
      bubble.classList.add("reacted");
      bubble.append(pill);
    }
    // Long press on touch screens; right click or double click with a mouse.
    let timer, start, held = false, swipe = 0;
    const cancel = () => clearTimeout(timer);
    bubble.onpointerdown = (e) => {
      held = false; swipe = 0; start = null; cancel();
      if (e.pointerType === "mouse" || e.target.closest("button,.dm-wave")) return;
      start = [e.clientX, e.clientY];
      timer = setTimeout(() => { held = true; openPicker(m, bubble); }, 450);
    };
    const settle = () => { cancel(); start = null; swipe = 0; bubble.style.transform = ""; };
    bubble.onpointermove = (e) => {
      if (!start || held) return;
      const dx = e.clientX - start[0], dy = e.clientY - start[1];
      if (Math.hypot(dx, dy) > 10) cancel();
      // Swipe towards the reading direction to reply.
      swipe = !m.deleted && Math.abs(dx) > Math.abs(dy) ? Math.max(0, Math.min(80, ar() ? -dx : dx)) : 0;
      bubble.style.transform = swipe ? `translateX(${ar() ? -swipe : swipe}px)` : "";
    };
    bubble.onpointerup = () => { const reply = swipe > 55; settle(); if (reply) startReply(m); };
    bubble.onpointercancel = bubble.onpointerleave = settle;
    bubble.addEventListener("click", (e) => { if (held) { e.preventDefault(); e.stopPropagation(); held = false; } }, true);
    bubble.oncontextmenu = (e) => { e.preventDefault(); cancel(); openPicker(m, bubble); };
    bubble.ondblclick = (e) => { if (!e.target.closest("button,a,.dm-wave")) openPicker(m, bubble); };
  }

  // As in WhatsApp: avatar and coloured name on the first message of each person's run.
  document.head.append(el("style", "", `
  .dm .dm-msg.from{margin-inline-start:38px;max-width:calc(75% - 38px)}
  .dm .dm-msg.from.first{margin-top:6px}
  .dm .dm-msg .dm-av{position:absolute;top:0;inset-inline-start:-38px;width:30px;height:30px;font-size:13px;white-space:normal}
  .dm .dm-msg .dm-av img{width:100%;max-width:none;height:100%}
  .dm-sender{display:block;font-size:12.5px;font-weight:700;margin-bottom:2px}`));
  const NAME_COLORS = ["#53bdeb", "#ff8a65", "#a5d64c", "#ffd279", "#d98cff", "#ff72a1", "#4dd0b5", "#8fa8ff"];
  function addSender(bubble, m, all) {
    bubble.classList.add("from");
    const before = all[all.indexOf(m) - 1];
    if (before && !before.event && before.sender_id === m.sender_id && day(before.at) === day(m.at)) return;
    bubble.classList.add("first");
    const person = contacts.find((c) => c.id === m.sender_id);
    const name = el("b", "dm-sender", ...nameLine({ name: m.sender, role: person?.role }));
    name.style.color = NAME_COLORS[(m.sender_id || 0) % NAME_COLORS.length];
    const face = avatar({ name: m.sender, avatar_url: person?.avatar_url });
    face.setAttribute("aria-hidden", "true");
    bubble.prepend(face, name);
  }

  function drawThread(force) {
    const c = contacts.find((x) => x.id === peer);
    foot.hidden = !c || (peer < 0 && meta.can_send === false);
    head.onclick = c && peer < 0 ? () => groupInfo(peer) : null;
    head.style.cursor = head.onclick ? "pointer" : "";
    if (!c) { sig = ""; head.replaceChildren(); body.replaceChildren(el("p", "dm-empty", t("اختر محادثة", "Select a chat"))); return; }
    const status = meta.typing ? t("يكتب…", "typing…") : meta.online ? t("متصل الآن", "online")
      : meta.last_seen ? `${t("آخر ظهور", "last seen")} ${day(meta.last_seen)} ${time(meta.last_seen)}` : c.members ? c.members.join("، ") : role(c.role);
    head.replaceChildren(el("b", "", ...nameLine(c)), el("small", "", status));
    const next = [peer, msgs.size, pending.length, pending.filter((p) => p.failed).length, meta.read_up_to, meta.delivered_up_to, older, ar(), JSON.stringify(meta.reactions), JSON.stringify([...msgs.values()].map((m) => [m.body, m.deleted, m.edited]))].join();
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
      if (m.event) return nodes.push(el("div", "dm-event", eventText(m)));
      const tick = !m.mine ? "" : m.failed ? t("⚠ اضغط لإعادة الإرسال", "⚠ tap to retry") : !m.id ? "🕓" : read || m.id <= meta.delivered_up_to ? "✓✓" : "✓";
      const bubble = el("div", "dm-msg" + (m.mine ? " mine" : ""));
      // Prefer the loaded original, so the quote follows later edits and deletions.
      const original = m.reply && msgs.get(m.reply.id);
      if (m.reply && !m.deleted) {
        const q = quote(original ? asQuote(original) : m.reply);
        q.onclick = () => {
          const target = body.querySelector(`[data-id="${m.reply.id}"]`);
          if (!target) return;
          target.scrollIntoView({ block: "center", behavior: "smooth" });
          target.classList.add("flash"); setTimeout(() => target.classList.remove("flash"), 900);
        };
        bubble.append(q);
      }
      if (peer < 0 && !m.mine && m.sender) addSender(bubble, m, all);
      bubble.append(m.deleted ? el("span", "dm-gone", goneText()) : content(m),
        el("small", "", (m.edited && !m.deleted ? t("معدلة ", "Edited ") : "") + time(m.at) + " ", el("span", read ? "dm-read" : "", m.deleted ? "" : tick)));
      if (m.id) bubble.dataset.id = m.id;
      if (m.failed) bubble.onclick = () => deliver(m);
      if (m.id) reactable(bubble, m);
      nodes.push(bubble);
    });
    renderReactors();
    body.replaceChildren(...(nodes.length ? nodes : [el("p", "dm-empty", t("ابدأ المحادثة 👋", "Say hello 👋"))]));
    if (bottom || force) body.scrollTop = body.scrollHeight;
  }

  function openChat(id) {
    abort();
    if (peer) drafts[peer] = input.value;
    creating = false;
    peer = id; msgs = new Map(); pending = []; cursor = 0; meta = {}; sig = ""; older = false; threadBusy = false;
    input.value = drafts[id] || "";
    updateComposer();
    root.classList.add("chatting");
    body.replaceChildren();
    drawList(); drawThread(); pollThread(); input.focus();
  }

  async function pollThread() {
    if (!peer || !isOpen() || threadBusy) return;
    const id = peer, first = !cursor, version = reactVersion;
    threadBusy = true;
    try {
      const r = await api(`${chatPath(id)}/messages?after=${cursor}&from=${msgs.size ? Math.min(...msgs.keys()) : 0}`);
      // A response requested before my latest change is stale; the next poll repeats it.
      if (id !== peer || version !== reactVersion) return;
      r.changed?.forEach((m) => { if (msgs.has(m.id)) update(m); });
      r.hidden?.forEach((h) => { if (msgs.has(h)) drop(h); });
      r.data.forEach((m) => { msgs.set(m.id, m); cursor = Math.max(cursor, m.id); });
      if (first) older = r.data.length === 50;
      meta = r;
      drawThread(first && r.data.length > 0);
    } catch (e) { if (e.status === 403) deny(); } finally { if (id === peer) threadBusy = false; }
  }

  async function loadOlder(before) {
    const id = peer;
    const r = await api(`${chatPath(id)}/messages?before=${before}`).catch(() => null);
    if (!r || id !== peer) return;
    r.data.forEach((m) => msgs.set(m.id, m));
    older = r.data.length === 50;
    drawThread();
  }

  async function deliver(m) {
    const id = peer;
    m.failed = false; sig = ""; drawThread();
    try {
      const { data } = await api(`${chatPath(id)}/messages`, m.file ? form(m.file, m.caption, m.reply?.id) : { body: m.body, reply_to: m.reply?.id });
      if (id !== peer) return;
      pending = pending.filter((p) => p !== m); msgs.set(data.id, data); sig = ""; drawThread(); pollList();
    } catch { m.failed = true; sig = ""; if (id === peer) drawThread(); }
  }

  const media = new Map();
  let recorder = null, asking = false;
  const form = (file, caption, replyId) => { const f = new FormData(); f.append("file", file); if (caption) f.append("body", caption); if (replyId) f.append("reply_to", replyId); return f; };
  const isVoice = (name) => /^voice-\d+\./.test(name);
  const goneText = () => t("🚫 تم حذف هذه الرسالة", "🚫 This message was deleted");
  const summary = (m) => (m.event ? eventText(m) : m.deleted ? goneText() : m.attachment && isVoice(m.attachment.name) ? t("🎤 رسالة صوتية", "🎤 Voice message") : (m.attachment ? "📎 " : "") + m.body);
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  let playing = null;

  function voicePlayer(url, blob) {
    const audio = new Audio(url), play = el("button", "", "▶"), speed = el("button", "dm-speed", "1×");
    const bars = Array.from({ length: 36 }, () => el("i")), wave = el("div", "dm-wave", ...bars), label = el("small", "", "0:00");
    let total = 0;
    play.type = speed.type = "button";
    play.setAttribute("aria-label", t("تشغيل أو إيقاف", "Play or pause"));
    bars.forEach((b) => (b.style.height = "20%"));
    // Recorded files often report no duration, so read it (and the waveform) from the decoded sound.
    blob.arrayBuffer().then(async (buf) => {
      const ctx = new AudioContext();
      try {
        const sound = await ctx.decodeAudioData(buf), data = sound.getChannelData(0), step = Math.floor(data.length / 36);
        const peaks = bars.map((_, i) => data.subarray(i * step, (i + 1) * step).reduce((p, v) => Math.max(p, Math.abs(v)), 0));
        const max = Math.max(...peaks) || 1;
        peaks.forEach((p, i) => (bars[i].style.height = `${Math.max(12, (p / max) * 100)}%`));
        total = sound.duration; label.textContent = clock(total);
      } finally { ctx.close(); }
    }).catch(() => {});
    const length = () => total || (Number.isFinite(audio.duration) ? audio.duration : 0);
    audio.ontimeupdate = () => {
      const done = length() ? audio.currentTime / length() : 0;
      bars.forEach((b, i) => b.classList.toggle("on", i / 36 < done));
      label.textContent = clock(audio.currentTime);
    };
    audio.onplay = () => { if (playing && playing !== audio) playing.pause(); playing = audio; play.textContent = "⏸"; };
    audio.onpause = () => (play.textContent = "▶");
    audio.onended = () => { audio.currentTime = 0; bars.forEach((b) => b.classList.remove("on")); label.textContent = clock(length()); };
    play.onclick = () => (audio.paused ? audio.play() : audio.pause());
    speed.onclick = () => { audio.playbackRate = audio.playbackRate >= 2 ? 1 : audio.playbackRate + 0.5; speed.textContent = audio.playbackRate + "×"; };
    wave.onclick = (e) => { const r = wave.getBoundingClientRect(); if (length()) audio.currentTime = ((e.clientX - r.left) / r.width) * length(); };
    return el("div", "dm-voice", play, el("div", "dm-track", wave, label), speed);
  }

  // Preview of the chosen file with an optional message, shown before sending.
  const preview = el("div", "dm-preview"), caption = el("input"), okBtn = el("button", "dm-send", "➤"), noBtn = el("button", "", "✕");
  const compose = el("div", "dm-compose", preview, el("div", "dm-caption", noBtn, caption, okBtn));
  okBtn.type = noBtn.type = "button"; caption.maxLength = 5000; compose.hidden = true;
  body.parentNode.append(compose);
  let chosen = null, previewUrl = "";
  function closeCompose() {
    compose.hidden = true; chosen = null; caption.value = ""; preview.replaceChildren();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = "";
  }
  function openCompose(file) {
    closeCompose();
    if (file.size > 10 * 1024 * 1024) return sendFile(file);
    chosen = file;
    if (file.type.startsWith("image/")) preview.append(Object.assign(el("img"), { src: (previewUrl = URL.createObjectURL(file)), alt: file.name }));
    else preview.append(el("span", "", "📄"));
    preview.append(el("b", "", file.name), el("small", "", `${(file.size / 1024).toFixed(0)} KB`));
    caption.placeholder = t("أضف رسالة", "Add a message");
    noBtn.setAttribute("aria-label", t("إلغاء", "Cancel")); okBtn.setAttribute("aria-label", t("إرسال", "Send"));
    compose.hidden = false; caption.focus();
  }
  function confirmSend() { if (!chosen) return; const file = chosen, text = caption.value.trim(); closeCompose(); sendFile(file, text); }
  okBtn.onclick = confirmSend; noBtn.onclick = closeCompose;
  caption.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) confirmSend(); if (e.key === "Escape") closeCompose(); };

  // Attachments need the Bearer token, so they are fetched and shown through a blob URL.
  function content(m) {
    if (m.file) {
      const caption = m.caption ? "\n" + m.caption : "";
      return isVoice(m.file.name) ? el("span", "", ...withMic(t("🎤 رسالة صوتية", "🎤 Voice message")), caption) : "📎 " + m.file.name + caption;
    }
    const a = m.attachment;
    if (!a) return m.body;
    const wrap = (box) => el("div", "", box, ...(m.body && m.body !== a.name ? [el("div", "", m.body)] : []));
    if (media.has(m.id)) return wrap(media.get(m.id));
    const box = el("div", "", "⏳ " + a.name);
    media.set(m.id, box);
    const load = () => fetch(`${API}/chat/attachments/${m.id}?pharmacy_id=${pharmacy()}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then((blob) => {
        if (media.get(m.id) !== box) return;
        const url = (box.dataset.url = URL.createObjectURL(blob));
        const audio = a.type.startsWith("audio/") || a.name.startsWith("voice-");
        const node = el(audio ? "audio" : a.type.startsWith("image/") ? "img" : "a");
        if (audio) { box.replaceChildren(voicePlayer(url, blob)); box.onclick = null; return; }
        if (node.tagName === "A") { node.href = url; node.download = a.name; node.append("📄 " + a.name); }
        else { node.src = url; node.controls = audio; node.alt = a.name; }
        box.replaceChildren(node); box.onclick = null;
      })
      .catch(() => { box.textContent = "⚠ " + a.name; box.onclick = load; });
    load();
    return wrap(box);
  }

  function sendFile(file, text = "") {
    if (file.size > 10 * 1024 * 1024) return alert(t("الحد الأقصى ١٠ ميجابايت", "Files must be 10 MB or smaller"));
    const m = { mine: true, body: text || file.name, caption: text, file, reply: replyTo, at: new Date().toISOString() };
    endMode();
    pending.push(m); drawThread(true); deliver(m);
  }

  let pickedFor = null;
  attachBtn.onclick = () => { pickedFor = peer; picker.click(); };
  picker.onchange = () => { if (picker.files[0] && peer && peer === pickedFor) openCompose(picker.files[0]); picker.value = ""; };

  function resetMic() { recorder = null; micBtn.replaceChildren(micIcon()); micBtn.classList.remove("dm-rec"); cancelBtn.hidden = true; labels(); }
  function abort() { reactBox.close(); askBox.close(); modal.close(); closePicker(); emojiMenu.hidden = true; endMode(); closeCompose(); stopRecording(); }
  function stopRecording() { playing?.pause(); if (recorder) { recorder.discard = true; recorder.stop(); resetMic(); } }
  cancelBtn.onclick = stopRecording;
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
    if (editing) return saveEdit(text);
    const m = { mine: true, body: text, reply: replyTo, at: new Date().toISOString() };
    endMode();
    pending.push(m); input.value = ""; drafts[peer] = ""; typedAt = 0;
    emojiMenu.hidden = true; updateComposer();
    drawThread(true); deliver(m);
  }

  function deny() { abort(); media.forEach((n) => n.dataset.url && URL.revokeObjectURL(n.dataset.url)); media.clear(); seen = null; toast.hidden = true; allowed = false; peer = null; root.classList.remove("chatting"); contacts = []; root.hidden = true; fab.hidden = true; }

  async function pollList() {
    const now = loggedIn() ? token() + "|" + pharmacy() : "";
    if (now !== session) {
      session = now; creating = canCreate = false; deny(); msgs = new Map(); pending = [];
      Object.keys(drafts).forEach((k) => delete drafts[k]);
      body.replaceChildren();
    }
    if (!now || listBusy) return;
    listBusy = true;
    try {
      const { data, can_create_group } = await api("/chat/contacts");
      if (now !== session) return;
      canCreate = !!can_create_group;
      contacts = data; allowed = true; announce();
      if (root.classList.contains("inline")) root.hidden = false;
      drawList(); if (isOpen()) drawThread();
    } catch (e) { if (e.status === 401 || e.status === 403) deny(); } finally { listBusy = false; }
  }

  const toast = el("button", "dm-toast");
  toast.type = "button"; toast.hidden = true; toast.setAttribute("aria-live", "polite");
  document.body.append(toast);
  // Group reactions carry the member's name: "Sara reacted with ❤️ to: …".
  const reacted = (r) => {
    const who = r.name ? nameLine({ name: r.name, role: contacts.find((c) => c.id === r.user_id)?.role }).map((x) => x.textContent ?? x).join("") + " " : "";
    return `${who}${r.name ? t("تفاعل بـ", "reacted with") : t("تفاعل بـ", "Reacted")} ${r.emoji} ${t("على:", "to:")} "${r.body.slice(0, 40)}"`;
  };
  let seen = null, seenReactions = null, toastTimer;
  function announce() {
    const fresh = seen && contacts.find((c) => c.unread && c.last && !c.last.mine && c.last.id > (seen[c.id] || 0));
    seen = Object.fromEntries(contacts.map((c) => [c.id, c.last?.id || 0]));
    const key = (c) => (c.reaction ? `${c.reaction.message_id} ${c.reaction.emoji} ${c.reaction.at}` : "");
    const liked = seenReactions && contacts.find((c) => c.reaction && key(c) !== seenReactions[c.id]);
    seenReactions = Object.fromEntries(contacts.map((c) => [c.id, key(c)]));
    const who = fresh || liked;
    if (!who || (isOpen() && who.id === peer)) return;
    toast.replaceChildren(el("b", "", who.name), el("span", "", ...(!fresh ? [reacted(who.reaction)] : who.last.attachment && isVoice(who.last.attachment.name) ? withMic(summary(who.last)) : [summary(who.last).slice(0, 80)])));
    toast.dir = ar() ? "rtl" : "ltr"; toast.hidden = false;
    toast.onclick = () => { toast.hidden = true; if (!isOpen()) show(null); openChat(who.id); };
    fab.classList.remove("ping"); void fab.offsetWidth; fab.classList.add("ping");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (toast.hidden = true), 5000);
  }

  function show(host) {
    root.classList.toggle("inline", !!host);
    (host || document.body).append(root);
    root.hidden = false;
    sig = ""; rowStamps.clear(); drawList(); drawThread(); pollList(); pollThread();
  }

  fab.onclick = () => show(null);
  closeBtn.onclick = () => { abort(); root.hidden = true; labels(); };
  back.onclick = () => { abort(); drafts[peer] = input.value; peer = null; root.classList.remove("chatting"); drawList(); drawThread(); };
  search.oninput = drawList;
  sendBtn.onclick = submit;
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } };
  input.oninput = () => {
    updateComposer();
    if (peer > 0 && !editing && input.value && Date.now() - typedAt > 3000) { typedAt = Date.now(); api(`/chat/${peer}/typing`, null, "POST").catch(() => {}); }
  };
  emojiBtn.onclick = () => {
    emojiMenu.hidden = !emojiMenu.hidden;
    if (!emojiMenu.hidden) closePicker();
  };

  root.append(picks);
  body.parentNode.insertBefore(bar, foot);
  document.addEventListener("pointerdown", (e) => {
    if (!picks.contains(e.target)) closePicker();
    if (!composer.contains(e.target)) emojiMenu.hidden = true;
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePicker(); emojiMenu.hidden = true; endMode(); } });
  body.addEventListener("scroll", closePicker);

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
