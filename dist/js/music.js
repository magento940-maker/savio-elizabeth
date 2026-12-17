/* ------------------------------------------------------------------
   Soft wedding music, played live in the browser.
   Pachelbel's Canon in D (public domain): strings, harp and a
   cathedral-like reverb. If assets/music/background.mp3 exists, that
   recording is used instead.
   ------------------------------------------------------------------ */
(function () {
  const BPM = 58;
  const BEAT = 60 / BPM;
  const N = (name) => {               // "F#5" -> frequency
    const m = /^([A-G])(#|b)?(\d)$/.exec(name);
    const base = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]];
    const semi = base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) - 4) * 12;
    return 440 * Math.pow(2, semi / 12);
  };

  // 8 chords, two beats each (one 16-beat cycle)
  const CHORDS = [
    ['D3', ['D4', 'F#4', 'A4']], ['A2', ['C#4', 'E4', 'A4']], ['B2', ['D4', 'F#4', 'B4']], ['F#2', ['C#4', 'F#4', 'A4']],
    ['G2', ['D4', 'G4', 'B4']], ['D2', ['D4', 'F#4', 'A4']], ['G2', ['D4', 'G4', 'B4']], ['A2', ['C#4', 'E4', 'A4']],
  ];
  // melodies: [note, beats]
  const half = (arr) => arr.map((n) => [n, 2]);
  const MELODIES = [
    null,
    half(['F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'B4', 'C#5']),
    half(['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'G4', 'E4']),
    ['D4', 'F#4', 'A4', 'G4', 'F#4', 'D4', 'F#4', 'E4', 'D4', 'B3', 'D4', 'A4', 'G4', 'B4', 'A4', 'G4'].map((n) => [n, 1]),
    ['D5', 'C#5', 'D5', 'D4', 'C#4', 'A4', 'E4', 'F#4', 'D4', 'D5', 'C#5', 'B4', 'C#5', 'F#5', 'A5', 'B5',
     'G5', 'F#5', 'E5', 'G5', 'F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'G4', 'F#4', 'E4'].map((n) => [n, 0.5]),
    half(['F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'B4', 'C#5']),
  ];

  let ctx, master, wet, dry, timer, nextTime, cycle = 0, playing = false, audioEl = null, useFile = false;

  function impulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    // decay envelope computed once per 64-sample block (cheap: keeps the first tap instant)
    const env = new Float32Array(Math.ceil(len / 64) + 1);
    for (let k = 0; k < env.length; k++) env[k] = Math.pow(Math.max(0, 1 - (k * 64) / len), decay);
    let s = 22222;  // tiny LCG noise, much faster than Math.random
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 2147483648 - 1) * env[i >> 6]; }
    }
    return buf;
  }

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    const verb = ctx.createConvolver(); verb.buffer = impulse(4.5, 2.6);
    wet = ctx.createGain(); wet.gain.value = 0.55;
    dry = ctx.createGain(); dry.gain.value = 0.7;
    verb.connect(wet).connect(master);
    dry.connect(master);
    dry.verb = verb;
  }
  const out = (node) => { node.connect(dry); node.connect(dry.verb); };

  function pad(freq, t, dur, vol) {          // soft string ensemble
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 1100; f.Q.value = 0.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.5);
    g.gain.setValueAtTime(vol, t + dur - 0.2);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
    [-6, 5].forEach((cents) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = cents;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6; lg.gain.value = 3;
      lfo.connect(lg).connect(o.detune); lfo.start(t); lfo.stop(t + dur + 0.7);
      o.connect(f); o.start(t); o.stop(t + dur + 0.7);
    });
    f.connect(g); out(g);
  }

  function harp(freq, t, vol, len = 2.4) {   // plucked harp / music-box tone
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    [[1, 'triangle', 1], [2, 'sine', 0.25], [3, 'sine', 0.08]].forEach(([mul, type, amp]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = freq * mul; og.gain.value = amp;
      o.connect(og).connect(g); o.start(t); o.stop(t + len + 0.1);
    });
    out(g);
  }

  function lead(freq, t, dur, vol) {          // singing violin-like lead
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2400;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.12, dur * 0.3));
    g.gain.setTargetAtTime(vol * 0.8, t + 0.15, 0.3);
    g.gain.setTargetAtTime(0, t + dur * 0.92, 0.12);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = freq; o2.detune.value = 4;
    const g2 = ctx.createGain(); g2.gain.value = 0.18;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 6;
    lfo.connect(lg); lg.connect(o.detune); lg.connect(o2.detune);
    o.connect(f); o2.connect(g2).connect(f); f.connect(g); out(g);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + dur + 1); });
  }

  function bass(freq, t, dur, vol) {
    const g = ctx.createGain(), o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(vol * 0.35, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.3);
    o.connect(g); out(g); o.start(t); o.stop(t + dur + 0.4);
  }

  function scheduleCycle(t0) {
    const mi = cycle === 0 ? 0 : 1 + ((cycle - 1) % (MELODIES.length - 1));
    CHORDS.forEach(([b, notes], i) => {
      const t = t0 + i * 2 * BEAT;
      bass(N(b), t, 2 * BEAT, 0.22);
      notes.forEach((n) => pad(N(n), t, 2 * BEAT, 0.022));
      // gentle harp arpeggio in eighths
      const arp = [notes[0], notes[1], notes[2], notes[1]];
      for (let k = 0; k < 4; k++) harp(N(arp[k]) * (k === 2 ? 2 : 1), t + k * BEAT / 2, cycle === 0 ? 0.06 : 0.035);
    });
    const mel = MELODIES[mi];
    if (mel) {
      let t = t0;
      mel.forEach(([n, beats]) => {
        if (beats >= 1) lead(N(n), t, beats * BEAT, 0.07);
        else harp(N(n), t, 0.09, 1.6);
        t += beats * BEAT;
      });
    }
    cycle++;
  }

  function tick() {
    while (nextTime < ctx.currentTime + 1.5) {
      scheduleCycle(nextTime);
      nextTime += 16 * BEAT;
    }
  }

  function fade(to, s) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(to, t + s);
  }

  // church bell: inharmonic partials with long decay
  function bell(strike = 0) {
    if (!ctx) setup();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + 0.05 + strike;
    const f0 = 196;
    const g = ctx.createGain(); g.gain.value = 0.5;
    g.connect(ctx.destination); g.connect(dry.verb);
    [[0.5, 0.5, 7], [1, 0.4, 5], [1.19, 0.25, 4], [1.56, 0.2, 3], [2, 0.18, 2.8], [2.51, 0.12, 2.2], [2.66, 0.1, 2], [3.01, 0.08, 1.6], [4.1, 0.05, 1.2]]
      .forEach(([r, a, d]) => {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.frequency.value = f0 * r; o.type = 'sine';
        og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a * 0.3, t + 0.004);
        og.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(og).connect(g); o.start(t); o.stop(t + d + 0.1);
      });
  }

  function startSynth() {
    if (!ctx) setup();
    if (ctx.state === 'suspended') ctx.resume();
    if (!timer) { nextTime = ctx.currentTime + 0.3; tick(); timer = setInterval(tick, 250); }
    fade(0.9, 3);
  }

  // a soft rising harp glissando (used when a lantern is released)
  function chime() {
    if (!ctx) setup();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + 0.05;
    const g = ctx.createGain(); g.gain.value = 1; g.connect(ctx.destination); g.connect(dry.verb);
    ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7'].forEach((n, i) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = N(n);
      og.gain.setValueAtTime(0, t + i * 0.09); og.gain.linearRampToValueAtTime(0.07, t + i * 0.09 + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 2.2);
      o.connect(og).connect(g); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 2.3);
    });
  }

  // Starting the audio device is slow (~300 ms). Do it while the page loads, suspended,
  // so the tap that opens the window only has to resume it and nothing stalls.
  try { setup(); } catch (e) { ctx = null; }

  window.WeddingMusic = {
    bell,
    chime,
    get playing() { return playing; },
    async play() {
      playing = true;
      if (!ctx) setup();
      if (ctx.state === 'suspended') ctx.resume();
      if (audioEl === null) {
        audioEl = new Audio('assets/music/background.mp3');
        audioEl.loop = true; audioEl.volume = 0.6;
        try { await audioEl.play(); useFile = true; return; } catch (e) { audioEl = false; }
      } else if (useFile) { audioEl.play(); return; }
      startSynth();
    },
    pause() {
      playing = false;
      if (useFile) { audioEl.pause(); return; }
      if (ctx) { fade(0, 0.8); setTimeout(() => { if (!playing) { clearInterval(timer); timer = null; } }, 900); }
    },
  };
})();
