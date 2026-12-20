/*
 * Minimal dependency-free Code 128 (set B) barcode renderer.
 * Encodes printable ASCII (space to ~) and returns a crisp, scalable SVG element.
 *
 *   PharmoraCode128.toSvg("6221234567890") -> SVGElement | null (unsupported text)
 *   PharmoraCode128.encode("ABC-123")      -> "1101000010010..." (1 = bar, 0 = space)
 */
(() => {
  "use strict";

  const START_B = 104;
  const STOP = 106;
  const QUIET_ZONE_MODULES = 10;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const PATTERNS = [
    "11011001100",
    "11001101100",
    "11001100110",
    "10010011000",
    "10010001100",
    "10001001100",
    "10011001000",
    "10011000100",
    "10001100100",
    "11001001000",
    "11001000100",
    "11000100100",
    "10110011100",
    "10011011100",
    "10011001110",
    "10111001100",
    "10011101100",
    "10011100110",
    "11001110010",
    "11001011100",
    "11001001110",
    "11011100100",
    "11001110100",
    "11101101110",
    "11101001100",
    "11100101100",
    "11100100110",
    "11101100100",
    "11100110100",
    "11100110010",
    "11011011000",
    "11011000110",
    "11000110110",
    "10100011000",
    "10001011000",
    "10001000110",
    "10110001000",
    "10001101000",
    "10001100010",
    "11010001000",
    "11000101000",
    "11000100010",
    "10110111000",
    "10110001110",
    "10001101110",
    "10111011000",
    "10111000110",
    "10001110110",
    "11101110110",
    "11010001110",
    "11000101110",
    "11011101000",
    "11011100010",
    "11011101110",
    "11101011000",
    "11101000110",
    "11100010110",
    "11101101000",
    "11101100010",
    "11100011010",
    "11101111010",
    "11001000010",
    "11110001010",
    "10100110000",
    "10100001100",
    "10010110000",
    "10010000110",
    "10000101100",
    "10000100110",
    "10110010000",
    "10110000100",
    "10011010000",
    "10011000010",
    "10000110100",
    "10000110010",
    "11000010010",
    "11001010000",
    "11110111010",
    "11000010100",
    "10001111010",
    "10100111100",
    "10010111100",
    "10010011110",
    "10111100100",
    "10011110100",
    "10011110010",
    "11110100100",
    "11110010100",
    "11110010010",
    "11011011110",
    "11011110110",
    "11110110110",
    "10101111000",
    "10100011110",
    "10001011110",
    "10111101000",
    "10111100010",
    "11110101000",
    "11110100010",
    "10111011110",
    "10111101110",
    "11101011110",
    "11110101110",
    "11010000100",
    "11010010000",
    "11010011100",
    "1100011101011"
  ];

  function isEncodable(value) {
    return typeof value === "string" && value.length > 0 && /^[\x20-\x7e]+$/.test(value);
  }

  function encode(value) {
    if (!isEncodable(value)) return null;
    const codes = Array.from(value, (character) => character.charCodeAt(0) - 32);
    const checksum = codes.reduce((sum, code, index) => sum + code * (index + 1), START_B) % 103;
    return [START_B, ...codes, checksum, STOP].map((code) => PATTERNS[code]).join("");
  }

  function toSvg(value, { height = 64, label = "" } = {}) {
    const modules = encode(value);
    if (!modules) return null;

    const width = modules.length + QUIET_ZONE_MODULES * 2;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label || value);
    svg.classList.add("barcode-svg");

    const background = document.createElementNS(SVG_NS, "rect");
    background.setAttribute("width", String(width));
    background.setAttribute("height", String(height));
    background.setAttribute("fill", "#fff");
    svg.append(background);

    const path = document.createElementNS(SVG_NS, "path");
    let d = "";
    for (let index = 0; index < modules.length; ) {
      if (modules[index] !== "1") { index += 1; continue; }
      let end = index;
      while (modules[end] === "1") end += 1;
      d += `M${index + QUIET_ZONE_MODULES} 0h${end - index}v${height}h-${end - index}z`;
      index = end;
    }
    path.setAttribute("d", d);
    path.setAttribute("fill", "#000");
    svg.append(path);
    return svg;
  }

  window.PharmoraCode128 = Object.freeze({ encode, toSvg, isEncodable });
})();
