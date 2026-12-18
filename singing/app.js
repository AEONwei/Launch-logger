{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = PL.noteName;

/* ---------- storage ---------- */
const KEY = 'pitchladder.v1';
let S = { songs: [], cur: null, range: [], hissBest: 0, set: {}, wRoot: 57, best: {} };
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- settings ---------- */
const set = Object.assign({ tol: 35, hold: 30, tr: 0, oct: true, vol: 45, raw: false }, S.set);
S.set = set;
function bindSet(id, label, fmt) {
  const el = $(id);
  if (el.type === 'checkbox') el.checked = !!set[id]; else el.value = set[id];
  const upd = () => { set[id] = el.type === 'checkbox' ? el.checked : +el.value; if (label) $(label).textContent = fmt ? fmt(set[id]) : set[id]; save(); };
  el.addEventListener('input', upd); upd();
}
bindSet('tol', 'tolL'); bindSet('hold', 'holdL', v => (v / 100).toFixed(2));
bindSet('tr', 'trL', v => (v > 0 ? '+' : '') + v); bindSet('oct'); bindSet('vol'); bindSet('raw');
$('raw').addEventListener('change', () => { if (mic.on) { mic.stop(); mic.start(); } });
const tol = () => set.tol, holdT = () => set.hold / 100, trn = () => set.tr;

/* ---------- audio out ---------- */
let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(m, t0, dur, vol) {
  const c = ac(), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
  const v = (vol == null ? set.vol / 100 : vol) * 0.35;
  o.type = 'triangle'; o2.type = 'sine';
  o.frequency.value = PL.midiToFreq(m); o2.frequency.value = PL.midiToFreq(m) * 2;
  const g2 = c.createGain(); g2.gain.value = 0.25;
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(v, t0 + 0.02);
  g.gain.setValueAtTime(v, t0 + Math.max(0.03, dur - 0.06));
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.start(t0); o2.start(t0); o.stop(t0 + dur + 0.02); o2.stop(t0 + dur + 0.02);
  return [o, o2];
}
function click(t0, hi) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.frequency.value = hi ? 1600 : 1000; g.gain.setValueAtTime(0.25 * set.vol / 100, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.06);
}

/* ---------- mic + live pitch ---------- */
const mic = {
  on: false, stream: null, an: null, buf: null, subs: new Set(), p: { m: null, rms: 0 }, hist: [], rec: null, last: 0,
  async start() {
    if (this.on) return true;
    try {
      const c = ac();
      const raw = set.raw;
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !raw, noiseSuppression: false, autoGainControl: false } });
      const src = c.createMediaStreamSource(this.stream);
      this.an = c.createAnalyser(); this.an.fftSize = 2048;
      src.connect(this.an);
      this.buf = new Float32Array(this.an.fftSize);
      this.on = true; this.hist = [];
      micUI(); this.loop();
      return true;
    } catch (e) {
      const m = $('micMsg'); m.classList.remove('hide');
      m.textContent = 'Microphone blocked. In Safari: tap "aA" in the address bar, Website Settings, Microphone, Allow. Then tap Mic again.';
      return false;
    }
  },
  stop() {
    this.on = false;
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null; micUI();
  },
  loop() {
    if (!this.on) return;
    requestAnimationFrame(() => this.loop());
    const now = performance.now() / 1000, dt = this.last ? Math.min(0.1, now - this.last) : 0.016;
    this.last = now;
    this.an.getFloatTimeDomainData(this.buf);
    const r = PL.yin(this.buf, ctx.sampleRate, 1024, 70, 1100, 0.15);
    let m = null;
    const rms = r ? r.rms : 0;
    if (r && r.f > 0 && r.conf > 0.8 && rms > 0.008) m = PL.freqToMidi(r.f);
    // light smoothing: median of last 3 voiced readings
    this.hist.push(m); if (this.hist.length > 3) this.hist.shift();
    let sm = null;
    if (m != null) { const v = this.hist.filter(x => x != null).sort((a, b) => a - b); sm = v[v.length >> 1]; }
    this.p = { m: sm, rms, t: now };
    if (this.rec) this.rec.track.push({ t: now - this.rec.t0, m, rms });
    this.subs.forEach(f => f(this.p, dt));
  },
  async record() {
    if (!(await this.start())) return false;
    const rec = { t0: performance.now() / 1000, track: [], chunks: [], mr: null };
    try {
      rec.mr = new MediaRecorder(this.stream);
      rec.mr.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
      rec.mr.start();
    } catch (e) { rec.mr = null; }
    this.rec = rec; return true;
  },
  stopRecord() {
    const rec = this.rec; this.rec = null;
    return new Promise(res => {
      if (!rec) return res(null);
      const done = () => res({ track: rec.track, blob: rec.chunks.length ? new Blob(rec.chunks, { type: rec.chunks[0].type || 'audio/mp4' }) : null });
      if (rec.mr && rec.mr.state !== 'inactive') { rec.mr.onstop = done; rec.mr.stop(); } else done();
    });
  }
};
function micUI() { const b = $('micBtn'); b.classList.toggle('on', mic.on); b.textContent = mic.on ? 'Mic on' : 'Mic off'; if (mic.on) $('micMsg').classList.add('hide'); }
$('micBtn').onclick = () => mic.on ? mic.stop() : mic.start();

/* ---------- views ---------- */
let view = 'learn';
function show(v) {
  if (view === 'drill' && v !== 'drill') drill.stop();
  if (view === 'game' && v !== 'game') game.stop();
  if (view === 'range') range.stop();
  if (view === 'tuner') tuner.stop();
  view = v;
  ['learn', 'drill', 'game', 'tuner', 'warm', 'range', 'catch'].forEach(x => $('v-' + x).classList.toggle('hide', x !== v));
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === v || (v === 'drill' && b.dataset.v === drill.from) ? 'page' : 'false'));
  if (v === 'game') game.fill();
  if (v === 'tuner') tuner.start();
  if (v === 'range') range.start();
  if (v === 'catch') catcher.list();
  scrollTo(0, 0);
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => show(b.dataset.v));

/* ---------- canvas helper ---------- */
function fit(cv) {
  const d = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  return { g, w, h };
}
const COL = { co: '#ff6b4a', pk: '#ffc9bb', ok: '#5ee0b0', dim: '#c9aeb4', bg3: '#34202a', ink: '#fbeee9', bad: '#ff4d6d' };

/* ---------- songs ---------- */
const song = () => S.songs.find(s => s.id === S.cur);
const syl = s => (s.lyrics || '').trim().split(/[\s-]+/).filter(Boolean);
let selChip = -1;
function addSong(name, notes) {
  const s = { id: 's' + Date.now(), name, notes, lyrics: '', prog: {} };
  S.songs.push(s); S.cur = s.id; save(); renderLearn();
  return s;
}
function renderLearn() {
  $('songList').innerHTML = S.songs.map(s => `<button type="button" data-id="${esc(s.id)}" class="${s.id === S.cur ? 'cur' : ''}">${esc(s.name)}</button>`).join('') +
    `<button type="button" data-id="">+ New</button>`;
  const s = song();
  $('songBox').classList.toggle('hide', !s);
  $('addCard').classList.toggle('hide', !!s);
  if (!s) return;
  $('songTitle').textContent = s.name;
  $('lyr').value = s.lyrics || '';
  renderChips(); renderLadder();
}
$('songList').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  S.cur = b.dataset.id || null; selChip = -1; save(); renderLearn();
};
function renderChips() {
  const s = song(), w = syl(s);
  $('chips').innerHTML = s.notes.map((n, i) => `<button type="button" class="chip ${i === selChip ? 'sel' : ''}" data-i="${i}">${N(n.midi + trn())}<small>${esc(w[i] || '·')}</small></button>`).join('');
}
$('chips').onclick = e => {
  const b = e.target.closest('.chip'); if (!b) return;
  selChip = +b.dataset.i; renderChips();
  tone(song().notes[selChip].midi + trn(), ac().currentTime + 0.02, 0.5);
};
$('lyr').oninput = () => { song().lyrics = $('lyr').value; save(); renderChips(); renderLadder(); };
function editNotes(f) {
  const s = song(); if (selChip < 0 || selChip >= s.notes.length) return;
  f(s.notes); save(); renderChips(); renderLadder();
}
$('cUp').onclick = () => editNotes(n => { n[selChip].midi++; tone(n[selChip].midi + trn(), ac().currentTime + .02, .4); });
$('cDn').onclick = () => editNotes(n => { n[selChip].midi--; tone(n[selChip].midi + trn(), ac().currentTime + .02, .4); });
$('cDel').onclick = () => editNotes(n => { n.splice(selChip, 1); selChip = Math.min(selChip, n.length - 1); });
$('cMerge').onclick = () => editNotes(n => { const a = n[selChip], b = n[selChip + 1]; if (!b) return; a.dur = +(b.start + b.dur - a.start).toFixed(3); n.splice(selChip + 1, 1); });
$('cAdd').onclick = () => editNotes(n => { const a = n[selChip]; n.splice(selChip + 1, 0, { midi: a.midi, start: +(a.start + a.dur).toFixed(3), dur: 0.4 }); selChip++; });
$('cPlay').onclick = () => playSeq(song().notes, true);
$('renSong').onclick = () => {
  const h = $('songTitle'); const inp = document.createElement('input'); inp.type = 'text'; inp.value = song().name;
  h.replaceWith(inp); inp.focus();
  const done = () => { song().name = inp.value.trim() || song().name; save(); inp.replaceWith(h); renderLearn(); };
  inp.onblur = done; inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
};
let delArm = 0;
$('delSong').onclick = () => {
  const b = $('delSong');
  if (Date.now() - delArm > 3000) { delArm = Date.now(); b.textContent = 'Tap again to delete'; setTimeout(() => b.textContent = 'Delete', 3000); return; }
  S.songs = S.songs.filter(x => x.id !== S.cur); S.cur = S.songs[0] ? S.songs[0].id : null; save(); renderLearn();
};
function playSeq(notes, rhythm) {
  const c = ac(); let t = c.currentTime + 0.1; const t0 = notes[0] ? notes[0].start : 0;
  notes.forEach(n => {
    const d = rhythm ? Math.max(0.15, n.dur) : Math.min(0.9, Math.max(0.4, n.dur));
    const at = rhythm ? c.currentTime + 0.1 + (n.start - t0) : t;
    tone(n.midi + trn(), at, d); t = at + d + 0.06;
  });
  return t - c.currentTime;
}

/* ladder */
function ladderOf(s) { return PL.buildLadder(s.notes); }
function drillLabel(s, d) {
  const w = syl(s);
  return s.notes.slice(d.start, d.start + d.len).map((n, i) => w[d.start + i] || N(n.midi + trn())).join(' ');
}
function renderLadder() {
  const s = song(), L = ladderOf(s);
  let tot = 0, done = 0;
  $('ladder').innerHTML = L.map((l, li) => {
    const items = l.drills.map((d, di) => {
      const k = PL.drillKey(s.notes, d), p = s.prog[k]; tot++; if (p) done++;
      return `<button type="button" class="dr ${p ? 'done' : ''}" data-l="${li}" data-d="${di}">${esc(drillLabel(s, d))}${d.reps > 1 ? ` <span class="dim">x${d.reps}</span>` : ''}${p ? `<span class="st">${'★'.repeat(p)}</span>` : ''}</button>`;
    }).join('');
    const ld = l.drills.filter(d => s.prog[PL.drillKey(s.notes, d)]).length;
    return `<div class="lvl"><h3><span>${esc(l.title)}</span><span class="small dim">${ld}/${l.drills.length}</span></h3><div class="drills">${items}</div></div>`;
  }).join('');
  $('ladBar').style.width = tot ? (100 * done / tot) + '%' : '0%';
  $('ladSum').textContent = s.notes.length ? `${s.notes.length} notes · ${done} of ${tot} drills passed. "x2" means that link repeats in the song.` : 'No notes yet.';
}
$('ladder').onclick = e => {
  const b = e.target.closest('.dr'); if (!b) return;
  const s = song(), L = ladderOf(s); openSongDrill(s, L, +b.dataset.l, +b.dataset.d);
};
function nextUnpassed(s) {
  const L = ladderOf(s);
  for (let li = 0; li < L.length; li++) for (let di = 0; di < L[li].drills.length; di++)
    if (!s.prog[PL.drillKey(s.notes, L[li].drills[di])]) return [L, li, di];
  return null;
}
$('nextDrill').onclick = () => {
  const s = song(); const n = nextUnpassed(s);
  if (!n) { $('ladSum').textContent = 'Every drill passed. Try the whole part in the Game tab.'; return; }
  openSongDrill(s, n[0], n[1], n[2]);
};
function openSongDrill(s, L, li, di) {
  const d = L[li].drills[di], w = syl(s), key = PL.drillKey(s.notes, d);
  const notes = s.notes.slice(d.start, d.start + d.len);
  drill.open({
    from: 'learn',
    title: `${L[li].title}: ${drillLabel(s, d)}`,
    targets: notes.map((n, i) => ({ midi: n.midi + trn(), syl: w[d.start + i] || '', dur: n.dur })),
    rhythm: notes, songId: s.id, part: d.len > 1 ? [d.start, d.len] : null,
    onPass: st => { s.prog[key] = Math.max(s.prog[key] || 0, st); save(); },
    next: () => { const n = nextUnpassed(s); if (n) openSongDrill(s, n[0], n[1], n[2]); else { show('learn'); renderLearn(); } },
    nextLabel: 'Next drill'
  });
}

/* add part: file */
let clip = null;
$('fileIn').onchange = async () => {
  const f = $('fileIn').files[0]; if (!f) return;
  $('anaMsg').textContent = 'Loading...';
  try {
    const ab = await f.arrayBuffer();
    const buf = await new Promise((res, rej) => { const p = ac().decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    const ch = buf.numberOfChannels, len = buf.length, x = new Float32Array(len);
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) x[i] += d[i] / ch; }
    clip = { x, sr: buf.sampleRate, dur: len / buf.sampleRate, name: f.name.replace(/\.[^.]+$/, ''), buf };
    $('trimBox').classList.remove('hide'); $('ts').value = 0; $('te').value = 1000;
    trimUI(); $('anaMsg').textContent = '';
  } catch (e) { $('anaMsg').textContent = "Couldn't read that file. Try an MP3, M4A or WAV."; $('trimBox').classList.remove('hide'); }
};
function trimRange() { let a = +$('ts').value / 1000 * clip.dur, b = +$('te').value / 1000 * clip.dur; if (b < a + 0.3) b = Math.min(clip.dur, a + 0.3); return [a, b]; }
function trimUI() {
  if (!clip) return;
  const [a, b] = trimRange(); $('tsL').textContent = a.toFixed(1); $('teL').textContent = b.toFixed(1);
  const { g, w, h } = fit($('wave')); g.clearRect(0, 0, w, h);
  const step = Math.max(1, Math.floor(clip.x.length / w));
  for (let px = 0; px < w; px++) {
    let mx = 0; for (let i = px * step; i < (px + 1) * step && i < clip.x.length; i += 8) mx = Math.max(mx, Math.abs(clip.x[i]));
    const t = px / w * clip.dur; g.fillStyle = t >= a && t <= b ? COL.co : COL.dim + '55';
    g.fillRect(px, h / 2 - mx * h / 2, 1, Math.max(1, mx * h));
  }
}
$('ts').oninput = trimUI; $('te').oninput = trimUI;
let trimSrc = null;
$('trimPlay').onclick = () => {
  if (!clip) return; if (trimSrc) { try { trimSrc.stop(); } catch (e) {} trimSrc = null; $('trimPlay').textContent = 'Play part'; return; }
  const [a, b] = trimRange(); const c = ac(); trimSrc = c.createBufferSource(); trimSrc.buffer = clip.buf; trimSrc.connect(c.destination);
  trimSrc.start(0, a, b - a); $('trimPlay').textContent = 'Stop';
  trimSrc.onended = () => { trimSrc = null; $('trimPlay').textContent = 'Play part'; };
};
$('analyze').onclick = async () => {
  if (!clip) return;
  const [a, b] = trimRange(); const x = clip.x.subarray(Math.floor(a * clip.sr), Math.floor(b * clip.sr));
  $('analyze').disabled = true;
  const tr = await PL.trackFromSamples(x, clip.sr, p => $('anaMsg').textContent = 'Listening ' + Math.round(p * 100) + '%');
  const notes = PL.segment(tr);
  $('analyze').disabled = false;
  if (notes.length < 1) { $('anaMsg').textContent = 'No clear notes found. Try a cleaner vocal or hum it in.'; return; }
  $('anaMsg').textContent = '';
  $('trimBox').classList.add('hide'); $('fileIn').value = '';
  addSong(clip.name || 'New part', notes);
};

/* add part: hum */
let humming = false, humTimer = null;
$('humBtn').onclick = async () => {
  if (!humming) {
    if (!(await mic.record())) return;
    humming = true; $('humBtn').textContent = 'Stop'; $('humBtn').classList.add('go');
    const t0 = Date.now(); humTimer = setInterval(() => $('humTime').textContent = ((Date.now() - t0) / 1000).toFixed(1) + 's', 100);
  } else {
    humming = false; clearInterval(humTimer); $('humBtn').textContent = 'Sing or hum it in'; $('humBtn').classList.remove('go');
    const r = await mic.stopRecord(); const notes = r ? PL.segment(r.track, { minDur: 0.1 }) : [];
    if (!notes.length) { $('humTime').textContent = 'No clear notes heard. Try again a little louder.'; return; }
    $('humTime').textContent = ''; addSong('Hummed part ' + (S.songs.length + 1), notes);
  }
};

/* ---------- drill engine ---------- */
const drill = {
  o: null, idx: 0, hold: 0, phase: 'idle', errs: [], trail: [], t0: 0, timers: [], from: 'learn',
  open(o) {
    this.stop(); this.o = o; this.from = o.from || 'learn'; this.reset();
    $('drTitle').textContent = o.title;
    $('drNext').textContent = o.nextLabel || 'Next';
    $('drGame').classList.toggle('hide', !o.rhythm || o.targets.length < 2);
    show('drill'); this.render(); setTimeout(() => this.listen(), 300);
  },
  reset() { this.stopTimers(); this.idx = 0; this.hold = 0; this.phase = 'idle'; this.errs = []; this.trail = []; $('drRes').textContent = ''; $('drNext').classList.add('hide'); },
  stopTimers() { this.timers.forEach(clearTimeout); this.timers = []; },
  stop() { this.stopTimers(); mic.subs.delete(this.sub); this.phase = 'idle'; },
  render() {
    const o = this.o;
    $('targets').innerHTML = o.targets.map((t, i) => `<div class="tg ${i < this.idx && this.phase !== 'listen' ? 'hit' : ''} ${i === this.idx ? 'now' : ''}"><b>${N(t.midi)}</b><small>${esc(t.syl || '')}</small><i style="width:${i === this.idx ? Math.min(100, 100 * this.hold / holdT()) : 0}%"></i></div>`).join('');
    const t = o.targets[Math.min(this.idx, o.targets.length - 1)];
    $('tgtN').textContent = t ? N(t.midi) : '-';
  },
  listen() {
    this.stop(); this.reset(); this.phase = 'listen';
    const c = ac(); let t = c.currentTime + 0.1;
    this.o.targets.forEach((n, i) => {
      const d = Math.min(0.9, Math.max(0.45, n.dur || 0.6));
      tone(n.midi, t, d);
      this.timers.push(setTimeout(() => { this.idx = i; this.render(); }, (t - c.currentTime) * 1000));
      t += d + 0.08;
    });
    this.timers.push(setTimeout(() => { this.idx = 0; this.phase = 'idle'; this.render(); this.sing(); }, (t - c.currentTime) * 1000 + 150));
  },
  async sing() {
    this.stopTimers(); this.idx = 0; this.hold = 0; this.errs = []; $('drRes').textContent = 'Your turn';
    if (!(await mic.start())) return;
    this.phase = 'sing'; this.t0 = performance.now() / 1000; mic.subs.add(this.sub); this.render();
  },
  sub: null,
  onPitch(p, dt) {
    const o = this.o, t = o.targets[this.idx];
    let c = null;
    if (p.m != null && t) {
      c = PL.centsOff(p.m, t.midi, set.oct);
      if (Math.abs(c) <= tol()) { this.hold += dt; this.errs.push(Math.abs(c)); }
      else this.hold = Math.max(0, this.hold - dt * 0.6);
    } else this.hold = Math.max(0, this.hold - dt * 0.3);
    $('youN').textContent = p.m != null ? N(p.m) : '-';
    $('centsN').textContent = c != null ? (c > 0 ? '+' : '') + Math.round(c) + ' cents' : '';
    this.trail.push(c); if (this.trail.length > 180) this.trail.shift();
    if (this.hold >= holdT()) {
      this.idx++; this.hold = 0; this.trail = [];
      if (this.idx >= o.targets.length) return this.finish();
    }
    this.render(); this.draw();
  },
  finish() {
    mic.subs.delete(this.sub); this.phase = 'done'; this.render();
    const avg = this.errs.length ? this.errs.reduce((a, b) => a + b, 0) / this.errs.length : 0;
    const secs = performance.now() / 1000 - this.t0;
    const st = avg < 10 ? 3 : avg < 20 ? 2 : 1;
    $('drRes').textContent = `${'★'.repeat(st)}  ${Math.round(avg)} cents off on average · ${secs.toFixed(1)}s`;
    if (this.o.onPass) this.o.onPass(st);
    $('drNext').classList.toggle('hide', !this.o.next);
  },
  draw() {
    const { g, w, h } = fit($('meterC')); g.clearRect(0, 0, w, h);
    const span = 300, y = c => h / 2 - c / span * (h / 2);
    g.fillStyle = COL.ok + '33'; g.fillRect(0, y(tol()), w, y(-tol()) - y(tol()));
    g.strokeStyle = COL.ok; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.fillStyle = COL.dim; g.font = '12px Outfit,sans-serif'; g.fillText('sharp', 6, 14); g.fillText('flat', 6, h - 6);
    g.strokeStyle = COL.pk; g.lineWidth = 3; g.beginPath();
    let pen = false;
    this.trail.forEach((c, i) => {
      const x = w - (this.trail.length - i) * (w / 180);
      if (c == null) { pen = false; return; }
      const yy = y(Math.max(-span, Math.min(span, c)));
      pen ? g.lineTo(x, yy) : g.moveTo(x, yy); pen = true;
    });
    g.stroke();
  }
};
drill.sub = (p, dt) => drill.onPitch(p, dt);
$('drBack').onclick = () => { drill.stop(); show(drill.from); if (drill.from === 'learn') renderLearn(); };
$('drListen').onclick = () => drill.listen();
$('drSing').onclick = () => { drill.stop(); drill.reset(); drill.sing(); };
$('drNext').onclick = () => drill.o.next && drill.o.next();
$('drGame').onclick = () => { const o = drill.o; drill.stop(); game.preset = { songId: o.songId, part: o.part }; show('game'); };

/* ---------- game ---------- */
const game = {
  run: false, notes: [], t0: 0, trail: [], score: 0, combo: 0, maxCombo: 0, preset: null, oscs: [], key: '',
  fill() {
    const gs = $('gSong');
    gs.innerHTML = S.songs.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('') || '<option value="">Add a song in Learn first</option>';
    if (this.preset && this.preset.songId) gs.value = this.preset.songId;
    else if (S.cur) gs.value = S.cur;
    this.fillParts();
    if (this.preset && this.preset.part) $('gPart').value = this.preset.part.join(':');
    this.preset = null; this.prep();
  },
  fillParts() {
    const s = S.songs.find(x => x.id === $('gSong').value);
    if (!s) { $('gPart').innerHTML = ''; return; }
    const L = ladderOf(s), opts = [`<option value="0:${s.notes.length}">Whole part (${s.notes.length} notes)</option>`];
    L.forEach(l => { if (l.len < 2 || l.len === s.notes.length) return; l.drills.forEach(d => opts.push(`<option value="${d.start}:${d.len}">${esc(l.title)}: ${esc(drillLabel(s, d))}</option>`)); });
    $('gPart').innerHTML = opts.join('');
  },
  prep() {
    const s = S.songs.find(x => x.id === $('gSong').value); if (!s) { this.notes = []; this.draw(0); return; }
    const [a, n] = ($('gPart').value || '0:0').split(':').map(Number), sp = +$('gSpeed').value, w = syl(s);
    const part = s.notes.slice(a, a + n), base = part[0] ? part[0].start : 0;
    this.notes = part.map((x, i) => ({ midi: x.midi + trn(), start: (x.start - base) / sp, dur: Math.max(0.12, x.dur / sp), syl: w[a + i] || '', hit: 0, tot: 0, rated: false }));
    this.key = s.id + '|' + $('gPart').value + '|' + sp;
    const b = S.best[this.key]; $('gBest').textContent = b ? 'Best ' + b + '%' : '';
    this.trail = []; this.draw(-2);
  },
  async start() {
    if (!this.notes.length) return;
    this.stop(); this.prep();
    if (!(await mic.start())) return;
    const c = ac(), lead = 2; this.t0 = c.currentTime + lead;
    for (let i = 0; i < 4; i++) click(c.currentTime + i * 0.5, i === 3);
    if ($('gGuide').checked) this.notes.forEach(n => this.oscs.push(...tone(n.midi, this.t0 + n.start, n.dur, set.vol / 100 * 0.6)));
    this.score = 0; this.combo = 0; this.maxCombo = 0; this.run = true; $('gRes').classList.add('hide');
    $('gScore').textContent = '0'; $('gCombo').textContent = 'x0'; $('gPop').textContent = '';
    mic.subs.add(this.sub); this.loop();
  },
  stop() {
    this.run = false; mic.subs.delete(this.sub);
    this.oscs.forEach(o => { try { o.stop(); } catch (e) {} }); this.oscs = [];
  },
  sub: null,
  onPitch(p, dt) {
    const t = ctx.currentTime - this.t0;
    this.trail.push({ t, m: p.m }); if (this.trail.length > 600) this.trail.shift();
    const n = this.notes.find(x => t >= x.start && t < x.start + x.dur);
    if (n) { n.tot += dt; if (p.m != null && Math.abs(PL.centsOff(p.m, n.midi, set.oct)) <= tol() * 1.3) n.hit += dt; }
  },
  loop() {
    if (!this.run) return;
    requestAnimationFrame(() => this.loop());
    const t = ctx.currentTime - this.t0;
    this.notes.forEach(n => {
      if (!n.rated && t > n.start + n.dur + 0.05) {
        n.rated = true; const r = n.tot ? n.hit / n.tot : 0;
        const [lab, col] = r >= 0.8 ? ['Perfect', COL.ok] : r >= 0.5 ? ['Great', COL.ok] : r >= 0.2 ? ['OK', COL.pk] : ['Miss', COL.bad];
        n.r = r; this.combo = r >= 0.5 ? this.combo + 1 : 0; this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.score += Math.round(r * 100);
        $('gPop').textContent = lab; $('gPop').style.color = col;
        $('gScore').textContent = this.score; $('gCombo').textContent = 'x' + this.combo;
      }
    });
    this.draw(t);
    const last = this.notes[this.notes.length - 1];
    if (t > last.start + last.dur + 1) this.end();
  },
  end() {
    this.stop();
    const pct = Math.round(this.notes.reduce((a, n) => a + (n.r || 0), 0) / this.notes.length * 100);
    const prev = S.best[this.key] || 0; if (pct > prev) { S.best[this.key] = pct; save(); }
    const box = $('gRes'); box.classList.remove('hide');
    box.innerHTML = `<h2>${pct}%${pct > prev ? ' · new best' : ''}</h2><p class="dim small">Longest streak ${this.maxCombo}. Notes under 50% are worth drilling again in Learn.</p><div class="chips">${this.notes.map(n => `<span class="chip" style="color:${(n.r || 0) >= .5 ? COL.ok : COL.bad}">${N(n.midi)}<small>${esc(n.syl || '')} ${Math.round((n.r || 0) * 100)}%</small></span>`).join('')}</div>`;
    $('gBest').textContent = 'Best ' + Math.max(pct, prev) + '%';
  },
  draw(t) {
    const cv = $('gameC'); const { g, w, h } = fit(cv); g.clearRect(0, 0, w, h);
    if (!this.notes.length) { g.fillStyle = COL.dim; g.font = '16px Outfit,sans-serif'; g.fillText('Add a song in Learn to play', 16, 30); return; }
    const ms = this.notes.map(n => n.midi), lo = Math.min(...ms) - 3, hi = Math.max(...ms) + 3;
    const pps = Math.max(110, w / 5), px = w * 0.25;
    const X = tt => px + (tt - t) * pps, Y = m => h - 14 - (m - lo) / (hi - lo) * (h - 28);
    // lanes
    g.font = '11px Outfit,sans-serif';
    for (let m = Math.ceil(lo); m <= hi; m++) {
      g.fillStyle = [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12) ? '#1c1015' : '#22141a';
      const y0 = Y(m + 0.5), y1 = Y(m - 0.5); g.fillRect(0, y0, w, y1 - y0);
      if (ms.includes(m)) { g.fillStyle = COL.dim; g.fillText(N(m), 4, Y(m) + 4); }
    }
    // notes
    const bh = Math.max(10, (h - 28) / (hi - lo) * 0.8);
    this.notes.forEach(n => {
      const x0 = X(n.start), x1 = X(n.start + n.dur); if (x1 < 0 || x0 > w) return;
      const active = t >= n.start && t < n.start + n.dur;
      g.fillStyle = n.rated ? ((n.r || 0) >= 0.5 ? COL.ok : COL.bad + 'aa') : active ? COL.pk : COL.co;
      const y = Y(n.midi) - bh / 2, r = Math.min(8, bh / 2);
      g.beginPath(); g.roundRect ? g.roundRect(x0, y, Math.max(6, x1 - x0), bh, r) : g.rect(x0, y, Math.max(6, x1 - x0), bh); g.fill();
      if (n.syl) { g.fillStyle = COL.ink; g.font = '600 13px Outfit,sans-serif'; g.fillText(n.syl, x0 + 4, y - 4); }
    });
    // playhead
    g.fillStyle = COL.ink; g.fillRect(px - 1, 0, 2, h);
    // your pitch trail, folded near the current note when any octave counts
    const ref = (this.notes.find(n => t < n.start + n.dur) || this.notes[this.notes.length - 1]).midi;
    g.fillStyle = COL.ink;
    this.trail.forEach(p => {
      if (p.m == null) return; let m = p.m;
      if (set.oct) m = ref + PL.centsOff(m, ref, true) / 100;
      const x = X(p.t); if (x < 0) return;
      g.globalAlpha = Math.max(0.15, 1 - (t - p.t) / 1.5);
      g.beginPath(); g.arc(x, Y(m), 3.5, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
    if (this.run && t < 0) { g.fillStyle = COL.ink; g.font = '800 44px Outfit,sans-serif'; g.fillText(String(Math.ceil(-t)), w / 2 - 12, h / 2); }
  }
};
game.sub = (p, dt) => game.onPitch(p, dt);
$('gSong').onchange = () => { game.fillParts(); game.prep(); };
$('gPart').onchange = () => game.prep(); $('gSpeed').onchange = () => game.prep();
$('gStart').onclick = () => game.start(); $('gStop').onclick = () => game.stop();
new ResizeObserver(() => { if (!game.run && view === 'game') game.draw(-2); }).observe($('gameC'));

/* ---------- tuner ---------- */
const tuner = {
  h: [], sub: null,
  async start() { if (await mic.start()) mic.subs.add(this.sub); },
  stop() { mic.subs.delete(this.sub); },
  on(p) {
    this.h.push(p.m); if (this.h.length > 300) this.h.shift();
    if (p.m != null) {
      const c = (p.m - Math.round(p.m)) * 100;
      $('tN').textContent = N(p.m); $('tF').textContent = PL.midiToFreq(p.m).toFixed(1) + ' Hz';
      $('tI').style.left = `calc(${50 + c}% - 2px)`; $('tC').textContent = (c > 0 ? '+' : '') + Math.round(c) + ' cents';
      $('tN').style.color = Math.abs(c) < 10 ? COL.ok : COL.ink;
    }
    const { g, w, h } = fit($('tuneC')); g.clearRect(0, 0, w, h);
    const v = this.h.filter(x => x != null); if (!v.length) return;
    const lo = Math.min(...v) - 2, hi = Math.max(...v) + 2;
    g.fillStyle = COL.pk;
    this.h.forEach((m, i) => { if (m == null) return; g.fillRect(i / 300 * w, h - (m - lo) / (hi - lo) * h - 1.5, 3, 3); });
  }
};
tuner.sub = p => tuner.on(p);

/* ---------- warm-ups ---------- */
const WU = [
  { n: '5-note scale', s: [0, 2, 4, 5, 7, 5, 4, 2, 0] },
  { n: 'Arpeggio', s: [0, 4, 7, 12, 7, 4, 0] },
  { n: 'Thirds', s: [0, 4, 2, 5, 4, 7, 5, 4, 2, 0] },
  { n: 'Octave jump', s: [0, 12, 0] },
  { n: 'Fifth hold', s: [0, 7, 0] }
];
$('wRoot').innerHTML = Array.from({ length: 30 }, (_, i) => 40 + i).map(m => `<option value="${m}">${N(m)}</option>`).join('');
$('wRoot').value = S.wRoot; $('wRoot').onchange = () => { S.wRoot = +$('wRoot').value; save(); };
$('wList').innerHTML = WU.map((x, i) => `<button type="button" data-i="${i}">${esc(x.n)}</button>`).join('');
function openWarm(i, root) {
  const x = WU[i];
  drill.open({
    from: 'warm', title: `${x.n} from ${N(root)}`,
    targets: x.s.map(d => ({ midi: root + d, syl: '', dur: 0.5 })),
    next: () => { S.wRoot = root + 1; $('wRoot').value = S.wRoot; save(); openWarm(i, root + 1); },
    nextLabel: 'Up a step'
  });
}
$('wList').onclick = e => { const b = e.target.closest('button'); if (b) openWarm(+b.dataset.i, +$('wRoot').value); };

let boxT = null;
$('boxBtn').onclick = () => {
  const el = $('breathC');
  if (boxT) { clearInterval(boxT); boxT = null; el.classList.add('hide'); $('boxBtn').textContent = 'Box breathing 4-4-4-4'; return; }
  el.classList.remove('hide'); $('boxBtn').textContent = 'Stop';
  const ph = [['Breathe in', 1], ['Hold', 1], ['Breathe out', 0.55], ['Hold', 0.55]]; let k = 0, round = 0;
  const step = () => { const [t, sc] = ph[k % 4]; el.textContent = t; el.style.transform = `scale(${sc})`; k++; if (k % 4 === 0 && ++round >= 4) { setTimeout(() => $('boxBtn').click(), 4000); } };
  step(); boxT = setInterval(step, 4000);
};
const hiss = { on: false, t: 0, quiet: 0, noise: 0, n: 0, sub: null };
hiss.sub = (p, dt) => {
  if (hiss.n < 30) { hiss.noise = Math.max(hiss.noise, p.rms); hiss.n++; $('hissMsg').textContent = 'Stay quiet a moment...'; return; }
  const thr = Math.max(0.012, hiss.noise * 2.5);
  if (hiss.n === 30) { hiss.n++; $('hissMsg').textContent = 'Breathe in, then hiss "sss" steadily.'; }
  if (p.rms > thr) { hiss.on = true; hiss.t += dt; hiss.quiet = 0; }
  else if (hiss.on) { hiss.quiet += dt; if (hiss.quiet > 0.6) { stopHiss(true); return; } }
  $('hissT').textContent = hiss.t.toFixed(1);
};
function stopHiss(done) {
  mic.subs.delete(hiss.sub); $('hissBtn').textContent = 'Hiss hold';
  if (done && hiss.t > S.hissBest) { S.hissBest = +hiss.t.toFixed(1); save(); $('hissMsg').textContent = 'New best!'; }
  else if (done) $('hissMsg').textContent = 'Done. Rest, then go again.';
  $('hissBest').textContent = S.hissBest ? 'Best ' + S.hissBest + 's' : '';
  hiss.active = false;
}
$('hissBtn').onclick = async () => {
  if (hiss.active) return stopHiss(false);
  $('hissBox').classList.remove('hide');
  if (!(await mic.start())) return;
  Object.assign(hiss, { on: false, t: 0, quiet: 0, noise: 0, n: 0, active: true });
  $('hissBtn').textContent = 'Stop'; $('hissBest').textContent = S.hissBest ? 'Best ' + S.hissBest + 's' : '';
  mic.subs.add(hiss.sub);
};

/* ---------- range ---------- */
const range = {
  lo: null, hi: null, cand: null, ct: 0, sub: null,
  async start() { this.draw(null); this.hist(); if (await mic.start()) mic.subs.add(this.sub); },
  stop() { mic.subs.delete(this.sub); },
  on(p, dt) {
    $('rNow').textContent = p.m != null ? N(p.m) : '-';
    if (p.m == null) { this.ct = 0; this.cand = null; }
    else if (this.cand != null && Math.abs(p.m - this.cand) < 0.6) {
      this.ct += dt;
      if (this.ct >= 0.5) {
        const r = Math.round(this.cand);
        if (this.lo == null || r < this.lo) this.lo = r;
        if (this.hi == null || r > this.hi) this.hi = r;
        $('rLo').textContent = N(this.lo); $('rHi').textContent = N(this.hi);
      }
    } else { this.cand = p.m; this.ct = 0; }
    this.draw(p.m);
  },
  draw(now) {
    const { g, w, h } = fit($('kb')); g.clearRect(0, 0, w, h);
    const a = 36, b = 84, n = b - a + 1, kw = w / n;
    for (let m = a; m <= b; m++) {
      const black = [1, 3, 6, 8, 10].includes(m % 12), x = (m - a) * kw;
      const inR = this.lo != null && m >= this.lo && m <= this.hi;
      g.fillStyle = inR ? (black ? '#c8573c' : COL.co) : black ? '#120a0e' : '#4a2f39';
      g.fillRect(x + 0.5, black ? 0 : 0, kw - 1, black ? h * 0.62 : h);
      if (m % 12 === 0) { g.fillStyle = COL.ink; g.font = '10px Outfit,sans-serif'; g.fillText(N(m), x + 1, h - 4); }
    }
    if (now != null) { g.fillStyle = COL.ok; g.fillRect((now - a + 0.5) * kw - 2, 0, 4, h); }
  },
  hist() {
    $('rHist').innerHTML = S.range.length ? 'Saved: ' + S.range.slice(-8).reverse().map(r => `${esc(r.d)} ${N(r.lo)}–${N(r.hi)} (${r.hi - r.lo} semitones)`).join(' · ') : '';
  }
};
range.sub = (p, dt) => range.on(p, dt);
$('rReset').onclick = () => { range.lo = range.hi = null; $('rLo').textContent = $('rHi').textContent = '-'; range.draw(null); };
$('rSave').onclick = () => {
  if (range.lo == null) return; const d = new Date();
  S.range.push({ d: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), lo: range.lo, hi: range.hi }); save(); range.hist();
};

/* ---------- melody catcher (audio kept in IndexedDB) ---------- */
const idb = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      try {
        const r = indexedDB.open('pitchladder', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('ideas', { keyPath: 'id' });
        r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
  },
  async tx(mode, f) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('ideas', mode); const st = t.objectStore('ideas'); const r = f(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); },
  put(x) { return this.tx('readwrite', s => s.put(x)); },
  del(id) { return this.tx('readwrite', s => s.delete(id)); },
  all() { return this.tx('readonly', s => s.getAll()); }
};
const catcher = {
  rec: false, cur: null, timer: null, urls: [],
  async toggle() {
    if (!this.rec) {
      if (!(await mic.record())) return;
      this.rec = true; $('cRec').textContent = 'Stop'; $('cNew').classList.add('hide');
      const t0 = Date.now(); this.timer = setInterval(() => $('cTime').textContent = ((Date.now() - t0) / 1000).toFixed(1) + 's', 100);
    } else {
      this.rec = false; clearInterval(this.timer); $('cRec').textContent = 'Record idea';
      const r = await mic.stopRecord(); const notes = r ? PL.segment(r.track, { minDur: 0.1 }) : [];
      this.cur = { notes, blob: r && r.blob };
      $('cTime').textContent = notes.length ? notes.length + ' notes found' : 'No clear notes, but the audio is kept.';
      $('cChips').innerHTML = notes.map(n => `<span class="chip">${N(n.midi)}</span>`).join('');
      $('cAudio').src = r && r.blob ? URL.createObjectURL(r.blob) : '';
      $('cName').value = ''; $('cLyr').value = ''; $('cNew').classList.remove('hide');
    }
  },
  async save() {
    if (!this.cur) return;
    const x = { id: 'i' + Date.now(), name: $('cName').value.trim() || 'Idea ' + new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), lyrics: $('cLyr').value.trim(), notes: this.cur.notes, blob: this.cur.blob, date: Date.now() };
    try { await idb.put(x); } catch (e) { $('cTime').textContent = "Couldn't save on this device."; return; }
    this.cur = null; $('cNew').classList.add('hide'); $('cTime').textContent = 'Saved'; this.list();
  },
  async list() {
    let all = [];
    try { all = await idb.all(); } catch (e) {}
    this.urls.forEach(u => URL.revokeObjectURL(u)); this.urls = [];
    all.sort((a, b) => b.date - a.date);
    $('cList').innerHTML = all.map(x => {
      const u = x.blob ? URL.createObjectURL(x.blob) : ''; if (u) this.urls.push(u);
      return `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(x.name)}</b><span class="small dim">${esc(new Date(x.date).toLocaleDateString())}</span></div>
      ${x.lyrics ? `<p>${esc(x.lyrics)}</p>` : ''}<div class="small dim">${x.notes.map(n => esc(N(n.midi))).join(' ')}</div>
      ${u ? `<audio controls src="${u}" style="width:100%;margin-top:6px"></audio>` : ''}
      <div class="row" style="margin-top:6px"><button type="button" data-train="${esc(x.id)}" ${x.notes.length ? '' : 'disabled'}>Train it</button><button type="button" data-play="${esc(x.id)}" ${x.notes.length ? '' : 'disabled'}>Play notes</button><button type="button" data-del="${esc(x.id)}">Delete</button></div></div>`;
    }).join('');
    this.all = all;
  }
};
$('cRec').onclick = () => catcher.toggle();
$('cSave').onclick = () => catcher.save();
$('cToss').onclick = () => { catcher.cur = null; $('cNew').classList.add('hide'); $('cTime').textContent = ''; };
$('cList').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const find = id => (catcher.all || []).find(x => x.id === id);
  if (b.dataset.train) { const x = find(b.dataset.train); const s = addSong(x.name, x.notes.map(n => Object.assign({}, n))); s.lyrics = x.lyrics || ''; save(); show('learn'); renderLearn(); }
  if (b.dataset.play) playSeq(find(b.dataset.play).notes, true);
  if (b.dataset.del) {
    if (b.textContent !== 'Tap again') { b.textContent = 'Tap again'; setTimeout(() => b.textContent = 'Delete', 3000); return; }
    await idb.del(b.dataset.del); catcher.list();
  }
};

/* ---------- boot ---------- */
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
  const m = $('micMsg'); m.classList.remove('hide'); m.textContent = 'This browser has no microphone access here. Open the page in Safari or Chrome.';
}
renderLearn();
}
