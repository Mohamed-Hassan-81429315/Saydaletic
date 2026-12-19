import { BrowserMultiFormatReader, BrowserQRCodeReader } from "@zxing/browser";
import QRCode from "qrcode";

window.HabbatyQr = {
  BrowserMultiFormatReader,
  BrowserQRCodeReader,
  renderBadge(canvas, credential) {
    return QRCode.toCanvas(canvas, credential, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 220
    });
  }
};
