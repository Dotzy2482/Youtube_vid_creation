// Deterministic frame renderer: window.renderAt(t) draws the exact frame for time t.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Toon } from './toon.js';
import { SHOTS } from './shots.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });

// ---------- post: lens distortion, whip blur, grade, vignette, grain ----------
const post = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: rt.texture }, uTime: { value: 0 }, uBlur: { value: new THREE.Vector2() }, uTaps: { value: 1 },
              uK: { value: 0.22 }, uFlash: { value: 0 }, uVig: { value: 0.45 }, uExposure: { value: 1.0 },
              uTint: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.08 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uBlur; uniform int uTaps; uniform float uTime, uK, uFlash, uVig, uExposure, uSat; uniform vec3 uTint;
    varying vec2 vUv;
    vec3 shoulder(vec3 x){ vec3 s = 0.9 + 0.1*(1.0-exp(-(x-0.9)/0.1)); return mix(x, s, step(0.9, x)); }
    vec3 toSRGB(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-0.055, step(0.0031308, c)); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 p = vUv - 0.5; vec2 q = p * vec2(0.5625, 1.0); float r2 = dot(q, q);
      float f = (1.0 + uK*r2) / (1.0 + uK*0.33);
      vec2 uv = 0.5 + p*f;
      vec3 col = vec3(0.); float n = 0.;
      for (int i = 0; i < 9; i++) {
        if (i >= uTaps) break;
        float o = uTaps > 1 ? float(i)/float(uTaps-1) - 0.5 : 0.;
        vec2 u = uv + uBlur*o;
        float ca = 0.006*r2;
        col.r += texture2D(tDiffuse, 0.5 + (u-0.5)*(1.0+ca)).r;
        col.g += texture2D(tDiffuse, u).g;
        col.b += texture2D(tDiffuse, 0.5 + (u-0.5)*(1.0-ca)).b;
        n += 1.;
      }
      col /= n;
      col = shoulder(col*uExposure) * uTint;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, uSat);
      col = toSRGB(col);
      float v = smoothstep(0.95, 0.3, length(p*vec2(0.95, 0.8))*1.25);
      col *= mix(1.0-uVig, 1.0, v);
      col += (hash(vUv*vec2(1080.,1920.) + uTime*37.) - 0.5) * 0.03;
      col = mix(col, vec3(1.), uFlash);
      gl_FragColor = vec4(col, 1.);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene();
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const postMesh = new THREE.Mesh(tri, post); postMesh.frustumCulled = false; postScene.add(postMesh);
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------- helpers shared with the shots ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  io: t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => (t = clamp(t), 1 - Math.pow(1 - t, 3)),
  in: t => (t = clamp(t), t * t * t),
  back: t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  sine: t => (t = clamp(t), -(Math.cos(Math.PI * t) - 1) / 2),
};
const norm = s => s.toLocaleLowerCase('tr-TR').replace(/[^0-9a-zçğıöşüâîû']/g, '');

let TL = null;
const cues = [];
const flashes = [];
const ov = document.getElementById('ov');
const capBox = document.getElementById('cap');
const flashEl = document.getElementById('flash');

function wordTime(lineId, prefix, edge = 's') {
  const ln = TL.lines.find(l => l.id === lineId);
  if (!ln) throw new Error('no line ' + lineId);
  if (prefix === '^') return ln.start;
  if (prefix === '$') return ln.end;
  const p = norm(prefix);
  const w = ln.words.find(w => norm(w.w).startsWith(p));
  if (!w) throw new Error(`word "${prefix}" not in ${lineId}`);
  return w[edge];
}

// pop-in/out animation for overlay elements; times are local to the shot
function pop(el, lt, tIn, tOut = 1e9, o = {}) {
  const type = o.type || 'pop', rot = o.rot || 0, sc = o.scale || 1, dur = o.dur || 0.28;
  if (lt < tIn || lt > tOut + 0.2) { el.style.display = 'none'; return 0; }
  el.style.display = 'block';
  let s = 1, a = 1, dx = 0, dy = 0, r = rot;
  const k = (lt - tIn) / dur;
  if (type === 'pop') { s = k < 1 ? ease.back(k) : 1; a = clamp(k * 3); }
  if (type === 'slam') { const kk = clamp((lt - tIn) / 0.16); s = lerp(2.6, 1, ease.out(kk)) + (kk >= 1 ? Math.sin((lt - tIn - 0.16) * 40) * Math.exp(-(lt - tIn - 0.16) * 12) * 0.06 : 0); a = clamp(kk * 4); }
  if (type === 'down') { dy = -90 * (1 - ease.out(k)); a = clamp(k * 2); }
  if (type === 'up') { dy = 90 * (1 - ease.out(k)); a = clamp(k * 2); }
  if (type === 'left') { dx = -500 * (1 - ease.out(k)); a = clamp(k * 3); }
  if (type === 'right') { dx = 500 * (1 - ease.out(k)); a = clamp(k * 3); }
  if (type === 'fade') { a = clamp(k); }
  if (o.wobble) r += Math.sin(lt * o.wobble) * 3;
  if (o.bounce) s *= 1 + Math.sin(lt * 9) * o.bounce;
  if (lt > tOut) { const q = clamp((lt - tOut) / 0.18); a *= 1 - q; s *= 1 - q * 0.3; }
  el.style.opacity = a;
  el.style.transform = `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${r}deg) scale(${s * sc})`;
  return a;
}

function camPath(cam, lt, keys) {
  let i = 0;
  while (i < keys.length - 1 && lt >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const span = b.t - a.t;
  const k = (span > 0 && !b.cut) ? (b.ease || ease.io)(clamp((lt - a.t) / span)) : 0;
  const P = a.p.map((v, j) => lerp(v, b.p[j], k));
  const L = a.l.map((v, j) => lerp(v, b.l[j], k));
  cam.position.set(...P);
  cam.lookAt(...L);
  const fa = a.fov || cam.userData.fov0 || 55, fb = b.fov || fa;
  cam.fov = lerp(fa, fb, k);
}

function shake(cam, T, amp) {
  if (amp <= 0) return;
  cam.position.x += (Math.sin(T * 71.3) + Math.sin(T * 43.1)) * amp * 0.5;
  cam.position.y += (Math.sin(T * 63.7) + Math.cos(T * 37.9)) * amp * 0.5;
  cam.rotation.z += Math.sin(T * 55.1) * amp * 0.3;
}

// vertical lens shift: the point the camera looks at lands at y = 960 - shift, so faces sit
// above the caption band; fov is widened so the pixel scale stays the same.
let frameId = 0, curIdx = 0, curLt = 0;
function applyLens(cam) {
  if (cam.userData.lensFrame === frameId) return;
  cam.userData.lensFrame = frameId;
  let fov = cam.fov;
  if (curIdx > 0) fov *= lerp(1.14, 1, ease.out(clamp(curLt / 0.35)));
  const shift = cam.userData.shift ?? 200, full = H + 2 * shift;
  cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) * full / H) * 180 / Math.PI;
  cam.setViewOffset(W, full, 0, 2 * shift, W, H);
  cam.updateProjectionMatrix();
}

function project(v, cam) {
  cam.updateMatrixWorld(); applyLens(cam);
  const p = v.clone().project(cam);
  // match the lens distortion roughly so labels sit on the object
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, z: p.z };
}

// ---------- captions ----------
const KEY_RED = /^(çalındı|sahte|mahkûm|müdür|lanet|hapis|kaçakçı|talihsizlik|şüpheli|ceza|korumakla)/;
const KEY_GOLD = /^(altın|karun|hazine|denizat|broş|363|2500|gümüş|zengin|yıldız|eser|parça)/;
const KEY_CYAN = /^(\d{4}|new|york|almanya|uşak|metropolitan|türkiye|lidya|güre|1960)/;
function buildChunks() {
  const out = [];
  for (const ln of TL.lines) {
    let cur = null;
    for (const w of ln.words) {
      const raw = w.w;
      const t = raw.replace(/["“”]/g, '').replace(/[,.;:…]+$/, '').replace(/^…/, '');
      if (!t) continue;
      const hard = cur && /[.!?:…]["”]?$/.test(cur.raw);
      const comma = cur && /,$/.test(cur.raw);
      if (cur && !hard && !comma && cur.n < 2 && (cur.text.length + 1 + t.length <= 13) && (cur.text.length <= 3 || t.length <= 3)) {
        cur.text += ' ' + t; cur.e = w.e; cur.n++; cur.raw = raw; continue;
      }
      cur = { text: t, s: w.s, e: w.e, n: 1, raw, lineEnd: ln.end };
      out.push(cur);
    }
  }
  for (let i = 0; i < out.length; i++) {
    const nx = out[i + 1];
    out[i].end = Math.min(nx ? nx.s : 1e9, out[i].lineEnd + 0.3);
    out[i].s = Math.max(0, out[i].s - 0.04);
    const n = norm(out[i].text.split(' ').slice(-1)[0]), f = norm(out[i].text.split(' ')[0]);
    out[i].cls = (KEY_RED.test(n) || KEY_RED.test(f)) ? 'red' : (KEY_GOLD.test(n) || KEY_GOLD.test(f)) ? 'gold' : (KEY_CYAN.test(n) || KEY_CYAN.test(f)) ? 'cyan' : '';
    out[i].rot = ((i * 7919) % 7 - 3) * 0.8;
  }
  return out;
}
let CH = [];
let capSpan = null, capIdx = -1;
function updateCaption(T) {
  let idx = -1;
  for (let i = 0; i < CH.length; i++) if (T >= CH[i].s && T < CH[i].end) { idx = i; break; }
  if (idx !== capIdx) {
    capBox.innerHTML = '';
    capSpan = null;
    if (idx >= 0) { capSpan = document.createElement('span'); capSpan.textContent = CH[idx].text; if (CH[idx].cls) capSpan.className = CH[idx].cls; capBox.appendChild(capSpan); }
    capIdx = idx;
  }
  if (capSpan) {
    const c = CH[idx], k = (T - c.s) / 0.14;
    const s = k < 1 ? lerp(0.55, 1.0, ease.back(k)) : 1;
    capSpan.style.transform = `rotate(${c.rot}deg) scale(${s})`;
  }
}

// ---------- setup ----------
let built = [];
let env = null;

window.setup = async () => {
  TL = await (await fetch('/build/timeline.json')).json();
  await Promise.all([
    document.fonts.load('800 80px Baloo', 'çğıİöşüÇĞÖŞÜ'), document.fonts.load('700 80px Hand', 'çğıİöşü'),
    document.fonts.load('900 80px Mont', 'çğıİöşü'),
  ]);
  const pm = new THREE.PMREMGenerator(renderer);
  env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  CH = buildChunks();

  TL.shots.forEach((sh, i) => {
    const def = SHOTS[sh.shot];
    if (!def) throw new Error('missing shot ' + sh.shot);
    const box = document.createElement('div'); box.className = 'shot-ov'; ov.insertBefore(box, capBox);
    const toons = [];
    const ctx = {
      THREE, env, D: sh.end - sh.start, index: i, start: sh.start,
      at: (line, prefix, edge) => wordTime(line, prefix, edge) - sh.start,
      cue: (name, lt, gain = 1, dur = 0) => { cues.push({ name, t: +(sh.start + lt).toFixed(3), gain, dur: +(+dur).toFixed(3) }); },
      flash: (lt, dur = 0.12, amt = 0.8) => flashes.push({ t: sh.start + lt, dur, amt }),
      toon: (name, opts) => { const t = new Toon(name, opts); toons.push(t); return t; },
      el: (html, o = {}) => {
        const e = document.createElement('div'); e.className = 'abs ' + (o.cls || '');
        e.innerHTML = html; e.style.left = (o.x ?? 540) + 'px'; e.style.top = (o.y ?? 400) + 'px'; e.style.display = 'none';
        if (o.style) Object.assign(e.style, o.style);
        box.appendChild(e); return e;
      },
      pop, camPath, shake, project, ease, clamp, lerp,
    };
    const s = def(ctx);
    s.camera.userData.fov0 = s.camera.fov;
    built.push({ ...sh, ...s, box, toons, ctx });
    // whoosh on every cut except the first
    if (i > 0) cues.push({ name: 'whoosh', t: +(sh.start - 0.06).toFixed(3), gain: 0.55 });
  });
  for (const b of built) { b.update(0, b.start); b.toons.forEach(t => t.draw()); renderer.compile(b.scene, b.camera); }
  return { duration: TL.duration, fps: TL.fps, shots: built.length };
};

window.getCues = () => cues.slice().sort((a, b) => a.t - b.t);

window.renderAt = (T) => {
  let idx = built.findIndex(b => T >= b.start && T < b.end);
  if (idx < 0) idx = built.length - 1;
  const b = built[idx];
  const lt = T - b.start;
  built.forEach((x, i) => { x.box.style.display = i === idx ? 'block' : 'none'; });

  frameId++; curIdx = idx; curLt = lt;
  b.camera.rotation.z = 0;
  b.camera.fov = b.camera.userData.fov0;
  const fx = b.update(lt, T) || {};
  b.camera.updateMatrixWorld(); applyLens(b.camera);
  for (const t of b.toons) { t.face(b.camera); t.draw(); }

  // whip blur around cuts
  let blur = 0;
  const nxt = built[idx + 1];
  if (nxt && nxt.start - T < 0.09) blur = Math.max(blur, 1 - (nxt.start - T) / 0.09);
  if (idx > 0 && lt < 0.16) blur = Math.max(blur, 1 - lt / 0.16);
  const dir = idx % 2 ? 1 : -1;
  post.uniforms.uBlur.value.set(dir * blur * 0.09, 0);
  post.uniforms.uTaps.value = blur > 0.02 ? 9 : 1;
  let fl = fx.flash || 0;
  for (const f of flashes) { const d = T - f.t; if (d >= 0 && d < f.dur) fl = Math.max(fl, f.amt * (1 - d / f.dur)); }
  post.uniforms.uFlash.value = fl;
  post.uniforms.uTime.value = Math.floor(T * 30) / 30;
  post.uniforms.uExposure.value = fx.exposure ?? 1.0;
  post.uniforms.uVig.value = fx.vig ?? 0.45;
  const tint = fx.tint || [1, 1, 1];
  post.uniforms.uTint.value.set(...tint);

  updateCaption(T);
  renderer.setRenderTarget(rt);
  renderer.render(b.scene, b.camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
  return idx;
};
window.__ready = true;
