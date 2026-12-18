// Original score for Launch Logger, synthesized live with Web Audio (no recordings).
// title: a slow harp-and-flute theme in A minor for the home screen. town, meadow, hop, stroll: bouncy everyday screens. clash: plays while a Bey is loaded.
// battle: a four-beat fanfare, then a driving D-minor loop. win: a short major flourish.
(() => {
  const $ = id => document.getElementById(id);
  let ctx = null, master = null, cur = null, want = null, timer = null, unlocked = false;
  const on = () => { try { return window.LL ? !LL.cfg.mute && LL.cfg.music !== false : true; } catch (e) { return true; } };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* ---------- voices ---------- */
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); }
  function osc(type, m, t, dur, peak, a, cut) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(m);
    let node = o; if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); node = f; }
    node.connect(g); g.connect(master); env(g, t, a, peak, dur); o.start(t); o.stop(t + dur + .05);
  }
  const V = {
    // zen and lock-in: slow swells, soft bells and a felt pulse. Nothing sharp, nothing that asks for attention.
    swell: (m, t, d) => { [[0, .05], [.06, .035], [-12, .04]].forEach(([k, p]) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz(m + k); f.type = 'lowpass'; f.frequency.value = 620; o.connect(f).connect(g).connect(master); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + d * .4); g.gain.linearRampToValueAtTime(.0001, t + d); o.start(t); o.stop(t + d + .05); }); },
    bowl: (m, t) => { [[1, .12, 6], [2.76, .035, 3.4], [5.4, .012, 1.6]].forEach(([r, p, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m) * r; o.connect(g).connect(master); env(g, t, .03, p, d); o.start(t); o.stop(t + d + .05); }); },
    drone: (m, t, d) => { osc('sine', m, t, d * 1.15, .16, d * .3); },
    thud: (m, t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(68, t + .12); o.connect(g).connect(master); env(g, t, .012, .34, .34); o.start(t); o.stop(t + .4); },
    felt: (m, t, d) => { osc('triangle', m, t, .42, .075, .012, 850); },
    tick: (m, t) => noise(t, .03, .012, 6000),
    harp: (m, t, d) => { osc('triangle', m, t, Math.max(d, 1.2), .16, .005); osc('sine', m + 12, t, .6, .04, .005); },
    flute: (m, t, d) => { osc('sine', m, t, d, .13, .12); osc('triangle', m, t, d, .03, .15); },
    pad: (m, t, d) => { osc('sawtooth', m, t, d, .025, .4, 900); },
    bass: (m, t, d) => { osc('triangle', m, t, d, .22, .01, 700); },
    brass: (m, t, d) => { osc('sawtooth', m, t, d, .09, .02, 1800); osc('square', m - 12, t, d, .03, .02, 900); },
    lead: (m, t, d) => { osc('square', m, t, d, .06, .01, 2400); osc('sawtooth', m + .08, t, d, .04, .01, 2000); },
    kick: (m, t) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .15); o.connect(g).connect(master); env(g, t, .002, .5, .2); o.start(t); o.stop(t + .25); },
    snare: (m, t) => noise(t, .14, .22, 1800),
    hat: (m, t) => noise(t, .04, .06, 7000),
    // bright and bouncy for the everyday screens: a mallet, a little bell, an oom-pah bass and a soft shaker
    pluck: (m, t) => { osc('sine', m, t, .34, .13, .004); osc('triangle', m + 12, t, .14, .03, .003); },
    bell: (m, t, d) => { osc('sine', m, t, Math.max(.5, d), .085, .004); osc('sine', m + 24, t, .22, .016, .003); },
    oom: (m, t, d) => { osc('triangle', m, t, Math.max(.22, d * .8), .2, .006, 650); },
    tap: (m, t) => noise(t, .025, .03, 8000),
    // the loaded theme: short string stabs
    str: (m, t, d) => { osc('sawtooth', m, t, Math.min(.32, d), .05, .008, 2300); osc('sawtooth', m + .1, t, Math.min(.32, d), .035, .008, 1800); },
    timp: (m, t, d) => { osc('sine', m, t, d, .4, .005); noise(t, .08, .1, 400); }
  };
  let nbuf = null;
  function noise(t, d, peak, hp) {
    if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nbuf; f.type = 'highpass'; f.frequency.value = hp;
    s.connect(f).connect(g).connect(master); env(g, t, .002, peak, d); s.start(t); s.stop(t + d + .02);
  }

  /* ---------- score ---------- */
  // each event: [step, midi, lengthInSteps, voice]
  function seq(notes, voice, oct = 0) { const out = []; let s = 0; notes.forEach(([m, l]) => { if (m != null) out.push([s, m + oct, l, voice]); s += l; }); return out; }
  const TITLE = (() => {
    const arps = [[57, 64, 69, 72, 76, 72, 69, 64], [53, 60, 65, 69, 72, 69, 65, 60], [50, 57, 62, 65, 69, 65, 62, 57], [52, 59, 64, 68, 71, 68, 64, 59],
      [48, 55, 60, 64, 67, 64, 60, 55], [55, 62, 67, 71, 74, 71, 67, 62], [57, 64, 69, 72, 76, 72, 69, 64], [52, 59, 64, 68, 71, 68, 64, 59]];
    const ev = [];
    arps.forEach((a, bar) => { a.forEach((m, i) => ev.push([bar * 8 + i, m, 2, 'harp'])); ev.push([bar * 8, a[0] - 12, 8, 'bass']); ev.push([bar * 8, a[2], 8, 'pad']); });
    const mel = [[null, 8], [76, 4], [74, 2], [72, 2], [72, 6], [69, 2], [74, 4], [72, 2], [69, 2], [68, 8], [72, 4], [74, 2], [76, 2], [79, 6], [77, 2], [76, 4], [72, 4]];
    return { bpm: 76, sub: 2, len: 64, intro: [], loop: ev.concat(seq(mel, 'flute').filter(e => e[0] < 64)) };
  })();
  const BATTLE = (() => {
    // fanfare: dun, dun, dun... DUNNN (16th steps, 150 bpm)
    const intro = []; const chord = [62, 65, 69, 74];
    [[0, 2], [4, 2], [6, 2], [8, 8]].forEach(([s, l]) => { chord.forEach(m => intro.push([s, m, l, 'brass'])); intro.push([s, 38, l, 'timp']); });
    [[12, 1], [13, 1], [14, 1], [15, 1]].forEach(([s]) => intro.push([s, 0, 1, 'snare']));
    const ev = [], roots = [38, 34, 36, 33], pads = [[62, 65, 69], [58, 62, 65], [60, 64, 67], [61, 64, 69]];
    roots.forEach((r, bar) => {
      const b = bar * 16; [0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 0, 12, 7, 12].forEach((o, i) => ev.push([b + i, r + o, 1, 'bass']));
      pads[bar].forEach(m => ev.push([b, m, 16, 'pad']));
      [0, 8].forEach(s => ev.push([b + s, 0, 1, 'kick'])); [4, 12].forEach(s => ev.push([b + s, 0, 1, 'snare']));
      for (let s = 0; s < 16; s += 2) ev.push([b + s, 0, 1, 'hat']);
    });
    const N = null, mel = [[74, 2], [74, 2], [77, 2], [76, 2], [74, 2], [72, 2], [74, 4], [70, 4], [72, 2], [74, 2], [77, 2], [74, 2], [72, 2], [70, 2],
      [72, 2], [72, 2], [76, 2], [74, 2], [72, 2], [70, 2], [72, 4], [73, 4], [76, 4], [79, 2], [77, 2], [76, 2], [73, 2]];
    return { bpm: 150, sub: 4, len: 64, intro, introLen: 16, loop: ev.concat(seq(mel, 'lead')) };
  })();
  const WIN = { bpm: 150, sub: 4, len: 0, intro: [[0, 62, 1, 'brass'], [1, 66, 1, 'brass'], [2, 69, 1, 'brass'], [3, 74, 1, 'brass'], [4, 62, 12, 'brass'], [4, 66, 12, 'brass'], [4, 69, 12, 'brass'], [4, 74, 12, 'brass'], [4, 38, 12, 'timp'], [4, 78, 12, 'flute']], introLen: 16, loop: [] };
  // boss phases: the battle theme, darker and faster each phase
  const shift = (tr, k, bpm) => ({ ...tr, bpm, intro: [], introLen: 0, loop: tr.loop.map(e => { const x = e.slice(); if (typeof x[1] === 'number' && x[3] !== 'kick' && x[3] !== 'snare' && x[3] !== 'hat') x[1] += k; return x; }) });
  // ZEN: 48 bpm, open fifths and a few bowl notes from one scale, so nothing ever clashes or resolves loudly
  const ZEN = (() => { const ev = [];
    [[45, [57, 64, 71]], [41, [57, 60, 67]], [48, [55, 64, 71]], [43, [55, 62, 69]]].forEach(([r, ch], bar) => { const b = bar * 16; ev.push([b, r, 16, 'drone']); ch.forEach((m, i) => ev.push([b + i * 2, m, 15, 'swell'])); });
    [[3, 76], [11, 71], [22, 72], [29, 79], [37, 76], [46, 74], [53, 69], [60, 71]].forEach(([s, m]) => ev.push([s, m, 8, 'bowl']));
    return { bpm: 48, sub: 2, len: 64, intro: [], loop: ev }; })();
  // LOCK-IN: a steady heartbeat at 72 bpm with a quiet repeating figure. Same pattern every bar, so the mind can stop following it
  const LOCKIN = (() => { const ev = [];
    [[38, [62, 69, 65, 69]], [38, [62, 69, 64, 69]], [34, [58, 65, 62, 65]], [36, [60, 67, 64, 67]]].forEach(([r, f], bar) => { const b = bar * 16; ev.push([b, r, 16, 'drone']); ev.push([b, f[0], 16, 'swell']); ev.push([b, f[1], 16, 'swell']);
      [0, 4, 8, 12].forEach(s => ev.push([b + s, 0, 1, 'thud'])); for (let s = 0; s < 16; s += 2) { ev.push([b + s, f[(s / 2) % 4], 1, 'felt']); ev.push([b + s + 1, 0, 1, 'tick']); } });
    return { bpm: 72, sub: 4, len: 64, intro: [], loop: ev }; })();
  /* ---------- everyday screens: original bouncy tunes, light and happy ---------- */
  // mk: chords are [bass root, [chord tones]] per bar, melody is [midi, eighths] pairs, three = waltz time
  function mk(bpm, chords, mel, three) { const B = three ? 6 : 8, ev = [];
    chords.forEach(([r, ch], bar) => { const b = bar * B; if (three) { ev.push([b, r, 2, 'oom']); [2, 4].forEach(s => ch.forEach(m => ev.push([b + s, m, 1, 'pluck']))); }
      else { [0, 4].forEach(s => ev.push([b + s, r, 2, 'oom'])); [2, 6].forEach(s => ev.push([b + s, r + 7, 2, 'oom'])); [1, 3, 5, 7].forEach(s => ch.forEach(m => ev.push([b + s, m, 1, 'pluck']))); }
      for (let s = 0; s < B; s++) ev.push([b + s, 0, 1, 'tap']); });
    return { bpm, sub: 2, len: chords.length * B, intro: [], loop: ev.concat(seq(mel, 'bell')) }; }
  const TOWN = mk(128, [[36, [64, 67]], [33, [64, 69]], [41, [65, 69]], [43, [67, 71]], [36, [64, 67]], [33, [64, 69]], [38, [65, 69]], [43, [67, 71]]],
    [[76, 1], [79, 1], [84, 2], [83, 1], [81, 1], [79, 2], [81, 1], [79, 1], [76, 2], [72, 1], [74, 1], [76, 2], [77, 1], [81, 1], [84, 2], [81, 1], [77, 1], [81, 2], [79, 3], [77, 1], [76, 2], [74, 2],
     [76, 1], [79, 1], [84, 2], [86, 1], [84, 1], [83, 2], [84, 1], [81, 1], [76, 2], [81, 1], [83, 1], [84, 2], [86, 2], [84, 1], [81, 1], [77, 2], [81, 2], [79, 2], [83, 2], [86, 2], [null, 2]]);
  const STROLL = mk(100, [[43, [71, 74]], [40, [67, 71]], [36, [64, 67]], [38, [66, 69]], [43, [71, 74]], [40, [67, 71]], [33, [64, 69]], [38, [66, 72]]],
    [[71, 2], [74, 1], [79, 3], [76, 2], [74, 1], [71, 3], [72, 2], [76, 1], [79, 2], [76, 1], [78, 2], [76, 1], [74, 3], [71, 2], [74, 1], [79, 2], [81, 1], [83, 3], [79, 2], [76, 1], [81, 2], [76, 1], [72, 2], [76, 1], [74, 3], [78, 2], [81, 1]], true);
  const HOP = mk(144, [[38, [66, 69]], [35, [66, 71]], [43, [67, 71]], [45, [69, 73]], [38, [66, 69]], [42, [69, 73]], [43, [67, 71]], [45, [69, 73]]],
    [[78, 1], [81, 1], [86, 1], [81, 1], [78, 1], [81, 1], [86, 2], [86, 1], [85, 1], [83, 2], [78, 1], [83, 1], [86, 2], [79, 1], [83, 1], [86, 2], [83, 1], [79, 1], [83, 2], [81, 2], [85, 2], [88, 2], [null, 2],
     [78, 1], [81, 1], [86, 1], [88, 1], [90, 2], [88, 1], [86, 1], [85, 2], [81, 2], [78, 2], [85, 2], [83, 1], [86, 1], [79, 2], [83, 1], [86, 1], [88, 2], [81, 3], [85, 1], [88, 2], [81, 2]]);
  const MEADOW = shift(TOWN, 5, 118);
  /* ---------- a Bey is loaded: serious battle music, E minor, driving strings and brass ---------- */
  const CLASH = (() => { const ev = [], bars = [[40, [64, 67, 71]], [36, [64, 67, 72]], [38, [66, 69, 74]], [35, [63, 66, 71]], [40, [64, 67, 71]], [36, [64, 67, 72]], [33, [64, 69, 72]], [35, [63, 66, 71]]];
    bars.forEach(([r, ch], bar) => { const b = bar * 16; [0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 0, 12, 0, 10, 12, 7].forEach((o, i) => ev.push([b + i, r + o, 1, 'bass']));
      [0, 3, 6, 10, 12].forEach(s => ch.forEach(m => ev.push([b + s, m, 2, 'str']))); ch.forEach(m => ev.push([b, m - 12, 16, 'pad']));
      ev.push([b, r - 12 + 12, 4, 'timp']); [0, 8, 11].forEach(s => ev.push([b + s, 0, 1, 'kick'])); [4, 12].forEach(s => ev.push([b + s, 0, 1, 'snare'])); for (let s = 0; s < 16; s++) ev.push([b + s, 0, 1, 'hat']); });
    const mel = [[76, 6], [71, 2], [76, 2], [78, 2], [79, 4], [79, 6], [78, 2], [76, 4], [72, 4], [74, 6], [69, 2], [74, 2], [76, 2], [78, 4], [75, 8], [78, 4], [71, 4],
      [76, 4], [79, 4], [83, 6], [81, 2], [79, 4], [76, 4], [72, 4], [76, 4], [81, 6], [79, 2], [78, 4], [76, 4], [75, 6], [76, 2], [78, 8]];
    return { bpm: 168, sub: 4, len: 128, intro: [], loop: ev.concat(seq(mel, 'brass')) }; })();
  const TRACKS = { town: TOWN, stroll: STROLL, hop: HOP, meadow: MEADOW, clash: CLASH,  zen: ZEN, lockin: LOCKIN, title: TITLE, battle: BATTLE, win: WIN, phase2: shift(BATTLE, -3, 168), phase3: shift(BATTLE, -5, 186) };
  let bossPh = 0;

  /* ---------- scheduler ---------- */
  function play(name) {
    stop(); const tr = TRACKS[name]; if (!tr || !ctx) return;
    const stepS = 60 / tr.bpm / tr.sub; let t0 = ctx.currentTime + .08, step = 0;
    const introLen = tr.introLen || 0;
    cur = { name, tr, stepS, t0, step };
    master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(.0001, ctx.currentTime); master.gain.linearRampToValueAtTime(vol(), ctx.currentTime + (name === 'zen' || name === 'lockin' ? 3 : .4));
    timer = setInterval(() => {
      const horizon = ctx.currentTime + .25;
      while (cur.t0 + cur.step * stepS < horizon) {
        const s = cur.step, t = cur.t0 + s * stepS;
        if (s < introLen) tr.intro.forEach(e => { if (e[0] === s) V[e[3]](e[1], t, e[2] * stepS); });
        else if (tr.len) { const ls = (s - introLen) % tr.len; tr.loop.forEach(e => { if (e[0] === ls) V[e[3]](e[1], t, e[2] * stepS); }); }
        else if (s >= introLen + 24) { stop(); return; }
        cur.step++;
      }
    }, 60);
  }
  const vol = () => .8;
  function stop() { clearInterval(timer); timer = null; if (ctx && master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(.0001, ctx.currentTime, .15); } cur = null; }
  // iPhone: Web Audio is muted by the silent switch unless the page plays as media, and it
  // only starts from a real tap (touchend/click). So: ask for the playback session, keep a
  // silent looping <audio> going, and resume the context on every tap until it runs.
  let keep = null, an = null, hold = 0, zf = null, zOn = false;
  function silentWav() { const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    let s = ''; b.forEach(x => s += String.fromCharCode(x)); return 'data:audio/wav;base64,' + btoa(s); }
  const muted = () => !!(window.LL && LL.cfg && LL.cfg.mute);
  let dk = null; // turns the music down for a moment so a spoken number is easy to hear
  function duck(ms) { if (!dk || !ctx) return; const t = ctx.currentTime, g = dk.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.3, t, .06); g.setTargetAtTime(1, t + ms / 1000, .35); }
  let woke = 0; // when a tap last had to wake the audio
  function unlock() {
    if (muted()) return; // muted means the app holds no audio at all, so calls and other apps aren't interrupted
    if (!ctx || ctx.state !== 'running') woke = Date.now();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    try { if (!keep) { keep = new Audio(silentWav()); keep.loop = true; keep.setAttribute('playsinline', ''); } if (keep.paused) keep.play().catch(() => {}); } catch (e) {}
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .0001;
        const comp = ctx.createDynamicsCompressor(); an = ctx.createAnalyser(); an.fftSize = 64; zf = ctx.createBiquadFilter(); zf.type = 'lowpass'; zf.frequency.value = 20000; master.connect(zf); zf.connect(comp); comp.connect(an); dk = ctx.createGain(); an.connect(dk); dk.connect(ctx.destination); }
      if (ctx.state !== 'running') ctx.resume();
      // a one-sample blip inside the tap is what actually wakes iOS audio
      const b = ctx.createBuffer(1, 1, 22050), src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); src.start(0);
      unlocked = true; if (want === null || ctx.state !== 'running') want = undefined;
    } catch (e) {}
    label();
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, { capture: true }));
  function label() { meterText(); const c = $('sMusic'); if (c) c.checked = on(); const r = document.querySelector('[data-rp=music]'); if (r) { r.textContent = on() ? 'Music on' : 'Music off'; r.setAttribute('aria-pressed', on()); } const b = $('bMusic'); if (!b) return; b.textContent = !on() ? '♪ Music off' : ctx && ctx.state === 'running' ? '♪ Music on' : '♪ Tap to start'; }
  setInterval(label, 1000);

  /* ---------- what should be playing ---------- */
  function desired() {
    if (window.LLZen && LLZen.on()) return on() ? LLZen.track() : null; // Zen mode picks the track, the music switch decides if it plays
    if (!on()) return null;
    const vis = id => { const s = $('tab-' + id); return s && !s.hidden; };
    // a Bey in the launcher: battle music, and it holds a few seconds after the launch so it doesn't flicker
    if (!vis('battle') && window.LL && LL.attached) heldTo = Date.now() + 6000; if (!vis('battle') && Date.now() < heldTo) return 'clash';
    if (vis('home')) return 'title';
    if (vis('tmode')) return LL.cfg.tmdisc && LL.cfg.tmdisc.on ? null : 'hop'; // Discreet stays silent
    if (vis('practice') || vis('aim')) return 'town'; if (vis('rpm')) return 'meadow'; if (vis('solo')) return 'hop';
    if (vis('battle')) { const st = window.LLBattle && LLBattle.state ? LLBattle.state() : 'idle'; return st === 'fight' ? (bossPh >= 2 ? 'phase' + bossPh : 'battle') : st === 'win' ? 'win' : 'title'; }
    return 'stroll';
  }
  let heldTo = 0;
  setInterval(() => {
    if (!unlocked || Date.now() < hold) return; const d = desired();
    if (d === want) return; want = d;
    if (!d) stop(); else if (d === 'win') { if (!cur || cur.name !== 'win') play('win'); } else play(d);
  }, 300);
  /* ---------- the meter: bars move only when sound is really being made ---------- */
  const NAMES = { town: 'Town theme', stroll: 'Stroll', hop: 'Hop', meadow: 'Meadow', clash: 'Loaded · Battle', zen: 'Zen', lockin: 'Lock in', title: 'Title theme', battle: 'Battle theme', win: 'Victory', phase2: 'Boss · Phase 2', phase3: 'Boss · Last Stand' };
  const box = document.createElement('button'); box.id = 'musicMeter'; box.type = 'button';
  box.innerHTML = '<canvas width="84" height="36"></canvas><span></span>';
  const st = document.createElement('style');
  st.textContent = '#musicMeter{position:fixed;bottom:calc(env(safe-area-inset-bottom) + 64px);right:10px;z-index:50;display:flex;align-items:center;gap:6px;padding:5px 7px;min-height:0;background:rgba(8,9,16,.8);border:1px solid rgba(154,124,255,.35);border-radius:10px 10px 0 0;border-bottom:0;color:#efe6d8;font:600 11px Inter,sans-serif;backdrop-filter:blur(10px);box-shadow:none}#musicMeter canvas{width:34px;height:15px}#musicMeter span{display:none}#musicMeter.dead{border-color:#ff4f7a;animation:mmP 1s ease-in-out infinite alternate}#musicMeter.dead span{display:inline}@keyframes mmP{to{box-shadow:0 0 12px rgba(255,79,122,.7)}}';
  document.head.appendChild(st); document.body.appendChild(box);
  const mc = box.querySelector('canvas').getContext('2d'), mt = box.querySelector('span');
  function meterText() {
    let t, dead = false;
    if (!on() && !(cur && !muted())) t = 'Music off';
    else if (!ctx || ctx.state !== 'running') { t = 'Tap to start'; dead = true; }
    else if (cur) t = NAMES[cur.name] || 'Playing';
    else t = want === null ? 'Quiet here' : 'Starting…';
    mt.textContent = '♪ ' + t; box.setAttribute('aria-label', on() ? 'Music is on. Turn it off' : 'Music is off. Turn it on'); box.setAttribute('aria-pressed', on()); box.classList.toggle('dead', dead);
  }
  const fd = new Uint8Array(32);
  (function draw() { requestAnimationFrame(draw); mc.clearRect(0, 0, 84, 36);
    if (an) an.getByteFrequencyData(fd); else fd.fill(0);
    for (let i = 0; i < 8; i++) { const v = (fd[i * 2 + 1] + fd[i * 2 + 2]) / 510, h = 3 + v * 30;
      mc.fillStyle = v > .02 ? ['#3fd1a8', '#5bb8c9', '#7a5cff', '#a46cf0', '#ff6fd8', '#ff6fd8', '#a46cf0', '#7a5cff'][i] : '#4a3a36'; mc.fillRect(2 + i * 10, 34 - h, 7, h); } })();
  // tap the meter: music on or off. The voice and beeps stay as they are.
  box.addEventListener('click', () => { if (on() && Date.now() - woke < 900) { want = undefined; return; } const o = LLMusic.toggle(); LL.toast(o ? 'Music on' : 'Music off. Voice stays on.'); if (o) setTimeout(() => { if (ctx && ctx.state === 'running' && !desired()) { hold = Date.now() + 3500; play('win'); want = undefined; } meterText(); }, 120); });
  setInterval(meterText, 500);
  function zone(on) { if (!zf || on === zOn) return; zOn = on; zf.frequency.setTargetAtTime(on ? 650 : 20000, ctx.currentTime, .25); }
  window.LLMusic = { duck, now: () => cur && cur.name, boss(n) { bossPh = n; }, zone, bowl() { if (ctx && ctx.state === 'running' && !muted()) V.bowl(64, ctx.currentTime + .02); }, mute() { if (muted()) { stop(); want = null; if (ctx) ctx.suspend().catch(() => {}); if (keep) keep.pause(); try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {} } else { want = undefined; unlock(); } label(); }, toggle() { if (LL.cfg.mute) { LL.cfg.music = true; LL.setMute(false); return true; } LL.cfg.music = !on(); LL.saveCfg(); if (!on()) { stop(); want = null; } else { want = undefined; unlock(); } label(); return on(); }, on, label };
})();
