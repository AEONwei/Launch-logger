// Pitch Ladder core: pitch detection, note finding, ladder building.
// Plain functions so they can run in the browser and in Node tests.
(function (root) {
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function freqToMidi(f) { return 69 + 12 * Math.log2(f / 440); }
  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function noteName(m) {
    const r = Math.round(m);
    return NAMES[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1);
  }

  // Cents from target. octFree folds to the nearest octave so any voice can match.
  function centsOff(sung, target, octFree) {
    let d = (sung - target) * 100;
    if (octFree) d = ((((d % 1200) + 1800) % 1200) + 1200) % 1200 - 600;
    return d;
  }

  // YIN pitch detector. buf needs W + tauMax samples.
  function yin(buf, sr, W, minF, maxF, thresh) {
    thresh = thresh || 0.15;
    const tauMin = Math.max(2, Math.floor(sr / maxF));
    const tauMax = Math.min(Math.ceil(sr / minF), buf.length - W - 1);
    if (tauMax <= tauMin + 2) return null;
    let rms = 0;
    for (let i = 0; i < W; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / W);
    const d = new Float32Array(tauMax + 2);
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
      d[tau] = s;
    }
    // cumulative mean normalised difference
    const c = new Float32Array(tauMax + 2);
    c[0] = 1;
    let run = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      run += d[tau];
      c[tau] = run > 0 ? d[tau] * tau / run : 1;
    }
    let best = -1;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (c[tau] < thresh) {
        while (tau + 1 <= tauMax && c[tau + 1] < c[tau]) tau++;
        best = tau; break;
      }
    }
    if (best < 0) {
      let mv = 1e9;
      for (let tau = tauMin; tau <= tauMax; tau++) if (c[tau] < mv) { mv = c[tau]; best = tau; }
      if (mv > 0.35) return { f: 0, conf: 1 - mv, rms };
    }
    // parabolic interpolation
    let t = best;
    if (best > 1 && best < tauMax) {
      const a = c[best - 1], b = c[best], e = c[best + 1];
      const den = a + e - 2 * b;
      if (den !== 0) t = best + (a - e) / (2 * den);
    }
    return { f: sr / t, conf: 1 - c[best], rms };
  }

  // Simple low-pass + decimate to roughly 16 kHz.
  function downsample(x, sr) {
    const fac = Math.max(1, Math.round(sr / 16000));
    if (fac === 1) return { x, sr };
    const n = Math.floor(x.length / fac), y = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < fac; k++) s += x[i * fac + k];
      y[i] = s / fac;
    }
    return { x: y, sr: sr / fac };
  }

  // Turn a whole clip into a pitch track: [{t, m (midi or null), rms}]
  async function trackFromSamples(samples, sr, onProgress) {
    const ds = downsample(samples, sr);
    const x = ds.x, s = ds.sr;
    const W = Math.round(s * 0.032), minF = 65, maxF = 1100;
    const need = W + Math.ceil(s / minF) + 2;
    const hop = Math.round(s * 0.01);
    const out = [];
    let maxR = 0;
    for (let i = 0; i + need < x.length; i += hop) {
      const r = yin(x.subarray(i, i + need), s, W, minF, maxF, 0.15);
      const rms = r ? r.rms : 0;
      if (rms > maxR) maxR = rms;
      out.push({ t: i / s, f: r && r.f ? r.f : 0, conf: r ? r.conf : 0, rms });
      if (onProgress && out.length % 300 === 0) { onProgress(i / x.length); await new Promise(z => setTimeout(z, 0)); }
    }
    const gate = maxR * 0.06;
    return out.map(p => ({ t: p.t, rms: p.rms, m: (p.f > 0 && p.conf > 0.75 && p.rms > gate) ? freqToMidi(p.f) : null }));
  }

  // Pitch track -> notes [{midi, start, dur}]
  function segment(track, opts) {
    opts = opts || {};
    const minDur = opts.minDur || 0.09, gapFill = opts.gapFill || 0.06;
    if (!track.length) return [];
    const hop = track.length > 1 ? (track[track.length - 1].t - track[0].t) / (track.length - 1) : 0.01;
    // median filter voiced values
    const m = track.map(p => p.m);
    const sm = m.map((v, i) => {
      if (v == null) return null;
      const w = [];
      for (let k = -3; k <= 3; k++) { const u = m[i + k]; if (u != null) w.push(u); }
      w.sort((a, b) => a - b);
      return w[w.length >> 1];
    });
    // fix single octave slips against neighbours
    for (let i = 1; i < sm.length - 1; i++) {
      if (sm[i] == null) continue;
      const ref = sm[i - 1] != null ? sm[i - 1] : sm[i + 1];
      if (ref == null) continue;
      const d = sm[i] - ref;
      if (Math.abs(Math.abs(d) - 12) < 0.7) sm[i] -= 12 * Math.sign(d);
    }
    // run-length on rounded notes
    let runs = [];
    let cur = null;
    sm.forEach((v, i) => {
      const r = v == null ? null : Math.round(v);
      if (cur && cur.r === r) { cur.n++; cur.sum += v || 0; }
      else { cur = { r, i, n: 1, sum: v || 0 }; runs.push(cur); }
    });
    // drop short voiced blips (slides, vibrato crossings)
    const minN = Math.max(1, Math.round(minDur / hop));
    runs = runs.filter(x => x.r == null || x.n >= minN);
    // bridge small gaps between equal notes, merge equal neighbours
    const merged = [];
    for (const x of runs) {
      const last = merged[merged.length - 1];
      if (x.r == null) { merged.push(x); continue; }
      if (last && last.r === x.r) { last.n = x.i + x.n - last.i; last.sum += x.sum; continue; }
      if (last && last.r == null && last.n * hop <= gapFill) {
        const prev = merged[merged.length - 2];
        if (prev && prev.r === x.r) { merged.pop(); prev.n = x.i + x.n - prev.i; prev.sum += x.sum; continue; }
      }
      merged.push(x);
    }
    return merged.filter(x => x.r != null).map(x => ({
      midi: x.r,
      start: +(track[x.i].t).toFixed(3),
      dur: +(x.n * hop).toFixed(3)
    }));
  }

  // Build the learning ladder: single notes, then pairs, then longer chains.
  function buildLadder(notes) {
    const seq = notes.map(n => n.midi), N = seq.length;
    const levels = [];
    if (!N) return levels;
    const seen = new Map();
    const singles = [];
    seq.forEach((m, i) => {
      if (!seen.has(m)) { seen.set(m, singles.length); singles.push({ start: i, len: 1, reps: 1 }); }
      else singles[seen.get(m)].reps++;
    });
    levels.push({ len: 1, title: 'Single notes', drills: singles });
    const lens = [];
    for (const L of [2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64]) if (L < N) lens.push(L);
    if (N > 1) lens.push(N);
    for (const L of lens) {
      const step = L <= 3 ? 1 : Math.floor(L / 2);
      const starts = [];
      for (let s = 0; s + L <= N; s += step) starts.push(s);
      if (starts[starts.length - 1] !== N - L) starts.push(N - L);
      const map = new Map(), drills = [];
      for (const s of starts) {
        const key = seq.slice(s, s + L).join(',');
        if (map.has(key)) drills[map.get(key)].reps++;
        else { map.set(key, drills.length); drills.push({ start: s, len: L, reps: 1 }); }
      }
      const title = L === N ? 'Whole part' : L === 2 ? 'Pairs' : L + '-note chains';
      levels.push({ len: L, title, drills });
    }
    return levels;
  }

  function drillKey(notes, d) {
    return notes.slice(d.start, d.start + d.len).map(n => n.midi).join(',');
  }

  const api = { NAMES, freqToMidi, midiToFreq, noteName, centsOff, yin, downsample, trackFromSamples, segment, buildLadder, drillKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PL = api;
})(typeof window !== 'undefined' ? window : globalThis);
