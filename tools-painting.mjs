// Turns one photo into a watercolour painting on cream paper, in the style of IMG_2349.
// usage: npm i sharp && node tools-painting.mjs <photo> <out.jpg>
import sharp from 'sharp';

const [, , SRC, OUT] = process.argv;
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function valueNoise(w, h, cell, seed) {
  const r = rng(seed), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const g = new Float32Array(gw * gh).map(() => r()), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
    let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    out[y * w + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  }
  return out;
}
function fbm(w, h, base, oct, seed) {
  const out = new Float32Array(w * h); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) { const n = valueNoise(w, h, base / 2 ** o, seed + o * 97); for (let i = 0; i < out.length; i++) out[i] += n[i] * amp; tot += amp; amp *= 0.5; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}

// Kuwahara filter: flattens detail into brush-like patches while keeping edges
function kuwahara(src, w, h, r) {
  const W = w + 1, sum = [0, 1, 2].map(() => new Float64Array(W * (h + 1))), sq = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    const row = [0, 0, 0]; let rs = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3, L = src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
      for (let c = 0; c < 3; c++) { row[c] += src[i + c]; sum[c][(y + 1) * W + x + 1] = sum[c][y * W + x + 1] + row[c]; }
      rs += L * L; sq[(y + 1) * W + x + 1] = sq[y * W + x + 1] + rs;
    }
  }
  const box = (a, x0, y0, x1, y1) => a[(y1 + 1) * W + x1 + 1] - a[y0 * W + x1 + 1] - a[(y1 + 1) * W + x0] + a[y0 * W + x0];
  const out = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, bc = null;
    for (const [qx, qy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x0 = Math.max(0, Math.min(x, x + qx * r)), x1 = Math.min(w - 1, Math.max(x, x + qx * r));
      const y0 = Math.max(0, Math.min(y, y + qy * r)), y1 = Math.min(h - 1, Math.max(y, y + qy * r));
      const n = (x1 - x0 + 1) * (y1 - y0 + 1);
      const m = [0, 1, 2].map((c) => box(sum[c], x0, y0, x1, y1) / n);
      const L = m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11;
      const v = box(sq, x0, y0, x1, y1) / n - L * L;
      if (v < best) { best = v; bc = m; }
    }
    const o = (y * w + x) * 3; out[o] = bc[0]; out[o + 1] = bc[1]; out[o + 2] = bc[2];
  }
  return out;
}

const W = 1100;
const base = sharp(SRC).rotate().resize({ width: W });
const { data: raw, info } = await base.clone().modulate({ saturation: 1.25, brightness: 1.08 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width, h = info.height;

// 1. paint: two Kuwahara passes (fine + broad strokes)
let paint = kuwahara(raw, w, h, 4);
paint = kuwahara(paint, w, h, 3);

// 2. soft ink edges (like the fine outlines in the reference)
const edges = await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).greyscale().blur(1.4)
  .convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).linear(-1.6, 255).raw().toBuffer();

// 3. paper, wash mask (couple stays, background dissolves into paper), pigment granulation
const bigN = fbm(w, h, 260, 4, 7), fine = fbm(w, h, 5, 2, 12), gran = fbm(w, h, 3, 1, 21);
const mN = fbm(w, h, Math.max(w, h) / 6, 5, 33), wash = fbm(w, h, 40, 3, 44);
const r = rng(5);
const out = Buffer.alloc(w * h * 3);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x;
  // focus on the couple: heads ~ 25-40% height, figures below
  const dx = (x / w - 0.5) / 0.74, dy = (y / h - 0.52) / 0.64;
  const d = Math.sqrt(dx * dx + dy * dy) + (mN[i] - 0.5) * 0.9;
  const a = Math.max(0, Math.min(1, (0.92 - d) / 0.32));
  const pv = (bigN[i] - 0.5) * 20 + (fine[i] - 0.5) * 18 + (r() - 0.5) * 5;
  const paper = [241 + pv, 228 + pv * 1.05, 202 + pv * 1.15];
  const e = edges[i] / 255, e2 = 0.75 + 0.25 * e;            // soft line work
  for (let c = 0; c < 3; c++) {
    let p = paint[i * 3 + c];
    p = p + (255 - p) * 0.08 + (wash[i] - 0.5) * 26 + (gran[i] - 0.5) * 14;  // watery, uneven pigment
    const img = 255 + (p * e2 - 255) * a;
    out[i * 3 + c] = clamp(paper[c] * img / 255);
  }
}

// 4. pink / plum / lavender wet blooms around the edges, like the reference
const cols = [[194, 48, 122], [166, 76, 166], [142, 108, 196], [224, 122, 168], [182, 138, 216]];
const n = fbm(w, h, Math.max(w, h) / 14, 4, 50), tex = fbm(w, h, 18, 2, 70), rr = rng(99);
const blobs = [];
const anchor = [[0.05, 0.3], [0.95, 0.25], [0.02, 0.62], [0.98, 0.55], [0.1, 0.95], [0.9, 0.97], [0.5, 1.02], [0.3, 0.99], [0.72, 1.0], [0.0, 0.05], [1, 0.08]];
for (const [ax, ay] of anchor) {
  for (let k = 0; k < 3; k++) blobs.push({ x: (ax + (rr() - .5) * .12) * w, y: (ay + (rr() - .5) * .1) * h, rad: (0.05 + rr() * 0.1) * w, col: cols[(rr() * 5) | 0], op: 0.16 + rr() * 0.2 });
  for (let k = 0; k < 7; k++) { const t = rr() * 6.28, dd = (0.06 + rr() * 0.16) * w; blobs.push({ x: ax * w + Math.cos(t) * dd, y: ay * h + Math.sin(t) * dd, rad: (0.002 + rr() * 0.008) * w, col: cols[(rr() * 5) | 0], op: 0.45 + rr() * 0.4, dot: true }); }
}
for (const b of blobs) {
  const R = b.rad * 1.8, x0 = Math.max(0, (b.x - R) | 0), x1 = Math.min(w - 1, (b.x + R) | 0), y0 = Math.max(0, (b.y - R) | 0), y1 = Math.min(h - 1, (b.y + R) | 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, d = Math.hypot(x - b.x, y - b.y) / b.rad + (b.dot ? 0 : (n[i] - 0.5) * 2.2);
    if (d >= 1) continue;
    const rim = b.dot ? 1 : 1 + Math.max(0, (d - 0.75) / 0.25) * 0.5;
    const a = Math.min(0.8, b.op * rim * (0.6 + tex[i] * 0.8));
    for (let c = 0; c < 3; c++) out[i * 3 + c] = clamp(out[i * 3 + c] * (1 - a + a * b.col[c] / 255));
  }
}
await sharp(out, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 86, mozjpeg: true }).toFile(OUT);
console.log('painted', w, h);
