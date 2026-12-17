(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // deterministic random so the artwork is the same on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const R = (a, b) => a + rnd() * (b - a);
  const f = (n) => Math.round(n * 10) / 10;

  /* =================================================================
     1. The window — minimal gold line art with a few climbing roses
     ================================================================= */
  (function dressWindow() {
    const svg = $('#winDress');
    seed = 5;
    const arch = (r, y0 = 572) => `M${200 - r} ${y0}V200A${r} ${r} 0 0 1 ${200 + r} 200V${y0}`;
    let s = '';
    // frame: a fine double arch, an outer hairline, keystone cross and sill
    s += `<path class="ln" pathLength="1" d="${arch(146)}"/>`;
    s += `<path class="ln" pathLength="1" d="${arch(154)}"/>`;
    s += `<path class="ln faint" pathLength="1" d="${arch(166, 560)}"/>`;
    s += `<path class="ln" pathLength="1" d="M200 22V44M192 30H208"/>`;
    s += `<path class="ln" pathLength="1" d="M30 572H370M38 580H362"/>`;
    s += `<path class="ln faint" pathLength="1" d="M150 596H250"/><circle class="dot" cx="200" cy="596" r="2"/>`;
    // a climbing rose up the lower left of the frame
    const stem = [[48, 590], [20, 500], [64, 440], [30, 330]];
    s += `<path class="ln" pathLength="1" d="M${stem[0]}C${stem[1]} ${stem[2]} ${stem[3]}"/>`;
    for (let t = .1; t < .95; t += .12) {
      const p = cubic(...stem, t), q = cubic(...stem, t + .01), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      s += lineLeaf(p[0], p[1], R(14, 22), a + (Math.round(t * 9) % 2 ? 1 : -1) * R(.8, 1.1));
    }
    s += lineRose(30, 330, 14) + lineRose(52, 470, 10);
    s += `<circle class="dot" cx="40" cy="300" r="1.8"/><circle class="dot" cx="62" cy="452" r="1.6"/>`;
    // a small spray over the upper right of the arch
    const spray = [[270, 52], [320, 50], [350, 90], [352, 140]];
    s += `<path class="ln" pathLength="1" d="M${spray[0]}C${spray[1]} ${spray[2]} ${spray[3]}"/>`;
    for (let t = .15; t < .9; t += .17) {
      const p = cubic(...spray, t), q = cubic(...spray, t + .01), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      s += lineLeaf(p[0], p[1], R(12, 18), a + (Math.round(t * 7) % 2 ? 1 : -1) * R(.8, 1.1));
    }
    s += lineRose(352, 140, 11);
    svg.innerHTML = s;
  })();

  /* =================================================================
     2. Opening sequence
     ================================================================= */
  const intro = $('#intro'), win = $('#win'), musicBtn = $('#musicBtn');
  let opened = false;
  function petalBurst() {
    const host = $('#winPetals'), cols = ['#f3a3b6', '#e46f8b', '#fff1e0', '#f8b98f', '#cf3550'];
    for (let i = 0; i < 30; i++) {
      const s = document.createElement('i'); s.className = 'petal';
      const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 260;
      s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 40}px;--r:${Math.random() * 720 - 360}deg;--dl:${Math.random() * .5}s;--c:${cols[i % cols.length]}`;
      host.appendChild(s);
    }
  }
  function open() {
    if (opened) return; opened = true;
    win.classList.add('is-open'); intro.classList.add('is-open');
    try { WeddingMusic.bell(0.2); } catch (e) {}
    try { WeddingMusic.play(); } catch (e) {}
    setTimeout(petalBurst, 150);
    // glide through the window while it is still opening: no pause
    setTimeout(() => intro.classList.add('is-zoom'), 350);
    setTimeout(() => {
      intro.classList.add('is-gone');
      document.body.classList.remove('is-locked');
      document.body.classList.add('is-in');
      startEmbers();
    }, 750);
    setTimeout(() => intro.remove(), 1800);
  }
  intro.addEventListener('click', open);
  document.addEventListener('keydown', (e) => { if (!opened && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } });

  musicBtn.addEventListener('click', () => {
    const on = !WeddingMusic.playing;
    on ? WeddingMusic.play() : WeddingMusic.pause();
    musicBtn.setAttribute('aria-pressed', String(on));
    musicBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  });

  /* =================================================================
     3. Hero botanical line art (gold climbing roses)
     ================================================================= */
  function lineRose(x, y, r) {
    let d = '';
    for (let i = 0; i <= 44; i++) {
      const t = i / 44, a = t * Math.PI * 4.2, rr = r * (.12 + .88 * t);
      d += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr * .86);
    }
    let s = `<path class="ln" pathLength="1" d="${d}"/>`;
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2.1 + .4, a1 = a0 + 1.9;
      s += `<path class="ln" pathLength="1" d="M${f(x + Math.cos(a0) * r * 1.05)} ${f(y + Math.sin(a0) * r)} Q${f(x + Math.cos((a0 + a1) / 2) * r * 1.6)} ${f(y + Math.sin((a0 + a1) / 2) * r * 1.5)} ${f(x + Math.cos(a1) * r * 1.05)} ${f(y + Math.sin(a1) * r)}"/>`;
    }
    return s;
  }
  function lineLeaf(x, y, len, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), n = len * .32;
    const tx = x + c * len, ty = y + s * len, mx = x + c * len / 2, my = y + s * len / 2;
    return `<path class="ln" pathLength="1" d="M${f(x)} ${f(y)}Q${f(mx - s * n)} ${f(my + c * n)} ${f(tx)} ${f(ty)}Q${f(mx + s * n)} ${f(my - c * n)} ${f(x)} ${f(y)}M${f(x)} ${f(y)}L${f(tx - c * len * .2)} ${f(ty - s * len * .2)}"/>`;
  }
  function cubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
  }
  function botanical(svg, s0) {
    seed = s0;
    const stems = [
      [[0, 40], [140, 30], [230, 110], [360, 90]],
      [[30, 0], [50, 150], [120, 230], [100, 380]],
      [[0, 150], [80, 160], [150, 230], [200, 300]],
      [[150, 0], [180, 50], [240, 40], [300, 10]],
    ];
    let out = '';
    stems.forEach((st, si) => {
      out += `<path class="ln" pathLength="1" d="M${st[0]}C${st[1]} ${st[2]} ${st[3]}"/>`;
      for (let t = .12; t < .92; t += .11) {
        const p = cubic(...st, t), q = cubic(...st, t + .01), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        out += lineLeaf(p[0], p[1], R(18, 30), ang + (Math.round(t * 9) % 2 ? 1 : -1) * R(.7, 1.1));
        if (rnd() < .3) out += `<circle class="dot" cx="${f(p[0] + R(-10, 10))}" cy="${f(p[1] + R(-10, 10))}" r="${f(R(1.2, 2.4))}"/>`;
      }
      const e = st[3];
      out += lineRose(e[0], e[1], si < 2 ? 22 : 15);
      const m = cubic(...st, .55);
      if (si < 2) out += lineRose(m[0] + 18, m[1] + 14, 12);
    });
    svg.innerHTML = out;
  }
  botanical($('#botTL'), 11);
  botanical($('#botBR'), 29);

  /* =================================================================
     4. The church bell
     ================================================================= */
  $$('#church .d path, #church .d circle, #church path.d').forEach((p) => p.setAttribute('pathLength', 1));
  const church = $('#church'), tower = $('#bellTower'), bell = $('.bell', tower);
  function ring() {
    bell.classList.remove('is-ringing'); void bell.getBoundingClientRect(); bell.classList.add('is-ringing');
    try { WeddingMusic.bell(0); } catch (e) {}
  }
  tower.addEventListener('click', ring);
  tower.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ring(); } });

  /* =================================================================
     5. Scroll reveals, countdown, calendar, lightbox
     ================================================================= */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -30px 0px' });
  $$('.reveal').forEach((e, i) => { e.style.transitionDelay = (i % 3) * 0.1 + 's'; io.observe(e); });
  io.observe(church);

  const EVENT = new Date('2027-01-04T12:30:00+05:30');
  const cd = $('#countdown'), pad = (n) => String(n).padStart(2, '0');
  function tick() {
    let ms = EVENT - Date.now();
    if (ms <= 0) { cd.hidden = true; $('#countdownDone').hidden = false; return; }
    const d = Math.floor(ms / 864e5); ms -= d * 864e5;
    const h = Math.floor(ms / 36e5); ms -= h * 36e5;
    const m = Math.floor(ms / 6e4); ms -= m * 6e4;
    $('[data-k="d"]', cd).textContent = pad(d); $('[data-k="h"]', cd).textContent = pad(h);
    $('[data-k="m"]', cd).textContent = pad(m); $('[data-k="s"]', cd).textContent = pad(Math.floor(ms / 1e3));
  }
  tick(); setInterval(tick, 1000);

  const title = 'Betrothal of Elizabeth Thomas & Dr. Savio Wilson';
  const details = "Betrothal at 12:30 PM, St. Mary's Forane Church, Athirampuzha. Lunch follows at St. Mary's Parish Hall, Athirampuzha. Contact: Linto Thomas, 7510853049";
  const where = "St. Mary's Forane Church, Athirampuzha, Kottayam, Kerala";
  $('#gcalBtn').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title)
    + '&dates=20270104T070000Z/20270104T100000Z&details=' + encodeURIComponent(details) + '&location=' + encodeURIComponent(where);
  $('#icsBtn').addEventListener('click', () => {
    const esc = (s) => s.replace(/([,;\\])/g, '\\$1');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elizabeth & Savio//Betrothal//EN', 'BEGIN:VEVENT',
      'UID:betrothal-elizabeth-savio-20270104@invite', 'DTSTAMP:20261217T000000Z', 'DTSTART:20270104T070000Z', 'DTEND:20270104T100000Z',
      'SUMMARY:' + esc(title), 'DESCRIPTION:' + esc(details), 'LOCATION:' + esc(where),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Betrothal tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'Elizabeth-Savio-Betrothal.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });

  const frames = $$('.frame'), lb = $('#lightbox'), lbImg = $('img', lb);
  let idx = 0;
  const show = (i) => { idx = (i + frames.length) % frames.length; const im = $('img', frames[idx]); lbImg.src = im.dataset.full || im.src; lbImg.alt = im.alt; };
  const close = () => { lb.hidden = true; frames[idx].focus(); };
  frames.forEach((fr, i) => fr.addEventListener('click', () => { show(i); lb.hidden = false; $('.lightbox__close', lb).focus(); }));
  $('.lightbox__close', lb).addEventListener('click', close);
  $('.lightbox__prev', lb).addEventListener('click', (e) => { e.stopPropagation(); show(idx - 1); });
  $('.lightbox__next', lb).addEventListener('click', (e) => { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(idx - 1); else if (e.key === 'ArrowRight') show(idx + 1);
  });
  let tx = 0;
  lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); });

  /* =================================================================
     7. Rising gold dust
     ================================================================= */
  const cv = $('#embers'), cx = cv.getContext('2d');
  let W, H, D, parts = [], running = false;
  function resize() { D = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * D; H = cv.height = innerHeight * D; }
  const ember = (y) => ({ x: Math.random() * W, y: y ?? H + 10, r: (0.6 + Math.random() * 1.4) * D, vy: -(0.15 + Math.random() * 0.3) * D, sw: Math.random() * 6.28, sws: 0.004 + Math.random() * 0.01, a: 0.2 + Math.random() * 0.45 });
  function startEmbers() {
    if (reduced || running) return; running = true;
    resize(); addEventListener('resize', resize);
    const n = innerWidth < 700 ? 14 : 26;
    for (let i = 0; i < n; i++) parts.push(ember(Math.random() * H));
    requestAnimationFrame(loop);
  }
  function loop() {
    cx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.sw += p.sws; p.x += Math.sin(p.sw) * 0.3 * D; p.y += p.vy;
      if (p.y < -10) Object.assign(p, ember());
      const alpha = p.a * Math.min(1, p.y / (H * 0.25));
      const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `rgba(255, 226, 160, ${alpha})`); g.addColorStop(1, 'rgba(255, 200, 120, 0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 4, 0, 6.28); cx.fill();
    }
    requestAnimationFrame(loop);
  }
})();
