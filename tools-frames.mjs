// Builds gallery frame images (3:4.6) with the couple's heads centred below the arch,
// gaps filled with a blurred copy of the same photo, plus the hero crop.
import sharp from 'sharp';
const D = new URL('./assets/photos/', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const W = 900, H = 1380, FEATHER = 60;

// cx, cy: centre of the two heads (fractions of the source); s: image width / frame width;
// ty: where the head centre lands in the frame (fraction of height)
const jobs = [
  { f: 'photo-2359', cx: 0.36, cy: 0.23, s: 1.3, ty: 0.38 },
  { f: 'photo-2350', cx: 0.59, cy: 0.30, s: 1.84, ty: 0.40, sky: [0.02, 0.02, 0.4, 0.25] },
  { f: 'photo-2347', cx: 0.45, cy: 0.36, s: 1.3, ty: 0.42 },
  { f: 'photo-2351', cx: 0.50, cy: 0.23, s: 1.25, ty: 0.36 },
];

for (const j of jobs) {
  const src = D + j.f + '.jpg';
  const m = await sharp(src).metadata();
  const iw = Math.round(W * j.s), ih = Math.round(iw * m.height / m.width);
  const left = Math.round(W / 2 - j.cx * iw), top = Math.round(H * j.ty - j.cy * ih);
  // visible part of the resized image
  const x0 = Math.max(0, -left), y0 = Math.max(0, -top);
  const x1 = Math.min(iw, W - left), y1 = Math.min(ih, H - top);
  const vw = x1 - x0, vh = y1 - y0, ox = left + x0, oy = top + y0;
  const { data } = await sharp(src).resize(iw, ih).extract({ left: x0, top: y0, width: vw, height: vh }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // feather only the edges that sit inside the frame (where the blurred fill shows)
  const fl = ox > 0, fr = ox + vw < W, ft = oy > 0, fb = oy + vh < H;
  for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) {
    let a = 1;
    if (fl) a = Math.min(a, x / FEATHER); if (fr) a = Math.min(a, (vw - 1 - x) / FEATHER);
    if (ft) a = Math.min(a, y / FEATHER); if (fb) a = Math.min(a, (vh - 1 - y) / FEATHER);
    a = Math.max(0, Math.min(1, a)); a = a * a * (3 - 2 * a);
    data[(y * vw + x) * 4 + 3] = Math.round(255 * a);
  }
  const fg = await sharp(data, { raw: { width: vw, height: vh, channels: 4 } }).png().toBuffer();
  // fill: the photo's own edges mirrored outwards, then blurred (sky continues as sky)
  const pl = Math.max(0, left), pt = Math.max(0, top), pr = Math.max(0, W - (left + iw)), pb = Math.max(0, H - (top + ih));
  const ext = await sharp(src).resize(iw, ih).extend({ left: pl, top: pt, right: pr, bottom: pb, extendWith: 'mirror' }).toBuffer();
  const bg = j.sky ? await sharp(src).extract({ left: Math.round(j.sky[0] * m.width), top: Math.round(j.sky[1] * m.height), width: Math.round(j.sky[2] * m.width), height: Math.round(j.sky[3] * m.height) }).resize(W, H, { fit: "cover" }).blur(30).toBuffer() : await sharp(ext).extract({ left: pl + left > 0 ? 0 : -left, top: pt + top > 0 ? 0 : -top, width: W, height: H }).blur(24).toBuffer();
  await sharp(bg).composite([{ input: fg, left: ox, top: oy }]).jpeg({ quality: 84, mozjpeg: true }).toFile(D + 'frame-' + j.f.slice(6) + '.jpg');
  console.log(j.f, { left, top, iw, ih });
}

// hero: crop the supplied painting around the two heads (3:4.2)
await sharp(D + 'painted-hero.jpg').extract({ left: 440, top: 330, width: 760, height: 1064 }).jpeg({ quality: 86, mozjpeg: true }).toFile(D + 'painted-hero-crop.jpg');

