/* Zen mode's living background: fluid energy drawn by the phone's graphics chip.
   Idle: slow drift. Bey loaded: the current is drawn inward and brightens. Launch: it bursts outward, harder for a stronger launch.
   If the phone can't draw it, Zen mode keeps its plain dark screen. */
(() => {
  const cv = document.getElementById('znFx'); if (!cv) return;
  const calm = () => document.documentElement.dataset.calm === 'on' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;uniform vec2 R;uniform float T,F,C,S,P,G,L;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return v;}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);float d=length(u);vec2 w=u/(d+.0001);
  float tw=(.5*C+.35*G)/(d+.35),c=cos(tw),s=sin(tw);vec2 v=mat2(c,-s,s,c)*u;
  vec2 q=vec2(b(v*1.7+vec2(0.,F)),b(v*1.7+vec2(5.2,1.3-F*.8)));
  vec2 k=vec2(b(v*1.9+2.6*q+vec2(1.7,9.2)+F*.6),b(v*1.9+2.6*q+vec2(8.3,2.8)-F*.5));
  float f=b(v*1.8+2.8*k);
  float strand=pow(1.-abs(2.*f-1.),9.)+.55*pow(1.-abs(2.*k.x-1.),14.);
  float ray=n(w*3.2+vec2(log(d+.05)*1.6+(G>.02?-F*2.2:F*2.2),q.x*1.5));ray=pow(ray,3.);
  float ring=exp(-pow((d-S*1.25)*(7.-2.5*P),2.))*exp(-S*1.5);
  vec3 deep=mix(vec3(.01,.05,.11),vec3(.10,.025,.05),L),mid=mix(vec3(.03,.42,.62),vec3(.72,.20,.09),L),hot=mix(vec3(.55,.92,1.),vec3(1.,.72,.34),L),alt=mix(vec3(.34,.20,.78),vec3(.55,.10,.42),L);
  float gain=.42+.5*C+1.1*G*(.5+P);
  vec3 col=deep*(.35+1.3*f);col+=mix(mid,alt,smoothstep(.35,.7,q.y))*strand*gain;col+=mid*f*f*(.16+.35*C+.6*G);
  col+=hot*ray*(.22*C+.75*G*(.4+P))*smoothstep(.12,.6,d);
  col+=mix(hot,vec3(1.,.82,.45),P*.6)*ring*(.35+.75*P)*(.45+.9*f);
  vec2 g=v*13.+q*3.;vec2 id=floor(g),o=vec2(h(id),h(id+9.1))*.6+.2;float tk=.5+.5*sin(T*(.6+h(id+3.)*1.6)+h(id)*6.28);
  col+=hot*smoothstep(.11,0.,length(fract(g)-o))*step(.72,h(id+5.))*tk*tk*(.3+.6*C+.8*G);
  col*=mix(.34+.16*G,1.,smoothstep(.08,.55,d));
  col*=1.-.35*smoothstep(.7,1.3,d);col=col/(1.+.45*col);
  col+=(h(gl_FragCoord.xy+fract(T))-.5)/160.;gl_FragColor=vec4(col,1.);}`;
  let gl = null, U = {}, raf = 0, last = 0, flow = 3, tt = 0, charge = 0, want = 0, surge = 0, shock = 9, power = 0, lock = 0, lockTo = 0, scale = .6, slow = 0, run = false;
  function init() {
    if (gl) return true; gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return false;
    const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('zenfx', gl.getShaderInfoLog(o)); gl = null; return false; } gl.attachShader(pr, o); }
    gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); for (const k of 'RTFCSPGL') U[k] = gl.getUniformLocation(pr, k); return true;
  }
  function size() { const w = Math.max(2, Math.round(innerWidth * scale)), h = Math.max(2, Math.round(innerHeight * scale)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); }
  function frame(now) {
    if (!run) return; raf = requestAnimationFrame(frame); const raw = now - last; last = now; const dt = Math.min(.05, raw / 1000), soft = calm();
    if (raw > 26 && raw < 400) { if (++slow > 40 && scale > .26) { scale *= .8; slow = 0; } } else if (slow) slow--; // an older phone gets a softer picture instead of a choppy one
    tt = (tt + dt) % 600; charge += (want - charge) * Math.min(1, dt * 2.2); surge *= Math.exp(-dt * 1.15); shock += dt; lock += (lockTo - lock) * Math.min(1, dt * 1.5);
    flow += dt * (soft ? .03 : .075 + .3 * charge + 1.1 * surge); size();
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.T, tt); gl.uniform1f(U.F, flow); gl.uniform1f(U.C, charge); gl.uniform1f(U.S, soft ? 9 : shock); gl.uniform1f(U.P, power); gl.uniform1f(U.G, soft ? surge * .35 : surge); gl.uniform1f(U.L, lock); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function start() { if (run || document.hidden) return; if (!init()) { cv.hidden = true; return; } cv.hidden = false; run = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { run = false; cancelAnimationFrame(raf); }
  let wanted = false;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stop(); gl = null; cv.hidden = true; });
  cv.addEventListener('webglcontextrestored', () => { if (wanted) start(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (wanted) start(); });
  window.LLZenFx = {
    show(v) { wanted = v; if (v) start(); else { stop(); cv.hidden = true; } }, mood(m) { lockTo = m === 'lock' ? 1 : 0; }, load(v) { want = v ? 1 : 0; },
    burst(sp) { power = Math.max(0, Math.min(1, (sp - 4000) / 6500)); surge = .45 + .55 * power; shock = 0; want = 0; }, get state() { return { run, charge, surge, power, scale, gl: !!gl }; }
  };
})();
