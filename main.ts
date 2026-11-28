// news-image-20261127 v1 — "The World in One Page" for Friday 27 November 2026.
// Draws a 1024x1024 newspaper front page with Node 22 stdlib only (no network,
// no fonts on disk): a hand-built 5x7 bitmap font, a pixel canvas, and a PNG
// encoder written from scratch. Deterministic: no clock, no randomness.
// Writes entry.png to $MAKEFUN_OUTPUT_DIR (or ./out).
import { writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- font (5x7)
// Each glyph: 7 rows, 5 bits each (16 = leftmost pixel). Classic 5x7 shapes.
const FONT: Record<string, number[]> = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "!": [4, 4, 4, 4, 4, 0, 4],
  '"': [10, 10, 10, 0, 0, 0, 0],
  "#": [10, 10, 31, 10, 31, 10, 10],
  "$": [4, 15, 20, 14, 5, 30, 4],
  "%": [25, 26, 2, 4, 8, 11, 19],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "*": [0, 4, 21, 14, 21, 4, 0],
  "+": [0, 4, 4, 31, 4, 4, 0],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "-": [0, 0, 0, 14, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "/": [1, 2, 2, 4, 8, 8, 16],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "<": [2, 4, 8, 16, 8, 4, 2],
  "=": [0, 0, 31, 0, 31, 0, 0],
  ">": [8, 4, 2, 1, 2, 4, 8],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "@": [14, 17, 23, 21, 22, 16, 14],
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "[": [14, 8, 8, 8, 8, 8, 14],
  "\\": [16, 8, 8, 4, 2, 2, 1],
  "]": [14, 2, 2, 2, 2, 2, 14],
  "^": [4, 10, 17, 0, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 31],
  "`": [4, 4, 2, 0, 0, 0, 0],
  a: [0, 0, 14, 1, 15, 17, 15],
  b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 14, 16, 16, 17, 14],
  d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14],
  f: [6, 9, 8, 30, 8, 8, 8],
  g: [0, 15, 17, 17, 15, 1, 14],
  h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14],
  j: [2, 0, 6, 2, 2, 18, 12],
  k: [16, 16, 18, 20, 24, 20, 18],
  l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21],
  n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14],
  p: [0, 0, 30, 17, 17, 30, 16],
  q: [0, 0, 15, 17, 17, 15, 1],
  r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30],
  t: [8, 8, 30, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13],
  v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 21, 21, 21, 10],
  x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 15, 1, 14],
  z: [0, 0, 31, 2, 4, 8, 31],
  "{": [2, 4, 4, 28, 4, 4, 2],
  "|": [4, 4, 4, 4, 4, 4, 4],
  "}": [8, 4, 4, 7, 4, 4, 8],
  "~": [0, 0, 9, 22, 0, 0, 0],
  "€": [7, 8, 30, 8, 30, 8, 7],
  "•": [0, 0, 4, 14, 14, 4, 0],
  "—": [0, 0, 0, 31, 0, 0, 0],
  "°": [4, 10, 4, 0, 0, 0, 0],
  "×": [0, 17, 10, 4, 10, 17, 0],
  "’": [4, 4, 8, 0, 0, 0, 0],
};
const GLYPH_W = 5, GLYPH_H = 7, GLYPH_ADV = 6;

// ---------------------------------------------------------------- canvas
const W = 1024, H = 1024;
const CREAM: [number, number, number] = [246, 239, 219];
const PAPER: [number, number, number] = [251, 246, 232];
const INK: [number, number, number] = [25, 25, 25];
const RED: [number, number, number] = [176, 30, 30];
const NAVY: [number, number, number] = [30, 58, 92];
const GREEN: [number, number, number] = [30, 107, 58];
const GREY: [number, number, number] = [107, 101, 88];
const LINE: [number, number, number] = [60, 55, 45];
const SKY: [number, number, number] = [223, 233, 239];
const SEA: [number, number, number] = [158, 196, 214];
const GOLD: [number, number, number] = [212, 175, 55];

type RGB = [number, number, number];
class Canvas {
  buf = new Uint8Array(W * H * 4);
  constructor() { this.fill(CREAM); }
  fill(c: RGB) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 4] = c[0]; this.buf[i * 4 + 1] = c[1];
      this.buf[i * 4 + 2] = c[2]; this.buf[i * 4 + 3] = 255;
    }
  }
  px(x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 4;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2]; this.buf[i + 3] = 255;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c);
  }
  hline(x: number, y: number, w: number, c: RGB, t = 1) { this.rect(x, y, w, t, c); }
  vline(x: number, y: number, h: number, c: RGB, t = 1) { this.rect(x, y, t, h, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1) {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (;;) {
      this.rect(x - ((t - 1) >> 1), y - ((t - 1) >> 1), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB, fill = true) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (fill ? d <= r * r : d <= r * r && d >= (r - 1) * (r - 1)) this.px(cx + x, cy + y, c);
    }
  }
  polygon(pts: [number, number][], c: RGB) {
    let minY = 1e9, maxY = -1e9;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(Math.round(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = xs[k]; x <= xs[k + 1]; x++) this.px(x, y, c);
      }
    }
  }
  // --- text ---
  textWidth(s: string, sc: number): number {
    let w = 0;
    for (const ch of s) w += (FONT[ch] ? GLYPH_ADV : GLYPH_ADV) * sc;
    return w - sc;
  }
  text(x: number, y: number, s: string, sc: number, c: RGB, bold = false): number {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch];
      if (g) {
        for (let r = 0; r < GLYPH_H; r++) {
          for (let col = 0; col < GLYPH_W; col++) {
            if (g[r] & (16 >> col)) {
              this.rect(cx + col * sc, y + r * sc, sc, sc, c);
              if (bold) this.rect(cx + col * sc + 1, y + r * sc, sc, sc, c);
            }
          }
        }
      }
      cx += GLYPH_ADV * sc;
    }
    return cx - x - sc;
  }
  textCenter(cx: number, y: number, s: string, sc: number, c: RGB, bold = false) {
    this.text(cx - Math.round(this.textWidth(s, sc) / 2), y, s, sc, c, bold);
  }
  // word-wrap into lines of at most maxW px at scale sc
  wrap(s: string, maxW: number, sc: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const t = cur ? cur + " " + w : w;
      if (this.textWidth(t, sc) <= maxW || !cur) cur = t;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    Buffer.from(cv.buf.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- illustrations
// Hero 1: rising market chart on a pale panel.
function drawChart(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, [232, 240, 234]);
  const grid: RGB = [200, 208, 210];
  for (let i = 1; i < 4; i++) cv.hline(x + 8, y + Math.round((h * i) / 4), w - 16, grid);
  const pts: [number, number][] = [
    [0.04, 0.72], [0.16, 0.66], [0.28, 0.70], [0.40, 0.58],
    [0.52, 0.60], [0.64, 0.44], [0.76, 0.46], [0.88, 0.26], [0.97, 0.18],
  ];
  for (let i = 0; i + 1 < pts.length; i++) {
    cv.line(
      x + Math.round(pts[i][0] * w), y + Math.round(pts[i][1] * h),
      x + Math.round(pts[i + 1][0] * w), y + Math.round(pts[i + 1][1] * h),
      GREEN, 3,
    );
  }
  for (const [fx, fy] of pts) {
    cv.circle(x + Math.round(fx * w), y + Math.round(fy * h), 4, GREEN);
    cv.circle(x + Math.round(fx * w), y + Math.round(fy * h), 2, PAPER);
  }
  cv.line(x + 8, y + h - 10, x + w - 8, y + h - 10, LINE, 1);
  cv.line(x + 8, y + 8, x + 8, y + h - 10, LINE, 1);
}
// Hero 2: oil tanker on the sea at the Strait of Hormuz.
function drawTanker(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, SKY);
  cv.circle(x + Math.round(w * 0.82), y + Math.round(h * 0.22), 14, [232, 190, 90]);
  cv.rect(x, y + Math.round(h * 0.62), w, h - Math.round(h * 0.62), SEA);
  // waves
  for (let i = 0; i < 3; i++) {
    const wy = y + Math.round(h * (0.68 + i * 0.11));
    for (let wx = x + 6; wx < x + w - 20; wx += 26) {
      cv.line(wx, wy, wx + 12, wy, [255, 255, 255], 2);
    }
  }
  // hull
  const hy = y + Math.round(h * 0.52);
  cv.polygon([[x + 18, hy], [x + w - 18, hy], [x + w - 34, hy + 26], [x + 34, hy + 26]], [35, 35, 35]);
  // deck + superstructure + funnel
  cv.rect(x + Math.round(w * 0.58), hy - 22, 34, 22, [235, 235, 235]);
  cv.rect(x + Math.round(w * 0.58) + 6, hy - 30, 22, 8, [35, 35, 35]);
  cv.rect(x + Math.round(w * 0.30), hy - 14, 10, 14, RED);
  cv.rect(x + Math.round(w * 0.30), hy - 14, 10, 4, [25, 25, 25]);
  // containers
  cv.rect(x + 44, hy - 12, 26, 12, NAVY);
  cv.rect(x + 74, hy - 12, 26, 12, GREEN);
  cv.rect(x + 104, hy - 12, 26, 12, [176, 120, 40]);
}
// Hero 3: EU flag — navy field, circle of twelve gold stars.
function drawEU(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, NAVY);
  const cx = x + Math.round(w / 2), cy = y + Math.round(h / 2) - 4;
  const r = Math.round(Math.min(w, h) * 0.30);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const sx = cx + Math.round(Math.cos(a) * r), sy = cy + Math.round(Math.sin(a) * r);
    // five-point star, drawn small as a filled diamond + arms
    cv.polygon([[sx, sy - 6], [sx + 2, sy - 2], [sx + 6, sy], [sx + 2, sy + 2], [sx, sy + 6], [sx - 2, sy + 2], [sx - 6, sy], [sx - 2, sy - 2]], GOLD);
  }
  cv.rect(x, y + h - 16, w, 16, [20, 38, 62]);
}
// Small-story icons, drawn in a 44x44 box at (x, y).
function drawIcon(cv: Canvas, kind: string, x: number, y: number) {
  cv.rect(x, y, 44, 44, PAPER);
  // thin border
  cv.rect(x, y, 44, 1, LINE); cv.rect(x, y + 43, 44, 1, LINE);
  cv.rect(x, y, 1, 44, LINE); cv.rect(x + 43, y, 1, 44, LINE);
  const cx = x + 22, cy = y + 22;
  if (kind === "cross") {
    cv.rect(cx - 4, cy - 12, 8, 24, RED);
    cv.rect(cx - 12, cy - 4, 24, 8, RED);
  } else if (kind === "ballot") {
    cv.rect(cx - 12, cy - 4, 24, 16, NAVY);
    cv.rect(cx - 12, cy - 10, 24, 6, [210, 200, 170]);
    cv.rect(cx - 3, cy - 18, 6, 10, PAPER);
    cv.line(cx - 3, cy - 18, cx + 3, cy - 8, INK, 2);
  } else if (kind === "burst") {
    cv.polygon([[cx, cy - 14], [cx + 4, cy - 4], [cx + 14, cy - 6], [cx + 6, cy + 2], [cx + 12, cy + 12], [cx + 2, cy + 8], [cx, cy + 16], [cx - 3, cy + 7], [cx - 13, cy + 10], [cx - 7, cy + 1], [cx - 14, cy - 7], [cx - 4, cy - 5]], [240, 160, 40]);
    cv.circle(cx, cy, 4, RED);
  } else if (kind === "flame") {
    cv.polygon([[cx, cy - 14], [cx + 8, cy - 2], [cx + 10, cy + 8], [cx + 4, cy + 14], [cx - 4, cy + 14], [cx - 10, cy + 8], [cx - 8, cy - 2]], [230, 90, 20]);
    cv.polygon([[cx, cy - 2], [cx + 4, cy + 4], [cx + 4, cy + 10], [cx - 4, cy + 10], [cx - 4, cy + 4]], [250, 200, 60]);
  } else if (kind === "flag") {
    cv.rect(cx - 13, cy - 10, 26, 20, [200, 30, 30]);
    cv.rect(cx - 13, cy - 3, 26, 6, [240, 200, 60]);
    cv.line(cx - 13, cy - 10, cx - 13, cy + 14, INK, 2);
  } else if (kind === "drone") {
    cv.rect(cx - 3, cy - 3, 6, 6, INK);
    cv.line(cx - 14, cy - 10, cx + 14, cy - 10, INK, 2);
    cv.line(cx - 14, cy + 10, cx + 14, cy + 10, INK, 2);
    cv.circle(cx - 14, cy - 10, 4, GREY); cv.circle(cx + 14, cy - 10, 4, GREY);
    cv.circle(cx - 14, cy + 10, 4, GREY); cv.circle(cx + 14, cy + 10, 4, GREY);
    cv.line(cx - 10, cy - 6, cx - 3, cy - 2, INK, 2);
    cv.line(cx + 10, cy - 6, cx + 3, cy - 2, INK, 2);
    cv.line(cx - 10, cy + 6, cx - 3, cy + 2, INK, 2);
    cv.line(cx + 10, cy + 6, cx + 3, cy + 2, INK, 2);
  }
}

// ---------------------------------------------------------------- world map
// Simplified continent outlines as [lon, lat] polygons (equirectangular).
const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-120, 72], [-95, 80], [-80, 73], [-75, 62], [-70, 45], [-80, 32], [-85, 26], [-97, 26], [-105, 20], [-110, 23], [-125, 40], [-125, 49], [-140, 60], [-165, 60]],
  [[-80, 10], [-75, 0], [-70, -10], [-60, -20], [-50, -30], [-40, -25], [-35, -8], [-45, 0], [-55, 5], [-70, 10]],
  [[-10, 36], [-9, 43], [-2, 48], [0, 51], [5, 53], [8, 57], [10, 59], [18, 56], [21, 55], [24, 58], [28, 60], [30, 62], [30, 70], [25, 71], [18, 69], [12, 65], [5, 60], [5, 58], [-5, 50], [-9, 43]],
  [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [30, 31], [35, 28], [43, 12], [51, 11], [48, 0], [40, -10], [35, -20], [30, -30], [20, -35], [15, -30], [12, -18], [8, -2], [9, 4], [0, 6], [-8, 5], [-13, 9]],
  [[30, 36], [35, 36], [40, 38], [48, 38], [55, 40], [60, 45], [65, 50], [70, 55], [75, 60], [80, 68], [90, 70], [100, 72], [110, 74], [130, 72], [140, 72], [160, 70], [170, 66], [162, 60], [158, 52], [142, 50], [140, 40], [130, 35], [127, 35], [122, 30], [115, 22], [108, 18], [105, 10], [100, 8], [95, 15], [90, 22], [85, 20], [80, 15], [75, 8], [72, 20], [65, 25], [58, 26], [52, 28], [48, 30], [44, 30], [40, 36]],
  [[113, -22], [114, -30], [115, -35], [120, -34], [130, -32], [137, -35], [140, -38], [145, -38], [150, -37], [153, -32], [150, -25], [146, -19], [142, -11], [136, -12], [132, -12], [126, -14], [122, -17], [118, -20]],
];
const LAND: RGB = [203, 196, 172];
function drawMap(cv: Canvas, mx: number, my: number, mw: number, mh: number, pins: { n: number; lon: number; lat: number }[]) {
  cv.rect(mx, my, mw, mh, [225, 235, 238]);
  const proj = (lon: number, lat: number): [number, number] => [
    mx + Math.round(((lon + 170) / 360) * mw),
    my + Math.round(((75 - lat) / 130) * mh),
  ];
  for (const cont of CONTINENTS) cv.polygon(cont.map(([lo, la]) => proj(lo, la)), LAND);
  for (const p of pins) {
    const [px, py] = proj(p.lon, p.lat);
    cv.circle(px, py, 8, RED);
    cv.circle(px, py, 8, RED, false);
    cv.text(px - 2, py - 3, String(p.n), 1, [255, 255, 255], true);
  }
}

// ---------------------------------------------------------------- story data
// All facts verified 28 Nov 2026 from Investopedia, Reuters (via Saxo/Kitco),
// AP, BBC, Xinhua, Adobe, UN and Bloomberg coverage of Friday 27 Nov 2026.
// Closes are closes: Nasdaq +2.3%, S&P +1.6%, Dow +1.1% (shortened session).
type Hero = { n: number; pill: string; pillBg: RGB; art: "chart" | "tanker" | "eu"; head: string; deck: string; lon: number; lat: number };
const HEROES: Hero[] = [
  { n: 1, pill: "MARKETS · CONFIRMED", pillBg: GREEN, art: "chart",
    head: "Stocks surge on AI rebound",
    deck: "Nasdaq +2.3% to 24,129; S&P +1.6%; Dow +1.1%. Best week since 2022 as AI stocks rebound.",
    lon: -74, lat: 40.7 },
  { n: 2, pill: "REPORTED", pillBg: RED, art: "tanker",
    head: "Strait shut as US disables 2nd ship",
    deck: "US disables a second ship at the Iran blockade; 17 tankers hit this month.",
    lon: 56.5, lat: 26.5 },
  { n: 3, pill: "CONFIRMED", pillBg: NAVY, art: "eu",
    head: "EU summit fails on Ukraine loan",
    deck: "No deal on the €45bn Ukraine loan or the 2028-34 budget after 12 hours; talks resume in December.",
    lon: 4.4, lat: 50.8 },
];
type Small = { n: number; icon: string; head: string; deck: string; lon: number; lat: number };
const SMALLS: Small[] = [
  { n: 4, icon: "cross", head: "Ebola passes 12,000 cases", deck: "5,904 dead; 2nd-biggest outbreak.", lon: 29.5, lat: 1.5 },
  { n: 5, icon: "ballot", head: "Coalition one seat short", deck: "65 of 130; Opportunity Party decides.", lon: 174.8, lat: -41.3 },
  { n: 6, icon: "burst", head: "Strikes kill 10 in Gaza", deck: "Hamas official among the dead.", lon: 34.5, lat: 31.5 },
  { n: 7, icon: "flame", head: "Houthis hit Jazan refinery", deck: "One worker killed; ops halted.", lon: 42.5, lat: 16.9 },
  { n: 8, icon: "flag", head: "Spain votes Sunday", deck: "Snap vote; conservatives lead.", lon: -3.7, lat: 40.4 },
  { n: 9, icon: "drone", head: "155 drones in one night", deck: "110 downed; 1 killed in Zaporizhzhia.", lon: 30.5, lat: 50.4 },
];
// 26 more stories, two columns of 13. Region tally (35 total):
// North America 6 · Europe 9 · Asia 7 · Middle East 4 · Africa 3 ·
// Latin America 3 · Oceania 1 · Markets 2.
const ALSO: string[] = [
  "CHINA — Shanghai jumps 3.7% as Beijing backs markets",
  "BLACK FRIDAY — $7.1bn spent online on Thanksgiving",
  "GOLD — Gold rebounds 2.8% to $3,635 an ounce",
  "OIL — Brent tops $97 as Hormuz attacks lift oil",
  "TAIWAN — Local elections Saturday; test before 2028",
  "VENEZUELA — Government to scrap opposition ban law",
  "KENYA — Cult leader convicted over 123 deaths",
  "JAPAN — Tokyo core inflation 2.9%; BoJ hike seen",
  "GERMANY — SAP to cut at least 10,000 jobs",
  "BRAZIL — Lula names Bradesco chief finance minister",
  "USA — Goods trade deficit widens to $149.5bn",
  "TECH — Anthropic up 12% to $92 after IPO dip",
  "TURKEY — Erdogan approves Mecca defence pact",
  "USA — Air Force Cloud One cyber breach reported",
  "GERMANY — Two held over synagogue attack plot",
  "CHINA — Nvidia Blackwell chips found in Shanghai",
  "MEXICO — Sheinbaum denounces US cartel tip line",
  "MYANMAR — Junta refuses ICJ measures on Rohingya",
  "UKRAINE — Kyiv offers Black Sea ceasefire",
  "ZELENSKYY — Calls Trump-Putin friendship 'strange'",
  "USA — Storms cut power to hundreds of thousands",
  "UN — Hunger to worsen in 16 countries",
  "KARACHI — Building collapse toll rises to 7",
  "INDIA — US trade deal nearing completion",
  "EUROPE — Norse Atlantic suspends flights",
  "ECB — Hernandez de Cos backed to succeed Lagarde",
];
const TIMELINE: [string, string][] = [
  ["OVERNIGHT", "Russia launches 155 drones at Ukraine"],
  ["EARLY", "EU summit ends with no deal in Brussels"],
  ["MORNING", "New Zealand final count: coalition one short"],
  ["MIDDAY", "Shanghai closes +3.7% on Beijing support"],
  ["AFTERNOON", "US disables second ship at Iran blockade"],
  ["EVENING", "US stocks close higher; Nasdaq +2.3%"],
];
const DATE_CHECK: string[] = [
  "Cairo tanker fire kills 31 — 25 Nov",
  "Shenzhou-24 docks — 25 Nov",
  "Macy's parade postponed — 26 Nov",
  "Huawei guilty, 10 of 12 counts — 26 Nov",
  "76 hostages freed in Cartagena — 26 Nov",
  "COP31 ends with no deal — 22 Nov",
];

// ---------------------------------------------------------------- composition
const MX = 36, CW = 952;
function pill(cv: Canvas, x: number, y: number, s: string, bg: RGB) {
  const w = cv.textWidth(s, 1) + 12;
  cv.rect(x, y, w, 16, bg);
  cv.text(x + 6, y + 5, s, 1, [255, 255, 255], true);
}
function numBadge(cv: Canvas, x: number, y: number, n: number) {
  cv.circle(x + 9, y + 9, 9, RED);
  cv.text(x + 7, y + 6, String(n), 1, [255, 255, 255], true);
}
function boxTitle(cv: Canvas, x: number, y: number, s: string) {
  cv.text(x, y, s, 1, RED, true);
  cv.hline(x, y + 11, cv.textWidth(s, 1), RED, 2);
}

function draw(cv: Canvas) {
  // outer frame
  cv.rect(12, 12, 1000, 1000, LINE);
  cv.rect(14, 14, 996, 996, CREAM);
  cv.rect(18, 18, 988, 988, LINE);
  cv.rect(19, 19, 986, 986, CREAM);
  // ---- masthead ----
  cv.textCenter(512, 32, "THE WORLD IN ONE PAGE · WORLD NEWS", 2, RED, true);
  cv.textCenter(512, 56, "Friday 27 November 2026", 5, INK, true);
  cv.textCenter(512, 100, "The day's news, summed up in one image", 2, GREY);
  cv.textCenter(512, 122, "35 STORIES — NORTH AMERICA 6 · EUROPE 9 · ASIA 7 · MIDDLE EAST 4 · AFRICA 3 · LATIN AMERICA 3 · OCEANIA 1 · MARKETS 2", 1, GREY);
  cv.hline(MX, 140, CW, INK, 2);
  cv.hline(MX, 144, CW, INK, 1);
  // ---- heroes ----
  const HY = 154, HW = 304, HGAP = 20, HH = 256;
  HEROES.forEach((h, i) => {
    const x = MX + i * (HW + HGAP), y = HY;
    cv.rect(x, y, HW, HH, PAPER);
    cv.rect(x, y, HW, 1, LINE); cv.rect(x, y + HH - 1, HW, 1, LINE);
    cv.rect(x, y, 1, HH, LINE); cv.rect(x + HW - 1, y, 1, HH, LINE);
    const ix = x + 1, iy = y + 1, iw = HW - 2, ih = 118;
    if (h.art === "chart") drawChart(cv, ix, iy, iw, ih);
    else if (h.art === "tanker") drawTanker(cv, ix, iy, iw, ih);
    else drawEU(cv, ix, iy, iw, ih);
    numBadge(cv, ix + 4, iy + 4, h.n);
    pill(cv, x + 10, y + 128, h.pill, h.pillBg);
    const headLines = cv.wrap(h.head, HW - 20, 3);
    let hy = y + 152;
    for (const ln of headLines) { cv.text(x + 10, hy, ln, 3, INK, true); hy += 24; }
    const deckLines = cv.wrap(h.deck, HW - 20, 1);
    hy += 4;
    for (const ln of deckLines.slice(0, 3)) { cv.text(x + 10, hy, ln, 1, [70, 65, 55]); hy += 10; }
  });
  // ---- small stories: 2 rows x 3 ----
  const SY = 420, SW = 304, SH = 60;
  SMALLS.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = MX + col * (SW + HGAP), y = SY + row * (SH + 6);
    cv.rect(x, y, SW, SH, PAPER);
    cv.rect(x, y, SW, 1, LINE); cv.rect(x, y + SH - 1, SW, 1, LINE);
    cv.rect(x, y, 1, SH, LINE); cv.rect(x + SW - 1, y, 1, SH, LINE);
    drawIcon(cv, s.icon, x + 8, y + 8);
    numBadge(cv, x + 8, y + 8, s.n);
    const tx = x + 60;
    const headLines = cv.wrap(s.head, SW - 70, 2);
    let hy = y + 8;
    for (const ln of headLines.slice(0, 2)) { cv.text(tx, hy, ln, 2, INK, true); hy += 16; }
    const deckLines = cv.wrap(s.deck, SW - 70, 1);
    for (const ln of deckLines.slice(0, 2)) { cv.text(tx, hy, ln, 1, [70, 65, 55]); hy += 10; }
  });
  // ---- stats bar ----
  const BY = 556;
  cv.rect(MX, BY, CW, 34, NAVY);
  const stats: [string, string][] = [
    ["+2.3%", "NASDAQ"], ["+3.7%", "SHANGHAI"], ["$3,635", "GOLD"],
    ["12,021", "EBOLA CASES"], ["155", "DRONES"], ["€45BN", "LOAN STALLED"],
  ];
  const segW = CW / stats.length;
  stats.forEach(([num, lab], i) => {
    const cx = MX + Math.round(segW * i + segW / 2);
    cv.textCenter(cx, BY + 4, num, 2, [255, 255, 255], true);
    cv.textCenter(cx, BY + 20, lab, 1, [200, 210, 225]);
    if (i) cv.vline(MX + Math.round(segW * i), BY + 5, 24, [90, 110, 140], 1);
  });
  // ---- also list ----
  const AY = 600;
  cv.text(MX, AY, "ALSO TODAY — 26 MORE STORIES", 2, RED, true);
  cv.hline(MX, AY + 15, CW, LINE, 1);
  const rows = 13, pitch = 12;
  for (let r = 0; r < rows; r++) {
    const y = AY + 24 + r * pitch;
    for (let c = 0; c < 2; c++) {
      const s = ALSO[c * rows + r];
      const x = MX + c * 482;
      const dash = s.indexOf(" — ");
      const reg = s.slice(0, dash), rest = s.slice(dash + 3);
      cv.text(x, y, reg, 1, INK, true);
      cv.text(x + cv.textWidth(reg, 1) + 4, y, "— " + rest, 1, [50, 48, 42]);
    }
  }
  // ---- proof row: map / timeline / date check ----
  const PY = 796, PH = 166, PW = 304;
  const pins = [...HEROES, ...SMALLS].map((s) => ({ n: s.n, lon: s.lon, lat: s.lat }));
  // map
  {
    const x = MX;
    cv.rect(x, PY, PW, PH, PAPER);
    cv.rect(x, PY, PW, 1, LINE); cv.rect(x, PY + PH - 1, PW, 1, LINE);
    cv.rect(x, PY, 1, PH, LINE); cv.rect(x + PW - 1, PY, 1, PH, LINE);
    boxTitle(cv, x + 8, PY + 8, "WHERE IT HAPPENED");
    drawMap(cv, x + 8, PY + 26, PW - 16, PH - 34, pins);
  }
  // timeline
  {
    const x = MX + PW + HGAP;
    cv.rect(x, PY, PW, PH, PAPER);
    cv.rect(x, PY, PW, 1, LINE); cv.rect(x, PY + PH - 1, PW, 1, LINE);
    cv.rect(x, PY, 1, PH, LINE); cv.rect(x + PW - 1, PY, 1, PH, LINE);
    boxTitle(cv, x + 8, PY + 8, "THROUGH THE DAY · UTC");
    let ty = PY + 30;
    for (const [t, ev] of TIMELINE) {
      cv.text(x + 8, ty, t, 1, RED, true);
      const lines = cv.wrap(ev, PW - 8 - 8 - cv.textWidth(t, 1) - 12, 1);
      let ey = ty;
      for (const ln of lines.slice(0, 2)) { cv.text(x + 8 + cv.textWidth(t, 1) + 12, ey, ln, 1, INK); ey += 10; }
      ty += Math.max(12, lines.length * 10 + 2);
    }
  }
  // date check
  {
    const x = MX + 2 * (PW + HGAP);
    cv.rect(x, PY, PW, PH, PAPER);
    cv.rect(x, PY, PW, 1, LINE); cv.rect(x, PY + PH - 1, PW, 1, LINE);
    cv.rect(x, PY, 1, PH, LINE); cv.rect(x + PW - 1, PY, 1, PH, LINE);
    boxTitle(cv, x + 8, PY + 8, "DATE CHECK — LEFT OUT");
    let dy = PY + 30;
    cv.text(x + 8, dy, "Not 27 Nov news, so not shown:", 1, GREY);
    dy += 13;
    for (const d of DATE_CHECK) { cv.text(x + 8, dy, "• " + d, 1, INK); dy += 11; }
    dy += 3;
    const claim = cv.wrap("NOT FACT YET: tanker mine blasts are Iran's claim, unverified.", PW - 16, 1);
    for (const ln of claim) { cv.text(x + 8, dy, ln, 1, RED, true); dy += 10; }
  }
  // ---- footer ----
  cv.hline(MX, 974, CW, INK, 1);
  cv.textCenter(512, 984, "Sources: Investopedia · Reuters · AP · BBC · Xinhua · Adobe · UN · Bloomberg", 1, GREY);
  cv.textCenter(512, 997, "Events first reported 27 Nov 2026 unless dated. Claims are labelled as claims.", 1, GREY);
}

// ---------------------------------------------------------------- main
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
mkdirSync(outDir, { recursive: true });
const cv = new Canvas();
draw(cv);
const png = encodePNG(cv);
const outPath = `${outDir}/entry.png`;
writeFileSync(outPath, png);
chmodSync(outPath, 0o644);
console.log(`wrote ${outPath} (${png.length} bytes)`);
