// Cat Crime Scene — wordless comedy.
// A deterministic 1024x1024 PNG painted pixel by pixel in pure TypeScript.
// The pot fell. The cat is royalty. The flower on its head is a crown.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const W = 1024;
const H = 1024;
type RGB = [number, number, number];
const canvas = new Uint8Array(W * H * 3);

function plot(x: number, y: number, c: RGB, alpha = 1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  canvas[i] = Math.round(canvas[i] * (1 - alpha) + c[0] * alpha);
  canvas[i + 1] = Math.round(canvas[i + 1] * (1 - alpha) + c[1] * alpha);
  canvas[i + 2] = Math.round(canvas[i + 2] * (1 - alpha) + c[2] * alpha);
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGB, alpha = 1): void {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) plot(x, y, c, alpha);
}
function oval(cx: number, cy: number, rx: number, ry: number, c: RGB, alpha = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) plot(x, y, c, alpha);
    }
}
function ball(cx: number, cy: number, r: number, c: RGB, alpha = 1): void {
  oval(cx, cy, r, r, c, alpha);
}
function halo(cx: number, cy: number, rx: number, ry: number, w: number, c: RGB, alpha = 1): void {
  for (let y = Math.floor(cy - ry - w); y <= cy + ry + w; y++)
    for (let x = Math.floor(cx - rx - w); x <= cx + rx + w; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= w / 2) plot(x, y, c, alpha);
    }
}
function stroke(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB, alpha = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let s = 0; s <= steps; s++)
    ball(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, w / 2, c, alpha);
}
function curve(pts: [number, number][], w: number, c: RGB, alpha = 1): void {
  for (let i = 0; i + 1 < pts.length; i++)
    stroke(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c, alpha);
}
function polygon(pts: [number, number][], c: RGB, alpha = 1): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const hits: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [xa, ya] = pts[i];
      const [xb, yb] = pts[(i + 1) % pts.length];
      if ((ya <= y && yb > y) || (yb <= y && ya > y))
        hits.push(xa + ((y - ya) / (yb - ya)) * (xb - xa));
    }
    hits.sort((p, q) => p - q);
    for (let i = 0; i + 1 < hits.length; i += 2)
      for (let x = Math.ceil(hits[i]); x <= hits[i + 1]; x++) plot(x, y, c, alpha);
  }
}
function leaf(x: number, y: number, len: number, ang: number, c: RGB): void {
  const tipX = x + Math.cos(ang) * len;
  const tipY = y + Math.sin(ang) * len;
  const midX = x + Math.cos(ang) * len * 0.5;
  const midY = y + Math.sin(ang) * len * 0.5;
  const px = Math.cos(ang + Math.PI / 2) * len * 0.22;
  const py = Math.sin(ang + Math.PI / 2) * len * 0.22;
  polygon([[x, y], [midX + px, midY + py], [tipX, tipY], [midX - px, midY - py]], c);
  stroke(x, y, tipX, tipY, 4, [46, 110, 58], 0.7);
}
function blossom(x: number, y: number, r: number, petal: RGB, center: RGB): void {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ball(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.72, petal);
  }
  ball(x, y, r * 0.55, center);
}
function pawMark(x: number, y: number, s: number, c: RGB, alpha: number): void {
  oval(x, y, 17 * s, 13 * s, c, alpha);
  for (const [dx, dy] of [[-21, -13], [-7, -19], [7, -19], [21, -13]] as const)
    oval(x + dx * s, y + dy * s, 6.5 * s, 8.5 * s, c, alpha);
}
function glint(x: number, y: number, r: number): void {
  polygon([[x, y - r], [x + r * 0.26, y - r * 0.26], [x + r, y], [x + r * 0.26, y + r * 0.26],
           [x, y + r], [x - r * 0.26, y + r * 0.26], [x - r, y], [x - r * 0.26, y - r * 0.26]],
          [255, 205, 84], 0.95);
}

// Palette
const WALL: RGB = [250, 231, 199];
const WALL_SH: RGB = [238, 210, 170];
const FLOOR: RGB = [196, 132, 84];
const FLOOR_D: RGB = [172, 110, 66];
const RUG: RGB = [146, 64, 74];
const RUG_IN: RGB = [172, 86, 92];
const FUR: RGB = [244, 150, 62];
const FUR_D: RGB = [214, 112, 38];
const CREAM: RGB = [255, 240, 214];
const PINK: RGB = [244, 140, 160];
const POT: RGB = [196, 92, 58];
const POT_D: RGB = [162, 70, 42];
const POT_L: RGB = [222, 122, 82];
const SOIL: RGB = [92, 60, 38];
const SOIL_D: RGB = [70, 44, 27];
const GREEN: RGB = [74, 160, 84];
const GREEN_D: RGB = [52, 128, 64];
const WHITE: RGB = [255, 252, 246];
const DARK: RGB = [58, 38, 28];

// ---- Room: sunny wall, wooden floor, rug ----
fillRect(0, 0, W, 660, WALL);
for (let y = 0; y < 660; y += 4) fillRect(0, y, W, y + 2, WALL_SH, 0.18);
fillRect(0, 640, W, 664, WALL_SH);
fillRect(0, 664, W, H, FLOOR);
for (let x = -200; x < W + 200; x += 128) stroke(x, 664, x - 90, H, 5, FLOOR_D, 0.65);
stroke(0, 760, W, 760, 5, FLOOR_D, 0.5);
stroke(0, 890, W, 890, 5, FLOOR_D, 0.5);
// Window with sun, upper right (no text, just shapes)
fillRect(716, 64, 956, 356, [255, 248, 230]);
fillRect(732, 80, 940, 340, [168, 216, 240]);
ball(862, 148, 42, [255, 214, 92]);
oval(790, 150, 52, 24, WHITE, 0.95);
oval(828, 138, 40, 26, WHITE, 0.95);
oval(796, 272, 60, 22, WHITE, 0.85);
stroke(836, 80, 836, 340, 12, [255, 248, 230]);
stroke(732, 210, 940, 210, 12, [255, 248, 230]);
polygon([[732, 340], [940, 340], [1010, 664], [560, 664]], [255, 236, 180], 0.28);
// Framed picture of a fish, upper left
fillRect(84, 92, 300, 262, [140, 92, 56]);
fillRect(100, 108, 284, 246, [190, 226, 232]);
oval(178, 178, 56, 30, [240, 130, 70]);
polygon([[228, 178], [266, 148], [266, 208]], [240, 130, 70]);
ball(152, 168, 7, DARK);
curve([[120, 222], [160, 210], [200, 222], [240, 210]], 6, [90, 160, 190], 0.9);
// Rug under the crime scene
oval(512, 872, 452, 128, RUG);
oval(512, 872, 404, 104, RUG_IN);
halo(512, 872, 428, 116, 7, [232, 190, 120], 0.9);

// ---- The overturned pot (right), mouth facing the viewer-left ----
oval(790, 856, 190, 34, [120, 70, 40], 0.35); // shadow
// pot body lying on its side: tapered shape
polygon([[640, 700], [880, 736], [880, 872], [640, 906]], POT);
polygon([[640, 700], [880, 736], [880, 790], [640, 762]], POT_L, 0.55);
polygon([[640, 852], [880, 826], [880, 872], [640, 906]], POT_D, 0.7);
// rim ellipse at the mouth
oval(646, 803, 58, 112, POT_D);
oval(646, 803, 44, 96, SOIL_D);
oval(638, 780, 30, 62, SOIL);
// base ring at the far end
oval(884, 804, 26, 70, POT_D);
oval(884, 804, 16, 54, POT);
// crack lines on the pot
curve([[760, 748], [742, 792], [764, 828], [748, 862]], 5, POT_D, 0.9);
curve([[742, 792], [712, 806]], 4, POT_D, 0.9);
// broken shard beside it
polygon([[560, 918], [628, 896], [644, 934], [584, 950]], POT);
polygon([[560, 918], [628, 896], [618, 918], [578, 932]], POT_L);

// ---- Soil spill and the flopped plant ----
oval(560, 892, 150, 46, SOIL);
oval(500, 876, 96, 36, SOIL_D);
oval(620, 906, 110, 34, SOIL_D, 0.85);
for (const [x, y, r] of [[452, 902, 16], [540, 922, 20], [664, 884, 14], [486, 852, 12],
                         [596, 862, 15], [712, 922, 13], [420, 868, 11]] as const)
  ball(x, y, r, SOIL_D, 0.9);
for (const [x, y] of [[470, 884], [566, 900], [630, 876], [520, 864]] as const)
  ball(x, y, 5, [150, 112, 76]);
// plant stem flopping out of the pot mouth across the soil
curve([[640, 800], [560, 838], [470, 856], [396, 848]], 13, GREEN_D);
curve([[560, 838], [512, 796], [452, 784]], 9, GREEN_D);
leaf(470, 856, 92, 2.85, GREEN);
leaf(512, 830, 84, -2.5, GREEN_D);
leaf(452, 784, 88, -2.9, GREEN);
leaf(396, 848, 78, 3.0, GREEN_D);
leaf(560, 812, 72, -1.9, GREEN);
blossom(392, 842, 26, PINK, [255, 214, 92]);
blossom(448, 778, 22, [250, 170, 190], [255, 214, 92]);
blossom(522, 792, 18, PINK, [255, 214, 92]);
// one brave flower still upright in the pot mouth
curve([[648, 760], [636, 700], [618, 664]], 8, GREEN_D);
leaf(636, 706, 54, -2.6, GREEN);
blossom(614, 652, 24, [250, 170, 190], [255, 214, 92]);

// ---- Soil paw-print trail walking away from the scene ----
pawMark(430, 946, 1.0, SOIL_D, 0.85);
pawMark(338, 976, 0.95, SOIL_D, 0.75);
pawMark(248, 948, 0.9, SOIL_D, 0.65);
pawMark(164, 982, 0.85, SOIL_D, 0.55);

// ---- THE CAT: sitting like royalty, center-left ----
const CX = 356;
oval(CX + 30, 912, 220, 40, [120, 70, 40], 0.35); // shadow
// tail curled around the base, tip flicking up
curve([[CX - 150, 850], [CX - 216, 880], [CX - 196, 928], [CX - 96, 946],
       [CX + 40, 942]], 44, FUR);
curve([[CX - 196, 928], [CX - 150, 944]], 44, FUR_D, 0.55);
ball(CX + 52, 940, 24, CREAM);
// haunches and body, chest out
oval(CX - 108, 806, 96, 118, FUR);
oval(CX + 104, 806, 96, 118, FUR);
oval(CX, 724, 152, 196, FUR);
oval(CX, 756, 104, 158, CREAM);
// body stripes
for (const [x, y] of [[CX - 138, 680], [CX - 146, 736], [CX + 138, 680], [CX + 146, 736]] as const)
  curve([[x, y], [x * 0.97 + CX * 0.03, y + 34]], 13, FUR_D, 0.8);
// hind feet with toe beans, one dusty with soil
oval(CX - 128, 916, 66, 34, FUR);
oval(CX + 128, 916, 66, 34, FUR);
for (const dx of [-30, 0, 30]) {
  ball(CX - 128 + dx, 906, 10, PINK);
  ball(CX + 128 + dx, 906, 10, PINK);
}
oval(CX + 150, 928, 34, 16, SOIL, 0.75);
// left front leg straight down, regal
curve([[CX - 62, 760], [CX - 66, 868]], 52, FUR);
oval(CX - 66, 888, 40, 26, CREAM);
for (const dx of [-16, 0, 16]) ball(CX - 66 + dx, 880, 7, PINK);
// right front leg reaching out, paw RESTING on the pot rim — caught in the act
curve([[CX + 66, 748], [CX + 168, 742], [CX + 252, 758]], 50, FUR);
curve([[CX + 168, 742], [CX + 252, 758]], 50, FUR, 1);
oval(CX + 272, 764, 46, 34, CREAM);
for (const [dx, dy] of [[-24, -14], [0, -20], [24, -14]] as const)
  ball(CX + 272 + dx, 764 + dy, 9, PINK);
oval(CX + 262, 786, 26, 12, SOIL, 0.8); // soil on the guilty paw
// head, chin high
ball(CX, 452, 148, FUR);
// ears
polygon([[CX - 128, 392], [CX - 142, 252], [CX - 34, 330]], FUR);
polygon([[CX + 128, 392], [CX + 142, 252], [CX + 34, 330]], FUR);
polygon([[CX - 112, 372], [CX - 120, 288], [CX - 56, 338]], PINK);
polygon([[CX + 112, 372], [CX + 120, 288], [CX + 56, 338]], PINK);
// forehead stripes
for (const dx of [-44, 0, 44])
  curve([[CX + dx, 322], [CX + dx, 362]], 12, FUR_D, 0.85);
// muzzle and cheeks
oval(CX, 520, 92, 62, CREAM);
oval(CX - 96, 500, 44, 34, FUR);
oval(CX + 96, 500, 44, 34, FUR);
ball(CX - 104, 516, 20, PINK, 0.55);
ball(CX + 104, 516, 20, PINK, 0.55);
// smug half-lidded eyes, looking down at the viewer
for (const s of [-1, 1]) {
  oval(CX + s * 62, 448, 34, 26, WHITE);
  oval(CX + s * 62, 456, 17, 20, [70, 150, 90]);
  oval(CX + s * 62, 458, 8, 15, DARK);
  ball(CX + s * 56, 448, 5, WHITE);
  // heavy upper lid = pure smugness
  polygon([[CX + s * 26, 420], [CX + s * 98, 420], [CX + s * 98, 446],
           [CX + s * 62, 436], [CX + s * 26, 446]], FUR);
  curve([[CX + s * 28, 444], [CX + s * 62, 434], [CX + s * 96, 444]], 7, FUR_D);
  // raised eyebrow
  curve([[CX + s * 30, 402], [CX + s * 64, 390], [CX + s * 96, 400]], 8, FUR_D, 0.9);
}
// nose and the tiniest smirk
polygon([[CX - 16, 502], [CX + 16, 502], [CX, 522]], [232, 110, 130]);
curve([[CX, 522], [CX - 4, 538], [CX - 26, 544]], 6, DARK);
curve([[CX, 522], [CX + 8, 540], [CX + 34, 538]], 6, DARK); // smirk lifts on one side
// whiskers
for (const s of [-1, 1]) {
  stroke(CX + s * 70, 512, CX + s * 190, 492, 5, WHITE, 0.95);
  stroke(CX + s * 72, 528, CX + s * 194, 530, 5, WHITE, 0.95);
  stroke(CX + s * 68, 544, CX + s * 182, 568, 5, WHITE, 0.9);
}
// THE CROWN: a flower worn on the head, slightly tilted
curve([[CX + 40, 330], [CX + 66, 300]], 7, GREEN_D);
leaf(CX + 52, 318, 44, -0.7, GREEN);
blossom(CX + 76, 288, 34, PINK, [255, 214, 92]);
// a petal stuck on the cheek — evidence
oval(CX - 118, 470, 16, 10, PINK, 0.95);

// Foreground flop: leaves and blossoms sprawled across the soil spill
curve([[628, 828], [556, 866], [486, 884]], 11, GREEN_D);
leaf(556, 866, 96, 2.95, GREEN);
leaf(520, 848, 84, -2.75, GREEN_D);
leaf(486, 884, 80, 3.05, GREEN);
leaf(596, 852, 70, -2.2, GREEN_D);
blossom(478, 888, 27, PINK, [255, 214, 92]);
blossom(548, 830, 21, [250, 170, 190], [255, 214, 92]);
// Soil paw prints across the rug, leading away from the pot
pawMark(566, 962, 1.0, SOIL_D, 0.9);
pawMark(452, 984, 0.95, SOIL_D, 0.8);
pawMark(692, 946, 0.9, SOIL_D, 0.7);

// Soil crumbs flung far and wide, plus fallen petals on the rug
for (const [x, y, r] of [[300, 900, 8], [700, 956, 9], [812, 928, 7], [238, 864, 6],
                         [884, 884, 8], [660, 838, 6]] as const)
  ball(x, y, r, SOIL_D, 0.8);
oval(452, 934, 18, 10, PINK, 0.9);
oval(736, 902, 15, 9, [250, 170, 190], 0.9);
oval(596, 950, 14, 8, PINK, 0.85);

// Sparkles of innocence
glint(150, 420, 20);
glint(560, 380, 16);
glint(916, 520, 18);

// ---- PNG encoder (CRC32 table + zlib deflate, filter 0, 8-bit RGB) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), Buffer.from(data)]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(canvas.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', new Uint8Array(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'entry.png');
fs.writeFileSync(outPath, png);
console.log(`wrote ${outPath} ${W}x${H} ${png.length} bytes`);
