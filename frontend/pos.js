(async () => {
  const API = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
  const $ = (id) => document.getElementById(id);
  const cart = new Map();
  let ref = crypto.randomUUID(), busy = false, camera;

  async function api(path, method = "GET", body) {
    const response = await fetch(API + path, {
      method, cache: "no-store", body: body && JSON.stringify(body),
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${sessionStorage.getItem("habbaty_api_token")}` },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(Object.values(result.errors || {}).flat()[0] || result.message || response.status);
    return result.data;
  }
  const say = (text) => { $("status").textContent = text; };
  const run = (task) => task().catch((error) => say(error.message));
  const base = () => `/pharmacies/${$("pharmacy").value}`;
  const el = (tag, ...children) => { const node = document.createElement(tag); node.append(...children); return node; };
  const button = (label, onclick) => Object.assign(el("button", label), { type: "button", onclick });
  const total = () => {
    const sum = [...cart.values()].reduce((s, l) => s + Math.round(l.selling_price * 100) * l.qty, 0);
    return (sum - Math.round(sum * (Number($("discount").value) || 0) / 100)) / 100;
  };

  function render() {
    $("cart").replaceChildren(...[...cart.values()].map((line) => {
      const qty = Object.assign(el("input"), { type: "number", min: 1, max: line.quantity, value: line.qty, style: "width:80px" });
      qty.onchange = () => { line.qty = Math.min(line.quantity, Math.max(1, Math.floor(qty.value) || 1)); changed(); };
      const remove = button("✕", () => { cart.delete(line.barcode); changed(); });
      return el("tr", el("td", line.name), el("td", String(line.selling_price)), el("td", qty), el("td", remove));
    }));
    $("total").textContent = total().toFixed(2);
    $("rx").hidden = ![...cart.values()].some((l) => Number(l.requires_prescription));
  }
  // Any change to the cart makes this a new sale attempt.
  function changed() { ref = crypto.randomUUID(); render(); }

  async function scan(raw) {
    // Accept Arabic-Indic digits from an Arabic keyboard layout.
    const code = raw.trim().replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660);
    if (!code) return;
    const m = await api(`${base()}/inventory/lookup?barcode=${encodeURIComponent(code)}`);
    if (m.expiration_date && m.expiration_date.slice(0, 10) < new Date().toLocaleDateString("en-CA")) throw new Error(`${m.name}: منتهي الصلاحية / expired`);
    const qty = (cart.get(m.barcode)?.qty || 0) + 1;
    if (qty > m.quantity) throw new Error(`${m.name}: المخزون ${m.quantity} / in stock`);
    cart.set(m.barcode, { ...m, qty });
    say(`+ ${m.name}`);
    changed();
  }
  let queue = Promise.resolve();
  const enqueue = (code) => { queue = queue.then(() => run(() => scan(code))); };
  $("code").onkeydown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    enqueue($("code").value);
    $("code").value = "";
  };

  $("camera").onclick = () => run(async () => {
    if (camera) { camera.stop(); camera = null; $("video").hidden = true; return; }
    let last = "", at = 0;
    $("video").hidden = false;
    camera = await new window.HabbatyQr.BrowserMultiFormatReader().decodeFromConstraints(
      { video: { facingMode: "environment" } }, $("video"), (result) => {
        if (!result) return;
        const code = result.getText();
        if (code !== last || Date.now() - at > 2500) enqueue(code);
        last = code; at = Date.now();
      });
  });
  $("discount").oninput = changed;
  $("pay").onclick = () => run(async () => {
    if (busy || !cart.size) return;
    busy = true;
    try {
      const { sale, items, low_stock } = await api(`${base()}/sales`, "POST", {
        client_ref: ref, payment_method: $("method").value, discount_percent: Number($("discount").value) || 0,
        paid: $("method").value === "card" ? total() : Number($("paid").value), prescription_checked: $("rxok").checked,
        items: [...cart.values()].map((l) => ({ barcode: l.barcode, quantity: l.qty })),
      });
      $("receipt").replaceChildren(
        el("h3", `إيصال / Receipt #${sale.id}`), ...items.map((i) => el("p", `${i.name} × ${i.quantity} @ ${i.unit_price}`)),
        el("p", `خصم / Discount: ${sale.discount}`), el("p", `الإجمالي / Total: ${sale.total} EGP`),
        el("p", `الباقي / Change: ${(sale.paid - sale.total).toFixed(2)}`), button("طباعة / Print", () => window.print()));
      cart.clear(); $("paid").value = ""; $("discount").value = 0; $("rxok").checked = false; changed();
      say(low_stock.length ? `⚠ مخزون منخفض / Low stock: ${low_stock.join(", ")}` : "تم البيع / Sale completed");
    } finally { busy = false; $("code").focus(); }
  });

  async function history() {
    const data = await api(`${base()}/sales`);
    $("sales").replaceChildren(el("p", `Total: ${data.total.toFixed(2)} EGP`), ...data.sales.map((s) => {
      const row = el("p", `#${s.id} · ${s.total} EGP · ${s.refunded_at ? "مرتجع / refunded" : s.payment_method} `);
      if (!s.refunded_at) row.append(button("استرجاع / Refund", () => {
        if (confirm(`Refund #${s.id}?`)) run(async () => { await api(`${base()}/sales/${s.id}/refund`, "POST"); await history(); });
      }));
      return row;
    }));
  }
  $("history").onclick = () => run(history);
  $("pharmacy").onchange = () => { cart.clear(); $("receipt").replaceChildren(); $("sales").replaceChildren(); changed(); };

  await run(async () => {
    const { pharmacies } = await api("/me");
    $("pharmacy").append(...pharmacies.map((p) => new Option(p.name, p.id)));
    $("code").focus();
  });
})();
