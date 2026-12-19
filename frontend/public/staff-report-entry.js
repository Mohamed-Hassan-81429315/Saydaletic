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

window.pharmoraStaffReportPdf = Object.freeze({
  download: downloadStaffReportPdf
});
