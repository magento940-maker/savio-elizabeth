// Gives every photo the same soft, warm "film" grade with a gentle vignette.
// usage: npm i sharp && node tools-photos.mjs "<source folder>" assets/photos
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [, , SRC, OUT] = process.argv;
fs.mkdirSync(OUT, { recursive: true });

for (const f of fs.readdirSync(SRC).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
  const id = f.split('.')[0].toLowerCase().replace('img_', 'photo-');
  const img = sharp(path.join(SRC, f)).rotate().resize({ width: 1600, height: 1600, fit: 'inside' });
  const { info } = await img.clone().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  if (id === 'photo-2349') { // already a painting: keep it as is
    await img.jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, id + '.jpg'));
    continue;
  }
  const vignette = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><radialGradient id="v" cx="50%" cy="45%" r="75%">
      <stop offset="55%" stop-color="#fff"/><stop offset="100%" stop-color="#b9a48c"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#v)"/></svg>`);
  await img
    .modulate({ saturation: 0.86, brightness: 1.03 })
    .recomb([[1.03, 0.03, 0], [0.01, 1.0, 0.01], [0, 0.03, 0.93]]) // warm highlights
    .linear(0.9, 14)                                              // lifted, creamy blacks
    .composite([{ input: vignette, blend: 'multiply' }])
    .sharpen({ sigma: 0.6 })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(OUT, id + '.jpg'));
  console.log('graded', id, w, h);
}
