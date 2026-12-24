/* PWS3D: a home for Grei's PWS3D Battle Bypass (an ESP32-S3 RPM meter with a tilt sensor).
   Connect it over Bluetooth, see every control and reading it offers, name each one, pick how to read its bytes,
   watch them live, send commands to the ones that take them, and optionally log its RPM readings as launches.
   The map is saved on the phone, so the next connect shows your names straight away. Copy for Claude hands the
   whole map plus recent messages over, so new features can be built on top of it.
   Web Bluetooth only opens services named up front: it asks for the common ESP32 and serial ones, any it has learned
   from the device's own advertising, and any you add. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL, KEY = 'll_pws';
  const GUESS = ['battery_service', 'device_information', 'generic_access', 'environmental_sensing', 'user_data',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e', '4fafc201-1fb5-459e-8fcc-c5c9c331914b', '0000ffe0-0000-1000-8000-00805f9b34fb', '000000ff-0000-1000-8000-00805f9b34fb',
    '0000fff0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000abf0-0000-1000-8000-00805f9b34fb', '0000ae30-0000-1000-8000-00805f9b34fb',
    '6e40fff0-b5a3-f393-e0a9-e50e24dcca9e', '19b10000-e8f2-537e-4f6c-d104768a1214', '55c4f000-f8eb-11ec-b939-0242ac120002', '0000180f-0000-1000-8000-00805f9b34fb'];
  const FMT = [['hex', 'Raw bytes'], ['text', 'Text'], ['u8', 'Number (1 byte)'], ['i16', 'Number (2 bytes, signed)'], ['u16', 'Number (2 bytes)'], ['i32', 'Number (4 bytes, signed)'], ['u32', 'Number (4 bytes)'], ['f32', 'Decimal (4 bytes)']];
  const ROLE = [['', 'No job'], ['rpm', 'RPM (log as launches)'], ['tiltx', 'Tilt X'], ['tilty', 'Tilt Y'], ['battery', 'Battery'], ['button', 'Button']];
  let S = load(), dev = null, chars = [], vals = {}, hist = {}, cnt = {}, msgs = [], adv = [], status = '', lastLaunch = 0;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || { map: {}, svcs: [] }; } catch (e) { return { map: {}, svcs: [] }; } }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = dv => [...new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)].map(b => b.toString(16).padStart(2, '0')).join(' ');
  const full = u => /^[0-9a-f]{4}$/.test(u) ? `0000${u}-0000-1000-8000-00805f9b34fb` : u;
  const short = u => /^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/.test(u) ? u.slice(4, 8) : u.slice(0, 8);
  const m = u => S.map[u] || (S.map[u] = { name: '', fmt: 'hex', role: '' });
  function decode(dv, f) {
    try {
      if (f === 'text') return new TextDecoder().decode(dv);
      if (f === 'u8') return dv.getUint8(0); if (f === 'i16') return dv.getInt16(0, true); if (f === 'u16') return dv.getUint16(0, true);
      if (f === 'i32') return dv.getInt32(0, true); if (f === 'u32') return dv.getUint32(0, true); if (f === 'f32') return +dv.getFloat32(0, true).toFixed(3);
    } catch (e) { return 'too short'; }
    return hex(dv);
  }
  const sec = document.createElement('section'); sec.id = 'tab-pws'; sec.hidden = true;
  sec.innerHTML = `<h1>PWS3D</h1><div id="pwsBox"></div>`; ($('tab-day') || document.querySelector('section')).after(sec);
  function spark(a) {
    if (!a || a.length < 2 || a.some(v => typeof v !== 'number')) return ''; const lo = Math.min(...a), hi = Math.max(...a), W = 120, H = 28;
    return `<svg width="${W}" height="${H}" aria-hidden="true" style="vertical-align:middle"><path d="${a.map((v, i) => `${i ? 'L' : 'M'}${(i * W / (a.length - 1)).toFixed(1)} ${(H - 3 - (H - 6) * (hi > lo ? (v - lo) / (hi - lo) : .5)).toFixed(1)}`).join('')}" fill="none" stroke="var(--acc)" stroke-width="2"/></svg>`;
  }
  function card(c) {
    const u = c.uuid, x = m(u), p = Object.entries(c.properties).filter(([, v]) => v === true).map(([k]) => k), v = vals[u];
    return `<div class="panel" data-u="${u}" style="padding:12px 14px;margin:8px 0">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input data-k="name" value="${esc(x.name)}" placeholder="Name this (e.g. RPM)" aria-label="Name for ${short(u)}" style="flex:1 1 160px;font-size:16px;min-height:44px">
        <span class="mute" style="font-size:12px">${esc(short(u))} · ${esc(p.join(', '))}</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select data-k="fmt" aria-label="Read as" style="font-size:15px;min-height:44px">${FMT.map(([k, t]) => `<option value="${k}"${x.fmt === k ? ' selected' : ''}>${t}</option>`).join('')}</select>
        <select data-k="role" aria-label="Job" style="font-size:15px;min-height:44px">${ROLE.map(([k, t]) => `<option value="${k}"${x.role === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      <p style="margin:10px 0 0;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;word-break:break-all" class="pwV">${v == null ? '<span class="mute" style="font-size:15px;font-weight:400">No reading yet</span>' : esc(v)}</p>
      <p class="mute pwH" style="margin:4px 0 0;font-size:13px">${cnt[u] ? `${cnt[u]} messages ${spark(hist[u])}` : ''}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${p.includes('read') ? `<button data-a="read" class="small">Read now</button>` : ''}
        ${p.includes('write') || p.includes('writeWithoutResponse') ? `<input data-k="cmd" placeholder="Send: hex like 01 or text" aria-label="Command to send" style="flex:1 1 140px;font-size:16px;min-height:44px"><button data-a="send" class="small">Send</button>` : ''}</div></div>`;
  }
  function render() {
    const b = $('pwsBox'); if (!b) return; const on = dev && dev.gatt.connected;
    b.innerHTML = `<div class="panel"><p style="margin:0 0 8px">${on ? `Connected to <b>${esc(dev.name || 'your device')}</b>. ${chars.length} control${chars.length === 1 ? '' : 's'} found.` : 'Turn your PWS3D on, then connect. Every reading and control it offers shows up below for you to name.'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pri" id="pwGo" style="min-height:48px">${on ? 'Reconnect' : 'Connect PWS3D'}</button>${on ? '<button id="pwOff" style="min-height:48px">Disconnect</button>' : ''}<button id="pwCopy" style="min-height:48px">Copy for Claude</button></div>
      <p id="pwStat" class="mute" style="font-size:14px;margin:8px 0 0">${esc(status)}</p>
      <details style="margin-top:8px"><summary style="min-height:44px;line-height:44px">Add a service ID</summary><p class="mute" style="font-size:14px;margin:4px 0">If nothing shows after connecting, the PWS3D uses a service this app doesn't know yet. Find it in a free scanner app like nRF Connect, add it here, then reconnect.</p>
        <div style="display:flex;gap:8px"><input id="pwSvc" placeholder="e.g. ffe0 or a full ID" autocomplete="off" autocapitalize="off" style="flex:1;font-size:16px;min-height:44px"><button id="pwAdd" class="small">Add</button></div>
        ${S.svcs.length ? `<p class="mute" style="font-size:13px">Saved: ${S.svcs.map(esc).join(', ')}</p>` : ''}</details>
      <p class="mute" style="font-size:13px;margin:8px 0 0">Tip: if your PWS3D has the paid firmware, its BX-09 mode can also connect through Practice like a Battle Pass.</p></div>
      ${chars.map(card).join('')}`;
  }
  function paint(u) {
    const el = document.querySelector(`#pwsBox [data-u="${u}"]`); if (!el) return;
    el.querySelector('.pwV').textContent = vals[u]; el.querySelector('.pwH').innerHTML = `${cnt[u]} messages ${spark(hist[u])}`;
  }
  function got(c, dv) {
    const u = c.uuid, x = m(u), v = decode(dv, x.fmt); vals[u] = v; cnt[u] = (cnt[u] || 0) + 1; (hist[u] = hist[u] || []).push(v); if (hist[u].length > 60) hist[u].shift();
    msgs.push([Date.now(), short(u), hex(dv)]); if (msgs.length > 400) msgs.shift();
    if (x.role === 'rpm' && typeof v === 'number' && v > 1000 && v < 20000 && Date.now() - lastLaunch > 1500) { lastLaunch = Date.now(); const s = LL().addShot(v, { src: 'pws' }); LL().toast(`PWS3D launch: ${Math.round(v).toLocaleString('en-US')}`); if (LL().afterLaunch) try { LL().afterLaunch(s); } catch (e) {} }
    if (!sec.hidden) paint(u);
  }
  async function connect() {
    if (!navigator.bluetooth) { status = 'This browser has no Bluetooth. Open the app in Bluefy.'; render(); return; }
    const opt = [...new Set([...GUESS, ...S.svcs.map(full), ...adv])];
    try { status = 'Pick your PWS3D from the list…'; render(); dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: opt }); }
    catch (e) { status = e.name === 'NotFoundError' ? 'No device picked.' : 'Couldn’t open the device list: ' + e.message; render(); return; }
    try { if (dev.watchAdvertisements) { dev.addEventListener('advertisementreceived', e => { const nu = (e.uuids || []).filter(x => !opt.includes(x)); if (nu.length) { adv.push(...nu); S.svcs = [...new Set([...S.svcs, ...nu])]; save(); status = 'Found new services from the device. Tap Reconnect to open them.'; render(); } }, { once: true }); dev.watchAdvertisements().catch(() => {}); } } catch (e) {}
    try {
      status = 'Connecting…'; render(); const g = await dev.gatt.connect(); dev.addEventListener('gattserverdisconnected', () => { status = 'Disconnected.'; render(); });
      chars = []; let SV = []; try { SV = await g.getPrimaryServices(); } catch (e) {}
      for (const s of SV) { let C = []; try { C = await s.getCharacteristics(); } catch (e) {} for (const c of C) { chars.push(c);
        if (c.properties.notify || c.properties.indicate) try { await c.startNotifications(); c.addEventListener('characteristicvaluechanged', e => got(c, e.target.value)); } catch (e) {}
        if (c.properties.read) try { got(c, await c.readValue()); } catch (e) {} } }
      status = chars.length ? 'Launch or tilt the device and watch which readings move. Name them and pick a job.' : 'Connected, but no readings opened. Add the PWS3D’s service ID below, then reconnect.';
      LL().toast('PWS3D connected');
    } catch (e) { status = 'Couldn’t connect: ' + e.message; }
    render();
  }
  sec.addEventListener('click', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.id === 'pwGo') return connect();
    if (t.id === 'pwOff') { try { dev.gatt.disconnect(); } catch (x) {} return render(); }
    if (t.id === 'pwAdd') { const v = $('pwSvc').value.trim().toLowerCase(); if (/^([0-9a-f]{4}|[0-9a-f-]{36})$/.test(v)) { S.svcs = [...new Set([...S.svcs, full(v)])]; save(); status = 'Saved. Tap Connect to open it.'; } else status = 'That doesn’t look like a service ID.'; return render(); }
    if (t.id === 'pwCopy') { const out = JSON.stringify({ pws3d: 1, when: new Date().toString(), device: dev && dev.name, map: chars.map(c => ({ uuid: c.uuid, service: c.service && c.service.uuid, props: Object.entries(c.properties).filter(([, v]) => v === true).map(([k]) => k), ...m(c.uuid), last: vals[c.uuid] })), saved: S, msgs: msgs.slice(-200) });
      let ok = false; try { await navigator.clipboard.writeText(out); ok = true; } catch (x) {} status = ok ? 'Copied. Paste it into your chat with Claude.' : 'Couldn’t copy on this browser.'; return render(); }
    const card = t.closest('[data-u]'); if (!card) return; const c = chars.find(x => x.uuid === card.dataset.u); if (!c) return;
    if (t.dataset.a === 'read') { try { got(c, await c.readValue()); } catch (x) { LL().toast('Read failed'); } }
    if (t.dataset.a === 'send') { const s = card.querySelector('[data-k=cmd]').value.trim(); if (!s) return; const bytes = /^([0-9a-f]{2}\s*)+$/i.test(s) ? new Uint8Array(s.split(/\s+/).join('').match(/../g).map(h => parseInt(h, 16))) : new TextEncoder().encode(s);
      try { await (c.properties.write ? c.writeValueWithResponse(bytes) : c.writeValueWithoutResponse(bytes)); msgs.push([Date.now(), short(c.uuid), 'sent ' + s]); LL().toast('Sent'); } catch (x) { LL().toast('Send failed: ' + x.message); } }
  });
  sec.addEventListener('change', e => { const k = e.target.dataset.k, card = e.target.closest('[data-u]'); if (!k || !card || k === 'cmd') return; m(card.dataset.u)[k] = e.target.value; save(); if (k === 'fmt') { delete vals[card.dataset.u]; hist[card.dataset.u] = []; } });
  render();
  window.LLPws = { render, get chars() { return chars; }, get map() { return S.map; } };
})();
