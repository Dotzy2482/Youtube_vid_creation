// The 15 shots of the short. Each builder gets a ctx (timing, overlay, cue helpers)
// and returns { scene, camera, update(lt, T) -> fx }.
import * as THREE from 'three';
import * as P from './props.js';
const { M, box, cyl, sph } = P;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- shared helpers ----------------
function mkScene(ctx, bg, fog, envInt = 0.5) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  if (fog) s.fog = new THREE.Fog(bg, fog[0], fog[1]);
  s.environment = ctx.env; s.environmentIntensity = envInt;
  return s;
}
const mkCam = (fov = 58) => new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 500);
function hemi(s, sky, ground, i) { const h = new THREE.HemisphereLight(sky, ground, i); s.add(h); return h; }
function dirL(s, color, i, pos, target = [0, 0, 0], shadow = true, size = 8) {
  const d = new THREE.DirectionalLight(color, i); d.position.set(...pos); d.target.position.set(...target); s.add(d); s.add(d.target);
  if (shadow) { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.5; c.far = 60; d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02; }
  return d;
}
function spotL(s, color, i, pos, target, angle = 0.4, pen = 0.6, shadow = true) {
  const l = new THREE.SpotLight(color, i, 0, angle, pen, 1.6); l.position.set(...pos); l.target.position.set(...target); s.add(l); s.add(l.target);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; }
  return l;
}
function pointL(s, color, i, pos, dist = 8) { const l = new THREE.PointLight(color, i, dist, 1.6); l.position.set(...pos); s.add(l); return l; }

let _grad = null, _radial = null;
function gradTex() {
  if (!_grad) _grad = P.canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  return _grad;
}
function radialTex() {
  if (!_radial) _radial = P.canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  return _radial;
}
function beam(s, from, to, radius, color = 0xfff0c0, opacity = 0.12) {
  const len = from.distanceTo(to);
  const geo = new THREE.ConeGeometry(radius, len, 32, 1, true); geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, alphaMap: gradTex(), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(from);
  m.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().sub(from).normalize());
  m.renderOrder = 5; s.add(m); return m;
}
function glow(s, color, size, pos) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.set(size, size, 1); sp.position.set(...pos); sp.renderOrder = 6; s.add(sp); return sp;
}
function stars(s, n = 500, r = 120, seed = 4) {
  const rr = P.rng(seed), pos = [];
  for (let i = 0; i < n; i++) { const a = rr() * Math.PI * 2, e = 0.08 + rr() * 1.3; pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false })); s.add(p); return p;
}
function motes(s, n, center, size, seed = 9) {
  const rr = P.rng(seed), base = [];
  for (let i = 0; i < n; i++) base.push([center[0] + (rr() - 0.5) * size[0], center[1] + (rr() - 0.5) * size[1], center[2] + (rr() - 0.5) * size[2], rr()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff2c8, size: 4, sizeAttenuation: false, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.add(pts);
  pts.userData.update = (t) => {
    const a = g.attributes.position;
    base.forEach((b, i) => { const k = (b[3] + t * 0.04) % 1; a.setXYZ(i, b[0] + Math.sin(t * 0.7 + i) * 0.05, center[1] - size[1] / 2 + k * size[1], b[2] + Math.cos(t * 0.5 + i) * 0.05); });
    a.needsUpdate = true;
  };
  return pts;
}
const textTex = (w, h, draw) => P.canvasTex(w, h, draw);
function drawSea2D(c, x, y, sc, col) {
  c.save(); c.translate(x, y); c.scale(sc, sc); c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  c.lineWidth = 16; c.beginPath(); c.moveTo(0, -60); c.bezierCurveTo(-30, -30, 10, 0, -5, 30); c.bezierCurveTo(-20, 60, 20, 75, 25, 55); c.bezierCurveTo(30, 40, 10, 40, 14, 52); c.stroke();
  c.beginPath(); c.arc(4, -64, 16, 0, Math.PI * 2); c.fill();
  c.lineWidth = 9; c.beginPath(); c.moveTo(10, -64); c.lineTo(42, -58); c.stroke();
  c.beginPath(); c.moveTo(-12, -30); c.quadraticCurveTo(-60, -70, -70, -40); c.quadraticCurveTo(-50, -30, -14, -14); c.closePath(); c.fill();
  c.restore();
}

// a museum gallery used by several shots (dark at night, bright by day)
function gallery(ctx, bright) {
  const s = mkScene(ctx, bright ? 0xcfc6b6 : 0x06080d, bright ? [12, 30] : [9, 22], bright ? 0.55 : 0.3);
  P.room(s, { w: 14, d: 14, h: 6, floor: 0xffffff, floorMap: bright ? P.tileTex('#ebe5d9', '#d9d0bf', [7, 7]) : P.tileTex('#2b2d36', '#202229', [7, 7]), wall: bright ? 0xe6dccb : 0x142033 });
  P.pedestal(s, 0, 0); P.glassCase(s, 0, 1.18, 0);
  const sea = P.seahorse(); sea.scale.setScalar(0.5); sea.position.set(0, 1.66, 0); s.add(sea);
  const side = [[-3.3, -2.6, 'jug'], [3.3, -2.6, 'bowl'], [-3.6, 1.4, 'bowl'], [3.6, 1.2, 'jug']];
  for (const [x, z, k] of side) {
    P.pedestal(s, x, z, 1.0); P.glassCase(s, x, 1.08, z, 0.8, 0.8);
    const o = k === 'jug' ? P.goldJug() : P.goldBowl(); o.position.set(x, 1.12, z); o.scale.setScalar(1.1); s.add(o);
    spotL(s, 0xffe2a8, bright ? 6 : 10, [x, 5.6, z + 0.6], [x, 1.1, z], 0.28, 0.7, false);
  }
  // banner on the back wall
  const bannerTex = textTex(1024, 300, (c, w, h) => { c.fillStyle = bright ? '#7a1f1f' : '#3d1212'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd23c'; c.font = '900 120px Mont'; c.textAlign = 'center'; c.fillText('KARUN', w / 2, 140); c.font = '900 92px Mont'; c.fillText('HAZİNELERİ', w / 2, 250); });
  hemi(s, bright ? 0xfff4e0 : 0x223355, bright ? 0x8a7a62 : 0x050505, bright ? 1.1 : 0.35);
  const key = spotL(s, 0xfff0c8, bright ? 40 : 55, [0.4, 5.8, 1.2], [0, 1.5, 0], 0.3, 0.55, true);
  if (bright) dirL(s, 0xfff2dd, 1.4, [4, 8, 6], [0, 0, 0], true, 8);
  const bm = bright ? null : beam(s, V(0.4, 5.9, 1.2), V(0, 1.2, 0), 1.25, 0xffe6b0, 0.09);
  const mo = bright ? null : motes(s, 160, [0.2, 3.2, 0.5], [1.6, 4.5, 1.6]);
  return { s, sea, key, bm, mo };
}

// ---------------- 1. hook: the brooch in its case ----------------
function vitrine(ctx) {
  const g = gallery(ctx, false), cam = mkCam(50);
  cam.userData.shift = 90;
  const title = ctx.el('İKİ KEZ ÇALINAN<br>HAZİNE', { cls: 'sticker', y: 400, style: { fontSize: '104px', textAlign: 'center', lineHeight: '0.95' } });
  const x2 = ctx.el('2 KEZ!', { cls: 'sticker', x: 790, y: 860, style: { fontSize: '120px', color: '#ffd23c' } });
  const tIki = ctx.at('hook1', 'iki');
  ctx.cue('shimmer', ctx.at('hook1', 'altın'), 0.8); ctx.cue('stamp', tIki, 0.9); ctx.cue('sting', 0.0, 0.5);
  return {
    scene: g.s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.95, 5.2], l: [0, 1.5, 0], fov: 50 }, { t: ctx.D, p: [0.3, 1.75, 2.5], l: [0, 1.6, 0], fov: 50, ease: ctx.ease.sine }]);
      g.sea.rotation.y = 0.5 + lt * 0.9; g.sea.position.y = 1.64 + Math.sin(lt * 2) * 0.02;
      g.mo.userData.update(lt);
      ctx.pop(title, lt, 0.0, 1e9, { type: 'pop', dur: 0.3 });
      ctx.pop(x2, lt, tIki, 1e9, { type: 'slam', rot: 10 });
      return { vig: 0.55 };
    },
  };
}

// ---------------- 2. hook: ...and the man who guarded it ----------------
function shadow(ctx) {
  const g = gallery(ctx, false), cam = mkCam(52);
  const dir = ctx.toon('director', { height: 1.75 }); dir.group.position.set(-0.62, 0, 0.75); g.s.add(dir.group);
  dir.set({ sil: true, eyes: 'sly', mouth: 'smirk' });
  const rim = spotL(g.s, 0xaac8ff, 18, [-2.5, 4, -2.5], [-1, 1, 0.5], 0.5, 0.8, false);
  const title = ctx.el('İKİ KEZ ÇALINAN<br>HAZİNE', { cls: 'sticker', y: 400, style: { fontSize: '104px', textAlign: 'center', lineHeight: '0.95' } });
  const tag = ctx.el('MÜZE MÜDÜRÜ', { cls: 'chip', x: 330, y: 700, style: { fontSize: '54px' } });
  const q = ctx.el('?!', { cls: 'sticker', x: 840, y: 470, style: { fontSize: '170px', color: '#ff4d4d' } });
  const tOnu = ctx.at('hook2', 'onu'), tGor = ctx.at('hook2', 'görevli'), tAd = ctx.at('hook2', 'adamdı');
  ctx.flash(tOnu - 0.02, 0.12, 0.5);
  ctx.cue('sting', tOnu - 0.02, 0.9); ctx.cue('keys', tOnu + 0.1, 0.7); ctx.cue('boing', tAd, 0.7);
  return {
    scene: g.s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [1.0, 1.6, 4.4], l: [-0.3, 1.25, 0], fov: 52 }, { t: ctx.D, p: [0.3, 1.5, 3.4], l: [-0.5, 1.15, 0.4], fov: 52 }]);
      g.sea.rotation.y = 1.2 + lt * 0.9; g.mo.userData.update(lt + 3);
      const rev = lt >= tOnu;
      dir.set({ sil: !rev, item: 'keys', armR: 0.55 + Math.sin(lt * 9) * 0.18, armL: -0.25, bob: Math.abs(Math.sin(lt * 4)) * 0.03,
                eyes: lt >= tAd ? 'wide' : 'sly', mouth: lt >= tAd ? 'wobbly' : 'smirk', sweat: lt >= tAd, brows: lt >= tAd ? 'worried' : null, look: [0.6, 0] });
      rim.intensity = rev ? 6 : 18;
      ctx.pop(title, lt, 0, tOnu - 0.05, { type: 'fade', dur: 0.01 });
      const hp = ctx.project(V(-0.62, 1.3, 0.75), cam);
      tag.style.left = (hp.x + 330) + 'px'; tag.style.top = (hp.y + 60) + 'px';
      ctx.pop(tag, lt, tGor, 1e9, { type: 'pop', rot: -4 });
      ctx.pop(q, lt, tAd, 1e9, { type: 'slam', rot: 8 });
      return { vig: 0.6 };
    },
  };
}

// ---------------- 3. Lydia & King Karun ----------------
function king(ctx) {
  const s = mkScene(ctx, 0x1e1206, [10, 26], 0.8), cam = mkCam(56);
  P.room(s, { w: 16, d: 14, h: 8, floor: 0xffffff, floorMap: P.tileTex('#8a6a35', '#6e5228', [8, 8]), wall: 0x5a3417, ceiling: false });
  for (let i = 0; i < 6; i++) P.column(s, -5 + i * 2, -5.2, 6, 0.3, M(0xd9b86c, { r: 0.5, m: 0.2 }));
  box(4, 0.3, 2, M(0x8b5e34), 0, 0.15, 0.2, s); box(3, 0.3, 1.6, M(0x9c6b3c), 0, 0.45, 0.1, s);
  P.coinPile(s, -2.6, -2.2, 1.4, 1.3, 260, 2); P.coinPile(s, 2.8, -1.8, 1.2, 1.1, 220, 3); P.coinPile(s, 0.3, -3.6, 1.8, 1.8, 320, 4);
  P.coinPile(s, -3.4, 1.0, 0.8, 0.6, 120, 5); P.coinPile(s, 3.5, 1.3, 0.7, 0.5, 100, 6);
  for (const [x, z, k] of [[-1.6, 1.4, 'jug'], [1.7, 1.5, 'bowl'], [-4.2, -0.8, 'bowl'], [4.3, -0.4, 'jug']]) { const o = k === 'jug' ? P.goldJug() : P.goldBowl(); o.position.set(x, 0, z); o.scale.setScalar(1.8); s.add(o); }
  const kr = ctx.toon('karun', { height: 1.9 }); kr.group.position.set(0, 0.6, 0.1); s.add(kr.group);
  hemi(s, 0xffd89a, 0x3a1e05, 0.7);
  dirL(s, 0xffe1a6, 2.2, [-4, 7, 6], [0, 1, 0], true, 7);
  pointL(s, 0xffb43c, 12, [-2.6, 2.2, -1.2], 7); pointL(s, 0xffb43c, 12, [2.8, 2, -0.8], 7);
  spotL(s, 0xfff1cf, 30, [0, 6, 3], [0, 1.5, 0], 0.35, 0.6, false);
  // falling coins
  const N = 90, rr = P.rng(21), coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 14), P.GOLD(), N);
  const cd = []; for (let i = 0; i < N; i++) cd.push({ x: (rr() - 0.5) * 7, z: -2.5 + rr() * 4, ph: rr() * 7, v: 1.4 + rr() * 1.2, sp: rr() * 8 });
  s.add(coins);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1);
  const chip = ctx.el('M.Ö. 6. YÜZYIL · LİDYA', { cls: 'chip dark', y: 330 });
  const bubble = ctx.el('Hepsi benim!', { cls: 'bubble', x: 640, y: 560 });
  const kk = ctx.el('KARUN = KROİSOS', { cls: 'chip', y: 330 });
  const tKar = ctx.at('karun', '^'), tZen = ctx.at('karun', 'zengin'), tIs = ctx.at('karun', 'işte');
  ctx.cue('coins', 0.15, 0.8); ctx.cue('ding', tZen, 0.8); ctx.cue('coins', tIs, 0.6);
  return {
    scene: s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.6, 7.2], l: [0, 1.6, 0] }, { t: tKar - 0.2, p: [1.5, 1.7, 4.6], l: [0, 1.7, 0] }, { t: ctx.D, p: [0.3, 2.0, 3.2], l: [0, 1.95, 0] }]);
      const rain = 0.5 + 0.5 * ctx.clamp((lt - tZen) * 2);
      for (let i = 0; i < N; i++) {
        const c = cd[i], k = ((lt * c.v * 0.25 + c.ph / 7) % 1);
        const y = 7.5 - k * 7.6;
        e.set(lt * c.sp, lt * c.sp * 0.7, 0); q.setFromEuler(e);
        m4.compose(V(c.x, i / N < rain ? y : -5, c.z), q, one); coins.setMatrixAt(i, m4);
      }
      coins.instanceMatrix.needsUpdate = true;
      const rich = lt >= tZen && lt < tIs;
      kr.set({ armL: -2.3 + Math.sin(lt * 6) * 0.25, armR: 2.3 - Math.sin(lt * 6 + 1) * 0.25, item: 'coin', bob: Math.abs(Math.sin(lt * 6)) * 0.05,
               eyes: rich ? 'dollar' : 'happy', mouth: rich ? 'grin' : 'smile', blush: true });
      ctx.pop(chip, lt, 0.1, tKar - 0.1, { type: 'down' });
      const hp = ctx.project(V(0.3, 2.7, 0.1), cam); bubble.style.left = (hp.x + 120) + 'px'; bubble.style.top = (hp.y - 40) + 'px';
      ctx.pop(bubble, lt, tZen + 0.05, tIs - 0.05, { type: 'pop', rot: 4 });
      ctx.pop(kk, lt, tIs, 1e9, { type: 'down' });
      return { vig: 0.4, tint: [1.05, 1.0, 0.92] };
    },
  };
}

// ---------------- 4. Güre: the villagers dig the mound ----------------
function tumulus(ctx) {
  const s = mkScene(ctx, 0x0a0f24, [14, 45], 0.25), cam = mkCam(56);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120, 30, 30), M(0x1f3320, { flat: true, r: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const md = P.mound(s, 4.4, 2.1, 0x3b5a2c); md.position.set(0, 0, -4.6);
  // tunnel entrance at the foot of the mound
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28), new THREE.MeshBasicMaterial({ color: 0x050302 }));
  hole.position.set(0, 0.55, -0.27); hole.rotation.x = -0.45; s.add(hole);
  for (const [x, z, r] of [[-1.25, 0.15, 0.5], [1.35, 0.0, 0.45], [0.6, 0.8, 0.3]]) { const d = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.8, 9), M(0x4a3420, { flat: true })); d.position.set(x, r * 0.4, z); d.castShadow = d.receiveShadow = true; s.add(d); }
  for (const [x, z, sc] of [[-6, -6, 1.3], [6.5, -7, 1.5], [-8.5, -1.5, 1.1], [8, -0.5, 1.2], [3.5, -13, 1.6], [-4, -14, 1.4], [-11, -9, 1.6], [11, -10, 1.5]]) P.tree(s, x, z, sc, 0x24452b);
  for (const [x, z, r] of [[-20, -40, 14], [18, -45, 16], [0, -55, 18]]) { const h = sph(r, M(0x141d2c, { flat: true }), x, -r * 0.6, z, s, 16, false); }
  const moon = sph(1.6, new THREE.MeshBasicMaterial({ color: 0xf6f1d5, fog: false }), -9, 15, -40, s, 24, false);
  glow(s, 0xbfd0ff, 9, [-9, 15, -40.5]).material.fog = false;
  stars(s);
  hemi(s, 0x4a5a9a, 0x080a12, 0.55);
  dirL(s, 0x9fb4ff, 0.9, [-7, 12, 2], [0, 0, -1], true, 7);
  const lan = pointL(s, 0xffb347, 5, [0.3, 0.7, 0.9], 6); lan.castShadow = true; lan.shadow.mapSize.set(512, 512);
  const lantern = box(0.18, 0.26, 0.18, new THREE.MeshBasicMaterial({ color: 0xffd27a }), 0.3, 0.13, 0.9, s, false);
  const v1 = ctx.toon('villager1', { tint: 0xc9d2ff }); v1.group.position.set(-0.78, 0, 0.3); s.add(v1.group);
  const v2 = ctx.toon('villager2', { tint: 0xc9d2ff }); v2.group.position.set(0.82, 0, 0.15); s.add(v2.group);
  const v3 = ctx.toon('villager3', { tint: 0xc9d2ff, height: 1.6 }); v3.group.position.set(0.95, 1.6, -2.0); s.add(v3.group);
  // dirt flying out of the hole
  const dirt = []; const dm = M(0x5a3d24, { flat: true }); const rr = P.rng(31);
  for (let i = 0; i < 26; i++) { const m = box(0.08, 0.08, 0.08, dm, 0, -1, 0, s, false); dirt.push({ m, ph: rr(), vx: (rr() - 0.5) * 3.2, vy: 2.6 + rr() * 1.6, vz: 0.4 + rr() * 1.2 }); }
  // the treasure bursting out
  const tg = ctx.at('gold', '^'), tAlt = ctx.at('gold', 'altın'), tYuz = ctx.at('gold', 'yüzlerce');
  const gl = pointL(s, 0xffc23a, 0, [0, 1.0, 0.0], 9);
  const gsp = glow(s, 0xffc25a, 0.1, [0, 0.8, -0.1]);
  const rays = [0, 1, 2, 3, 4].map(i => beam(s, V(0, 0.55, -0.2), V(-1.6 + i * 0.8, 6, -1.2 + (i % 2) * 0.8), 0.35, 0xffd27a, 0));
  const loot = [P.goldBowl(), P.goldJug(), P.goldBowl(), P.goldJug(), P.seahorse(), P.goldBowl()];
  const lootTo = [[-1.6, 2.4, 0.4], [1.5, 2.6, 0.3], [-0.7, 3.2, 0.2], [0.8, 3.4, 0.5], [0, 2.4, 0.9], [-2.2, 1.6, 0.8]];
  loot.forEach((o, i) => { o.scale.setScalar(i === 4 ? 0.35 : 1.6); o.visible = false; s.add(o); });
  const chip = ctx.el("1960'LAR · UŞAK, GÜRE KÖYÜ", { cls: 'chip dark', y: 330 });
  const st = ctx.el('YÜZLERCE ESER!', { cls: 'sticker', y: 470, style: { fontSize: '100px', color: '#ffd23c' } });
  for (let t = 0.35; t < tg - 0.3; t += 0.8) ctx.cue('dig', t, 0.7);
  ctx.cue('magic', tg, 0.9); ctx.cue('coins', tAlt, 0.7); ctx.cue('night', 0, 0.35, tg);
  ctx.flash(tg, 0.15, 0.35);
  return {
    scene: s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 3.2, 8.2], l: [0, 1.0, -2] }, { t: tg - 0.4, p: [0.5, 1.75, 4.3], l: [0, 0.95, -0.4] }, { t: tg + 0.3, p: [0, 1.6, 4.4], l: [0, 1.5, -0.3], ease: ctx.ease.out }, { t: ctx.D, p: [0, 1.4, 3.6], l: [0, 2.1, -0.3] }]);
      const pre = lt < tg, k = ctx.clamp((lt - tg) / 0.6);
      const dg = (ph) => Math.sin(lt * 7.8 + ph);
      if (pre) {
        v1.set({ face: 1, item: 'shovel', armR: 0.9 + dg(0) * 0.45, armL: 0.6 + dg(0) * 0.3, bob: Math.max(0, dg(0)) * 0.05, eyes: 'dot', mouth: 'flat', brows: 'angry', look: [0.6, 0.6] });
        v2.set({ face: -1, item: 'shovel', armR: 0.9 + dg(2) * 0.45, armL: 0.6 + dg(2) * 0.3, bob: Math.max(0, dg(2)) * 0.05, eyes: 'dot', mouth: 'smile', look: [0.6, 0.6] });
        v3.set({ itemL: 'lantern', armL: -0.5, armR: 0.3, eyes: 'wide', mouth: 'flat', look: [Math.sin(lt * 2.2), -0.3], sweat: true });
      } else {
        const rich = lt >= tAlt;
        const up = { armL: -2.5 + Math.sin(lt * 10) * 0.2, armR: 2.5 - Math.sin(lt * 10) * 0.2, item: null, itemL: null, bob: Math.abs(Math.sin(lt * 10)) * 0.08 };
        v1.set({ ...up, eyes: rich ? 'dollar' : 'wide', mouth: rich ? 'grin' : 'o', brows: null, look: [0.3, -0.5] });
        v2.set({ ...up, eyes: rich ? 'dollar' : 'wide', mouth: rich ? 'grin' : 'o', look: [-0.3, -0.5] });
        v3.set({ ...up, eyes: 'wide', mouth: 'o', sweat: false, look: [0, -0.8] });
      }
      dirt.forEach((d, i) => {
        const c = ((lt * 1.25 + d.ph) % 1) * 0.8;
        if (!pre || lt < 0.2) { d.m.position.y = -5; return; }
        d.m.position.set(d.vx * c, 0.55 + d.vy * c - 4.9 * c * c, -0.4 + d.vz * c);
        d.m.rotation.set(c * 9, c * 7, 0);
      });
      hole.material.color.setRGB(0.02 + k * 0.98, 0.012 + k * 0.8, 0.008 + k * 0.4);
      gl.intensity = pre ? 0 : 30 * k * (0.85 + 0.15 * Math.sin(lt * 30));
      const gs = pre ? 0.1 : 0.5 + 2.6 * ctx.ease.out(k); gsp.scale.set(gs, gs, 1);
      rays.forEach((r, i) => { r.material.opacity = pre ? 0 : 0.16 * k * (0.7 + 0.3 * Math.sin(lt * 3 + i)); });
      loot.forEach((o, i) => {
        const t0 = tg + 0.1 + i * 0.12, kk = ctx.clamp((lt - t0) / 0.8);
        o.visible = lt > t0;
        const to = lootTo[i], e = ctx.ease.back(kk);
        o.position.set(to[0] * e, 0.6 + (to[1] - 0.6) * e + Math.sin(lt * 2 + i) * 0.06 * kk, -0.2 + (to[2] + 0.2) * e);
        o.rotation.y = lt * (1.2 + i * 0.2); o.rotation.z = Math.sin(lt + i) * 0.3;
      });
      ctx.pop(chip, lt, 0.1, tg - 0.2, { type: 'down' });
      ctx.pop(st, lt, tYuz, 1e9, { type: 'slam', rot: -6 });
      return { vig: 0.5, tint: pre ? [0.92, 0.96, 1.08] : [1.04, 1.0, 0.94] };
    },
  };
}

// ---------------- 5. smuggled to New York ----------------
function route(ctx) {
  const s = mkScene(ctx, 0x2a1f4a, null, 0.6), cam = mkCam(55);
  s.background = textTex(4, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#20164a'); g.addColorStop(0.45, '#9b3c6e'); g.addColorStop(0.7, '#ff8a4c'); g.addColorStop(1, '#ffd08a'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  s.fog = new THREE.Fog(0xe7845a, 25, 70);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 54, 54), new THREE.MeshStandardMaterial({ color: 0x2a6f97, roughness: 0.35, metalness: 0.1, flatShading: true }));
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; s.add(sea);
  const sp = sea.geometry.attributes.position, base = sp.array.slice();
  const sun = sph(3, new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }), 12, 2.5, -60, s, 24, false);
  glow(s, 0xffa64a, 26, [12, 2.5, -59]).material.fog = false;
  hemi(s, 0xffb07a, 0x2a2350, 0.8);
  dirL(s, 0xffc58a, 2.0, [10, 8, -6], [0, 0, 0], true, 8);
  const shipG = P.ship(s);
  const sm = ctx.toon('smuggler', { height: 1.05 }); s.add(sm.group);
  // New York part, far away on the same set
  const OX = 300;
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M(0x9a9488, { r: 0.9 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(OX, 0.01, 0); plaza.receiveShadow = true; s.add(plaza);
  const fac = P.facade(s, -2); fac.position.x = OX;
  for (const x of [-9, 9]) { const b = box(5, 14, 5, M(0x5a5f73), OX + x, 7, -6, s); }
  for (const [x, z] of [[-5.5, 3], [5.5, 3]]) P.tree(s, OX + x, z, 1.1, 0x3a6b35);
  // 2D route map (top)
  const map = ctx.el(`<svg width="900" height="300" viewBox="0 0 900 300">
      <path id="rt" d="M 90 230 Q 450 -60 810 230" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="26 18" stroke-linecap="round" opacity=".95"/>
      <circle cx="90" cy="230" r="26" fill="#e30a17" stroke="#000" stroke-width="7"/><circle cx="810" cy="230" r="26" fill="#3a86ff" stroke="#000" stroke-width="7"/>
      <text x="90" y="292" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="50" fill="#fff" stroke="#000" stroke-width="12" paint-order="stroke">TÜRKİYE</text>
      <text x="810" y="292" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="50" fill="#fff" stroke="#000" stroke-width="12" paint-order="stroke">ABD</text>
      <g id="boat"><circle r="30" fill="#ffd23c" stroke="#000" stroke-width="7"/><text y="14" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="40">?</text></g>
    </svg>`, { y: 380 });
  const boat = map.querySelector('#boat');
  const chip = ctx.el('METROPOLITAN MÜZESİ · NEW YORK', { cls: 'chip', y: 330, style: { fontSize: '42px' } });
  const sold = ctx.el('SATILDI!', { cls: 'stamp', y: 820 });
  const tB = ctx.at('smuggle', 'metropolitan') - 0.2, tSat = ctx.at('smuggle', 'satılıyor');
  ctx.cue('waves', 0, 0.45, tB); ctx.cue('horn', 0.4, 0.5); ctx.cue('whoosh', tB - 0.05, 0.6); ctx.cue('stamp', tSat, 1.0);
  ctx.flash(tB, 0.1, 0.4);
  return {
    scene: s, camera: cam,
    update(lt) {
      for (let i = 0; i < sp.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; sp.setZ(i, Math.sin(x * 0.45 + lt * 1.6) * 0.16 + Math.cos(y * 0.6 + lt * 1.3) * 0.12); }
      sp.needsUpdate = true; sea.geometry.computeVertexNormals();
      const sx = -3 + lt * 1.4, bob = Math.sin(lt * 2.1) * 0.08;
      shipG.position.set(sx, bob, 0); shipG.rotation.z = Math.sin(lt * 1.7) * 0.04;
      sm.group.position.set(sx + 0.25, 0.56 + bob, 0.25);
      sm.set({ eyes: 'dot', mouth: 'smirk', armR: 2.4 + Math.sin(lt * 8) * 0.3, armL: -0.3 });
      if (lt < tB) ctx.camPath(cam, lt, [{ t: 0, p: [sx + 0.6, 2.4, 7.2], l: [sx + 0.4, 0.9, 0] }, { t: 1, p: [sx + 0.6, 2.4, 7.2], l: [sx + 0.4, 0.9, 0] }]);
      else ctx.camPath(cam, lt - tB, [{ t: 0, p: [OX, 2.2, 15.5], l: [OX, 3.6, -2] }, { t: ctx.D - tB, p: [OX, 2.4, 11.5], l: [OX, 3.8, -2] }]);
      const k = ctx.clamp(lt / Math.max(0.5, tB - 0.2));
      const bx = (1 - k) * (1 - k) * 90 + 2 * (1 - k) * k * 450 + k * k * 810, by = (1 - k) * (1 - k) * 230 + 2 * (1 - k) * k * -60 + k * k * 230;
      boat.setAttribute('transform', `translate(${bx},${by})`);
      ctx.pop(map, lt, 0.05, tB - 0.05, { type: 'down' });
      ctx.pop(chip, lt, tB + 0.05, 1e9, { type: 'down' });
      ctx.pop(sold, lt, tSat, 1e9, { type: 'slam', rot: -10 });
      return { vig: 0.4 };
    },
  };
}

// ---------------- 6. the curse ----------------
function curse(ctx) {
  const s = mkScene(ctx, 0x121326, [10, 34], 0.2), cam = mkCam(56);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), M(0x263224, { r: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  P.house(s, -3.4, -3.2, 1.8, 1.3, 1.6, 0xe0d2b8, 0x9c3d2a, 0.3); P.house(s, 3.2, -3.8, 2.0, 1.4, 1.6, 0xd8c9ad, 0x8a3324, -0.25);
  P.house(s, -0.6, -7, 1.6, 1.2, 1.4); P.house(s, 5.5, -8, 1.8, 1.2, 1.5); P.house(s, -6, -7.5, 1.6, 1.1, 1.4);
  for (const [x, z] of [[-6.5, -2], [7, -2.5], [1.8, -10]]) P.tree(s, x, z, 1.3, 0x22402a);
  stars(s, 200, 120, 8);
  const cl = P.cloud(s, 0, 3.85, -2.4, 1.3, 0x3b3552);
  const faceTex = textTex(512, 256, (c) => {
    for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(256 + sd * 90, 140, 46, 34, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 10; c.stroke(); c.beginPath(); c.arc(256 + sd * 80, 150, 16, 0, Math.PI * 2); c.fillStyle = '#000'; c.fill();
      c.beginPath(); c.moveTo(256 + sd * 40, 92); c.lineTo(256 + sd * 140, 70); c.lineWidth = 16; c.stroke(); }
    c.beginPath(); c.moveTo(196, 215); c.quadraticCurveTo(256, 185, 316, 215); c.lineWidth = 12; c.stroke();
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false }));
  face.position.set(0, 3.7, -1.1); s.add(face);
  const hl = hemi(s, 0x6a6aa0, 0x0a0a10, 0.5);
  const dl = dirL(s, 0xc7c2ff, 0.6, [2, 10, 4], [0, 0, 0], true, 8);
  // rain
  const NR = 500, rr = P.rng(12), rp = new Float32Array(NR * 6), rb = [];
  for (let i = 0; i < NR; i++) rb.push([(rr() - 0.5) * 14, rr() * 8, (rr() - 0.5) * 10 + 0.5, rr()]);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xaab8ff, transparent: true, opacity: 0.45 })); s.add(rain);
  const tL = ctx.at('curse2', 'karun');
  const hits = [0.55, 2.25, tL - 0.08];
  const bolts = hits.map((t, i) => { const b = P.bolt(40 + i); b.position.set([-1.2, 1.3, 0.2][i], 3.5, [-1, -0.6, -1.4][i]); b.visible = false; s.add(b); return b; });
  hits.forEach((t, i) => { ctx.cue('thunder', t, i === 2 ? 1.0 : 0.75); ctx.flash(t, 0.2, i === 2 ? 0.6 : 0.4); });
  ctx.cue('rain', 0, 0.4, ctx.D);
  const v1 = ctx.toon('villager1', { tint: 0xb9c0ee }); v1.group.position.set(-0.62, 0, 0.6); s.add(v1.group);
  const v2 = ctx.toon('villager2', { tint: 0xb9c0ee }); v2.group.position.set(0.66, 0, 0.4); s.add(v2.group);
  const v3 = ctx.toon('villager3', { tint: 0xb9c0ee, height: 1.6 }); v3.group.position.set(0, 0, -1.2); s.add(v3.group);
  const chip = ctx.el('EFSANEYE GÖRE…', { cls: 'chip dark', y: 330 });
  const lanet = ctx.el("KARUN'UN<br>LANETİ", { cls: 'sticker', y: 520, style: { fontSize: '130px', color: '#c77dff', textAlign: 'center', lineHeight: '0.92' } });
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.8, 5.6], l: [0, 1.6, 0] }, { t: ctx.D, p: [0, 1.65, 4.4], l: [0, 1.75, 0] }]);
      let jolt = 0;
      hits.forEach((t, i) => { const d = lt - t; bolts[i].visible = d >= 0 && d < 0.16; if (d >= 0 && d < 0.5) jolt = Math.max(jolt, 1 - d / 0.5); });
      hl.intensity = 0.5 + jolt * 2.5; dl.intensity = 0.6 + jolt * 3;
      for (let i = 0; i < NR; i++) { const b = rb[i], y = 8 - ((b[1] + lt * 9 + b[3] * 8) % 8); rp.set([b[0] - y * 0.05, y, b[2], b[0] - y * 0.05 - 0.02, y - 0.35, b[2]], i * 6); }
      rg.attributes.position.needsUpdate = true;
      cl.position.x = Math.sin(lt * 0.8) * 0.3; face.position.x = cl.position.x;
      v1.set({ eyes: 'wide', mouth: 'o', brows: 'worried', bob: jolt * 0.35, armL: -1.2 - jolt, armR: 1.2 + jolt, sweat: true, look: [0.3, -0.8] });
      v2.set({ eyes: jolt > 0.2 ? 'closed' : 'sad', mouth: 'wobbly', tilt: Math.sin(lt * 3) * 0.15, armL: -0.9 + Math.sin(lt * 5) * 0.4, armR: 0.9 - Math.sin(lt * 5) * 0.4, sweat: true });
      const run = Math.sin(lt * 14);
      v3.group.position.x = Math.sin(lt * 1.3) * 1.15;
      v3.set({ face: Math.cos(lt * 1.3) > 0 ? 1 : -1, legL: run * 0.4, legR: -run * 0.4, armL: run * 0.8, armR: -run * 0.8, eyes: 'wide', mouth: 'o', bob: Math.abs(run) * 0.06 });
      ctx.pop(chip, lt, 0.1, ctx.at('curse2', '^') - 0.1, { type: 'down' });
      ctx.pop(lanet, lt, tL, 1e9, { type: 'slam', wobble: 7 });
      ctx.shake(cam, T, jolt * 0.05);
      return { vig: 0.55, tint: [0.92, 0.9, 1.1] };
    },
  };
}

// ---------------- 7. the journalist ----------------
function journalist(ctx) {
  const s = mkScene(ctx, 0x0d1412, [8, 20], 0.3), cam = mkCam(55);
  P.room(s, { w: 9, d: 8, h: 4.6, floor: 0xffffff, floorMap: P.woodTex('#6b4a32', '#4f3524', [3, 3]), wall: 0x234a3c });
  P.desk(s, 0, -0.6, 2.8, 1.2, 0.92);
  P.lamp(s, -1.0, 0.97, -0.75, 0xffc46b, 3.5);
  const pm = M(0xf5f1e6, { r: 0.95 });
  for (const [x, z, r] of [[0.2, -0.4, 0.2], [0.7, -0.5, -0.3], [-0.3, -0.3, 0.5], [0.95, -0.8, 0.1]]) { const p = box(0.42, 0.012, 0.56, pm, x, 0.98, z, s); p.rotation.y = r; }
  for (let i = 0; i < 6; i++) box(0.45, 0.05, 0.58, pm, 1.05, 1.0 + i * 0.05, -0.95, s).rotation.y = i * 0.07;
  const corkTex = textTex(1024, 600, (c, w, h) => {
    c.fillStyle = '#b4875a'; c.fillRect(0, 0, w, h);
    const r = P.rng(3); for (let i = 0; i < 1400; i++) { c.fillStyle = r() > 0.5 ? 'rgba(90,55,25,.25)' : 'rgba(230,200,150,.2)'; c.fillRect(r() * w, r() * h, 3, 3); }
    const pics = [[130, 120, 'mound'], [470, 90, 'museum'], [810, 140, 'sea'], [300, 380, 'q'], [700, 390, 'map']];
    c.strokeStyle = '#d62828'; c.lineWidth = 6; c.beginPath(); pics.forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.lineTo(130, 120); c.stroke();
    for (const [x, y, k] of pics) {
      c.save(); c.translate(x, y); c.rotate((x % 7 - 3) * 0.03);
      c.fillStyle = '#fff'; c.fillRect(-95, -85, 190, 200); c.fillStyle = '#2b2d42'; c.fillRect(-80, -70, 160, 140);
      c.strokeStyle = '#ffd23c'; c.fillStyle = '#ffd23c'; c.lineWidth = 8;
      if (k === 'mound') { c.beginPath(); c.arc(0, 60, 70, Math.PI, 0); c.fillStyle = '#52b788'; c.fill(); }
      if (k === 'museum') { c.fillStyle = '#eee'; for (let i = 0; i < 5; i++) c.fillRect(-60 + i * 28, -20, 12, 70); c.beginPath(); c.moveTo(-70, -22); c.lineTo(70, -22); c.lineTo(0, -60); c.fill(); }
      if (k === 'sea') drawSea2D(c, 0, 10, 0.9, '#ffd23c');
      if (k === 'q') { c.font = '800 120px Baloo'; c.textAlign = 'center'; c.fillStyle = '#ff4d4d'; c.fillText('?', 0, 45); }
      if (k === 'map') { c.strokeStyle = '#fff'; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(-60, 40); c.quadraticCurveTo(0, -60, 60, 40); c.stroke(); c.setLineDash([]); }
      c.fillStyle = '#e63946'; c.beginPath(); c.arc(0, -78, 12, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  });
  box(3.6, 2.1, 0.08, M(0xffffff, { map: corkTex, r: 1 }), 0, 2.45, -3.94, s);
  hemi(s, 0x3a5566, 0x0b0b0b, 0.45);
  spotL(s, 0x9bb8ff, 10, [3, 4, 2], [0, 1.6, -1.5], 0.5, 0.8, false);
  spotL(s, 0xfff0cc, 14, [0, 4.4, 0.5], [0, 2.4, -3.9], 0.5, 0.6, false);
  const jr = ctx.toon('journalist', { height: 1.85 }); jr.group.position.set(0.35, 0.22, -1.35); s.add(jr.group);
  // newspaper that spins into frame
  const paperTex = textTex(800, 1100, (c, w, h) => {
    c.fillStyle = '#f2ead6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#111'; c.font = '900 128px Mont'; c.textAlign = 'center'; c.fillText('GÜNDEM', w / 2, 140);
    c.fillRect(40, 165, w - 80, 8); c.font = '700 34px Mont'; c.fillText('1984 · ÖZEL HABER', w / 2, 215); c.fillRect(40, 235, w - 80, 4);
    c.font = '900 84px Mont'; ['KARUN', 'HAZİNESİ', "NEW YORK'TA!"].forEach((t, i) => c.fillText(t, w / 2, 340 + i * 92));
    c.fillStyle = '#2b2d42'; c.fillRect(60, 600, 330, 300);
    drawSea2D(c, 225, 760, 2.2, '#ffd23c'); c.textAlign = 'left';
    c.fillStyle = '#777'; for (let i = 0; i < 12; i++) c.fillRect(420, 610 + i * 26, 320 - (i % 3) * 40, 12);
    for (let i = 0; i < 5; i++) c.fillRect(60, 935 + i * 28, 680 - (i % 2) * 90, 12);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.375), new THREE.MeshBasicMaterial({ map: paperTex, side: THREE.DoubleSide, toneMapped: false, transparent: true }));
  paper.renderOrder = 10; paper.material.depthTest = false; s.add(paper);
  const chip = ctx.el('GAZETECİ ÖZGEN ACAR', { cls: 'chip dark', y: 330 });
  const t84 = ctx.at('acar', '1984'), tIz = ctx.at('acar', 'iz');
  ctx.cue('typing', 0.2, 0.5, 1.6); ctx.cue('whoosh', t84 - 0.35, 0.8); ctx.cue('paper', t84 + 0.05, 0.9); ctx.cue('ding', t84 + 0.15, 0.6);
  return {
    scene: s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [1.4, 2.4, 1.6], l: [0, 2.3, -3.9] }, { t: tIz, p: [0.4, 1.85, 2.4], l: [0.3, 1.55, -1.35] }, { t: ctx.D, p: [0.3, 1.8, 1.9], l: [0.3, 1.65, -1.35] }]);
      const found = lt >= t84;
      jr.set({ item: 'magnifier', armR: found ? 2.6 : 2.0 + Math.sin(lt * 2) * 0.15, armL: found ? -2.6 : -0.4, eyes: found ? 'wide' : 'dot', mouth: found ? 'grin' : 'flat',
               look: found ? [0, 0] : [Math.sin(lt * 1.7), 0.3], brows: found ? null : 'angry', bob: found ? Math.abs(Math.sin(lt * 9)) * 0.05 : 0 });
      const k = ctx.clamp((lt - (t84 - 0.4)) / 0.55);
      paper.visible = k > 0;
      if (paper.visible) {
        cam.updateMatrixWorld();
        const e = ctx.ease.out(k);
        paper.position.copy(cam.localToWorld(V(0.0, 0.02 + (1 - e) * 0.3, -2.25 - (1 - e) * 3)));
        paper.quaternion.copy(cam.quaternion);
        paper.rotateZ((1 - e) * Math.PI * 4 + 0.06);
        paper.scale.setScalar(0.2 + e * 0.8);
      }
      ctx.pop(chip, lt, 0.1, t84 - 0.4, { type: 'down' });
      return { vig: 0.5 };
    },
  };
}

// ---------------- 8. court case & the return ----------------
function court(ctx) {
  const s = mkScene(ctx, 0x1b120c, [10, 26], 0.5), cam = mkCam(56);
  P.room(s, { w: 12, d: 11, h: 6.5, floor: 0xffffff, floorMap: P.woodTex('#5a3a24', '#432a19', [4, 4]), wall: 0xffffff, wallMap: P.woodTex('#8a5a35', '#6e4527', [3, 2]) });
  const wood = M(0x5c3a21, { r: 0.55 });
  box(4.6, 1.7, 1.2, wood, 0, 0.85, -2.6, s); box(4.8, 0.12, 1.4, M(0x7a4d2b), 0, 1.76, -2.6, s);
  box(5.4, 0.6, 1.6, M(0x3d2414), 0, 0.3, -3.4, s);
  const seal = textTex(512, 512, (c) => { c.fillStyle = '#c9a227'; c.beginPath(); c.arc(256, 256, 240, 0, Math.PI * 2); c.fill(); c.lineWidth = 18; c.strokeStyle = '#7a5c12'; c.stroke();
    c.strokeStyle = '#3d2c06'; c.lineWidth = 14; c.beginPath(); c.moveTo(256, 110); c.lineTo(256, 400); c.moveTo(130, 170); c.lineTo(382, 170); c.moveTo(180, 420); c.lineTo(332, 420); c.stroke();
    for (const x of [130, 382]) { c.beginPath(); c.moveTo(x, 170); c.lineTo(x - 50, 280); c.lineTo(x + 50, 280); c.closePath(); c.stroke(); c.beginPath(); c.arc(x, 280, 50, 0, Math.PI); c.stroke(); } });
  const sl = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), M(0xffffff, { map: seal, r: 0.5, m: 0.3 })); sl.position.set(0, 4.2, -5.45); s.add(sl);
  box(1.6, 0.9, 0.8, wood, -2.8, 0.45, 1.0, s); box(1.6, 0.9, 0.8, wood, 2.8, 0.45, 1.0, s);
  const jd = ctx.toon('judge', { height: 1.9 }); jd.group.position.set(0, 1.05, -3.15); s.add(jd.group);
  hemi(s, 0xffe6c8, 0x2a1a10, 0.6);
  dirL(s, 0xffe1b8, 1.6, [-3, 7, 5], [0, 1, -1], true, 7);
  spotL(s, 0xfff1d6, 30, [0, 5.8, 0], [0, 2.2, -3], 0.4, 0.6, false);
  // crates heading home
  const flag = P.flagTex();
  const crateTex = textTex(256, 256, (c) => { c.fillStyle = '#b07a43'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#6b4423'; c.lineWidth = 16; c.strokeRect(8, 8, 240, 240); c.drawImage(flag.image, 48, 78, 160, 107); c.lineWidth = 6; c.strokeStyle = '#000'; c.strokeRect(48, 78, 160, 107); });
  const cm = M(0xffffff, { map: crateTex });
  const crates = []; for (let i = 0; i < 6; i++) { const b = box(0.7, 0.7, 0.7, cm, 0, -5, 0, s); crates.push(b); }
  const tb1 = ctx.at('court1', 'dava'), tc2 = ctx.at('court2', '^'), tIade = ctx.at('court2', 'iade'), t363 = ctx.at('court2', '363');
  const chip1 = ctx.el('1987 · DAVA AÇILDI', { cls: 'chip dark', y: 330 });
  const chip2 = ctx.el('1993 · İADE', { cls: 'chip', y: 330 });
  const tak = ctx.el('TAK!', { cls: 'sticker', x: 760, y: 640, style: { fontSize: '110px', color: '#ffd23c' } });
  const tak2 = ctx.el('TAK!', { cls: 'sticker', x: 300, y: 640, style: { fontSize: '110px', color: '#ffd23c' } });
  const cnt = ctx.el('<span>0</span><div style="font-size:60px;margin-top:-30px">PARÇA</div>', { cls: 'sticker', y: 560, style: { fontSize: '190px', color: '#ffd23c', textAlign: 'center' } });
  const cntSpan = cnt.querySelector('span');
  ctx.cue('gavel', tb1, 1.0); ctx.cue('gavel', tIade, 0.9);
  for (let i = 0; i < 6; i++) ctx.cue('whoosh', tc2 + 0.35 + i * 0.22, 0.35);
  ctx.cue('count', t363 - 0.7, 0.6, 0.9); ctx.cue('fanfare', t363 + 0.2, 0.8);
  const bang = (lt, t) => { const d = lt - t; if (d < -0.3 || d > 0.4) return null; return d < 0 ? 2.9 : 1.3 + Math.min(1, d * 6) * 0.7; };
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 2.0, 6.8], l: [0, 2.0, -2.6] }, { t: tb1, p: [0.3, 2.3, 3.3], l: [0, 2.0, -2.9] }, { t: tc2, p: [0.3, 2.3, 3.3], l: [0, 2.0, -2.9] }, { t: tc2 + 0.6, p: [-0.6, 2.0, 6.2], l: [0, 2.4, -1], ease: ctx.ease.out }, { t: ctx.D, p: [-0.2, 2.1, 5.6], l: [0, 2.6, -1] }]);
      const a = bang(lt, tb1) ?? bang(lt, tIade) ?? 2.0;
      const happy = lt >= tc2;
      jd.set({ item: 'gavel', armR: a, armL: -0.4, eyes: happy ? 'happy' : 'dot', brows: happy ? null : 'angry', mouth: happy ? 'smile' : 'flat' });
      let sh = 0; for (const t of [tb1, tIade]) { const d = lt - t; if (d >= 0 && d < 0.3) sh = Math.max(sh, 1 - d / 0.3); }
      crates.forEach((c, i) => {
        const t0 = tc2 + 0.35 + i * 0.22, k = ctx.clamp((lt - t0) / 1.1);
        if (k <= 0 || k >= 1) { c.position.y = -5; return; }
        c.position.set(2.6 - k * 8, 0.8 + Math.sin(k * Math.PI) * 3.2, -1.2 + k * 3.5 + (i % 3) * 0.3);
        c.rotation.set(k * 6, k * 4 + i, k * 3);
      });
      const kc = ctx.clamp((lt - (t363 - 0.7)) / 0.9);
      cntSpan.textContent = Math.round(363 * ctx.ease.out(kc));
      ctx.pop(chip1, lt, 0.1, tc2 - 0.1, { type: 'down' });
      ctx.pop(chip2, lt, tc2, 1e9, { type: 'down' });
      ctx.pop(tak, lt, tb1, tb1 + 0.5, { type: 'slam', rot: 12 });
      ctx.pop(tak2, lt, tIade, tIade + 0.5, { type: 'slam', rot: -12 });
      ctx.pop(cnt, lt, t363 - 0.7, 1e9, { type: 'pop', bounce: kc >= 1 ? 0.03 : 0 });
      ctx.shake(cam, T, sh * 0.06);
      return { vig: 0.45 };
    },
  };
}

// ---------------- 9. back home in Uşak ----------------
function usak(ctx) {
  const g = gallery(ctx, true), cam = mkCam(54);
  const vs = [['visitorA', -0.78, 1.25, 1, 'heart'], ['visitorB', 0.82, 1.1, -1, 'wide'], ['visitorC', 1.35, -0.5, -1, 'happy']].map(([n, x, z, f, e]) => {
    const t = ctx.toon(n, { height: 1.7 }); t.group.position.set(x, 0, z); g.s.add(t.group); t.set({ face: f, eyes: e, mouth: e === 'wide' ? 'o' : 'smile', blush: e === 'heart' }); return t;
  });
  const chip = ctx.el('UŞAK ARKEOLOJİ MÜZESİ', { cls: 'chip', y: 330 });
  const star = ctx.el(`<div style="position:relative;width:640px;height:300px">
      <svg width="640" height="300" viewBox="0 0 640 300" style="position:absolute;left:0;top:0"><polygon points="${Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 110 : 150, a = i * Math.PI / 12; return `${320 + Math.cos(a) * r * 2.0},${150 + Math.sin(a) * r * 0.9}`; }).join(' ')}" fill="#ffd23c" stroke="#000" stroke-width="10"/></svg>
      <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:Baloo;font-weight:800;font-size:76px;color:#111">YILDIZ PARÇA</div></div>`, { y: 560 });
  const tY = ctx.at('star', 'kanatlı');
  ctx.cue('crowd', 0.1, 0.35, 1.8); ctx.cue('sparkle', tY, 0.9);
  return {
    scene: g.s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.75, 5.6], l: [0, 1.4, 0] }, { t: tY - 0.6, p: [0.2, 1.7, 4.2], l: [0, 1.5, 0] }, { t: tY + 0.1, p: [0.15, 1.68, 1.85], l: [0, 1.62, 0], ease: ctx.ease.out }, { t: ctx.D, p: [0.1, 1.66, 1.6], l: [0, 1.62, 0] }]);
      g.sea.rotation.y = lt * 1.0;
      vs.forEach((t, i) => t.set({ bob: Math.abs(Math.sin(lt * 5 + i)) * 0.04, armL: -0.4 - (i === 0 ? Math.abs(Math.sin(lt * 6)) * 0.8 : 0), armR: 0.4 }));
      ctx.pop(chip, lt, 0.1, tY - 0.1, { type: 'down' });
      ctx.pop(star, lt, tY, 1e9, { type: 'pop', rot: -5, bounce: 0.02 });
      return { vig: 0.35, exposure: 1.02 };
    },
  };
}

// ---------------- 10. the anonymous letter ----------------
function letter(ctx) {
  const s = mkScene(ctx, 0x1a2333, [8, 20], 0.4), cam = mkCam(55);
  P.room(s, { w: 8, d: 7, h: 4.4, floor: 0xffffff, floorMap: P.woodTex('#5e4632', '#46331f', [3, 3]), wall: 0x3e5878 });
  const win = box(1.8, 1.4, 0.05, new THREE.MeshBasicMaterial({ color: 0x24406e }), 1.6, 2.6, -3.47, s, false);
  for (const [w, h, x, y] of [[1.9, 0.08, 1.6, 3.3], [1.9, 0.08, 1.6, 1.9], [0.08, 1.4, 0.65, 2.6], [0.08, 1.4, 2.55, 2.6], [0.06, 1.4, 1.6, 2.6]]) box(w, h, 0.08, M(0xe0e0e0), x, y, -3.44, s, false);
  sph(0.15, new THREE.MeshBasicMaterial({ color: 0xf8f4dc }), 2.1, 3.05, -3.43, s, 12, false);
  P.desk(s, 0, -0.5, 2.6, 1.2, 0.92);
  P.lamp(s, -1.0, 0.97, -0.75, 0xffd08a, 3);
  const pole = cyl(0.015, 0.015, 0.6, M(0xcccccc, { m: 0.8 }), 1.0, 1.27, -0.85, s, 8);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshBasicMaterial({ map: P.flagTex(), side: THREE.DoubleSide })); fl.position.set(1.19, 1.44, -0.85); s.add(fl);
  hemi(s, 0x8899bb, 0x1a1a1a, 0.7); dirL(s, 0xdde6ff, 1.0, [3, 6, 4], [0, 1, 0], true, 6);
  const of = ctx.toon('official', { height: 1.85 }); of.group.position.set(-0.1, 0.25, -1.25); s.add(of.group);
  const env = P.envelope(s);
  const lt2 = textTex(700, 900, (c, w, h) => {
    c.fillStyle = '#fbf6e9'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(80,120,200,.25)'; c.lineWidth = 3; for (let y = 140; y < h; y += 70) { c.beginPath(); c.moveTo(40, y); c.lineTo(w - 40, y); c.stroke(); }
    c.fillStyle = '#1d2b53'; c.font = '700 74px Hand'; c.fillText('Sayın Yetkili,', 60, 120);
    c.fillText('Vitrindeki broş', 60, 330); c.fillStyle = '#d00000'; c.font = '700 150px Hand'; c.fillText('SAHTE!', 90, 520);
    c.strokeStyle = '#d00000'; c.lineWidth = 8; c.beginPath(); c.moveTo(90, 545); c.quadraticCurveTo(300, 520, 520, 550); c.stroke();
    c.fillStyle = '#1d2b53'; c.font = '700 66px Hand'; c.fillText('— İsimsiz', 330, 780);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ map: lt2, side: THREE.DoubleSide, toneMapped: false, transparent: true }));
  paper.renderOrder = 10; paper.material.depthTest = false; paper.visible = false; s.add(paper);
  const t0 = ctx.at('letter', 'isimsiz') - 0.35, tLand = ctx.at('letter', 'mektubu'), tV = ctx.at('letter', 'vitrindeki'), tS = ctx.at('letter', 'sahte');
  const chip = ctx.el('2006 · İSİMSİZ İHBAR', { cls: 'chip dark', y: 330 });
  const stamp = ctx.el('SAHTE!', { cls: 'stamp', y: 560, style: { fontSize: '150px' } });
  ctx.cue('whoosh', t0, 0.7); ctx.cue('paper', tLand, 0.8); ctx.cue('paper', tV - 0.3, 0.6); ctx.cue('stamp', tS, 1.0); ctx.cue('sting', tS, 0.6);
  ctx.flash(tS, 0.12, 0.35);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0.9, 2.0, 4.3], l: [0, 1.3, -0.6] }, { t: ctx.D, p: [0.35, 1.85, 3.1], l: [0, 1.35, -0.6] }]);
      const k = ctx.clamp((lt - t0) / (tLand - t0));
      const e = ctx.ease.out(k);
      env.position.set(3.6 - 3.5 * e, 2.6 - 1.6 * e + Math.sin(k * Math.PI) * 0.6, 1.8 - 2.0 * e);
      env.rotation.set(0, (1 - e) * 5, (1 - e) * 0.8);
      env.visible = lt > t0;
      env.userData.flap.rotation.x = -2.6 * ctx.ease.out(ctx.clamp((lt - tLand) / 0.3));
      const kp = ctx.clamp((lt - (tV - 0.35)) / 0.5);
      paper.visible = kp > 0;
      if (kp > 0) {
        cam.updateMatrixWorld();
        const from = env.position.clone().add(V(0, 0.1, 0)), to = cam.localToWorld(V(0, 0.02, -1.5));
        const ee = ctx.ease.out(kp);
        paper.position.copy(from.lerp(to, ee));
        paper.quaternion.copy(cam.quaternion); paper.rotateZ((1 - ee) * 1.4 - 0.04); paper.rotateX(-(1 - ee) * 1.2);
        paper.scale.setScalar(0.4 + 0.6 * ee);
      }
      const shocked = lt >= tV;
      of.set({ eyes: shocked ? 'wide' : 'dot', mouth: lt >= tS ? 'wobbly' : shocked ? 'o' : 'flat', sweat: lt >= tS, brows: shocked ? 'worried' : null,
               look: lt < t0 ? [0, 0.8] : [0.6, 0.3], armL: shocked ? -1.6 : -0.3, armR: shocked ? 1.6 : 0.3, itemL: null });
      ctx.pop(chip, lt, 0.1, tV - 0.3, { type: 'down' });
      ctx.pop(stamp, lt, tS, 1e9, { type: 'slam', rot: -12 });
      let sh = 0; const d = lt - tS; if (d >= 0 && d < 0.35) sh = 1 - d / 0.35;
      ctx.shake(cam, T, sh * 0.05);
      return { vig: 0.45 };
    },
  };
}

// ---------------- 11. original vs fake ----------------
function swap(ctx) {
  const s = mkScene(ctx, 0xc9d6e3, [8, 20], 0.7), cam = mkCam(50);
  P.room(s, { w: 9, d: 8, h: 4.5, floor: 0xffffff, floorMap: P.tileTex('#e6edf3', '#cfd9e2', [6, 6]), wall: 0xdbe6ef });
  for (let i = 0; i < 4; i++) box(1.2, 0.05, 0.4, M(0xffffff), -3 + i * 2, 3.9, -3.0, s, false);
  box(3.2, 0.08, 1.5, M(0x3a0d2e, { r: 1 }), 0, 0.95, 0, s); P.desk(s, 0, 0, 3.2, 1.5, 0.91, 0x555b66);
  const real = P.seahorse(P.GOLD()); real.scale.setScalar(0.27); s.add(real);
  const fake = P.seahorse(P.FAKE_GOLD()); fake.scale.setScalar(0.27); s.add(fake);
  const stands = [-0.42, 0.42].map(x => cyl(0.12, 0.15, 0.12, M(0x222222), x, 1.05, 0.1, s, 20));
  const mag = new THREE.Group();
  mag.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 12, 40), M(0x2b2b2b, { m: 0.6, r: 0.3 })));
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2 })); mag.add(lens);
  const hd = cyl(0.03, 0.03, 0.4, M(0x6b3e1f), 0.0, -0.48, 0, mag, 10);
  s.add(mag);
  hemi(s, 0xffffff, 0x8899aa, 1.0); dirL(s, 0xffffff, 1.4, [2, 6, 4], [0, 1, 0], true, 5);
  spotL(s, 0xfff4dc, 25, [0, 4.2, 1.5], [0, 1.2, 0], 0.45, 0.6, false);
  const ex = ctx.toon('expert', { height: 1.85 }); ex.group.position.set(0.0, 0.2, -1.25); s.add(ex.group);
  const tO = ctx.at('swap', 'orijinal'), tS = ctx.at('swap', 'sahtesiyle'), tD = ctx.at('swap', 'değiştirilmiş') - 0.15, tDog = ctx.at('swap', 'doğrulanıyor');
  const lab1 = ctx.el('ORİJİNAL', { cls: 'chip', style: { background: '#52b788', fontSize: '50px' } });
  const lab2 = ctx.el('SAHTE', { cls: 'chip', style: { background: '#ff4d4d', color: '#fff', fontSize: '50px' } });
  ctx.cue('scan', 0.3, 0.5); ctx.cue('scan', 0.9, 0.5); ctx.cue('sting', tDog, 0.5); ctx.cue('swoosh2', tD, 0.8);
  return {
    scene: s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.95, 3.5], l: [0, 1.3, 0] }, { t: ctx.D, p: [0, 1.7, 2.6], l: [0, 1.35, 0] }]);
      const k = ctx.ease.io(ctx.clamp((lt - tD) / 0.75)), a = k * Math.PI;
      const pr = [-0.42 * Math.cos(a), 1.36 + Math.sin(a) * 0.25, 0.1 + Math.sin(a) * 0.35];
      const pf = [0.42 * Math.cos(a), 1.36 + Math.sin(a) * 0.25, 0.1 - Math.sin(a) * 0.35];
      real.position.set(...pr); fake.position.set(...pf);
      real.rotation.y = lt * 0.8; fake.rotation.y = lt * 0.8 + 0.4;
      const mx = lt < tO ? Math.sin(lt * 2.2) * 0.42 : lt < tS ? -0.42 : lt < tD ? -0.42 + 0.84 * ctx.ease.io(ctx.clamp((lt - tS) / 0.4)) : 0;
      mag.position.set(mx, 1.5 + Math.sin(lt * 3) * 0.03, 0.6); mag.rotation.set(-0.2, 0, 0.3); mag.scale.setScalar(0.75);
      mag.visible = lt < tD;
      const sus = lt >= tDog;
      ex.set({ eyes: sus ? 'wide' : 'dot', mouth: sus ? 'o' : 'flat', brows: sus ? 'worried' : 'angry', armL: -0.4, armR: 0.5, look: [mx * 1.2, 0.6], sweat: lt >= tD });
      const p1 = ctx.project(real.position.clone().add(V(0, 0.42, 0)), cam), p2 = ctx.project(fake.position.clone().add(V(0, 0.42, 0)), cam);
      lab1.style.left = p1.x + 'px'; lab1.style.top = p1.y + 'px'; lab2.style.left = p2.x + 'px'; lab2.style.top = p2.y + 'px';
      ctx.pop(lab1, lt, tO, 1e9, { type: 'pop', rot: -5 });
      ctx.pop(lab2, lt, tS, 1e9, { type: 'pop', rot: 5 });
      return { vig: 0.35 };
    },
  };
}

// ---------------- 12. the line-up ----------------
function reveal(ctx) {
  const s = mkScene(ctx, 0x0e1116, [8, 18], 0.2), cam = mkCam(54);
  const chart = textTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#2f3a4a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '800 30px Baloo';
    for (let i = 0; i <= 10; i++) { const y = h - 40 - i * 40; c.lineWidth = i % 2 ? 2 : 5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); if (i % 2 === 0) { c.fillText(`${150 + i * 5}`, 14, y - 8); c.fillText(`${150 + i * 5}`, w - 70, y - 8); } }
  });
  P.room(s, { w: 9, d: 7, h: 4.2, floor: 0x2a2d33, wall: 0x232830 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), M(0xffffff, { map: chart, r: 1 })); back.position.set(0, 2.1, -3.45); back.receiveShadow = true; s.add(back);
  const xs = [-1.05, -0.35, 0.35, 1.05];
  const sus = xs.map((x, i) => { const t = ctx.toon(i === 2 ? 'director' : 'shadowman', { height: 1.6 + (i % 2) * 0.12 }); t.group.position.set(x, 0, -2.6); t.set({ sil: true }); s.add(t.group); return t; });
  hemi(s, 0x445066, 0x050505, 0.35);
  const sp = spotL(s, 0xfff3d6, 0, [0, 4.1, -1.0], [0, 0, -2.6], 0.32, 0.5, true);
  const cone = beam(s, V(0, 4.15, -1.0), V(0, 0, -2.6), 0.9, 0xfff0c8, 0.0);
  const tK = ctx.at('reveal', 'kim'), tR = ctx.at('reveal', 'müzenin');
  const tag = ctx.el('MÜZE MÜDÜRÜ?!', { cls: 'sticker', y: 335, style: { fontSize: '112px', color: '#ff4d4d' } });
  const arrow = ctx.el(`<svg width="160" height="200" viewBox="0 0 160 200"><path d="M80 10 L80 140 M30 100 L80 160 L130 100" fill="none" stroke="#000" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 10 L80 140 M30 100 L80 160 L130 100" fill="none" stroke="#ffd23c" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></svg>`, {});
  const nums = xs.map((x, i) => ctx.el(`${i + 1}`, { cls: 'chip', style: { fontSize: '44px', padding: '4px 22px 0' } }));
  ctx.cue('drumroll', 0.05, 0.7, Math.max(0.3, tR - 0.1)); ctx.cue('hit', tR, 1.0); ctx.cue('boing', tR + 0.35, 0.5);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      const zoom = ctx.ease.out(ctx.clamp((lt - tR) / 0.25));
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.6, 4.2], l: [0, 1.4, -2.6] }, { t: Math.max(0.1, tR), p: [0, 1.55, 3.6], l: [0, 1.4, -2.6] }]);
      if (lt >= tR) { cam.position.set(xs[2] * zoom, 1.55 - 0.35 * zoom, 3.6 - 1.9 * zoom); cam.lookAt(xs[2] * zoom, 1.4 - 0.5 * zoom, -2.6); }
      const sx = lt < tR - 0.25 ? Math.sin((lt - 0.2) * 3.2) * 1.1 : ctx.lerp(Math.sin((tR - 0.45) * 3.2) * 1.1, xs[2], ctx.ease.out(ctx.clamp((lt - (tR - 0.25)) / 0.25)));
      const on = ctx.clamp((lt - 0.15) / 0.2);
      sp.intensity = 60 * on; sp.target.position.set(sx, 0, -2.6);
      cone.material.opacity = 0.14 * on;
      cone.quaternion.setFromUnitVectors(V(0, -1, 0), V(sx, 0, -2.6).sub(V(0, 4.15, -1.0)).normalize());
      sus.forEach((t, i) => {
        const lit = Math.abs(sx - xs[i]) < 0.3;
        if (i === 2 && lt >= tR) t.set({ sil: false, eyes: 'wide', mouth: 'wobbly', sweat: true, brows: 'worried', blush: true, armL: -0.6, armR: 0.6, bob: Math.abs(Math.sin(lt * 20)) * 0.02 });
        else t.set({ sil: true, bob: lit ? 0.02 : 0 });
      });
      xs.forEach((x, i) => { const p = ctx.project(V(x, 0.2, -2.5), cam); nums[i].style.left = p.x + 'px'; nums[i].style.top = p.y + 'px'; ctx.pop(nums[i], lt, 0.2 + i * 0.08, tR - 0.05, { type: 'pop' }); });
      const hp = ctx.project(V(xs[2], 1.66, -2.6), cam); arrow.style.left = hp.x + 'px'; arrow.style.top = (hp.y - 110 + Math.sin(lt * 12) * 12) + 'px';
      ctx.pop(arrow, lt, tR + 0.15, 1e9, { type: 'pop' });
      ctx.pop(tag, lt, tR + 0.1, 1e9, { type: 'slam', rot: -6 });
      let sh = 0; const d = lt - tR; if (d >= 0 && d < 0.4) sh = 1 - d / 0.4;
      ctx.shake(cam, T, sh * 0.04);
      return { vig: 0.65, flash: d >= 0 && d < 0.08 ? 0.4 : 0 };
    },
  };
}

// ---------------- 13. the verdict ----------------
function prison(ctx) {
  const s = mkScene(ctx, 0x0d1117, [8, 20], 0.25), cam = mkCam(55);
  P.room(s, { w: 6.5, d: 6, h: 4.6, floor: 0x40454c, wall: 0xffffff, wallMap: P.brickTex([2, 1.5]) });
  // high window with bars + light shafts
  box(1.0, 0.75, 0.05, new THREE.MeshBasicMaterial({ color: 0xcfe2ff }), 1.1, 3.4, -2.98, s, false);
  for (let i = 0; i < 4; i++) cyl(0.025, 0.025, 0.8, M(0x222222, { m: 0.7 }), 0.72 + i * 0.25, 3.4, -2.95, s, 8);
  const shafts = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 4.2), new THREE.MeshBasicMaterial({ color: 0xbcd4ff, alphaMap: gradTex(), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(0.5 - i * 0.35, 1.9, -1.6); m.rotation.set(-0.5, 0.2 + i * 0.25, 0.5); s.add(m); return m; });
  box(1.6, 0.12, 0.6, M(0x6b5a48), -1.6, 0.5, -2.5, s); box(0.12, 0.5, 0.5, M(0x4a3f33), -2.3, 0.25, -2.5, s); box(0.12, 0.5, 0.5, M(0x4a3f33), -0.9, 0.25, -2.5, s);
  // cartoon ball & chain
  sph(0.2, M(0x1c1c1c, { m: 0.6, r: 0.4 }), 0.95, 0.2, -0.9, s, 20);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), M(0x333333, { m: 0.8, r: 0.3 })); t.position.set(0.75 - i * 0.14, 0.05, -0.95 - i * 0.07); t.rotation.set(Math.PI / 2, 0, i % 2 ? 0 : Math.PI / 2); t.castShadow = true; s.add(t); }
  hemi(s, 0x5a6a88, 0x0a0a0a, 0.45);
  dirL(s, 0xcfe0ff, 1.6, [1.6, 5.5, -5], [0, 0, -0.5], true, 5);
  pointL(s, 0xffd8a0, 2.5, [0, 3.5, 2], 8);
  const dr = ctx.toon('director', { height: 1.75 }); dr.group.position.set(0.15, 0, -1.4); s.add(dr.group);
  const br = P.bars(s, 6.4, 4.6, 13); br.position.set(0, 4.6, 0.8);
  const tH = ctx.at('verdict', 'hapis') - 0.2, t10 = ctx.at('verdict', '10'), t12 = ctx.at('verdict', '12');
  const chip = ctx.el('2009 · KARAR', { cls: 'chip dark', y: 330 });
  const ten = ctx.el('10 KİŞİ', { cls: 'sticker', x: 330, y: 520, style: { fontSize: '120px', color: '#ffd23c' } });
  const yrs = ctx.el('12 YIL 11 AY', { cls: 'stamp', y: 760, style: { fontSize: '104px' } });
  ctx.cue('clang', tH + 0.22, 1.0); ctx.cue('pop', t10, 0.8); ctx.cue('stamp', t12, 1.0); ctx.cue('sad', t12 + 0.5, 0.6);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.75, 4.2], l: [0, 1.45, -1.4] }, { t: ctx.D, p: [0.35, 1.65, 2.7], l: [0.1, 1.5, -1.4] }]);
      const kb = ctx.clamp((lt - tH) / 0.22);
      br.position.y = 4.6 * (1 - ctx.ease.in(kb)) + (kb >= 1 ? Math.abs(Math.sin((lt - tH - 0.22) * 18)) * 0.08 * Math.exp(-(lt - tH - 0.22) * 6) : 0);
      const sigh = Math.sin(lt * 2.2);
      dr.set({ eyes: 'sad', mouth: 'frown', armL: -0.15, armR: 0.15, bob: sigh * 0.015, tilt: sigh * 0.05, sweat: lt > t12, look: [0, 0.6] });
      shafts.forEach((m, i) => { m.material.opacity = 0.15 + 0.04 * Math.sin(lt * 1.5 + i); });
      let sh = 0; const d = lt - (tH + 0.22); if (d >= 0 && d < 0.35) sh = 1 - d / 0.35;
      ctx.shake(cam, T, sh * 0.05);
      ctx.pop(chip, lt, 0.1, 1e9, { type: 'down' });
      ctx.pop(ten, lt, t10, 1e9, { type: 'slam', rot: -7 });
      ctx.pop(yrs, lt, t12, 1e9, { type: 'slam', rot: 6 });
      return { vig: 0.6, tint: [0.95, 0.98, 1.06] };
    },
  };
}

// ---------------- 14. found in Germany ----------------
function germany(ctx) {
  const s = mkScene(ctx, 0x15181e, [9, 22], 0.6), cam = mkCam(54);
  P.room(s, { w: 10, d: 10, h: 5, floor: 0xffffff, floorMap: P.tileTex('#5d646f', '#4d535d', [6, 6]), wall: 0x6c7484 });
  const steel = M(0xa7b0bf, { m: 0.85, r: 0.32 }), dark = M(0x30343c, { m: 0.8, r: 0.4 });
  const cols = 9, rows = 6, bw = 0.58, bh = 0.4;
  let target = null;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -((cols - 1) * bw) / 2 + c * bw, y = 0.55 + r * bh;
    const g = new THREE.Group(); g.position.set(x, y, -4.75); s.add(g);
    box(bw - 0.04, bh - 0.04, 0.3, steel, 0, 0, 0, g); box(0.12, 0.04, 0.04, dark, 0, -0.06, 0.17, g); box(0.16, 0.06, 0.02, M(0xe9d8a6, { m: 0.6, r: 0.3 }), 0, 0.08, 0.16, g);
    if (r === 3 && c === 5) target = g;
  }
  // big round vault door, swung open
  const door = new THREE.Group(); door.position.set(-4.2, 2.0, -1.0); door.rotation.y = 1.0; s.add(door);
  const dd = cyl(1.5, 1.5, 0.45, steel, 0, 0, 0, door, 40); dd.rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) { const sp = box(1.6, 0.08, 0.08, dark, 0, 0, 0.35, door); sp.rotation.z = i * Math.PI / 3; }
  cyl(0.18, 0.18, 0.2, dark, 0, 0, 0.3, door, 16).rotation.x = Math.PI / 2;
  hemi(s, 0x9aa8c4, 0x101216, 0.6);
  spotL(s, 0xe8f0ff, 30, [0, 4.8, 1.5], [0.4, 1.6, -4.5], 0.6, 0.7, true);
  const gold = pointL(s, 0xffc23a, 0, [0, 0, 0], 5);
  const gsp = glow(s, 0xffc85a, 0.1, [0, 0, 0]);
  const sea = P.seahorse(); sea.scale.setScalar(0.3); sea.visible = false; s.add(sea);
  const tA = ctx.at('germany', 'almanya'), t13 = ctx.at('germany', '2013');
  const tOut = 0.45, tFly = t13 - 0.25;
  const where = ctx.el('NEREDE?', { cls: 'sticker', y: 520, style: { fontSize: '130px', color: '#ffd23c' } });
  const de = ctx.el('<span style="display:inline-block;width:62px;height:40px;margin-right:16px;vertical-align:-4px;border:4px solid #000;background:linear-gradient(#000 0 33%,#dd0000 33% 66%,#ffce00 66%)"></span>ALMANYA', { cls: 'chip', y: 330 });
  const flagURL = P.flagTex().image.toDataURL();
  const home = ctx.el(`<img src="${flagURL}" style="width:150px;height:100px;border:6px solid #000;border-radius:10px;vertical-align:middle;margin-right:24px">2013 · EVE DÖNÜŞ`, { cls: 'chip', y: 520, style: { fontSize: '60px' } });
  ctx.cue('vault', 0.1, 0.8); ctx.cue('slide', tOut, 0.7); ctx.cue('magic', tOut + 0.4, 0.7); ctx.cue('whoosh', tFly, 1.0); ctx.cue('fanfare', t13 + 0.1, 0.7);
  ctx.flash(t13 + 0.05, 0.25, 0.7);
  const wp = new THREE.Vector3();
  return {
    scene: s, camera: cam,
    update(lt) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.75, 4.6], l: [0.3, 1.6, -4.5] }, { t: tA, p: [1.0, 1.85, 1.2], l: [0.73, 1.75, -4.5] }, { t: ctx.D, p: [0.95, 1.85, 0.4], l: [0.73, 1.9, -4.5] }]);
      const ko = ctx.ease.out(ctx.clamp((lt - tOut) / 0.5));
      target.position.z = -4.75 + 0.55 * ko;
      target.getWorldPosition(wp);
      const kr = ctx.clamp((lt - (tOut + 0.4)) / 0.8);
      gold.position.set(wp.x, wp.y + 0.3, wp.z + 0.4); gold.intensity = 14 * kr;
      gsp.position.set(wp.x, wp.y + 0.15, wp.z + 0.3); const gs = 0.1 + 1.8 * kr; gsp.scale.set(gs, gs, 1);
      sea.visible = kr > 0;
      if (lt < tFly) { sea.position.set(wp.x, wp.y + 0.1 + 0.5 * ctx.ease.out(kr), wp.z + 0.35); sea.rotation.y = lt * 2; }
      else {
        cam.updateMatrixWorld();
        const kf = ctx.ease.in(ctx.clamp((lt - tFly) / 0.35));
        const from = V(wp.x, wp.y + 0.6, wp.z + 0.35), to = cam.localToWorld(V(0, 0, -0.2));
        sea.position.copy(from.lerp(to, kf)); sea.rotation.y = lt * 6;
      }
      ctx.pop(where, lt, 0.05, tA - 0.1, { type: 'pop', wobble: 8 });
      ctx.pop(de, lt, tA, t13 - 0.05, { type: 'down' });
      ctx.pop(home, lt, t13 + 0.05, 1e9, { type: 'pop', rot: -3 });
      return { vig: 0.5 };
    },
  };
}

// ---------------- 15. outro & call to action ----------------
function outro(ctx) {
  const g = gallery(ctx, true), cam = mkCam(52);
  const gd = ctx.toon('guard', { height: 1.8 }); gd.group.position.set(0.95, 0, -0.55); g.s.add(gd.group);
  const lasers = [];
  for (let i = 0; i < 5; i++) {
    const l = cyl(0.008, 0.008, 3.2, new THREE.MeshBasicMaterial({ color: 0xff2a2a, toneMapped: false }), 0, 0.35 + i * 0.28, 0.75, g.s, 6, false);
    l.rotation.z = Math.PI / 2 + (i % 2 ? 0.18 : -0.18); lasers.push(l);
  }
  const items = [['2500+ yaşında', ['outro', '2500']], ['2 kez çalındı', ['outro', 'çalındı']], ['3 ülke gezdi', ['outro', 'ülke']], ["Bugün yine Uşak'ta", ['outro', 'uşak']]];
  const els = items.map(([txt], i) => ctx.el(`<div style="display:flex;align-items:center;gap:26px;background:#fff;border:7px solid #000;border-radius:30px;padding:10px 40px 4px 18px;box-shadow:0 9px 0 rgba(0,0,0,.55);font-family:Baloo;font-weight:800;font-size:60px;color:#111;white-space:nowrap">
      <span style="display:inline-block;width:64px;height:64px;border-radius:50%;background:#52b788;border:6px solid #000;position:relative;margin-top:-8px"><span style="position:absolute;left:19px;top:6px;width:16px;height:32px;border:solid #fff;border-width:0 9px 9px 0;transform:rotate(45deg)"></span></span>${txt}</div>`, { y: 330 + i * 125 }));
  const tC = ctx.at('cta', '^'), tLan = ctx.at('cta', 'lanet'), tTes = ctx.at('cta', 'tesadüf'), tYor = ctx.at('cta', 'yorumlara');
  const b1 = ctx.el('LANET', { cls: 'chip', x: 250, y: 520, style: { background: '#7b2cbf', color: '#fff', fontSize: '72px', padding: '14px 38px 4px' } });
  const vs = ctx.el('mi?', { cls: 'sticker', x: 510, y: 520, style: { fontSize: '64px' } });
  const b2 = ctx.el('TESADÜF', { cls: 'chip', x: 790, y: 520, style: { background: '#0096c7', color: '#fff', fontSize: '72px', padding: '14px 38px 4px' } });
  const ask = ctx.el('Sen ne düşünüyorsun?', { cls: 'bubble', x: 540, y: 720, style: { fontSize: '64px' } });
  items.forEach(([, w]) => ctx.cue('pop', ctx.at(...w), 0.8));
  ctx.cue('ding', tLan, 0.7); ctx.cue('ding', tTes, 0.8); ctx.cue('pop', tYor, 0.8);
  return {
    scene: g.s, camera: cam,
    update(lt) {
      const a = -0.55 + lt * 0.07;
      cam.position.set(Math.sin(a) * 3.6, 1.85, Math.cos(a) * 3.6); cam.lookAt(0, 1.45, 0); cam.fov = 52;
      g.sea.rotation.y = lt * 0.9;
      lasers.forEach((l, i) => { l.material.color.setScalar(1); l.material.color.setRGB(1, 0.16 + 0.1 * Math.sin(lt * 9 + i), 0.16); });
      gd.set({ armL: 1.25, armR: -1.25, eyes: lt > tC ? 'happy' : 'sly', mouth: lt > tC ? 'smile' : 'flat', brows: lt > tC ? null : 'angry', look: [Math.sin(lt * 1.5) * 0.8, 0], bob: Math.sin(lt * 3) * 0.01 });
      els.forEach((e, i) => ctx.pop(e, lt, ctx.at(...items[i][1]), tC - 0.1, { type: 'left' }));
      ctx.pop(b1, lt, tLan, 1e9, { type: 'pop', rot: -5, bounce: 0.02 });
      ctx.pop(vs, lt, tLan + 0.15, 1e9, { type: 'pop' });
      ctx.pop(b2, lt, tTes, 1e9, { type: 'pop', rot: 5, bounce: 0.02 });
      ctx.pop(ask, lt, tYor, 1e9, { type: 'pop', wobble: 4 });
      return { vig: 0.38 };
    },
  };
}

export const SHOTS = { vitrine, shadow, king, tumulus, route, curse, journalist, court, usak, letter, swap, reveal, prison, germany, outro };
