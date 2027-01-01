(() => {
  const API = (window.HABBATY_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/+$/, "");
  const supportedLocales = ["en", "ar", "fr", "es", "de", "it", "pt", "ru", "zh", "ja", "ko", "hi", "tr", "nl", "ur", "id", "fa", "el", "pl", "vi", "th"];
  const pathLocale = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/)?.[1];
  const locale = supportedLocales.includes(pathLocale) ? pathLocale : "en";
  const isArabic = locale === "ar";
  const messages = {
    en: {
      title: "Point of sale | Pharmora", description: "Private pharmacy point-of-sale workspace. Sign in to process sales.",
      brandTagline: "Pharmacy operations", back: "Back to dashboard", eyebrow: "PHARMACY WORKSPACE",
      pageTitle: "Point of sale", pageSubtitle: "Scan products, review the cart, and complete the sale.",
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
      quantity: "Quantity", lineTotal: "Line total", actions: "Actions", stockLeft: "In stock: {count}",
      remove: "Remove {name}", orderSummary: "ORDER SUMMARY", checkoutTitle: "Checkout", secure: "Secure",
      subtotal: "Subtotal", discount: "Discount", discountAmount: "Discount amount", totalDue: "Total due",
      paymentMethod: "Payment method", cash: "Cash", card: "Card", amountReceived: "Amount received",
      enterAmount: "Enter the amount received.", amountCovered: "Amount received covers the total.", change: "Change", prescriptionChecked: "Prescription reviewed and verified",
      completeSale: "Complete sale", checkoutNote: "Check the items and payment details before completing this transaction.",
      activity: "ACTIVITY", salesHistory: "Sales & invoices", loadSales: "View invoices", hideSales: "Hide invoices",
      totalToday: "Net sales today", sale: "Invoice", payment: "Payment", date: "Date", action: "Action",
      order: "No.", viewInvoice: "View invoice", refund: "Refund", refunded: "Refunded", noSales: "No invoices have been recorded.",
      footerNote: "For authorized pharmacy staff only.", authRequired: "Your session has expired. Please sign in again.",
      noPharmacies: "No pharmacy locations are available for this account.",
      itemAddedAnnouncement: "Added {name}, item {order}, quantity {quantity}.",
      expired: "{name} is expired.", stockLimit: "Only {count} of {name} are in stock.",
      invalidDiscount: "Discount must be between 0 and 100%.", amountTooLow: "Received amount is less than the total due.",
      selectPharmacy: "Select a pharmacy location first.", cartCleared: "Cart cleared.",
      saleComplete: "Sale completed successfully.", lowStock: "Low stock: {items}",
      refundPrompt: "Refund invoice #{id}? This will restore the items to inventory.",
      saleReceipt: "Invoice", receiptNumber: "Invoice #{id}", quantityShort: "Qty",
      paid: "Paid", print: "Print invoice", cashOption: "Cash", cardOption: "Card",
      emptySearch: "No products in this sale.", refundDone: "Sale refunded successfully.",
      saleDate: "Date", cameraUnsupported: "Camera scanning is not available in this browser.",
    },
    ar: {
      title: "نقطة البيع | فارمورا", description: "نظام نقطة بيع خاص بالصيدلية. سجّل الدخول لمعالجة المبيعات.",
      brandTagline: "إدارة الصيدلية", back: "العودة إلى لوحة التحكم", eyebrow: "مساحة عمل الصيدلية",
      pageTitle: "نقطة البيع", pageSubtitle: "امسح المنتجات، راجع السلة، ثم أكمل عملية البيع.",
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
      quantity: "الكمية", lineTotal: "الإجمالي", actions: "الإجراءات", stockLeft: "المتاح: {count}",
      remove: "إزالة {name}", orderSummary: "ملخص الطلب", checkoutTitle: "إتمام البيع", secure: "آمن",
      subtotal: "المجموع الفرعي", discount: "الخصم", discountAmount: "قيمة الخصم", totalDue: "الإجمالي المستحق",
      paymentMethod: "طريقة الدفع", cash: "نقدًا", card: "بطاقة", amountReceived: "المبلغ المستلم",
      enterAmount: "أدخل المبلغ المستلم.", amountCovered: "المبلغ المستلم يغطي الإجمالي.", change: "الباقي", prescriptionChecked: "تمت مراجعة الروشتة والتحقق منها",
      completeSale: "إتمام البيع", checkoutNote: "راجع المنتجات وتفاصيل الدفع قبل إتمام العملية.",
      activity: "النشاط", salesHistory: "المبيعات والفواتير", loadSales: "عرض الفواتير", hideSales: "إخفاء الفواتير",
      totalToday: "صافي مبيعات اليوم", sale: "الفاتورة", payment: "الدفع", date: "التاريخ", action: "الإجراء",
      order: "الترتيب", viewInvoice: "عرض الفاتورة", refund: "استرجاع", refunded: "مسترجع", noSales: "لا توجد فواتير مسجلة.",
      footerNote: "للعاملين المصرح لهم في الصيدلية فقط.", authRequired: "انتهت صلاحية الجلسة. سجّل الدخول مرة أخرى.",
      noPharmacies: "لا توجد صيدليات متاحة لهذا الحساب.",
      itemAddedAnnouncement: "تمت إضافة {name}، رقم {order}، الكمية {quantity}.",
      expired: "المنتج {name} منتهي الصلاحية.", stockLimit: "المتاح من {name}: {count} فقط.",
      invalidDiscount: "يجب أن يكون الخصم بين 0 و100٪.", amountTooLow: "المبلغ المستلم أقل من الإجمالي المستحق.",
      selectPharmacy: "اختر موقع الصيدلية أولًا.", cartCleared: "تم إفراغ السلة.",
      saleComplete: "اكتملت عملية البيع بنجاح.", lowStock: "مخزون منخفض: {items}",
      refundPrompt: "استرجاع الفاتورة رقم {id}؟ ستتم إعادة المنتجات إلى المخزون.",
      saleReceipt: "فاتورة بيع", receiptNumber: "فاتورة رقم {id}", quantityShort: "الكمية",
      paid: "المدفوع", print: "طباعة الفاتورة", cashOption: "نقدًا", cardOption: "بطاقة",
      emptySearch: "لا توجد منتجات في عملية البيع هذه.", refundDone: "تم استرجاع عملية البيع بنجاح.",
      saleDate: "التاريخ", cameraUnsupported: "مسح الباركود بالكاميرا غير متاح في هذا المتصفح.",
    },
  };
  const text = messages[isArabic ? "ar" : "en"];
  const $ = (id) => document.getElementById(id);
  const cart = new Map();
  let ref = crypto.randomUUID();
  let busy = false;
  let camera;
  let cameraReader;
  let cameraActive = false;
  let lastCameraCode = "";
  let lastCameraResultAt = 0;
  let nextItemOrder = 0;
  let canViewSales = false;
  let canRefundSales = false;
  let scanAudio = null;

  document.documentElement.lang = isArabic ? "ar" : "en";
  document.documentElement.dir = isArabic ? "rtl" : "ltr";
  document.title = text.title;
  document.querySelector('meta[name="description"]').content = text.description;
  $("receipt").setAttribute("aria-label", text.saleReceipt);
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n;
    if (text[key]) node.textContent = text[key];
  });
  $("code").placeholder = text.scanPlaceholder;
  $("code").setAttribute("aria-label", text.scanLabel);
  $("video").setAttribute("aria-label", text.cameraLabel);
  $("camera-device").setAttribute("aria-label", text.cameraSelect);
  $("discount").setAttribute("aria-label", `${text.discount} (%)`);
  $("language").textContent = isArabic ? "English" : "العربية";
  $("back").href = `/${locale}/index`;
  $("brand-link").href = `/${locale}/index`;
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
  const status = (message, isError = false) => {
    $("status").textContent = message;
    $("status").classList.toggle("is-error", isError);
    $("status").hidden = !message;
  };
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
      const stock = el("span", format(text.stockLeft, { count: line.quantity }));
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
      qty.onchange = () => {
        line.qty = Math.min(line.quantity, Math.max(1, Math.floor(Number(qty.value)) || 1));
        changed();
      };
      const remove = button("", () => {
        cart.delete(line.barcode);
        changed();
      }, "remove-button");
      remove.setAttribute("aria-label", format(text.remove, { name: line.name }));
      remove.append(el("svg", el("path")));
      remove.firstElementChild.setAttribute("viewBox", "0 0 24 24");
      remove.firstElementChild.setAttribute("aria-hidden", "true");
      remove.firstElementChild.firstElementChild.setAttribute("d", "M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5");
      const lineTotal = (Math.round(Number(line.selling_price) * 100) * line.qty) / 100;
      return el("tr",
        el("td", String(index + 1)),
        el("td", name, stock),
        el("td", `${money(line.selling_price)} EGP`),
        el("td", qty),
        Object.assign(el("td", `${money(lineTotal)} EGP`), { className: "line-total" }),
        el("td", remove),
      );
    }));
    updateCheckout();
  }

  function changed() {
    ref = crypto.randomUUID();
    render();
  }

  async function scan(raw, entryOrder) {
    const code = raw.trim().replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 0x660);
    if (!code) return;
    if (!currentPharmacy()) throw new Error(text.selectPharmacy);
    const medicine = await api(`${base()}/pos/inventory/lookup?barcode=${encodeURIComponent(code)}`);
    if (medicine.expiration_date && medicine.expiration_date.slice(0, 10) < new Date().toLocaleDateString("en-CA")) {
      throw new Error(format(text.expired, { name: medicine.name }));
    }
    const existing = cart.get(medicine.barcode);
    const quantity = (existing?.qty || 0) + 1;
    if (quantity > medicine.quantity) {
      throw new Error(format(text.stockLimit, { name: medicine.name, count: medicine.quantity }));
    }
    cart.set(medicine.barcode, { ...medicine, qty: quantity, entryOrder: existing?.entryOrder ?? entryOrder });
    changed();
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
    const entryOrder = ++nextItemOrder;
    scanQueue = scanQueue.then(() => scan(code, entryOrder)).catch((error) => status(error.message, true));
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
    cart.clear();
    changed();
    status(text.cartCleared);
    $("code").focus();
  };

  function createReceipt(sale, items) {
    const header = el("header",
      el("div", el("p", text.saleReceipt), el("h2", "Pharmora")),
      el("strong", format(text.receiptNumber, { id: sale.id })),
    );
    header.className = "receipt-header";
    const meta = el("div",
      el("span", `${text.saleDate}: ${new Date(sale.created_at || Date.now()).toLocaleString(isArabic ? "ar-EG" : "en-EG")}`),
      el("span", `${text.payment}: ${sale.payment_method === "card" ? text.card : text.cash}`),
    );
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
    items.forEach((item, index) => body.append(el("tr",
      el("td", String(index + 1)),
      el("td", item.name),
      el("td", String(item.quantity)),
      el("td", `${money(Number(item.unit_price) * item.quantity)} EGP`),
    )));
    table.append(body);
    const totals = el("div",
      el("span", `${text.subtotal}: ${money(sale.subtotal)} EGP`),
      el("span", `${text.discount}: ${money(sale.discount)} EGP`),
      Object.assign(el("strong", `${text.totalDue}: ${money(sale.total)} EGP`), { className: "receipt-total" }),
      el("span", `${text.paid}: ${money(sale.paid)} EGP`),
      el("span", `${text.change}: ${money(Number(sale.paid) - Number(sale.total))} EGP`),
    );
    totals.className = "receipt-totals";
    const print = button(text.print, () => window.print(), "button button-outline");
    const actions = el("div", print);
    actions.className = "receipt-actions";
    $("receipt").replaceChildren(header, meta, table, totals, actions);
    $("receipt").hidden = false;
  }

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
        payment_method: $("method").value,
        discount_percent: discountPercent(),
        paid: $("method").value === "card" ? total() : Number($("paid").value),
        prescription_checked: $("rxok").checked,
        items: orderedCartLines().map((line) => ({ barcode: line.barcode, quantity: line.qty })),
      });
      createReceipt(sale, items);
      cart.clear();
      $("paid").value = "";
      $("discount").value = "0";
      $("rxok").checked = false;
      changed();
      status(lowStock.length ? format(text.lowStock, { items: lowStock.join(", ") }) : text.saleComplete);
    } catch (error) {
      status(error.message, true);
    } finally {
      busy = false;
      updateCheckout();
      $("code").focus();
    }
  };

  async function loadHistory() {
    if (!canViewSales) return;
    const data = await api(`${base()}/sales`);
    const overview = el("div",
      el("span", `${text.totalToday}:`),
      el("strong", `${money(data.total)} EGP`),
    );
    overview.className = "sales-overview";
    if (!data.sales.length) {
      const empty = el("p", text.noSales);
      empty.className = "sales-empty";
      $("sales").replaceChildren(overview, empty);
      return;
    }
    const table = el("table");
    table.className = "sales-table";
    table.append(el("thead", el("tr",
      el("th", text.sale),
      el("th", text.date),
      el("th", text.payment),
      el("th", text.totalDue),
      el("th", text.action),
    )));
    const body = el("tbody");
    data.sales.forEach((sale) => {
      const row = el("tr",
        el("td", `#${sale.id}`),
        el("td", new Date(sale.created_at).toLocaleString(isArabic ? "ar-EG" : "en-EG")),
        el("td", sale.payment_method === "card" ? text.card : text.cash),
        el("td", `${money(sale.total)} EGP`),
      );
      const actionCell = el("td");
      actionCell.className = "sales-actions";
      actionCell.append(button(text.viewInvoice, () => {
        void viewInvoice(sale.id);
      }, "invoice-view-button"));
      if (sale.refunded_at) {
        const label = el("span", text.refunded);
        label.className = "refunded-label";
        actionCell.append(label);
      } else if (canRefundSales) {
        const refundButton = button(text.refund, () => {
          if (!window.confirm(format(text.refundPrompt, { id: sale.id }))) return;
          void refundSale(sale.id);
        }, "refund-button");
        actionCell.append(refundButton);
      }
      row.append(actionCell);
      body.append(row);
    });
    table.append(body);
    $("sales").replaceChildren(overview, table);
  }

  async function viewInvoice(saleId) {
    try {
      const { sale, items } = await api(`${base()}/sales/${saleId}`);
      createReceipt(sale, items);
      $("receipt").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (error) {
      status(error.message, true);
    }
  }

  async function refundSale(saleId) {
    if (!canRefundSales) return;
    try {
      await api(`${base()}/sales/${saleId}/refund`, "POST");
      await loadHistory();
      status(text.refundDone);
    } catch (error) {
      status(error.message, true);
    }
  }

  $("history").onclick = async () => {
    if (!canViewSales) return;
    const expanded = $("history").getAttribute("aria-expanded") !== "true";
    $("history").setAttribute("aria-expanded", String(expanded));
    $("sales").hidden = !expanded;
    $("history").querySelector("span").textContent = expanded ? text.hideSales : text.loadSales;
    if (!expanded) return;
    try {
      await loadHistory();
    } catch (error) {
      status(error.message, true);
    }
  };

  $("pharmacy").onchange = () => {
    cart.clear();
    $("receipt").replaceChildren();
    $("receipt").hidden = true;
    $("sales").replaceChildren();
    $("sales").hidden = true;
    $("history").setAttribute("aria-expanded", "false");
    $("history").querySelector("span").textContent = text.loadSales;
    status("");
    changed();
    $("code").focus();
  };

  (async () => {
    try {
      const { user, pharmacies } = await api("/me");
      if (user?.role === "staff") {
        try {
          const { permissions } = await api("/me/permissions");
          canViewSales = permissions.includes("sales.view");
          canRefundSales = permissions.includes("sales.refund");
        } catch (error) {
          status(error.message, true);
        }
      } else {
        canViewSales = true;
        canRefundSales = true;
      }
      $("history").hidden = !canViewSales;
      $("history").disabled = !canViewSales;
      $("pharmacy").replaceChildren();
      if (!pharmacies.length) {
        $("pharmacy").add(new Option(text.noPharmacies, ""));
        $("pharmacy").disabled = true;
        status(text.noPharmacies, true);
        return;
      }
      $("pharmacy").append(...pharmacies.map((pharmacy) => new Option(pharmacy.name, pharmacy.id)));
      $("pharmacy").disabled = pharmacies.length < 2;
      updateCheckout();
      $("code").focus();
    } catch (error) {
      status(error.message, true);
    }
  })();
})();
