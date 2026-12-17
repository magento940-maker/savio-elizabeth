# Elizabeth & Savio — Betrothal Invitation

**Concept:** a cathedral at twilight in midnight blue, ivory and gold. The site opens on a minimal gold line-art window that swings open into warm light. Beyond it are a watercolour portrait, gold botanical line art, a heartbeat motif for the medical couple, and a gold line drawing of St. Mary's Forane Church in Athirampuzha.

A static site with no build step: plain HTML, CSS and JavaScript. Open `index.html` directly, or host the folder anywhere (GitHub Pages, Netlify, Vercel or Cloudflare Pages).

## Files
- `index.html`: all content
- `css/style.css`: styles and animations
- `js/main.js`: the window opening, botanical art, church bell (tap the bell tower to ring it), countdown, calendar buttons and gallery lightbox
- `js/music.js`: background music. Pachelbel's *Canon in D* (public domain) is played live in the browser with strings, harp and church reverb. To use a recording instead, save it as `assets/music/background.mp3`.
- `assets/photos/`: the photos with a soft, warm colour grade
- `tools-painting.mjs`: turns a photo into a watercolour painting (the hero now uses the supplied painting `painted-hero.jpg`)
- `tools-frames.mjs`: builds the gallery images `frame-*.jpg` (heads centred below the arch) and the hero crop `painted-hero-crop.jpg`; the lightbox opens the originals `photo-*.jpg`
- `tools-photos.mjs`: the script that grades the photos (`npm i sharp`, then `node tools-photos.mjs "<photos folder>" assets/photos`)

## Before sharing
- WhatsApp link previews need an absolute image URL. After hosting, change `og:image` in `index.html` to the full address.
