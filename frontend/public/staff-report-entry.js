import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

async function downloadStaffReportPdf(html, filename) {
  const frame = document.createElement("iframe");
  frame.title = "Staff report PDF renderer";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  Object.assign(frame.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: "860px",
    height: "1px",
    border: "0",
    pointerEvents: "none"
  });

  try {
    const loaded = new Promise((resolve, reject) => {
      frame.addEventListener("load", resolve, { once: true });
      frame.addEventListener("error", reject, { once: true });
    });
    frame.srcdoc = html;
    document.body.append(frame);
    await loaded;

    const reportDocument = frame.contentDocument;
    if (!reportDocument?.body) throw new Error("The staff report could not be rendered.");
    await reportDocument.fonts?.ready;
    const height = Math.max(
      reportDocument.body.scrollHeight,
      reportDocument.documentElement.scrollHeight
    );
    if (!height) throw new Error("The staff report has no printable content.");
    frame.style.height = `${height}px`;

    const canvas = await html2canvas(reportDocument.body, {
      backgroundColor: "#edf3f8",
      height,
      logging: false,
      scale: 2,
      useCORS: false,
      windowHeight: height,
      windowWidth: 860
    });
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 28;
    const scale = Math.min(
      (pageWidth - margin * 2) / canvas.width,
      (pageHeight - margin * 2) / canvas.height
    );
    const imageWidth = canvas.width * scale;
    const imageHeight = canvas.height * scale;
    const imageX = (pageWidth - imageWidth) / 2;
    const imageY = (pageHeight - imageHeight) / 2;
    pdf.addImage(
      canvas.toDataURL("image/jpeg", 0.94),
      "JPEG",
      imageX,
      imageY,
      imageWidth,
      imageHeight,
      undefined,
      "FAST"
    );
    await pdf.save(filename, { returnPromise: true });
  } finally {
    frame.remove();
  }
}

async function renderExportCanvas(element) {
  if (!(element instanceof HTMLElement)) throw new Error("The barcode label is unavailable.");
  await document.fonts?.ready;
  const canvas = await html2canvas(element, {
    backgroundColor: "#fff",
    logging: false,
    scale: 3,
    useCORS: false
  });
  if (!canvas.width || !canvas.height) throw new Error("The barcode label has no printable content.");
  return canvas;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadBarcodePng(element, filename) {
  const canvas = await renderExportCanvas(element);
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image);
      else reject(new Error("The barcode image could not be encoded."));
    }, "image/png");
  });
  downloadBlob(blob, filename);
}

async function downloadBarcodePdf(element, filename, medicineName) {
  const canvas = await renderExportCanvas(element);
  const pageWidth = 80;
  const margin = 3;
  const imageWidth = pageWidth - margin * 2;
  const imageHeight = canvas.height / canvas.width * imageWidth;
  const pageHeight = imageHeight + margin * 2;
  const pdf = new jsPDF({
    // Preserve the roll's 80 mm width; portrait swaps the custom dimensions in jsPDF.
    orientation: "landscape",
    unit: "mm",
    format: [pageWidth, pageHeight],
    compress: true
  });
  pdf.setProperties({ title: medicineName, subject: "Pharmacy barcode label" });
  pdf.addImage(canvas.toDataURL("image/png"), "PNG", margin, margin, imageWidth, imageHeight, undefined, "FAST");
  await pdf.save(filename, { returnPromise: true });
}

window.pharmoraStaffReportPdf = Object.freeze({
  download: downloadStaffReportPdf,
  downloadBarcodePng,
  downloadBarcodePdf
});
