/* Staff privileges: the pharmacist grants them; staff see only what they were granted. The API enforces every rule. */
(() => {
  const API = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
  const T = {
    perms: ["الصلاحيات", "Permissions"], tools: ["أدواتي", "My tools"], save: ["حفظ", "Save"], close: ["إغلاق", "Close"],
    saved: ["تم الحفظ", "Saved"], sent: ["تم الإرسال", "Sent"], none: ["لم تُمنح أي صلاحيات بعد", "No permissions granted yet"],
    "medicines.view": ["عرض المخزون", "View inventory"], "medicines.add": ["إضافة أدوية ومنتجات", "Add products"],
    "medicines.edit": ["تعديل المنتجات", "Edit products"], "medicines.delete": ["حذف المنتجات", "Delete products"],
    "messages.send": ["إرسال رسائل مباشرة", "Send direct messages"],
    inventory: ["المخزون", "Inventory"], search: ["بحث", "Search"], add: ["إضافة منتج", "Add product"], edit: ["تعديل", "Edit"],
    del: ["حذف", "Delete"], sure: ["تأكيد الحذف؟", "Confirm delete?"], message: ["رسالة", "Message"], to: ["إلى", "To"],
    title: ["العنوان", "Title"], body: ["الرسالة", "Message"], send: ["إرسال", "Send"], name: ["الاسم", "Name"],
    barcode: ["الباركود", "Barcode"], quantity: ["الكمية", "Quantity"], minimum_stock: ["الحد الأدنى", "Minimum stock"],
    unit: ["الوحدة", "Unit"], expiration_date: ["تاريخ الانتهاء", "Expiry date"], purchase_price: ["سعر الشراء", "Purchase price"],
    selling_price: ["سعر البيع", "Selling price"],
  };
  const ar = () => (document.documentElement.lang || "ar").startsWith("ar");
  const t = (key) => (T[key] || [key, key])[ar() ? 0 : 1];

  async function api(path, method = "GET", body) {
    const response = await fetch(API + path, {
      method, cache: "no-store", body: body && JSON.stringify(body),
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${sessionStorage.getItem("habbaty_api_token")}` },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(Object.values(result.errors || {}).flat()[0] || result.message || response.status);
    return result;
  }

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const button = (label, onclick, type = "button") => el("button", { type, textContent: label, onclick });
  const field = (label, control) => el("label", {}, label, control);

  document.head.append(el("style", { textContent: `
    .sperm{width:min(560px,94vw);max-height:88vh;border:1px solid #3b5b8c;border-radius:14px;background:#17335f;color:#fff;padding:20px}
    .sperm::backdrop{background:#0008}.sperm label{display:grid;gap:4px;margin:8px 0}
    .sperm input,.sperm select,.sperm textarea{padding:9px;border-radius:8px;border:1px solid #3b5b8c;background:#0f2447;color:#fff}
    .sperm input[type=checkbox]{width:18px;height:18px}.sperm .check{display:flex;align-items:center;gap:8px}
    .sperm button,.sperm-fab{padding:8px 14px;margin:4px;border-radius:8px;border:1px solid #5b7db1;background:#0f4a5c;color:#fff;cursor:pointer}
    .sperm .row{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #3b5b8c;padding:6px 0}
    .sperm .actions{display:flex;justify-content:center;gap:12px;margin-top:18px}
    .sperm .actions button{min-width:110px;margin:0;border:0;font-weight:700}
    .sperm .actions .save{background:#1f9d6a}.sperm .actions .close{background:#d94a3d}
    .sperm-fab{position:fixed;bottom:18px;inset-inline-end:18px;z-index:50}.sperm-fab[hidden]{display:none}` }));

  function openDialog(heading) {
    const status = el("p", { role: "status" });
    const content = el("div");
    const dialog = el("dialog", { className: "sperm", dir: ar() ? "rtl" : "ltr" });
    const close = button(t("close"), () => dialog.close());
    close.className = "close";
    const actions = el("div", { className: "actions" }, close);
    dialog.append(el("h2", { textContent: heading }), content, status, actions);
    dialog.addEventListener("close", () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
    const run = async (task) => {
      status.textContent = "";
      try { await task(); } catch (error) { status.textContent = error.message; }
    };
    return { dialog, content, status, actions, run };
  }

  /* Pharmacist side */
  function editPermissions(staffId, staffName) {
    const { content, status, actions, run } = openDialog(`${t("perms")}: ${staffName}`);
    const path = `/pharmacies/${selectedPharmacyId}/staff/${staffId}/permissions`; // selectedPharmacyId comes from app.js
    run(async () => {
      const { data } = await api(path);
      const boxes = data.available.map((key) => el("input", { type: "checkbox", value: key, checked: data.permissions.includes(key) }));
      boxes.forEach((box) => content.append(el("label", { className: "check" }, box, t(box.value))));
      const save = button(t("save"), () => run(async () => {
        const saved = await api(path, "PUT", { permissions: boxes.filter((b) => b.checked).map((b) => b.value) });
        boxes.forEach((b) => { b.checked = saved.data.permissions.includes(b.value); });
        status.textContent = t("saved");
      }));
      save.className = "save";
      actions.prepend(save);
    });
  }

  function decorateRoster() {
    document.querySelectorAll(".staff-row-actions").forEach((actions) => {
      const staffId = actions.querySelector("[data-staff-id]")?.dataset.staffId;
      if (!staffId || actions.querySelector(".sperm-open")) return;
      const open = button(t("perms"), () => {
        const card = actions.parentElement;
        editPermissions(staffId, card.querySelector("h3, h4, strong")?.textContent || "");
      });
      open.className = "button button-outline sperm-open";
      actions.append(open);
    });
  }
  const roster = document.querySelector(".staff-roster");
  if (roster) new MutationObserver(decorateRoster).observe(roster, { childList: true, subtree: true });

  /* Staff side */
  function medicineForm(view, base, item, done) {
    const names = ["name", "barcode", "quantity", "minimum_stock", "unit", "expiration_date", "purchase_price", "selling_price"];
    const inputs = Object.fromEntries(names.map((name) => {
      if (name === "unit") return [name, el("select", {}, ...["piece", "box", "bottle", "pack", "strip"].map((u) => el("option", { value: u, textContent: u })))];
      const type = name === "expiration_date" ? "date" : /quantity|stock|price/.test(name) ? "number" : "text";
      return [name, el("input", { type, required: true, ...(type === "number" ? { step: name.includes("price") ? "0.01" : "1" } : {}) })];
    }));
    if (item) names.forEach((n) => { inputs[n].value = n === "expiration_date" ? String(item[n] || "").slice(0, 10) : item[n]; });
    const form = el("form", {}, ...names.map((n) => field(t(n), inputs[n])), button(t("save"), null, "submit"));
    form.onsubmit = (event) => {
      event.preventDefault();
      view.run(async () => {
        const values = Object.fromEntries(names.map((n) => [n, inputs[n].value]));
        if (item) await api(`${base}/${item.id}`, "PATCH", { ...values, updated_at: item.updated_at });
        else await api(base, "POST", values);
        await done();
        view.status.textContent = t("saved");
      });
    };
    return form;
  }

  function inventorySection(view, pharmacyId, can) {
    const base = `/pharmacies/${pharmacyId}/inventory`;
    const list = el("div"), editor = el("div");
    const search = el("input", { type: "search", placeholder: t("search") });
    const load = async () => {
      editor.replaceChildren();
      const { data } = await api(`${base}?search=${encodeURIComponent(search.value)}`);
      list.replaceChildren(...data.map((item) => {
        const row = el("div", { className: "row" }, el("span", { textContent: `${item.name} (${item.quantity})` }));
        const tools = el("span");
        if (can("medicines.edit")) tools.append(button(t("edit"), () => editor.replaceChildren(medicineForm(view, base, item, load))));
        if (can("medicines.delete")) {
          const remove = button(t("del"), () => {
            if (remove.textContent !== t("sure")) { remove.textContent = t("sure"); return; } // second click confirms
            view.run(async () => { await api(`${base}/${item.id}`, "DELETE"); await load(); });
          });
          tools.append(remove);
        }
        row.append(tools);
        return row;
      }));
    };
    search.onchange = () => view.run(load);
    view.content.append(el("h3", { textContent: t("inventory") }), search);
    if (can("medicines.add")) view.content.append(button(t("add"), () => editor.replaceChildren(medicineForm(view, base, null, load))));
    view.content.append(editor, list);
    return load();
  }

  async function messageSection(view, pharmacyId) {
    const { data } = await api(`/pharmacies/${pharmacyId}/messages/recipients`);
    const to = el("select", {}, ...data.map((p) => el("option", { value: p.id, textContent: p.name })));
    const title = el("input", { required: true, maxLength: 160 });
    const body = el("textarea", { required: true, maxLength: 5000, rows: 4 });
    const form = el("form", {}, field(t("to"), to), field(t("title"), title), field(t("body"), body), button(t("send"), null, "submit"));
    form.onsubmit = (event) => {
      event.preventDefault();
      view.run(async () => {
        await api(`/pharmacies/${pharmacyId}/messages`, "POST", { recipient_id: Number(to.value), title: title.value, body: body.value });
        form.reset();
        view.status.textContent = t("sent");
      });
    };
    view.content.append(el("h3", { textContent: t("message") }), form);
  }

  function openTools() {
    const view = openDialog(t("tools"));
    view.run(async () => {
      const [mine, me] = await Promise.all([api("/me/permissions"), api("/me")]); // fresh, so revoked rights disappear
      const can = (key) => mine.data.permissions.includes(key);
      const pharmacyId = (me.data || me).pharmacies[0].id;
      if (!mine.data.permissions.length) view.content.append(el("p", { textContent: t("none") }));
      if (can("medicines.view")) await inventorySection(view, pharmacyId, can);
      if (can("messages.send")) await messageSection(view, pharmacyId);
    });
  }

  const signedIn = document.querySelector(".staff-signed-in");
  if (signedIn) {
    const fab = button("", openTools);
    fab.className = "sperm-fab";
    document.body.append(fab);
    const sync = () => { fab.hidden = signedIn.hidden; fab.textContent = t("tools"); };
    new MutationObserver(sync).observe(signedIn, { attributes: true, attributeFilter: ["hidden"] });
    sync();
  }
})();
