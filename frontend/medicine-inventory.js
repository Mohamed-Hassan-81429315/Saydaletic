/*
 * Pharmacist dashboard: medicine inventory manager.
 *
 * Owns everything after "the medicine was created":
 *   - server-side search, status filter and pagination
 *   - per-medicine Edit / Delete / Barcode actions
 *   - barcode label (Code 128) with the full medicine data, printable
 *   - scan-to-lookup (USB / Bluetooth scanners type the code and press Enter)
 *   - the pharmacist's own profile card (name, phone, email, pharmacy)
 *
 * app.js stays the only place that knows about sessions and the API base URL;
 * it hands those in through PharmoraInventory.init().
 */
(() => {
  "use strict";

  const PAGE_SIZE = 20;
  const SEARCH_DEBOUNCE_MS = 300;

  const state = {
    page: 1,
    lastPage: 1,
    total: 0,
    search: "",
    status: "all",
    requestId: 0,
    user: null,
    medicines: new Map(),
    bound: false
  };
  let ctx = null;
  let activeBarcodeMedicine = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const t = (key, values = {}) => Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    ctx.translate(key)
  );
  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  function formatNumber(value, options) {
    return new Intl.NumberFormat(ctx.getLanguageTag(), options).format(Number(value));
  }

  function formatDate(isoDate) {
    if (!isoDate) return "—";
    const parsed = new Date(`${isoDate}T00:00:00Z`);
    return Number.isNaN(parsed.getTime())
      ? isoDate
      : new Intl.DateTimeFormat(ctx.getLanguageTag(), { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
  }

  function isExpired(medicine) {
    return Boolean(medicine.expiration_date) && medicine.expiration_date < new Date().toISOString().slice(0, 10);
  }

  function isLowStock(medicine) {
    return Number(medicine.quantity) <= Number(medicine.minimum_stock);
  }

  function setNotice(message) {
    const notice = $(".medicine-notice");
    if (notice) notice.textContent = message || "";
  }

  /* ---------- list ---------- */

  async function load() {
    const list = $(".medicine-list");
    if (!list || !ctx) return;
    renderProfile();

    const pharmacyId = ctx.getPharmacyId();
    state.medicines.clear();
    if (!pharmacyId) {
      list.replaceChildren();
      updatePagination();
      return;
    }

    const requestId = ++state.requestId;
    const params = new URLSearchParams({ page: String(state.page), per_page: String(PAGE_SIZE) });
    if (state.search) params.set("search", state.search);
    if (state.status !== "all") params.set("status", state.status);

    const result = await ctx.requestApi(`/pharmacies/${pharmacyId}/inventory?${params}`);
    if (requestId !== state.requestId) return; // a newer request superseded this one

    state.lastPage = result.meta.last_page;
    state.total = result.meta.total;
    if (state.page > state.lastPage) {
      state.page = state.lastPage; // e.g. the last item on the last page was deleted
      return load();
    }

    result.data.forEach((medicine) => state.medicines.set(String(medicine.id), medicine));
    renderRows(result.data);
    updatePagination();
  }

  function renderRows(medicines) {
    const list = $(".medicine-list");
    list.replaceChildren();

    if (!medicines.length) {
      const row = document.createElement("tr");
      const empty = document.createElement("td");
      empty.className = "inventory-empty";
      empty.colSpan = 6;
      empty.textContent = t(state.search || state.status !== "all" ? "medicineNoResults" : "medicineEmpty");
      row.append(empty);
      list.append(row);
      return;
    }

    medicines.forEach((medicine) => list.append(buildRow(medicine)));
  }

  function buildRow(medicine) {
    const row = document.createElement("tr");
    row.dataset.medicineId = String(medicine.id);

    const nameCell = document.createElement("td");
    const name = document.createElement("strong");
    name.textContent = medicine.name;
    nameCell.append(name);
    if (medicine.generic_name) {
      const generic = document.createElement("small");
      generic.textContent = medicine.generic_name;
      nameCell.append(generic);
    }

    const batchCell = document.createElement("td");
    batchCell.textContent = medicine.batch_number || "—";

    const stockCell = document.createElement("td");
    const quantity = document.createElement("strong");
    quantity.textContent = `${formatNumber(medicine.quantity)} ${t(`medicineUnit${capitalize(medicine.unit)}`)}`;
    stockCell.append(quantity);
    if (isLowStock(medicine)) {
      const low = document.createElement("small");
      low.className = "inventory-low-stock";
      low.textContent = t("medicineLowStock");
      stockCell.append(low);
    }

    const expiryCell = document.createElement("td");
    expiryCell.textContent = formatDate(medicine.expiration_date);
    if (isExpired(medicine)) expiryCell.className = "inventory-expired";

    const priceCell = document.createElement("td");
    priceCell.textContent = formatNumber(medicine.selling_price, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const actionsCell = document.createElement("td");
    actionsCell.className = "inventory-actions";
    [
      ["barcode", "medicineActionBarcode", ""],
      ["edit", "medicineActionEdit", ""],
      ["delete", "medicineActionDelete", " is-danger"]
    ].forEach(([action, labelKey, extra]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `button button-outline inventory-action${extra}`;
      button.dataset.medicineAction = action;
      button.dataset.medicineId = String(medicine.id);
      button.textContent = t(labelKey);
      button.setAttribute("aria-label", `${t(labelKey)}: ${medicine.name}`);
      actionsCell.append(button);
    });

    row.append(nameCell, batchCell, stockCell, expiryCell, priceCell, actionsCell);
    return row;
  }

  function updatePagination() {
    const label = $(".inventory-page-label");
    const previous = $(".inventory-page-prev");
    const next = $(".inventory-page-next");
    const count = $(".inventory-total");
    if (!label || !previous || !next) return;

    label.textContent = t("medicinePageOf", { page: formatNumber(state.page), total: formatNumber(state.lastPage) });
    count.textContent = t("medicineTotalCount", { count: formatNumber(state.total) });
    previous.disabled = state.page <= 1;
    next.disabled = state.page >= state.lastPage;
  }

  function reset() {
    state.page = 1;
    state.lastPage = 1;
    state.total = 0;
    state.search = "";
    state.status = "all";
    state.requestId += 1;
    const search = $(".inventory-search");
    const status = $(".inventory-status");
    const scan = $(".inventory-scan");
    if (search) search.value = "";
    if (status) status.value = "all";
    if (scan) scan.value = "";
    setNotice("");
  }

  function reloadFromStart() {
    state.page = 1;
    load().catch(reportError);
  }

  function reportError(error) {
    console.error("Pharmora inventory request failed.", error);
    setNotice(error instanceof TypeError ? t("apiConnectionError") : error.message || t("staffManagerFailed"));
  }

  /* ---------- barcode label ---------- */

  function detailRows(medicine) {
    return [
      ["medicineDetailGeneric", medicine.generic_name || "—"],
      ["medicineDetailBarcode", medicine.barcode || "—"],
      ["medicineDetailBatch", medicine.batch_number || "—"],
      ["medicineDetailStock", `${formatNumber(medicine.quantity)} ${t(`medicineUnit${capitalize(medicine.unit)}`)}`],
      ["medicineDetailReorder", formatNumber(medicine.minimum_stock)],
      ["medicineDetailExpiry", formatDate(medicine.expiration_date)],
      ["medicineDetailPurchase", formatNumber(medicine.purchase_price, { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
      ["medicineDetailSelling", formatNumber(medicine.selling_price, { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
      ["medicineDetailSupplier", medicine.supplier || "—"]
    ];
  }

  function openBarcode(medicine) {
    const dialog = $("#medicine-barcode-dialog");
    if (!dialog) return;

    activeBarcodeMedicine = medicine;
    setBarcodeExportStatus("");
    $(".barcode-title", dialog).textContent = medicine.name;
    const graphic = $(".barcode-graphic", dialog);
    graphic.replaceChildren();
    const svg = window.PharmoraCode128?.toSvg(medicine.barcode || "", { label: medicine.barcode });
    if (svg) {
      graphic.append(svg);
    } else {
      graphic.textContent = t("medicineBarcodeUnsupported");
    }
    $(".barcode-code", dialog).textContent = medicine.barcode || "";

    const flags = $(".barcode-flags", dialog);
    flags.replaceChildren();
    [[isLowStock(medicine), "medicineLowStock"], [isExpired(medicine), "medicineExpiredTag"]].forEach(([active, key]) => {
      if (!active) return;
      const tag = document.createElement("span");
      tag.className = "barcode-flag";
      tag.textContent = t(key);
      flags.append(tag);
    });

    const details = $(".barcode-details", dialog);
    details.replaceChildren();
    detailRows(medicine).forEach(([labelKey, value]) => {
      const group = document.createElement("div");
      const term = document.createElement("dt");
      term.textContent = t(labelKey);
      const description = document.createElement("dd");
      description.textContent = value;
      description.dir = "auto";
      group.append(term, description);
      details.append(group);
    });

    if (!dialog.open) dialog.showModal();
  }

  function setBarcodeExportStatus(message, isError = false) {
    const status = $(".barcode-export-status");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  function barcodeFilename(medicine, extension) {
    const safeName = Array.from(
      String(medicine.name || "").normalize("NFKC")
        .replace(/[\/\\:*?"<>|\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .replace(/[. ]+$/g, "")
        .trim()
    ).slice(0, 100).join("");
    return `${safeName || "medicine"}-barcode.${extension}`;
  }

  function createBarcodeExportLabel() {
    const dialog = $("#medicine-barcode-dialog");
    const graphic = $(".barcode-graphic", dialog);
    if (!activeBarcodeMedicine || !graphic?.querySelector("svg")) {
      throw new Error(t("medicineBarcodeUnsupported"));
    }

    const label = document.createElement("div");
    label.className = "barcode-export-label";
    [".barcode-title", ".barcode-graphic", ".barcode-code"].forEach((selector) => {
      const node = $(selector, dialog).cloneNode(true);
      node.removeAttribute("id");
      label.append(node);
    });
    document.body.append(label);
    return label;
  }

  function viewBarcodeLabel() {
    const previewDialog = $("#medicine-barcode-preview-dialog");
    const labelDialog = $("#medicine-barcode-dialog");
    const svg = $(".barcode-graphic svg", labelDialog);
    if (!activeBarcodeMedicine || !svg) {
      setBarcodeExportStatus(t("medicineBarcodeUnsupported"), true);
      return;
    }

    $(".barcode-preview-name", previewDialog).textContent = activeBarcodeMedicine.name;
    $(".barcode-preview-graphic", previewDialog).replaceChildren(svg.cloneNode(true));
    $(".barcode-preview-code", previewDialog).textContent = activeBarcodeMedicine.barcode || "";
    if (!previewDialog.open) previewDialog.showModal();
  }

  async function downloadBarcodeLabel(format) {
    const dialog = $("#medicine-barcode-dialog");
    const medicine = activeBarcodeMedicine;
    const buttons = dialog.querySelectorAll(".barcode-download");
    buttons.forEach((button) => { button.disabled = true; });
    setBarcodeExportStatus(t("medicineBarcodeExportPreparing"));

    let label;
    try {
      label = createBarcodeExportLabel();
      const renderer = await window.pharmoraLoadStaffReportPdfRenderer();
      const filename = barcodeFilename(medicine, format);
      if (format === "png") await renderer.downloadBarcodePng(label, filename);
      else await renderer.downloadBarcodePdf(label, filename, medicine.name);
      setBarcodeExportStatus(t("medicineBarcodeExported", { filename }));
    } catch (error) {
      console.error("Medicine barcode export failed.", error);
      setBarcodeExportStatus(
        `${t("medicineBarcodeExportFailed")} ${error.message || ""}`.trim(),
        true
      );
    } finally {
      label?.remove();
      buttons.forEach((button) => { button.disabled = false; });
    }
  }

  function printBarcodeLabel() {
    window.print();
  }

  // Runs for both the print button and Ctrl+P while the barcode window is open.
  function prepareBarcodePrint() {
    cleanupBarcodePrint();
    const dialog = $("#medicine-barcode-dialog");
    if (!dialog?.open) return;

    const label = document.createElement("div");
    label.id = "barcode-print";
    [".barcode-title", ".barcode-graphic", ".barcode-code"].forEach((selector) => {
      const node = $(selector, dialog).cloneNode(true);
      node.removeAttribute("id");
      label.append(node);
    });

    const page = document.createElement("style");
    page.id = "barcode-print-page";
    page.textContent = "@page { size: 80mm 40mm; margin: 0; }";

    document.head.append(page);
    document.body.append(label);
    document.body.classList.add("printing-barcode");
  }

  function cleanupBarcodePrint() {
    $("#barcode-print")?.remove();
    $("#barcode-print-page")?.remove();
    document.body.classList.remove("printing-barcode");
  }

  window.addEventListener("beforeprint", prepareBarcodePrint);
  window.addEventListener("afterprint", cleanupBarcodePrint);

  /* ---------- edit ---------- */

  const EDIT_FIELDS = [
    "name", "generic_name", "barcode", "batch_number", "quantity", "minimum_stock",
    "unit", "expiration_date", "purchase_price", "selling_price", "supplier"
  ];

  function openEdit(medicine) {
    const dialog = $("#medicine-edit-dialog");
    const form = $(".medicine-edit-form", dialog);
    form.reset();
    EDIT_FIELDS.forEach((field) => {
      const input = form.elements.namedItem(field);
      if (input) input.value = medicine[field] ?? "";
    });
    form.dataset.medicineId = String(medicine.id);
    form.dataset.version = medicine.updated_at;
    $(".medicine-dialog-error", dialog).textContent = "";
    dialog.showModal();
  }

  async function submitEdit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const dialog = $("#medicine-edit-dialog");
    const errorBox = $(".medicine-dialog-error", dialog);
    errorBox.textContent = "";
    if (!form.reportValidity()) return;

    const body = { updated_at: form.dataset.version };
    EDIT_FIELDS.forEach((field) => {
      const raw = String(new FormData(form).get(field) ?? "").trim();
      const numeric = ["quantity", "minimum_stock", "purchase_price", "selling_price"].includes(field);
      body[field] = numeric ? Number(raw) : raw === "" && ["generic_name", "batch_number", "supplier"].includes(field) ? null : raw;
    });

    const submit = form.querySelector("button[type='submit']");
    submit.disabled = true;
    try {
      await ctx.requestApi(`/pharmacies/${ctx.getPharmacyId()}/inventory/${form.dataset.medicineId}`, {
        method: "PATCH",
        body
      });
      dialog.close();
      setNotice(t("medicineUpdated"));
      await load();
      ctx.onChanged();
    } catch (error) {
      if (error.status === 409) {
        dialog.close();
        setNotice(error.message);
        await load().catch(reportError);
        ctx.onChanged();
      } else {
        errorBox.textContent = error instanceof TypeError ? t("apiConnectionError") : error.message;
      }
    } finally {
      submit.disabled = false;
    }
  }

  /* ---------- delete ---------- */

  function openDelete(medicine) {
    const dialog = $("#medicine-delete-dialog");
    dialog.dataset.medicineId = String(medicine.id);
    $(".medicine-delete-question", dialog).textContent = t("medicineDeleteQuestion", { name: medicine.name });
    $(".medicine-dialog-error", dialog).textContent = "";
    dialog.showModal();
  }

  async function confirmDelete() {
    const dialog = $("#medicine-delete-dialog");
    const confirm = $(".medicine-delete-confirm", dialog);
    confirm.disabled = true;
    try {
      await ctx.requestApi(`/pharmacies/${ctx.getPharmacyId()}/inventory/${dialog.dataset.medicineId}`, { method: "DELETE" });
      dialog.close();
      setNotice(t("medicineDeleted"));
      await load();
      ctx.onChanged();
    } catch (error) {
      if (error.status === 404) {
        dialog.close();
        await load().catch(reportError);
        ctx.onChanged();
      } else {
        $(".medicine-dialog-error", dialog).textContent = error instanceof TypeError ? t("apiConnectionError") : error.message;
      }
    } finally {
      confirm.disabled = false;
    }
  }

  /* ---------- scan lookup ---------- */

  async function lookupBarcode(code) {
    setNotice("");
    try {
      const result = await ctx.requestApi(
        `/pharmacies/${ctx.getPharmacyId()}/inventory/lookup?${new URLSearchParams({ barcode: code })}`
      );
      state.medicines.set(String(result.data.id), result.data);
      openBarcode(result.data);
      return true;
    } catch (error) {
      if (error.status === 404) setNotice(t("medicineScanNotFound", { code }));
      else reportError(error);
      return false;
    }
  }

  /* ---------- profile ---------- */

  async function loadProfile() {
    if (!ctx) return;
    try {
      state.user = (await ctx.requestApi("/me")).data.user;
    } catch (error) {
      console.error("Pharmora profile request failed.", error);
      state.user = null;
    }
    renderProfile();
  }

  function initials(name) {
    return Array.from(String(name || "").trim().split(/\s+/).slice(0, 2), (part) => Array.from(part)[0] || "").join("").toUpperCase();
  }

  function renderProfile() {
    const card = $(".pharmacist-profile");
    if (!card) return;
    const user = state.user;
    card.hidden = !user;
    if (!user) return;

    $(".pharmacist-avatar", card).textContent = initials(user.name);
    $(".pharmacist-name", card).textContent = user.name;
    $(".pharmacist-role", card).textContent = t(`profileRole${capitalize(user.role || "pharmacist")}`);
    $(".pharmacist-phone", card).textContent = user.phone || "—";
    $(".pharmacist-email", card).textContent = user.email || "—";
    const pharmacyName = ctx.getPharmacyName();
    $(".pharmacist-pharmacy", card).textContent = pharmacyName || "—";
  }

  /* ---------- wiring ---------- */

  function bind() {
    if (state.bound) return;
    state.bound = true;

    $(".medicine-list")?.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-medicine-action]");
      const medicine = button && state.medicines.get(button.dataset.medicineId);
      if (!medicine) return;
      if (button.dataset.medicineAction === "barcode") openBarcode(medicine);
      else if (button.dataset.medicineAction === "edit") openEdit(medicine);
      else if (button.dataset.medicineAction === "delete") openDelete(medicine);
    });

    let searchTimer = null;
    $(".inventory-search")?.addEventListener("input", (event) => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.search = event.target.value.trim();
        reloadFromStart();
      }, SEARCH_DEBOUNCE_MS);
    });
    $(".inventory-status")?.addEventListener("change", (event) => {
      state.status = event.target.value;
      reloadFromStart();
    });
    $(".inventory-page-prev")?.addEventListener("click", () => {
      if (state.page > 1) { state.page -= 1; load().catch(reportError); }
    });
    $(".inventory-page-next")?.addEventListener("click", () => {
      if (state.page < state.lastPage) { state.page += 1; load().catch(reportError); }
    });

    $(".inventory-scan")?.addEventListener("keydown", async (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault(); // scanners send Enter; never submit a surrounding form
      const input = event.target;
      const code = input.value.trim();
      if (!code) return;
      if (await lookupBarcode(code)) input.value = "";
      else input.select();
    });

    $(".medicine-edit-form")?.addEventListener("submit", submitEdit);
    $(".medicine-delete-confirm")?.addEventListener("click", confirmDelete);
    $(".barcode-print")?.addEventListener("click", printBarcodeLabel);
    $(".barcode-view")?.addEventListener("click", viewBarcodeLabel);
    $(".barcode-download-png")?.addEventListener("click", () => downloadBarcodeLabel("png"));
    $(".barcode-download-pdf")?.addEventListener("click", () => downloadBarcodeLabel("pdf"));
    document.querySelectorAll(".medicine-dialog [data-dialog-close]").forEach((button) => {
      button.addEventListener("click", () => button.closest("dialog").close());
    });
  }

  window.PharmoraInventory = Object.freeze({
    /**
     * @param {{requestApi: Function, translate: Function, getPharmacyId: Function,
     *          getPharmacyName: Function, getLanguageTag: Function, onChanged: Function}} context
     */
    init(context) {
      ctx = context;
      bind();
    },
    load,
    loadProfile,
    reset
  });
})();
