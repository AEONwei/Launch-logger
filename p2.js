// Player 2: a second Battle Pass on the same phone. Own Bluetooth link, own message buffer,
// same decoder as Player 1. Launches are logged tagged "P2" and fed to the battle as Player 2.
(() => {
  const $ = id => document.getElementById(id);
  const SVC = '55c40000-f8eb-11ec-b939-0242ac120002', NOTIFY = '55c4f002-f8eb-11ec-b939-0242ac120002', WRITE = '55c4f001-f8eb-11ec-b939-0242ac120002';
  const P = { dev: null, wr: null, counter: null, buf: [], t: null, last: null, attached: false, serial: '' };
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const name = () => (window.LL && LL.cfg.p2name) || 'Player 2';

  function ui(state, sub) {
    const b = $('p2Btn'), s = $('p2Txt'); if (!b) return;
    b.textContent = P.wr ? 'P2: end session' : 'Connect Player 2';
    s.textContent = state + (sub ? ' · ' + sub : ''); s.parentNode.classList.toggle('on', !!P.wr);
  }
  async function connect() {
    if (P.wr) { try { await P.wr.writeValueWithoutResponse ? P.wr.writeValueWithoutResponse(new Uint8Array([0x63])) : P.wr.writeValue(new Uint8Array([0x63])); } catch (e) {} setTimeout(() => { try { P.dev && P.dev.gatt.connected && P.dev.gatt.disconnect(); } catch (e) {} }, 2000); return; }
    if (!navigator.bluetooth) { ui('Bluetooth not available here'); return; }
    try {
      ui('Pick the SECOND Battle Pass', 'both are called BEYBLADE_TOOL01');
      const dev = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'BEYBLADE' }], optionalServices: [SVC] });
      P.dev = dev; dev.addEventListener('gattserverdisconnected', () => { P.wr = null; P.counter = null; ui('Player 2 disconnected'); window.LL && LL.say(name() + ' disconnected'); });
      ui('Connecting Player 2…');
      const srv = await dev.gatt.connect(), s = await srv.getPrimaryService(SVC);
      const nc = await s.getCharacteristic(NOTIFY); let wc = null; try { wc = await s.getCharacteristic(WRITE); } catch (e) {}
      await nc.startNotifications(); nc.addEventListener('characteristicvaluechanged', e => { const v = e.target.value; onPage(new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength))); });
      P.wr = wc || true; if (wc) { try { await (wc.writeValueWithoutResponse ? wc.writeValueWithoutResponse(new Uint8Array([0x51])) : wc.writeValue(new Uint8Array([0x51]))); } catch (e) {} }
      ui(name() + ' connected', 'waiting for status'); window.LL && (LL.say(name() + ' connected'), LL.beep(990, .12));
    } catch (e) { ui(e.name === 'NotFoundError' ? 'No second Battle Pass chosen' : 'Player 2 couldn’t connect', e.message); }
  }
  function onPage(p) {
    P.buf.push(p); clearTimeout(P.t);
    if (p[0] === 0x73) return flush();
    P.t = setTimeout(flush, P.buf.some(x => x[0] !== 0xa0) ? 2500 : 150);
  }
  function flush() {
    clearTimeout(P.t); const pages = P.buf; P.buf = []; if (!pages.length || !window.__ll) return;
    let r; try { r = __ll.decode(pages); } catch (e) { return; }
    if (r.kind === 'headers') { r.headers.forEach(h => { P.attached = h.attached; if (P.counter == null) P.counter = h.counter; }); const h = pages[pages.length - 1];
      P.serial = Array.from(h.slice(11, 17), b => b.toString(16).padStart(2, '0')).join('').slice(-6); ui(name() + ' connected', (P.attached ? 'Bey loaded · ' : '') + 'ID ' + P.serial); return; }
    if (r.kind === 'curve') { if (P.last && r.curve.length && Date.now() - P.last.t < 10000) { P.last.curve = r.curve; } return; }
    if (r.kind !== 'body' || !r.values.length) return;
    if (P.counter != null && r.counter === P.counter) return;
    P.counter = r.counter; P.attached = false; const sp = r.values[r.values.length - 1];
    const s = __ll.addShot(sp, { n: r.counter, src: 'live', player: 2, curve: r.curve }); P.last = s;
    ui(name() + ' connected', 'last ' + fmt(sp));
    window.LL && LL.toast(`${name()}: ${fmt(sp)}`);
    if (window.LLBattle && LLBattle.onLaunch2) LLBattle.onLaunch2(s);
  }
  window.LLP2 = { connected: () => !!P.wr, name, get serial() { return P.serial; } };
  document.addEventListener('click', e => { if (e.target.id === 'p2Btn') connect(); });
})();
