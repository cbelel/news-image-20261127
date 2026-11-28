import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const W = 1024;
const H = 1024;
const pixels = Buffer.alloc(W * H * 4);

const ink = "#17232a";
const muted = "#52616a";
const paper = "#f4f0e6";
const white = "#fffdf7";
const red = "#b7352d";
const blue = "#2f6472";
const paleBlue = "#d9e5e2";
const gold = "#d7a748";
const paleGold = "#eee2c7";
const green = "#4d725d";
const paleGreen = "#dce5d8";

function color(hex: string): [number, number, number, number] {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
    255,
  ];
}

function pixel(x: number, y: number, fill: string): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const at = (Math.floor(y) * W + Math.floor(x)) * 4;
  const rgba = color(fill);
  pixels[at] = rgba[0];
  pixels[at + 1] = rgba[1];
  pixels[at + 2] = rgba[2];
  pixels[at + 3] = rgba[3];
}

function rect(x: number, y: number, w: number, h: number, fill: string): void {
  const left = Math.max(0, Math.floor(x));
  const top = Math.max(0, Math.floor(y));
  const right = Math.min(W, Math.ceil(x + w));
  const bottom = Math.min(H, Math.ceil(y + h));
  const rgba = color(fill);
  for (let py = top; py < bottom; py++) {
    for (let px = left; px < right; px++) {
      const at = (py * W + px) * 4;
      pixels[at] = rgba[0];
      pixels[at + 1] = rgba[1];
      pixels[at + 2] = rgba[2];
      pixels[at + 3] = rgba[3];
    }
  }
}

function line(x1: number, y1: number, x2: number, y2: number, fill: string, thick = 2): void {
  let x = Math.round(x1);
  let y = Math.round(y1);
  const endX = Math.round(x2);
  const endY = Math.round(y2);
  const dx = Math.abs(endX - x);
  const sx = x < endX ? 1 : -1;
  const dy = -Math.abs(endY - y);
  const sy = y < endY ? 1 : -1;
  let error = dx + dy;
  while (true) {
    rect(x - Math.floor(thick / 2), y - Math.floor(thick / 2), thick, thick, fill);
    if (x === endX && y === endY) break;
    const twice = 2 * error;
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, radius: number, fill: string): void {
  const r2 = radius * radius;
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) pixel(x, y, fill);
    }
  }
}

function ring(cx: number, cy: number, radius: number, thickness: number, fill: string): void {
  const outer = radius * radius;
  const inner = (radius - thickness) * (radius - thickness);
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d <= outer && d >= inner) pixel(x, y, fill);
    }
  }
}

function polygon(points: number[][], fill: string): void {
  const ys = points.map((p) => p[1]);
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(H - 1, Math.ceil(Math.max(...ys)));
  for (let y = minY; y <= maxY; y++) {
    const crosses: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        crosses.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    crosses.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crosses.length; i += 2) {
      rect(crosses[i], y, crosses[i + 1] - crosses[i] + 1, 1, fill);
    }
  }
}

const glyphs: Record<string, string> = {
  A: "01110/10001/10001/11111/10001/10001/10001",
  B: "11110/10001/10001/11110/10001/10001/11110",
  C: "01111/10000/10000/10000/10000/10000/01111",
  D: "11110/10001/10001/10001/10001/10001/11110",
  E: "11111/10000/10000/11110/10000/10000/11111",
  F: "11111/10000/10000/11110/10000/10000/10000",
  G: "01111/10000/10000/10111/10001/10001/01111",
  H: "10001/10001/10001/11111/10001/10001/10001",
  I: "11111/00100/00100/00100/00100/00100/11111",
  J: "00111/00010/00010/00010/10010/10010/01100",
  K: "10001/10010/10100/11000/10100/10010/10001",
  L: "10000/10000/10000/10000/10000/10000/11111",
  M: "10001/11011/10101/10101/10001/10001/10001",
  N: "10001/11001/10101/10011/10001/10001/10001",
  O: "01110/10001/10001/10001/10001/10001/01110",
  P: "11110/10001/10001/11110/10000/10000/10000",
  Q: "01110/10001/10001/10001/10101/10010/01101",
  R: "11110/10001/10001/11110/10100/10010/10001",
  S: "01111/10000/10000/01110/00001/00001/11110",
  T: "11111/00100/00100/00100/00100/00100/00100",
  U: "10001/10001/10001/10001/10001/10001/01110",
  V: "10001/10001/10001/10001/10001/01010/00100",
  W: "10001/10001/10001/10101/10101/10101/01010",
  X: "10001/10001/01010/00100/01010/10001/10001",
  Y: "10001/10001/01010/00100/00100/00100/00100",
  Z: "11111/00001/00010/00100/01000/10000/11111",
  "0": "01110/10001/10011/10101/11001/10001/01110",
  "1": "00100/01100/00100/00100/00100/00100/01110",
  "2": "01110/10001/00001/00010/00100/01000/11111",
  "3": "11110/00001/00001/01110/00001/00001/11110",
  "4": "00010/00110/01010/10010/11111/00010/00010",
  "5": "11111/10000/10000/11110/00001/00001/11110",
  "6": "01110/10000/10000/11110/10001/10001/01110",
  "7": "11111/00001/00010/00100/01000/01000/01000",
  "8": "01110/10001/10001/01110/10001/10001/01110",
  "9": "01110/10001/10001/01111/00001/00001/01110",
  " ": "00000/00000/00000/00000/00000/00000/00000",
  ",": "00000/00000/00000/00000/00110/00100/01000",
  ".": "00000/00000/00000/00000/00000/00110/00110",
  ":": "00000/00110/00110/00000/00110/00110/00000",
  "/": "00001/00010/00010/00100/01000/01000/10000",
  "-": "00000/00000/00000/11111/00000/00000/00000",
  "'": "00100/00100/00000/00000/00000/00000/00000",
  "$": "00100/01111/10100/01110/00101/11110/00100",
  "&": "01100/10010/10100/01000/10101/10010/01101",
  "+": "00000/00100/00100/11111/00100/00100/00000",
  "|": "00100/00100/00100/00100/00100/00100/00100",
};

function measure(text: string, scale: number): number {
  return Math.max(0, text.length * 6 * scale - scale);
}

function textAt(text: string, x: number, y: number, scale: number, fill: string): void {
  let cursor = x;
  for (const raw of text.toUpperCase()) {
    const pattern = glyphs[raw] || glyphs[" "];
    const rows = pattern.split("/");
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (rows[row][col] === "1") rect(cursor + col * scale, y + row * scale, scale, scale, fill);
      }
    }
    cursor += 6 * scale;
  }
}

function centered(text: string, center: number, y: number, scale: number, fill: string): void {
  textAt(text, center - measure(text, scale) / 2, y, scale, fill);
}

function panel(x: number, y: number, w: number, h: number, fill: string): void {
  rect(x, y, w, h, fill);
  rect(x, y, w, 4, ink);
}

function drawShip(x: number, y: number, scale: number): void {
  const s = scale;
  polygon([[x, y + 76 * s], [x + 116 * s, y + 76 * s], [x + 99 * s, y + 96 * s], [x + 18 * s, y + 96 * s]], ink);
  rect(x + 25 * s, y + 48 * s, 16 * s, 27 * s, red);
  rect(x + 43 * s, y + 40 * s, 18 * s, 35 * s, gold);
  rect(x + 63 * s, y + 47 * s, 17 * s, 28 * s, blue);
  rect(x + 82 * s, y + 53 * s, 10 * s, 22 * s, red);
  rect(x + 13 * s, y + 69 * s, 105 * s, 7 * s, red);
  rect(x + 28 * s, y + 31 * s, 4 * s, 19 * s, ink);
  polygon([[x + 32 * s, y + 33 * s], [x + 52 * s, y + 37 * s], [x + 32 * s, y + 42 * s]], white);
  line(x + 8 * s, y + 108 * s, x + 112 * s, y + 108 * s, blue, 3 * s);
  line(x + 19 * s, y + 117 * s, x + 98 * s, y + 117 * s, blue, 3 * s);
  circle(x + 109 * s, y + 24 * s, 12 * s, gold);
  line(x + 109 * s, y + 6 * s, x + 109 * s, y - 1 * s, ink, 2 * s);
}

function drawDrone(x: number, y: number): void {
  line(x + 12, y + 49, x + 96, y + 24, ink, 6);
  line(x + 62, y + 34, x + 90, y + 62, ink, 5);
  polygon([[x + 45, y + 40], [x + 61, y + 31], [x + 74, y + 42], [x + 61, y + 54]], red);
  line(x + 14, y + 49, x + 6, y + 38, blue, 3);
  line(x + 14, y + 49, x + 5, y + 60, blue, 3);
  line(x + 95, y + 24, x + 104, y + 14, blue, 3);
  line(x + 95, y + 24, x + 106, y + 31, blue, 3);
  line(x + 61, y + 54, x + 52, y + 69, muted, 3);
  polygon([[x + 48, y + 68], [x + 56, y + 68], [x + 53, y + 81]], gold);
}

function drawStars(x: number, y: number): void {
  circle(x + 61, y + 57, 45, paleBlue);
  ring(x + 61, y + 57, 36, 3, blue);
  const points = [[61, 20], [79, 25], [92, 40], [97, 58], [91, 76], [76, 89], [58, 93], [40, 87], [27, 72], [25, 53], [31, 36], [45, 24]];
  for (const [dx, dy] of points) circle(x + dx, y + dy, 2.8, gold);
  rect(x + 43, y + 50, 36, 7, ink);
  rect(x + 47, y + 60, 28, 4, red);
}

function drawScales(x: number, y: number): void {
  line(x + 60, y + 18, x + 60, y + 101, ink, 6);
  line(x + 35, y + 99, x + 85, y + 99, ink, 6);
  line(x + 33, y + 38, x + 88, y + 38, gold, 5);
  line(x + 42, y + 38, x + 30, y + 72, blue, 3);
  line(x + 42, y + 38, x + 55, y + 72, blue, 3);
  line(x + 80, y + 38, x + 68, y + 72, red, 3);
  line(x + 80, y + 38, x + 94, y + 72, red, 3);
  line(x + 25, y + 72, x + 60, y + 72, ink, 4);
  line(x + 63, y + 72, x + 99, y + 72, ink, 4);
  line(x + 60, y + 18, x + 72, y + 26, ink, 3);
}

function drawParliament(x: number, y: number): void {
  polygon([[x + 13, y + 43], [x + 62, y + 17], [x + 111, y + 43]], gold);
  rect(x + 17, y + 45, 90, 7, ink);
  for (let row = 0; row < 3; row++) {
    const left = x + 25 + row * 7;
    for (let seat = 0; seat < 7 - row; seat++) {
      circle(left + seat * 13, y + 67 + row * 14, 4, seat < 4 ? blue : red);
    }
  }
  rect(x + 16, y + 111, 93, 6, ink);
}

function drawVirus(x: number, y: number): void {
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12;
    const x1 = x + 62 + Math.cos(angle) * 31;
    const y1 = y + 61 + Math.sin(angle) * 31;
    const x2 = x + 62 + Math.cos(angle) * 46;
    const y2 = y + 61 + Math.sin(angle) * 46;
    line(x1, y1, x2, y2, red, 4);
    circle(x2, y2, 4, gold);
  }
  circle(x + 62, y + 61, 32, red);
  circle(x + 49, y + 51, 5, paleGold);
  circle(x + 70, y + 46, 4, paleGold);
  circle(x + 76, y + 66, 6, paleGold);
  circle(x + 52, y + 75, 4, paleGold);
}

function drawGavel(x: number, y: number): void {
  line(x + 37, y + 85, x + 91, y + 31, ink, 13);
  line(x + 31, y + 40, x + 60, y + 69, gold, 18);
  line(x + 55, y + 17, x + 84, y + 46, gold, 18);
  line(x + 24, y + 99, x + 93, y + 99, blue, 8);
  line(x + 36, y + 91, x + 81, y + 91, blue, 5);
}

function drawIcon(kind: string, x: number, y: number): void {
  if (kind === "drone") drawDrone(x, y);
  if (kind === "stars") drawStars(x, y);
  if (kind === "scales") drawScales(x, y);
  if (kind === "parliament") drawParliament(x, y);
  if (kind === "virus") drawVirus(x, y);
  if (kind === "gavel") drawGavel(x, y);
}

function smallStory(x: number, y: number, title: string, lines: string[], kind: string, tint: string): void {
  panel(x, y, 468, 151, white);
  rect(x, y + 4, 8, 147, red);
  rect(x + 20, y + 17, 118, 118, tint);
  drawIcon(kind, x + 20, y + 17);
  textAt(title, x + 154, y + 19, 2.7, ink);
  rect(x + 154, y + 43, 42, 3, red);
  for (let i = 0; i < lines.length; i++) {
    textAt(lines[i], x + 154, y + 57 + i * 22, 1.95, muted);
  }
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(name: string, data: Buffer): Buffer {
  const type = Buffer.from(name, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([length, type, data, checksum]);
}

function encodePng(): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(W, 0);
  header.writeUInt32BE(H, 4);
  header[8] = 8;
  header[9] = 6;
  const scanlines = Buffer.alloc(H * (W * 4 + 1));
  for (let y = 0; y < H; y++) {
    const row = y * (W * 4 + 1);
    scanlines[row] = 0;
    pixels.copy(scanlines, row + 1, y * W * 4, (y + 1) * W * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(scanlines, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

rect(0, 0, W, H, paper);
rect(0, 0, W, 13, red);
textAt("THE DAILY SIGNAL   /   GLOBAL DESK", 42, 31, 2.3, muted);
textAt("WORLD NEWS", 42, 59, 4.1, ink);
textAt("FRIDAY, 27 NOVEMBER 2026", 42, 101, 4.1, red);
rect(42, 141, 940, 3, ink);
rect(42, 148, 238, 5, gold);
textAt("A DAY OF BLOCKADE, BUDGETS AND BALLOTS", 612, 148, 1.55, muted);

panel(36, 171, 952, 247, white);
rect(36, 175, 10, 239, red);
rect(57, 191, 238, 207, paleBlue);
drawShip(103, 237, 1.28);
textAt("LEAD STORY  /  MIDDLE EAST", 324, 192, 2, red);
textAt("HORMUZ / IRAN BLOCKADE", 324, 222, 4.15, ink);
rect(324, 266, 602, 3, gold);
textAt("US DISABLED PALAU-FLAGGED M/V PACIFIC ARCHER", 324, 284, 2.05, muted);
textAt("AS IT TRIED TO BREACH IRAN'S PORT BLOCKADE.", 324, 312, 2.05, muted);
textAt("BRENT CRUDE ROSE TO ABOUT $94.61-$97.71.", 324, 340, 2.05, muted);
rect(324, 378, 602, 1, paleBlue);
textAt("STRAIT OF HORMUZ REMAINS SHUT", 324, 386, 1.65, blue);

smallStory(36, 436, "UKRAINE", ["RUSSIA FIRED 155 DRONES", "110 DOWNED; 1 DEAD IN", "ZAPORIZHZHIA."], "drone", paleGold);
smallStory(520, 436, "EU BUDGET", ["2028-34 TALKS ENDED", "WITHOUT A DEAL; 24 BACK", "45BN EURO FOR UKRAINE", "IN 2027; DECISION IN DEC."], "stars", paleBlue);
smallStory(36, 598, "QUEBEC LAW", ["COURT MOSTLY UPHELD", "QUEBEC'S BAN ON RELIGIOUS", "SYMBOLS AT WORK."], "scales", paleGreen);
smallStory(520, 598, "NZ DEADLOCK", ["COALITION WON 65 OF", "130 SEATS, ONE SHORT", "OF A MAJORITY."], "parliament", paleGold);
smallStory(36, 760, "CONGO EBOLA", ["OUTBREAK REACHED 12,021", "CASES; 5,904 DEAD.", "FIGHTING HINDERS AID."], "virus", paleGreen);
smallStory(520, 760, "KENYA CULT", ["COURT CONVICTED PAUL", "MACKENZIE OF MANSLAUGHTER", "OVER DEATHS OF 123", "FOLLOWERS."], "gavel", paleBlue);

rect(36, 928, 952, 3, ink);
textAt("ALSO TODAY", 42, 945, 1.8, red);
textAt("SPAIN VOTES SUNDAY", 174, 942, 1.75, ink);
rect(387, 943, 3, 20, gold);
textAt("EAST COAST POWER OUTAGES AFTER STORM", 412, 942, 1.85, ink);
textAt("FRIDAY EDITION  /  27 NOVEMBER 2026", 42, 985, 1.65, muted);
textAt("WORLD DESK  •  07 REPORTS", 729, 985, 1.65, muted);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "entry.png"), encodePng());
