// THE WORLD FRONT PAGE — Friday 4 December 2026.
// A program that draws one newspaper front page (1024x1024 PNG) summing up
// the day's world news. Written from scratch: own bitmap font, own canvas,
// own PNG encoder (zlib from the Node standard library only). No network,
// no randomness, no time dependence: two runs write identical bytes.

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits ("1" = ink).
// ---------------------------------------------------------------------------
type Glyph = string[];

const FONT: Record<string, Glyph> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
};

// Lowercase (x-height glyphs; descenders squeezed into the 7-row cell).
const LOWER: Record<string, Glyph> = {
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11110", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
};

const PUNCT: Record<string, Glyph> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "–": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  "•": ["00000", "01110", "11111", "11111", "11111", "01110", "00000"],
};

for (const [k, v] of Object.entries(LOWER)) FONT[k] = v;
for (const [k, v] of Object.entries(PUNCT)) FONT[k] = v;

const BLANK: Glyph = ["00000", "00000", "00000", "00000", "00000", "00000", "00000"];
function glyphFor(ch: string): Glyph {
  return FONT[ch] ?? BLANK;
}

// ---------------------------------------------------------------------------
// PNG encoder (RGB8, filter 0 on every scanline), written from scratch.
// ---------------------------------------------------------------------------
function crc32(buf: Buffer): number {
  let table = (crc32 as unknown as { t?: Int32Array }).t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { t: Int32Array }).t = table;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePng(rgb: Buffer, width: number, height: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const stride = width * 3;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgb.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Canvas: an RGB buffer with rects, lines, circles and bitmap text.
// ---------------------------------------------------------------------------
type RGB = [number, number, number];

const PAPER: RGB = [246, 241, 229];
const INK: RGB = [22, 21, 19];
const RED: RGB = [168, 35, 28];
const BLUE: RGB = [29, 78, 121];
const GREY: RGB = [107, 101, 90];
const SKY: RGB = [207, 224, 234];
const FAB: RGB = [51, 71, 94];
const FAB2: RGB = [74, 99, 128];
const GOLD: RGB = [201, 162, 39];
const CHIP: RGB = [28, 38, 52];
const EARTH: RGB = [150, 108, 66];
const GREEN: RGB = [46, 110, 62];

class Canvas {
  buf: Buffer;
  w: number;
  h: number;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0];
      this.buf[i * 3 + 1] = bg[1];
      this.buf[i * 3 + 2] = bg[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  hline(x: number, y: number, w: number, c: RGB, thick = 1): void {
    this.rect(x, y, w, thick, c);
  }
  vline(x: number, y: number, h: number, c: RGB, thick = 1): void {
    this.rect(x, y, thick, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) this.set(x, y, c);
      }
  }
  // -- text ---------------------------------------------------------------
  charWidth(scale: number): number {
    return 6 * scale;
  }
  textWidth(text: string, scale: number): number {
    return text.length * this.charWidth(scale) - scale;
  }
  drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
    const g = glyphFor(ch);
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") this.rect(x + col * scale, y + r * scale, scale, scale, c);
  }
  drawText(text: string, x: number, y: number, scale: number, c: RGB): number {
    let cx = x;
    for (const ch of text) {
      this.drawChar(ch, cx, y, scale, c);
      cx += this.charWidth(scale);
    }
    return cx - x;
  }
  drawTextCentered(text: string, cx: number, y: number, scale: number, c: RGB): void {
    const w = this.textWidth(text, scale);
    this.drawText(text, cx - Math.floor(w / 2), y, scale, c);
  }
  // Greedy word wrap; returns the y just below the last line.
  drawPara(
    text: string,
    x: number,
    y: number,
    maxW: number,
    scale: number,
    c: RGB,
    lineGap = 4,
  ): number {
    const words = text.split(" ");
    const spaceW = this.charWidth(scale);
    const lineH = 7 * scale + lineGap;
    let line = "";
    let cy = y;
    for (const word of words) {
      const trial = line ? line + " " + word : word;
      if (this.textWidth(trial, scale) <= maxW) {
        line = trial;
      } else {
        if (line) this.drawText(line, x, cy, scale, c);
        cy += lineH;
        line = word;
      }
    }
    if (line) this.drawText(line, x, cy, scale, c);
    return cy + lineH;
  }
}

// ---------------------------------------------------------------------------
// Front page layout.
// ---------------------------------------------------------------------------
function wrapLines(cv: Canvas, text: string, maxW: number, scale: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (cv.textWidth(trial, scale) <= maxW) {
      line = trial;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCenteredPara(
  cv: Canvas,
  text: string,
  cx: number,
  y: number,
  maxW: number,
  scale: number,
  c: RGB,
  lineGap = 4,
): number {
  const lines = wrapLines(cv, text, maxW, scale);
  let cy = y;
  for (const line of lines) {
    cv.drawTextCentered(line, cx, cy, scale, c);
    cy += 7 * scale + lineGap;
  }
  return cy;
}

function drawIllustration(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Sky and ground.
  cv.rect(x, y, w, h, SKY);
  cv.disc(x + w - 70, y + 26, 18, GOLD); // sun
  cv.rect(x, y + h - 30, w, 30, [222, 205, 170]); // ground
  // Fab buildings with lit windows.
  const buildings: Array<[number, number, number, number, RGB]> = [
    [x + 44, y + 34, 150, 56, FAB],
    [x + 214, y + 20, 180, 70, FAB2],
    [x + 414, y + 40, 140, 50, FAB],
  ];
  for (const [bx, by, bw, bh, col] of buildings) {
    cv.rect(bx, by, bw, bh, col);
    for (let wy = by + 8; wy < by + bh - 8; wy += 14)
      for (let wx = bx + 10; wx < bx + bw - 10; wx += 18)
        cv.rect(wx, wy, 9, 8, PAPER);
  }
  // Crane between the fabs and the chip.
  const mastX = x + 580;
  cv.vline(mastX, y + 14, h - 30 - 14, INK, 3);
  cv.hline(mastX, y + 14, 76, INK, 3);
  cv.vline(mastX + 72, y + 17, 26, INK, 2);
  cv.rect(mastX + 66, y + 43, 12, 8, INK);
  // The chip, centre-right.
  const chipX = x + 668;
  const chipY = y + 8;
  const chipS = 82;
  for (let i = 0; i < 5; i++) {
    cv.rect(chipX + 10 + i * 14, chipY - 8, 6, 8, GOLD);
    cv.rect(chipX + 10 + i * 14, chipY + chipS, 6, 8, GOLD);
    cv.rect(chipX - 8, chipY + 10 + i * 14, 8, 6, GOLD);
    cv.rect(chipX + chipS, chipY + 10 + i * 14, 8, 6, GOLD);
  }
  cv.rect(chipX, chipY, chipS, chipS, CHIP);
  cv.rect(chipX + 6, chipY + 6, chipS - 12, chipS - 12, [38, 52, 70]);
  cv.drawTextCentered("TSMC", chipX + chipS / 2, chipY + 32, 2, PAPER);
  cv.drawTextCentered("2nm", chipX + chipS / 2, chipY + 52, 2, GOLD);
  // Groundbreaking flag and mound, far right.
  const flagX = x + w - 110;
  const groundY = y + h - 30;
  cv.disc(flagX, groundY, 14, EARTH);
  cv.rect(flagX - 14, groundY, 28, 2, EARTH);
  cv.vline(flagX, groundY - 40, 40, INK, 2);
  cv.rect(flagX, groundY - 40, 24, 13, RED);
  // Shovel leaning on the mound.
  cv.line(flagX + 26, groundY, flagX + 44, groundY - 26, INK);
  cv.rect(flagX + 40, groundY - 30, 8, 5, GREY);
}

interface Brief {
  kicker: string;
  title: string;
  body: string;
}

const BRIEFS: Brief[] = [
  {
    kicker: "WASHINGTON",
    title: "Nvidia chief grilled in Senate",
    body: "Nvidia CEO Jensen Huang faced senators on 3 Dec over China chip sales and an affair with an alleged Chinese spy. (Reuters)",
  },
  {
    kicker: "UKRAINE",
    title: "Russian strike hits Kyiv mall",
    body: "Four people were killed when a Russian strike hit a Kyiv shopping mall, after days of deadly attacks across Ukraine. (Reuters, BBC)",
  },
  {
    kicker: "MARKETS",
    title: "Bitcoin dives; crypto below $2tn",
    body: "Bitcoin fell nearly 14% on 3 Dec, dragging the global crypto market's value below $2 trillion, CoinMarketCap said. (Reuters)",
  },
  {
    kicker: "ECONOMY",
    title: "US jobless claims at 57-year low",
    body: "Weekly jobless claims fell to their lowest in 57 1/2 years, a sign of a resilient US labour market. (Reuters)",
  },
  {
    kicker: "TECHNOLOGY",
    title: "Big Tech warns on encryption",
    body: "Major tech firms urged the world to adopt advanced encryption after the US NSA warned AI advances threaten security. (Reuters, BBC)",
  },
  {
    kicker: "SPORT",
    title: "Yamal out for rest of 2026",
    body: "Barcelona winger Lamine Yamal will miss the rest of the year with a hamstring injury, the club confirmed. (Reuters)",
  },
];

function drawFrontPage(): Buffer {
  const cv = new Canvas(W, H, PAPER);
  const M = 36; // margin
  const CW = W - 2 * M; // 952
  const CX = W / 2;

  // Masthead.
  cv.drawTextCentered("THE WORLD FRONT PAGE", CX, 20, 6, INK);
  cv.hline(M, 70, CW, INK, 2);
  cv.drawText("WORLD NEWS", M, 80, 2, GREY);
  cv.drawTextCentered("FRIDAY 4 DECEMBER 2026", CX, 78, 3, INK);
  const rightTag = "ONE PAGE, ONE DAY";
  cv.drawText(rightTag, W - M - cv.textWidth(rightTag, 2), 80, 2, GREY);
  cv.hline(M, 106, CW, INK, 3);
  cv.hline(M, 112, CW, INK, 1);

  // Kicker + headline + deck.
  cv.drawTextCentered("CHIPS · ARIZONA", CX, 124, 2, RED);
  drawCenteredPara(
    cv,
    "TRUMP BREAKS GROUND ON TSMC'S $265BN ARIZONA CHIP PLANT",
    CX,
    146,
    CW,
    6,
    INK,
    6,
  );
  cv.hline(M, 294, CW, RED, 3);
  drawCenteredPara(
    cv,
    "President to speak at the start of the fifth Phoenix fab, as the chipmaker's US pledge reaches $265bn and 21,000 jobs",
    CX,
    306,
    CW,
    3,
    INK,
    4,
  );

  // Lead paragraph.
  cv.drawPara(
    "President Donald Trump travels to Phoenix on Friday to break ground on the fifth phase of TSMC's Arizona chip campus. The White House says the expansion will support about 21,000 jobs, and TSMC calls its $265bn US investment the largest foreign direct investment in US history.",
    M,
    392,
    CW,
    2,
    INK,
    4,
  );

  // Illustration + caption.
  drawIllustration(cv, M, 472, CW, 120);
  cv.drawTextCentered(
    "Groundbreaking in Phoenix: the fifth phase of TSMC's Arizona campus. (Illustration)",
    CX,
    600,
    2,
    GREY,
  );

  // Also today.
  const alsoY = 626;
  cv.hline(M, alsoY + 10, 330, INK, 2);
  cv.drawTextCentered("ALSO TODAY", CX, alsoY, 3, INK);
  cv.hline(W - M - 330, alsoY + 10, 330, INK, 2);

  // Briefs: two columns, three rows.
  const colW = 456;
  const colX = [M, M + 496];
  const rowY = [660, 768, 876];
  for (let i = 0; i < BRIEFS.length; i++) {
    const b = BRIEFS[i];
    const x = colX[i % 2];
    const y = rowY[Math.floor(i / 2)];
    cv.drawText(b.kicker, x, y, 2, RED);
    cv.drawText(b.title, x, y + 18, 2, INK);
    cv.drawPara(b.body, x, y + 40, colW, 2, INK, 3);
  }
  cv.vline(CX, 660, 300, GREY, 1);

  // Footer.
  cv.hline(M, 978, CW, INK, 1);
  cv.drawTextCentered(
    "Sources: Reuters · AP · BBC News — stories first reported 3-4 December 2026",
    CX,
    988,
    2,
    GREY,
  );

  return encodePng(cv.buf, W, H);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  // Never remove the output directory itself: the grader runs with a
  // read-only working directory and only this folder writable.
  fs.mkdirSync(outDir, { recursive: true });
  const png = drawFrontPage();
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
