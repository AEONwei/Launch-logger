/* Device explorer (Test lab): connect to any Bluetooth gadget, such as the PWS3D Battle Bypass, list what it offers,
   read what can be read and record everything it sends while you launch. The copy goes to Claude to decode things like launch angle.
   Web Bluetooth only opens services named up front, so it asks for the common ESP32 and serial ones, the Battle Pass's, and any you type. */
(() => {
  const $ = id => document.getElementById(id), LL = () => window.LL;
  const GUESS = ['battery_service', 'device_information', 'generic_access', 'environmental_sensing', 'heart_rate', 'cycling_speed_and_cadence', 'user_data',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e', '4fafc201-1fb5-459e-8fcc-c5c9c331914b', '0000ffe0-0000-1000-8000-00805f9b34fb', '000000ff-0000-1000-8000-00805f9b34fb', '0000fff0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb',
    '0000abf0-0000-1000-8000-00805f9b34fb', '0000ae30-0000-1000-8000-00805f9b34fb', '0000feaa-0000-1000-8000-00805f9b34fb', '6e40fff0-b5a3-f393-e0a9-e50e24dcca9e', '19b10000-e8f2-537e-4f6c-d104768a1214', '55c4f000-f8eb-11ec-b939-0242ac120002'];
  let dev = null, log = [], info = [], rec = false, t0 = 0, mark = 0;
  const hex = dv => [...new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)].map(b => b.toString(16).padStart(2, '0')).join(' ');
  const txt = dv => { const s = [...new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)]; return s.every(b => b >= 32 && b < 127) ? String.fromCharCode(...s) : ''; };
  const sec = () => ((Date.now() - t0) / 1000).toFixed(2);
  const panel = document.createElement('div'); panel.className = 'panel'; panel.id = 'dxP';
  panel.innerHTML = `<h2>Device explorer</h2><p class="mute" style="font-size:15px;margin-top:0">For your PWS3D or any other gadget. Connect it, press Record, do a few launches, then copy the results for Claude. Claude works out which numbers are the angle.</p>
    <label style="font-size:14px;display:block;margin:6px 0">Extra service ID (optional)<input id="dxSvc" placeholder="e.g. 0000ffe0-0000-1000-8000-00805f9b34fb" autocomplete="off" autocapitalize="off" style="width:100%;font-size:15px;min-height:44px"></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pri" id="dxGo" style="min-height:48px">Connect a device</button><button id="dxRec" style="min-height:48px" disabled>Record</button><button id="dxMark" style="min-height:48px" disabled>Mark launch</button><button id="dxCopy" style="min-height:48px">Copy for Claude</button></div>
    <p id="dxStat" style="font-size:15px;margin:10px 0 4px"></p><pre id="dxList" style="white-space:pre-wrap;font-size:13px;max-height:260px;overflow:auto;margin:0"></pre><textarea id="dxOut" hidden style="width:100%;height:120px"></textarea>`;
  const lab = $('btnLabCopy'); (lab ? lab.closest('.panel') : $('tab-lab').lastElementChild).before(panel);
  const show = () => { $('dxStat').textContent = dev ? `${dev.gatt.connected ? 'Connected to' : 'Lost'} ${dev.name || 'the device'}${rec ? ` · recording, ${log.length} messages` : log.length ? ` · ${log.length} messages saved` : ''}` : 'Not connected.'; $('dxRec').disabled = !dev; $('dxMark').disabled = !rec; $('dxRec').textContent = rec ? 'Stop' : 'Record'; $('dxList').textContent = info.join('\n') + (log.length ? '\n\nLatest:\n' + log.slice(-6).map(x => `${x[0]}s ${x[1]} ${x[2]}`).join('\n') : ''); };
  async function go() {
    if (!navigator.bluetooth) { $('dxStat').textContent = 'This browser has no Bluetooth. Open the app in Bluefy.'; return; }
    const extra = $('dxSvc').value.trim().toLowerCase(), opt = [...new Set([...GUESS, ...(extra ? [/^[0-9a-f]{4}$/.test(extra) ? `0000${extra}-0000-1000-8000-00805f9b34fb` : extra] : [])])];
    try { $('dxStat').textContent = 'Pick your device…'; dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: opt }); } catch (e) { $('dxStat').textContent = e.name === 'NotFoundError' ? 'No device picked.' : 'Couldn’t start: ' + e.message; return; }
    info = [`Device: ${dev.name || '(no name)'}`]; log = []; t0 = Date.now(); show();
    try { $('dxStat').textContent = 'Connecting…'; const g = await dev.gatt.connect(); dev.addEventListener('gattserverdisconnected', () => { rec = false; show(); LL().toast('Device disconnected'); });
      let S = []; try { S = await g.getPrimaryServices(); } catch (e) { info.push('No known services opened. Ask Claude for its service ID, or find it in a Bluetooth scanner app such as nRF Connect.'); }
      for (const s of S) { info.push(`Service ${s.uuid}`); let C = []; try { C = await s.getCharacteristics(); } catch (e) { info.push('  (couldn’t list)'); }
        for (const c of C) { const p = Object.entries(c.properties).filter(([, v]) => v === true).map(([k]) => k).join(', '); let v = '';
          if (c.properties.read) try { const d = await c.readValue(); v = ` = ${hex(d)}${txt(d) ? ` "${txt(d)}"` : ''}`; } catch (e) { v = ' (read failed)'; }
          info.push(`  ${c.uuid} [${p}]${v}`);
          if (c.properties.notify || c.properties.indicate) try { await c.startNotifications(); c.addEventListener('characteristicvaluechanged', e => { if (!rec) return; log.push([sec(), c.uuid.slice(4, 8), hex(e.target.value)]); if (log.length % 5 === 1) show(); }); } catch (e) { info.push('    (couldn’t listen)'); } } }
      $('dxStat').textContent = ''; show();
    } catch (e) { $('dxStat').textContent = 'Couldn’t connect: ' + e.message; }
  }
  $('dxGo').onclick = go;
  $('dxRec').onclick = () => { rec = !rec; if (rec) { log = []; t0 = Date.now(); mark = 0; } show(); };
  $('dxMark').onclick = () => { mark++; log.push([sec(), 'mark', 'launch ' + mark]); LL().beep(880, .08); show(); };
  $('dxCopy').onclick = async () => { const t = JSON.stringify({ devx: 1, when: new Date().toString(), info, log }); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {} if (!ok) { const o = $('dxOut'); o.hidden = false; o.value = t; o.select(); } $('dxStat').textContent = ok ? `Copied ${log.length} messages. Paste them into your chat with Claude.` : 'Copy the text below and paste it into your chat with Claude.'; };
  show();
  window.LLDevx = { get log() { return log; }, get info() { return info; } };
})();
