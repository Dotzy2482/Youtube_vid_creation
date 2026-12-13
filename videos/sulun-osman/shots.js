// İstanbul'u Satan Adam: Sülün Osman — 13 shots.
// Each builder gets ctx (word timing, overlays, cues) and returns { scene, camera, update(lt, T) -> fx }.
import * as THREE from 'three';
import * as P from '/engine/web/props.js';
import * as C from '/engine/web/city.js';
import { V, mkScene, mkCam, hemi, dirL, spotL, pointL, glow, motes } from '/engine/web/kit.js';
const { M, box, cyl, sph } = P;

// ---------------- shared sets ----------------
const TOD = {
  day:    { sky: ['#5fa3d9', '#a9d1ee', '#e9f1ee'], fog: 0xcfe0ea, sun: 0xfff1d6, sunI: 2.6, hemiI: 1.0, sky2: 0xbcd8f0, ground: 0x8a7a62, skyline: '#8c96ad', env: 0.55 },
  golden: { sky: ['#4f7fbf', '#f2a65e', '#f7d7a0'], fog: 0xf0c08a, sun: 0xffc98a, sunI: 3.0, hemiI: 0.8, sky2: 0xffd7a8, ground: 0x6a5240, skyline: '#7a587a', env: 0.5 },
  night:  { sky: ['#070b1c', '#1a2246', '#3a2e4e'], fog: 0x1a1f36, sun: 0x8fa8ff, sunI: 0.5, hemiI: 0.35, sky2: 0x3a4a80, ground: 0x0b0b12, skyline: '#0e1124', env: 0.18 },
};

// a cobbled Beyoğlu street running along z, buildings on both sides, the tower at the far end
function street(ctx, { tod = 'day', tower = true, towerZ = -16, rails = false, lamps = true, gulls = true, seed = 1, len = 40 } = {}) {
  const L = TOD[tod];
  const s = mkScene(ctx, L.fog, [18, 75], L.env);
  C.skyDome(s, ...L.sky);
  C.skyline(s, -70, 150, 26, L.skyline);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, len + 20), M(0xffffff, { map: C.cobbleTex([5, 18]), r: 0.9 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -len / 2 + 6; ground.receiveShadow = true; s.add(ground);
  for (const sx of [-1, 1]) { const sw = C.rbox(2.2, 0.16, len + 20, M(0xb9b1a3, { r: 0.85 }), sx * 5.4, 0.08, -len / 2 + 6, s, 0.04); sw.userData.solid = false; }
  const r = P.rng(seed);
  for (const sx of [-1, 1]) {
    let z = 6;
    while (z > -len + 4) {
      const w = 3 + r() * 1.4, h = 6 + r() * 3.5;
      if (!(tower && Math.abs(z - towerZ) < 5 && false)) C.building(s, sx * 8.2, z - w / 2, { w, h, d: 4.2, rotY: -sx * Math.PI / 2, seed: Math.floor(r() * 1000), floors: 3, shop: r() < 0.35 ? ['BAKKAL', 'BERBER', 'LOKANTA', 'KIRAATHANE', 'TERZİ'][Math.floor(r() * 5)] : null });
      z -= w + 0.05;
    }
  }
  let tw = null;
  if (tower) { tw = C.galataTower(s); tw.position.set(0, 0, towerZ); }
  if (rails) { C.rails(s, len + 20, 0).position.z = 0; C.rails(s, len + 20).rotation.y = Math.PI / 2; }
  const lampList = [];
  if (lamps) for (let z = 3; z > -len + 6; z -= 7) for (const sx of [-1, 1]) lampList.push(C.streetLamp(s, sx * 4.6, z + (sx > 0 ? 3.5 : 0), { on: tod === 'night', light: tod === 'night' ? 3 : 0 }));
  hemi(s, L.sky2, L.ground, L.hemiI);
  const sun = dirL(s, L.sun, L.sunI, tod === 'golden' ? [-9, 9, 6] : [-6, 14, 8], [0, 0, -2], true, 12);
  const birds = gulls && tod !== 'night' ? C.seagulls(s, 7, [0, 9, towerZ + 4], [14, 3, 8]) : null;
  return { s, tower: tw, sun, birds, lamps: lampList };
}

function stampAt(ctx, html, o = {}) { return ctx.el(html, { cls: 'stamp', ...o }); }
const sold = (ctx, x, y, rot = -8) => ctx.el('SATILDI!', { cls: 'stamp', x, y, style: { fontSize: '112px', transform: `rotate(${rot}deg)` } });

// ---------------- 1. hook: "Bu adam, Galata Kulesi'ni sattı." ----------------
function tower(ctx) {
  const st = street(ctx, { tod: 'golden', towerZ: -9 });
  const sign = C.saleSign(st.tower, 'SATILIK', 2.3, 1.0); sign.position.set(0, 5.2, 1.42);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.32, 0, 2.2); st.s.add(os.group);
  const cam = mkCam(60);
  const tAdam = ctx.at('hook', 'adam'), tGal = ctx.at('hook', 'galata'), tSat = ctx.at('hook', 'sattı');
  const stamp = sold(ctx, 680, 400, -9);
  ctx.cue('sting', 0.0, 0.55); ctx.cue('pop', tAdam, 0.5); ctx.cue('stamp', tSat, 1.0); ctx.cue('coins', tSat + 0.05, 0.9); ctx.cue('ding', tSat + 0.1, 0.6);
  ctx.flash(tSat, 0.1, 0.5);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0.15, 0.8, 5.4], l: [-0.2, 2.15, -2], fov: 60 }, { t: ctx.D, p: [0.1, 0.78, 4.8], l: [-0.2, 2.2, -2], fov: 60, ease: ctx.ease.out }]);
      st.birds.update(T);
      const after = lt >= tSat;
      os.set({ face: 1, armR: lt >= tGal ? 2.6 : 0.3, elbowR: lt >= tGal ? 0.2 : 0.2, handR: lt >= tGal ? 'point' : 'open', armL: -0.9, elbowL: -2.1,
               eyes: after ? 'wink' : 'sly', mouth: after ? 'grin' : 'smirk', look: [0.6, -0.4], bob: Math.sin(lt * 6) * 0.01, hatLift: after ? 0.25 * Math.max(0, Math.sin((lt - tSat) * 6)) : 0 });
      sign.rotation.z = Math.sin(lt * 2.2) * 0.04;
      const sp = ctx.project(sign.getWorldPosition(V(0, 0, 0)), cam);
      stamp.style.left = sp.x + 'px'; stamp.style.top = sp.y + 'px';
      ctx.pop(stamp, lt, tSat, 1e9, { type: 'slam', rot: -9 });
      return { vig: 0.4, tint: [1.04, 1.0, 0.95] };
    },
  };
}

// ---------------- 2. montage: tram, ferry, Taksim ----------------
function montage(ctx) {
  const s = mkScene(ctx, 0xe9d7b8, [25, 90], 0.55);
  C.skyDome(s, '#5fa3d9', '#f2c590', '#f6dfb8'); C.skyline(s, -80, 170, 28, '#8c7a96');
  hemi(s, 0xffe2bb, 0x6a5240, 0.95);
  const sun = dirL(s, 0xffe0b0, 2.8, [-6, 12, 8], [0, 0, 0], true, 9);
  // A: tram on a cobbled street (x = -30)
  const gA = new THREE.Group(); gA.position.x = -30; s.add(gA);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), M(0xffffff, { map: C.cobbleTex([6, 6]), r: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; gA.add(gr);
  C.rails(gA, 24, 0);
  const tr = C.tram(gA); tr.position.set(0.4, 0, 0);
  C.building(gA, -2.5, -4.5, { w: 3.4, h: 7, d: 3, seed: 4, shop: 'LOKANTA' }); C.building(gA, 1.2, -4.6, { w: 3.6, h: 8, d: 3, seed: 9 }); C.building(gA, 4.9, -4.5, { w: 3.4, h: 6.5, d: 3, seed: 13 });
  // B: ferry on the Bosphorus (x = 0)
  const gB = new THREE.Group(); s.add(gB);
  const wa = C.water(gB, 60, 40, 0x2f7894); wa.position.z = -6;
  const fe = C.ferry(gB); fe.position.set(0.3, 0, -1.5); fe.rotation.y = 0.18;
  const pier = C.rbox(8, 0.4, 2.2, M(0x7a5a3c, { map: P.woodTex('#7a5236', '#5e3c25', [6, 2]), r: 0.8 }), 0, 0.2, 3.2, gB, 0.05);
  // C: Taksim square (x = 30) with a crowd and Osman's doormat toll
  const gC = new THREE.Group(); gC.position.x = 30; s.add(gC);
  const grC = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), M(0xffffff, { map: C.cobbleTex([8, 8], '#8d8478'), r: 0.9 })); grC.rotation.x = -Math.PI / 2; grC.receiveShadow = true; gC.add(grC);
  C.building(gC, -4, -6, { w: 4, h: 8, d: 3, seed: 21 }); C.building(gC, 0.2, -6.2, { w: 4.2, h: 9, d: 3, seed: 22, shop: 'TAKSİM' }); C.building(gC, 4.5, -6, { w: 4, h: 7, d: 3, seed: 23 });
  const mat = C.rbox(1.3, 0.04, 0.8, M(0xb5482b, { r: 0.95 }), 0.2, 0.02, 0.6, gC, 0.02); mat.userData.solid = false;
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.9, 0, 0.5); gC.add(os.group);
  const crowd = ['passerA', 'passerB', 'passerC', 'koylu'].map((n, i) => { const t = ctx.toon(n, { height: 1.62 + (i % 2) * 0.08 }); t.group.position.set(1.2 + i * 0.9, 0, -0.9 - (i % 2) * 0.9); gC.add(t.group); return t; });
  C.streetLamp(gC, -2.6, -1.8);
  const birds = C.seagulls(s, 6, [0, 6, -8], [12, 2, 6]);
  const cam = mkCam(52);
  const tTr = ctx.at('hook2', 'tramvay'), tVa = ctx.at('hook2', 'vapuru'), tTa = ctx.at('hook2', 'taksim');
  ctx.cut(tVa - 0.12); ctx.cut(tTa - 0.12);
  const st1 = sold(ctx, 540, 640, -7), st2 = sold(ctx, 540, 640, 6), st3 = sold(ctx, 540, 900, -5);
  const lab = (t, x, y) => ctx.el(t, { cls: 'chip dark', x, y, style: { fontSize: '50px' } });
  const l1 = lab('TRAMVAY', 540, 380), l2 = lab('VAPUR', 540, 380), l3 = lab('TAKSİM MEYDANI', 540, 380);
  for (const t of [tTr, tVa, tTa]) { ctx.cue('stamp', t + 0.32, 0.8); ctx.cue('coins', t + 0.36, 0.55); }
  ctx.cue('bell', tTr - 0.3, 0.35);   // horn dropped: it masked "vapuru"
  return {
    scene: s, camera: cam,
    update(lt, T) {
      const seg = lt < tVa - 0.12 ? 0 : lt < tTa - 0.12 ? 1 : 2;
      const ox = [-30, 0, 30][seg];
      const k = seg === 0 ? lt / (tVa - 0.12) : seg === 1 ? (lt - tVa + 0.12) / (tTa - tVa) : (lt - tTa + 0.12) / (ctx.D - tTa + 0.12);
      const shots = [
        { p: [ox + 4.2, 1.6, 6.4], l: [ox + 0.2, 1.5, 0], p2: [ox + 3.2, 1.5, 5.3] },
        { p: [ox + 3.5, 2.2, 8.5], l: [ox + 0.2, 1.4, -1.5], p2: [ox + 2.6, 2.0, 7.3] },
        { p: [ox + 0.4, 1.7, 6.2], l: [ox + 0.4, 1.1, 0], p2: [ox + 0.3, 1.6, 5.2] },
      ][seg];
      const e = ctx.ease.out(ctx.clamp(k));
      cam.position.set(...shots.p.map((v, i) => ctx.lerp(v, shots.p2[i], e))); cam.lookAt(...shots.l); cam.fov = 52;
      sun.position.set(ox - 6, 12, 8); sun.target.position.set(ox, 0, 0);
      birds.update(T); wa.userData.update(T);
      tr.position.x = 0.4 + (seg === 0 ? (1 - ctx.ease.out(ctx.clamp(lt / 0.8))) * 3 : 0);
      fe.position.y = Math.sin(T * 1.6) * 0.05; fe.rotation.z = Math.sin(T * 1.1) * 0.015;
      os.set({ face: 1, armR: 0.9, elbowR: 0.9, handR: 'open', armL: -0.3, eyes: 'happy', mouth: 'grin', bob: Math.abs(Math.sin(lt * 5)) * 0.02 });
      crowd.forEach((c, i) => { c.walk(lt * 1.4 + i * 0.3, 0.8); c.set({ face: -1, eyes: i === 3 ? 'wide' : 'dot', mouth: i === 3 ? 'o' : 'smile' }); c.group.position.x = 1.2 + i * 0.9 - lt * 0.7; });
      ctx.pop(l1, lt, 0.05, tVa - 0.14, { type: 'down' }); ctx.pop(st1, lt, tTr + 0.3, tVa - 0.34, { type: 'slam', rot: -7 });
      ctx.pop(l2, lt, tVa - 0.1, tTa - 0.14, { type: 'down' }); ctx.pop(st2, lt, tVa + 0.3, tTa - 0.34, { type: 'slam', rot: 6 });
      ctx.pop(l3, lt, tTa - 0.1, 1e9, { type: 'down' }); ctx.pop(st3, lt, tTa + 0.3, 1e9, { type: 'slam', rot: -5 });
      return { vig: 0.4 };
    },
  };
}

// ---------------- 3. wink: "En azından… İstanbul böyle anlatıyor." ----------------
function wink(ctx) {
  const st = street(ctx, { tod: 'golden', towerZ: -9 });
  const sign = C.saleSign(st.tower, 'SATILIK', 2.3, 1.0); sign.position.set(0, 5.2, 1.42);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(0, 0, 2.0); st.s.add(os.group);
  const cam = mkCam(40); cam.userData.shift = 260;
  const tIst = ctx.at('wink', 'istanbul'), tAn = ctx.at('wink', 'anlatıyor');
  const tag = ctx.el('*RİVAYETE GÖRE', { cls: 'chip', x: 540, y: 330, style: { fontSize: '56px', transform: 'rotate(-3deg)' } });
  ctx.cue('tick', 0.05, 0.6); ctx.cue('pop', tIst, 0.6); ctx.cue('wink', tAn + 0.15, 0.8);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0.0, 1.45, 5.6], l: [0, 1.25, 2.0], fov: 40 }, { t: ctx.D, p: [0.0, 1.45, 4.4], l: [0, 1.3, 2.0], fov: 40, ease: ctx.ease.sine }]);
      st.birds.update(T);
      const wk = lt >= tAn + 0.1;
      os.set({ face: 1, armL: -0.25, armR: 0.25, elbowR: wk ? 2.4 : 0.1, handR: wk ? 'point' : 'open', eyes: wk ? 'wink' : lt >= tIst ? 'sly' : 'dot',
               mouth: wk ? 'smirk' : 'flat', brows: lt < tIst ? 'up' : null, look: [0, 0], tilt: wk ? -0.08 : 0, lean: Math.sin(lt * 1.5) * 0.015 });
      ctx.pop(tag, lt, tIst, 1e9, { type: 'pop', rot: -3 });
      return { vig: 0.5, tint: [1.03, 1.0, 0.96] };
    },
  };
}

// ---------------- 4. intro: name card + freeze frame ----------------
function intro(ctx) {
  const st = street(ctx, { tod: 'day', towerZ: -26, seed: 5 });
  const os = ctx.toon('sulun', { height: 1.75 }); st.s.add(os.group);
  const pass = ['passerA', 'passerB', 'passerC'].map((n, i) => { const t = ctx.toon(n, { height: 1.65 }); t.group.position.set(-2.4 + i * 2.2, 0, -4 - i * 1.6); st.s.add(t.group); return t; });
  const cam = mkCam(48);
  const tAdi = ctx.at('name', 'adı'), tZiya = ctx.at('name', 'ziya'), tAma = ctx.at('name', 'ama'), tS2 = ctx.at('name', 'sülün', 's', 1), tTan = ctx.at('name', 'tanır');
  const card = ctx.el('OSMAN ZİYA SÜLÜN<small>1923 – 1984 · İstanbul</small>', { cls: 'lower', x: 540, y: 400, style: { textAlign: 'center' } });
  const title = ctx.el('SÜLÜN<br>OSMAN', { cls: 'sticker', x: 540, y: 470, style: { fontSize: '170px', color: '#ffd23c', textAlign: 'center', lineHeight: '0.9' } });
  const frz = ctx.el('', { x: 540, y: 960, style: { width: '1080px', height: '1920px', border: '26px solid #fff', boxSizing: 'border-box' } });
  frz.dataset.nocheck = '1';
  ctx.cue('pop', tAdi + 0.1, 0.6); ctx.cue('freeze', tS2, 1.0); ctx.cue('sting', tS2, 0.5);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      const frozen = lt >= tS2 - 0.02;
      const tt = frozen ? tS2 : lt;              // time stops at the freeze frame
      ctx.camPath(cam, tt, [{ t: 0, p: [0.6, 1.4, 6.0], l: [0, 1.25, 0], fov: 48 }, { t: ctx.D, p: [0.5, 1.35, 4.8], l: [0, 1.25, 0], fov: 48 }]);
      st.birds.update(frozen ? ctx.start + tS2 : T);
      os.group.position.set(0, 0, -0.9 + tt * 0.55);
      os.walk(tt * 1.25, 1); os.set({ face: 1, eyes: frozen ? 'wink' : 'sly', mouth: frozen ? 'grin' : 'smirk', look: [0.3, 0], handR: 'open', hatLift: frozen ? 0.4 : 0, armR: frozen ? 2.4 : os.pose.armR, elbowR: frozen ? 0.6 : os.pose.elbowR });
      pass.forEach((p, i) => { p.walk(tt * 1.1 + i * 0.4, 0.9); p.set({ face: i % 2 ? 1 : -1 }); p.group.position.x = -2.4 + i * 2.2 + (i % 2 ? 1 : -1) * tt * 0.5; });
      ctx.pop(card, lt, tAdi + 0.05, tAma - 0.05, { type: 'left' });
      ctx.pop(title, lt, tS2, 1e9, { type: 'slam', rot: -4 });
      ctx.pop(frz, lt, tS2, 1e9, { type: 'fade', dur: 0.05 });
      return frozen ? { vig: 0.55, tint: [1.08, 1.0, 0.86], flash: Math.max(0, 0.6 - (lt - tS2) * 4) } : { vig: 0.4 };
    },
  };
}

// ---------------- 5. arrival at Karaköy: the target ----------------
function arrival(ctx) {
  const s = mkScene(ctx, 0xd9e6ee, [20, 80], 0.55);
  C.skyDome(s, '#5fa3d9', '#a9d1ee', '#e9f1ee'); C.skyline(s, -60, 150, 26, '#8c96ad');
  hemi(s, 0xcfe4f5, 0x6a5a48, 1.0);
  dirL(s, 0xfff1d6, 2.6, [-6, 12, 7], [0, 0, 0], true, 9);
  const wa = C.water(s, 90, 50, 0x2f7894); wa.position.set(0, -0.35, -22);
  const quay = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), M(0xffffff, { map: C.cobbleTex([8, 4], '#8a8073'), r: 0.9 })); quay.rotation.x = -Math.PI / 2; quay.position.z = 0; quay.receiveShadow = true; s.add(quay);
  C.rbox(30, 0.5, 0.6, M(0x9d968a), 0, -0.1, -7.2, s, 0.05);
  const fe = C.ferry(s); fe.position.set(-1.5, -0.35, -10.5); fe.rotation.y = -0.08;
  C.building(s, 7.5, -3, { w: 4, h: 7, d: 3.5, seed: 31, shop: 'İSKELE', rotY: -Math.PI / 2 });
  const lampP = C.streetLamp(s, -1.2, 0.4);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.55, 0, 0.95); s.add(os.group);
  const ky = ctx.toon('koylu', { height: 1.65 }); s.add(ky.group);
  const birds = C.seagulls(s, 8, [0, 5.5, -9], [14, 2, 6]);
  const cam = mkCam(50);
  const tBas = ctx.at('tactic', 'basit'), tYeni = ctx.at('tactic', 'yeni'), tCebi = ctx.at('tactic', 'cebi'), tBul = ctx.at('tactic', 'bul');
  const card = ctx.el('<div>✔ Şehre yeni gelmiş</div><div>✔ Cebi dolu</div>', { cls: 'card', x: 560, y: 380 });
  const lines = card.querySelectorAll('div');
  const tgt = ctx.el('HEDEF', { cls: 'stamp', x: 760, y: 700, style: { fontSize: '84px' } });
  ctx.cue('horn', 0.1, 0.5); ctx.cue('pop', tYeni, 0.6); ctx.cue('pop', tCebi, 0.6); ctx.cue('coins', tCebi + 0.2, 0.7); ctx.cue('scan', tBul, 0.8);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [-0.1, 1.45, 6.4], l: [0.0, 1.15, 0.3], fov: 50 }, { t: ctx.D, p: [0.0, 1.4, 5.4], l: [0.0, 1.15, 0.3], fov: 50, ease: ctx.ease.sine }]);
      birds.update(T); wa.userData.update(T); fe.position.y = -0.35 + Math.sin(T * 1.5) * 0.04;
      const wk = ctx.clamp(lt / 2.2);
      ky.group.position.set(2.3 - wk * 1.7, 0, -0.4 + wk * 0.5);
      if (wk < 1) ky.walk(lt * 1.3, 1); else ky.set({ legL: 0, legR: 0, kneeL: 0, kneeR: 0, armL: -0.15, elbowL: 0, bob: 0 });
      ky.set({ face: -1, item: 'suitcase', armR: 0.1, elbowR: 0, eyes: 'wide', mouth: 'o', look: [Math.sin(lt * 2), -0.3], blush: lt > tCebi });
      os.set({ face: 1, armL: -0.8, elbowL: -2.0, armR: 0.25, eyes: lt >= tCebi ? 'lira' : 'sly', mouth: lt >= tCebi ? 'grin' : 'smirk', look: [0.8, 0], lean: -0.04,
               legL: 0.25, kneeL: 0, legR: -0.1 });
      ctx.pop(card, lt, tYeni - 0.15, 1e9, { type: 'down' });
      lines[0].style.opacity = lt >= tYeni ? 1 : 0.15; lines[1].style.opacity = lt >= tCebi ? 1 : 0.15;
      const hp = ctx.project(ky.group.position.clone().add(V(0, 1.85, 0)), cam);
      tgt.style.left = hp.x + 'px'; tgt.style.top = (hp.y - 40) + 'px';
      ctx.pop(tgt, lt, tBul, 1e9, { type: 'slam', rot: 8 });
      return { vig: 0.4 };
    },
  };
}

// ---------------- 6. the pitch at the tower ----------------
function pitch(ctx) {
  const st = street(ctx, { tod: 'golden', towerZ: -7, seed: 7 });
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.46, 0, 2.25); st.s.add(os.group);
  const ky = ctx.toon('koylu', { height: 1.65 }); ky.group.position.set(0.5, 0, 2.1); st.s.add(ky.group);
  const tourists = ['visitorA', 'visitorB', 'passerB', 'visitorC'].map((n, i) => { const t = ctx.toon(n, { height: 1.6 }); t.group.position.set(-1.7 + i * 0.95, 0, -4.6); t.group.visible = false; st.s.add(t.group); return t; });
  const coins = [];
  const cm = P.GOLD();
  for (let i = 0; i < 26; i++) { const c = cyl(0.09, 0.09, 0.02, cm, 0, -10, 0, st.s, 16, false); c.userData.solid = false; coins.push({ c, x: (Math.random() * 2 - 1) * 1.6, z: 0.8 + Math.random() * 1.8, d: Math.random() * 0.8, sp: Math.random() * 6 }); }
  const cam = mkCam(46);
  const tKule = ctx.at('pitch', 'kule', 's', 1), tCik = ctx.at('pitch', 'çıkan'), tPara = ctx.at('pitch', 'para');
  const bubble = ctx.el('₺₺₺', { cls: 'bubble', x: 760, y: 470, style: { fontSize: '96px', color: '#1f9d55' } });
  ctx.cue('whoosh', tKule - 0.05, 0.4); ctx.cue('crowd', tCik, 0.5, 1.4); ctx.cue('coins', tPara, 1.0); ctx.cue('ding', tPara + 0.15, 0.6);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0.1, 1.35, 7.0], l: [0, 1.18, 2.1], fov: 46 }, { t: tCik, p: [0.1, 1.2, 7.2], l: [0, 1.9, -1], fov: 46 }, { t: ctx.D, p: [0.1, 1.35, 6.2], l: [0, 1.2, 2.1], fov: 46 }]);
      st.birds.update(T);
      const up = lt >= tKule;
      os.set({ face: 1, armL: up ? -2.6 : -0.3, elbowL: up ? 0.2 : 0, handL: up ? 'point' : 'open', armR: 0.5, elbowR: 0.9, eyes: 'happy', mouth: 'talk', talk: ctx.talk('pitch', lt), look: [0.6, -0.2] });
      ky.set({ face: -1, item: 'suitcase', armR: 0.1, eyes: lt >= tPara ? 'lira' : 'wide', mouth: lt >= tPara ? 'grin' : 'o', look: [up ? 0.2 : -0.5, up ? -0.8 : 0], blush: lt >= tPara });
      tourists.forEach((t, i) => { t.group.visible = lt >= tCik; t.walk(lt * 1.2 + i * 0.25, 0.8); t.set({ face: -1 }); t.group.position.x = -1.7 + i * 0.95 + 0.6 - ((lt - tCik) * 0.4) % 0.6; });
      for (const c of coins) {
        const k = lt - tPara - c.d;
        if (k < 0) { c.c.position.y = -10; continue; }
        c.c.position.set(c.x, Math.max(0.01, 4.2 - k * k * 9), c.z); c.c.rotation.set(k * c.sp, k * 3, 0);
      }
      const hp = ctx.project(ky.group.position.clone().add(V(0.2, 2.1, 0)), cam);
      bubble.style.left = (hp.x + 150) + 'px'; bubble.style.top = (hp.y - 120) + 'px';
      ctx.pop(bubble, lt, tPara - 0.1, 1e9, { type: 'pop', bounce: 0.03 });
      return { vig: 0.45, tint: [1.04, 1.0, 0.95] };
    },
  };
}

// ---------------- 7. the deal at the tea table + vanishing act ----------------
function deal(ctx) {
  const st = street(ctx, { tod: 'golden', towerZ: -14, seed: 11, gulls: true });
  // low tea-garden table and wicker stools (stools sit just behind the cut-out cards, never through them)
  C.cafeTable(st.s, 0, 1.45, { h: 0.5, r: 0.27 });
  for (const x of [-0.72, 0.72]) C.stool(st.s, x, 1.08, 0.25);
  // seated: hips at the stool top (0.25); card origin goes below the floor so the feet touch the ground
  const ky = ctx.toon('koylu', { height: 1.65 }); ky.group.position.set(-0.72, 0.25 - 0.42, 1.5); st.s.add(ky.group);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(0.72, 0.25 - 0.45, 1.5); st.s.add(os.group);
  const smoke = C.puff(st.s, 0.72, 0.72, 1.6, 12);
  const cam = mkCam(46);
  const tKap = ctx.at('deal', 'kapora'), tSen = ctx.at('deal', 'senedi'), tOrt = ctx.at('deal', 'ortadan'), tKay = ctx.at('deal', 'kaybolur');
  const chip1 = ctx.el('KAPORA', { cls: 'chip', x: 330, y: 420 }), chip2 = ctx.el('SENET', { cls: 'chip', x: 750, y: 420 });
  const pof = ctx.el('POF!', { cls: 'sticker', x: 650, y: 560, style: { fontSize: '150px', color: '#fff' } });
  ctx.cue('coins', tKap + 0.1, 0.7); ctx.cue('paper', tSen, 0.8); ctx.cue('typing', tSen + 0.1, 0.5, 0.5); ctx.cue('drumroll', tOrt - 0.6, 0.5, 0.6); ctx.cue('poof', tOrt + 0.05, 1.0); ctx.cue('boing', tKay + 0.25, 0.6);
  const seat = { legL: 1.5, legR: 1.42, kneeL: 1.5, kneeR: 1.42 };
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.3, 7.3], l: [0, 0.98, 1.5], fov: 48 }, { t: tOrt - 0.1, p: [0.05, 1.28, 6.5], l: [0, 0.98, 1.5], fov: 48 }, { t: tOrt, p: [0.9, 1.1, 4.4], l: [0.74, 0.88, 1.5], fov: 44, cut: true }, { t: ctx.D, p: [0.88, 1.1, 4.7], l: [0.72, 0.88, 1.5], fov: 44 }]);
      st.birds.update(T);
      const paid = lt >= tKap + 0.35, signed = lt >= tSen + 0.3, gone = lt >= tOrt + 0.12;
      ky.set({ ...seat, face: 1, armR: lt >= tKap && !paid ? 1.3 : 0.6, elbowR: lt >= tKap && !paid ? 0.4 : 1.2, item: !paid ? (lt >= tKap ? 'money' : null) : (signed ? 'paper' : null),
               armL: -0.4, elbowL: -0.6, eyes: gone ? 'wide' : 'happy', mouth: gone ? 'o' : 'grin', look: [gone ? 0.9 : 0.6, 0], sweat: lt > tKay + 0.3 });
      os.group.visible = !gone;
      os.set({ ...seat, face: -1, item: paid && !signed ? 'money' : null, armR: 0.5, elbowR: 1.4, armL: -0.4, elbowL: -0.9, eyes: paid ? 'lira' : 'sly', mouth: 'smirk', look: [0.5, 0] });
      smoke.set(ctx.clamp((lt - tOrt) / 1.1));
      ctx.pop(chip1, lt, tKap, 1e9, { type: 'pop', rot: -4 });
      ctx.pop(chip2, lt, tSen, 1e9, { type: 'pop', rot: 4 });
      ctx.pop(pof, lt, tOrt + 0.05, tOrt + 0.9, { type: 'slam', rot: 6 });
      return { vig: 0.45, flash: lt > tOrt && lt < tOrt + 0.08 ? 0.5 : 0 };
    },
  };
}

// ---------------- 8. the tram legend ----------------
function tramShot(ctx) {
  const s = mkScene(ctx, 0xd9e6ee, [22, 80], 0.55);
  C.skyDome(s, '#5fa3d9', '#a9d1ee', '#e9f1ee'); C.skyline(s, -60, 150, 26, '#8c96ad');
  hemi(s, 0xcfe4f5, 0x6a5a48, 1.0);
  dirL(s, 0xfff1d6, 2.6, [-5, 12, 8], [0, 0, 0], true, 10);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), M(0xffffff, { map: C.cobbleTex([12, 8]), r: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; s.add(gr);
  C.rails(s, 50, 0); C.wire(s, 50, 5.05, 0);
  for (let i = 0; i < 5; i++) C.building(s, -9 + i * 4.1, -4.2, { w: 4, h: 6.5 + (i % 3), d: 3, seed: 40 + i, shop: i === 2 ? 'KIRAATHANE' : null });
  const tr = C.tram(s, { number: '12' }); tr.position.set(0, 0, 0);
  const ky = ctx.toon('koylu', { height: 1.65 }); ky.group.position.set(-0.6, 0, 1.75); s.add(ky.group);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(0.75, 0, 1.75); s.add(os.group);
  const birds = C.seagulls(s, 6, [0, 6, -6], [14, 2, 5]);
  const cam = mkCam(48);
  const tEf = ctx.at('legend', 'efsanevi'), tTrak = ctx.at('legend', 'traktör'), tTram = ctx.at('legend', 'tramvay'), tEl = ctx.at('paper', 'eline'), tSon = ctx.at('paper', 'son'), tVat = ctx.at('paper', 'vatmana');
  ctx.cut(tEl - 0.1);
  const banner = ctx.el('EN EFSANEVİ<br>SATIŞ', { cls: 'sticker', x: 540, y: 420, style: { fontSize: '118px', color: '#ffd23c', textAlign: 'center', lineHeight: '0.95' } });
  const tractorSVG = `<svg width="210" height="150" viewBox="0 0 210 150"><g stroke="#000" stroke-width="8" stroke-linejoin="round"><rect x="70" y="20" width="70" height="60" rx="8" fill="#e63946"/><rect x="20" y="60" width="150" height="40" rx="10" fill="#e63946"/><rect x="85" y="32" width="40" height="30" fill="#bde0fe"/><circle cx="55" cy="110" r="32" fill="#333"/><circle cx="55" cy="110" r="12" fill="#ffd23c"/><circle cx="160" cy="118" r="22" fill="#333"/><circle cx="160" cy="118" r="8" fill="#ffd23c"/><rect x="150" y="30" width="10" height="34" fill="#555"/></g></svg>`;
  const think = ctx.el(tractorSVG, { cls: 'bubble', x: 250, y: 500, style: { padding: '14px 26px 8px' } });
  const cross = ctx.el('✖', { cls: 'sticker', x: 250, y: 500, style: { fontSize: '200px', color: '#ff3b3b' } });
  const st1 = sold(ctx, 650, 300, 8);
  const note = ctx.el('SON DURAKTA<br>VATMANA GÖSTER!', { cls: 'card', x: 540, y: 420, style: { textAlign: 'center', fontSize: '62px', transform: 'rotate(-3deg)' } });
  ctx.cue('drumroll', tEf - 0.3, 0.6, 0.7); ctx.cue('fanfare', tEf + 0.35, 0.6); ctx.cue('pop', tTrak, 0.6); ctx.cue('buzz', tTram - 0.05, 0.45); ctx.cue('stamp', tTram + 0.35, 0.8);
  ctx.cue('paper', tEl + 0.1, 0.8); ctx.cue('pop', tSon, 0.5);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [
        { t: 0, p: [-1.0, 1.7, 8.0], l: [0.1, 1.5, 0], fov: 48 }, { t: tEl - 0.1, p: [-0.2, 1.6, 6.6], l: [0.1, 1.4, 0.6], fov: 48 },
        { t: tEl - 0.1 + 1e-3, p: [0.1, 1.45, 4.6], l: [0.05, 1.25, 1.75], fov: 46, cut: true }, { t: ctx.D, p: [0.1, 1.45, 4.0], l: [0.05, 1.3, 1.75], fov: 46 }]);
      birds.update(T);
      tr.userData.pole.rotation.z = -1.05 + Math.sin(T * 3) * 0.01;
      const proud = lt >= tTram + 0.1 && lt < tEl;
      ky.set({ face: 1, armL: proud ? -2.2 : -0.2, elbowL: proud ? 0.3 : 0, armR: proud ? 2.2 : 0.2, elbowR: proud ? 0.3 : 0, eyes: proud ? 'happy' : lt >= tTrak ? 'dot' : 'dot', mouth: proud ? 'grin' : 'smile',
               item: lt >= tEl + 0.3 ? 'paper' : null, look: [lt >= tEl ? 0.8 : 0, 0], bob: proud ? Math.abs(Math.sin(lt * 8)) * 0.04 : 0 });
      const give = lt >= tEl && lt < tEl + 0.3;
      os.set({ face: -1, item: lt >= tEl - 0.1 && lt < tEl + 0.3 ? 'paper' : null, armR: give ? 1.2 : 0.4, elbowR: give ? 0.2 : 1.3, armL: -0.3, eyes: lt >= tVat ? 'wink' : 'sly', mouth: 'talk', talk: lt >= tEl ? ctx.talk('paper', lt) : 0, look: [0.5, 0] });
      ctx.pop(banner, lt, tEf, tTrak - 0.05, { type: 'slam', rot: -3 });
      ctx.pop(think, lt, tTrak, tEl - 0.15, { type: 'pop' });
      ctx.pop(cross, lt, tTram - 0.05, tEl - 0.15, { type: 'slam', rot: 0 });
      ctx.pop(st1, lt, tTram + 0.35, tEl - 0.15, { type: 'slam', rot: 8 });
      ctx.pop(note, lt, tSon - 0.05, 1e9, { type: 'down', rot: -3 });
      return { vig: 0.4 };
    },
  };
}

// ---------------- 9. last stop: "Tramvay benim!" ----------------
function laststop(ctx) {
  const s = mkScene(ctx, 0xf0c08a, [18, 70], 0.5);
  C.skyDome(s, '#4f7fbf', '#f2a65e', '#f7d7a0'); C.skyline(s, -60, 150, 26, '#7a587a');
  hemi(s, 0xffd7a8, 0x6a5240, 0.8);
  dirL(s, 0xffc98a, 2.8, [-8, 9, 7], [0, 0, 0], true, 10);
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), M(0xffffff, { map: C.cobbleTex([12, 8]), r: 0.9 })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; s.add(gr);
  C.rails(s, 50, 0);
  for (let i = 0; i < 4; i++) C.building(s, -7 + i * 4.6, -5, { w: 4.4, h: 6 + (i % 2) * 2, d: 3, seed: 60 + i });
  const tr = C.tram(s, { number: '12', dest: 'SON DURAK', cutaway: true }); tr.position.set(0, 0, 0);
  C.stopSign(s, 2.9, 1.3, 'SON DURAK', true);
  // koylu sits inside the tram (seen through the open window band); vatman stands outside at the front door
  const ky = ctx.toon('koylu', { height: 1.6 }); ky.group.position.set(-0.353, 1.15 - 0.41, 0.15); s.add(ky.group);
  const vt = ctx.toon('vatman', { height: 1.72 }); vt.group.position.set(1.05, 0, 1.6); s.add(vt.group);
  const bench = C.rbox(1.6, 0.1, 0.42, M(0x7a4b2a), -0.4, 1.1, -0.25, s, 0.03);   // raised seat: head and shoulders clear the window sill
  const cam = mkCam(48);
  const tVat = ctx.at('stop', 'vatman'), tHem = ctx.at('stop', 'hemşerim'), tAdam = ctx.at('stop', 'adam'), tNe = ctx.at('stop', 'ne'), tTram = ctx.at('stop', 'tramvay'), tBen = ctx.at('stop', 'benim');
  ctx.cut(tHem - 0.1); ctx.cut(tAdam - 0.1); ctx.cut(tTram - 0.08);
  const b1 = ctx.el('!!!', { cls: 'sticker', x: 820, y: 520, style: { fontSize: '150px', color: '#ff4d4d' } });
  const b2 = ctx.el('TRAMVAY<br>BENİM!', { cls: 'sticker', x: 540, y: 410, style: { fontSize: '128px', color: '#ffd23c', textAlign: 'center', lineHeight: '0.92' } });
  ctx.cue('brake', 0.0, 0.7); ctx.cue('bell', 0.35, 0.8); ctx.cue('whistle', tHem - 0.05, 0.6); ctx.cue('scratch', ctx.at('stop', 'inmesi', 'e') + 0.02, 0.9, Math.max(0.2, tTram - ctx.at('stop', 'inmesi', 'e') - 0.06));   // in the pause, not on the punchline ctx.cue('stamp', tBen, 0.9); ctx.cue('boing', tBen + 0.5, 0.5);
  const seat = { legL: 1.5, legR: 1.42, kneeL: 1.5, kneeR: 1.42 };
  return {
    scene: s, camera: cam,
    update(lt, T) {
      // 4 angles: wide -> vatman close -> koylu close -> koylu tight
      const keys = [
        { t: 0, p: [0.35, 1.6, 7.6], l: [0.35, 1.35, 0.4], fov: 48 }, { t: tHem - 0.1, p: [0.35, 1.55, 6.9], l: [0.35, 1.35, 0.4], fov: 48 },
        { t: tHem - 0.1 + 1e-3, p: [0.55, 1.3, 4.6], l: [1.05, 1.18, 1.6], fov: 44, cut: true }, { t: tAdam - 0.1, p: [0.6, 1.28, 4.2], l: [1.05, 1.18, 1.6], fov: 44 },
        { t: tAdam - 0.1 + 1e-3, p: [-0.35, 1.95, 3.9], l: [-0.353, 1.72, 0.15], fov: 44, cut: true }, { t: tTram - 0.08, p: [-0.35, 1.95, 3.5], l: [-0.353, 1.72, 0.15], fov: 44 },
        { t: tTram - 0.08 + 1e-3, p: [-0.35, 1.98, 3.2], l: [-0.353, 1.86, 0.15], fov: 42, cut: true }, { t: ctx.D, p: [-0.35, 1.97, 2.95], l: [-0.353, 1.86, 0.15], fov: 42 }];
      ctx.camPath(cam, lt, keys);
      const yell = lt >= tHem && lt < tAdam;
      vt.set({ face: -1, armL: yell ? -0.4 : -0.2, elbowL: yell ? 2.3 : 0, handL: 'point', armR: 0.9, elbowR: -2.0, brows: 'angry', eyes: 'dot',
               mouth: yell ? 'shout' : lt > tNe ? 'o' : 'flat', talk: 0, sweat: lt > tBen, look: [-0.5, 0] });
      const talking = lt >= tNe;
      ky.set({ ...seat, face: 1, armL: talking ? -1.1 : -0.9, elbowL: talking ? 1.9 : 2.1, armR: lt >= tTram ? 2.5 : 0.9, elbowR: lt >= tTram ? 0.3 : -2.1,
               item: lt >= tTram ? 'paper' : null, eyes: lt >= tTram ? 'happy' : 'sly', mouth: talking ? 'talk' : 'flat', talk: talking ? ctx.talk('stop', lt) : 0, brows: lt < tNe ? 'angry' : null, look: [0.7, 0] });
      let sh = 0; const d = lt - tBen; if (d >= 0 && d < 0.3) sh = 1 - d / 0.3;
      ctx.shake(cam, T, sh * 0.04);
      ctx.pop(b1, lt, tHem, tAdam - 0.12, { type: 'slam', rot: 6, bounce: 0.05 });
      ctx.pop(b2, lt, tTram, 1e9, { type: 'slam', rot: -4 });
      return { vig: 0.45, tint: [1.05, 0.99, 0.93] };
    },
  };
}

// ---------------- 10. court: caught many times + the quote ----------------
function court(ctx) {
  const s = mkScene(ctx, 0x2a1d14, [12, 30], 0.45);
  P.room(s, { w: 10, d: 10, h: 5.5, floor: 0xffffff, floorMap: P.woodTex('#6b4a2f', '#553a24', [5, 5]), wall: 0xe8dcc2, ceiling: false });
  const wood = M(0x6b3f22, { r: 0.55 }), woodL = M(0x8a5a33, { r: 0.6 });
  C.rbox(4.2, 1.3, 1.0, wood, 0, 0.65, -2.6, s, 0.06);              // judge bench
  C.rbox(4.4, 0.1, 1.15, woodL, 0, 1.33, -2.6, s, 0.03);
  C.rbox(4.2, 0.3, 0.9, wood, 0, 0.15, -3.6, s, 0.04).userData.solid = false;  // platform behind
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), M(0xffffff, { map: P.flagTex(), r: 0.8 })); flag.position.set(-1.6, 3.4, -4.96); s.add(flag);
  const motto = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.5), new THREE.MeshBasicMaterial({ map: P.canvasTex(1024, 140, (c, w, h) => { c.fillStyle = '#e8dcc2'; c.fillRect(0, 0, w, h); c.fillStyle = '#7a1f1f'; c.font = '900 78px Mont'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ADALET MÜLKÜN TEMELİDİR', w / 2, h / 2 + 4); }) }));
  motto.position.set(1.0, 3.6, -4.95); s.add(motto);
  const judge = ctx.toon('judge', { height: 1.7 }); judge.group.position.set(0, 0.55, -3.45); s.add(judge.group);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-1.3, 0, 0.55); s.add(os.group);
  const g1 = ctx.toon('guard', { height: 1.72 }); g1.group.position.set(-2.7, 0, -0.1); s.add(g1.group);
  hemi(s, 0xfff0d6, 0x3a2a1a, 0.7);
  spotL(s, 0xffe6c0, 40, [0.5, 5.2, 2.5], [-0.8, 1, -0.6], 0.55, 0.6, true);
  pointL(s, 0xffd9a0, 3, [2.5, 3.5, 1], 9);
  const cam = mkCam(50);
  const tDef = ctx.at('caught', 'defalarca'), tRiv = ctx.at('caught', 'rivayete'), tQ = ctx.at('quote', 'galata'), tEs = ctx.at('quote', 'eşekler'), tSat = ctx.at('quote', 'satarım');
  ctx.cut(tRiv - 0.1);
  const cnt = ctx.el('YAKALANDI ×1', { cls: 'stamp', x: 540, y: 300, style: { fontSize: '96px' } });
  const quoteMark = ctx.el('“', { cls: 'sticker', x: 250, y: 380, style: { fontSize: '260px', color: '#ffd23c' } });
  const qd = ctx.el('?!', { cls: 'sticker', x: 760, y: 360, style: { fontSize: '150px', color: '#ff4d4d' } });
  for (let i = 0; i < 6; i++) ctx.cue('stamp', tDef + 0.05 + i * 0.16, 0.45);
  ctx.cue('gavel', tSat + 0.35, 1.0); ctx.cue('gavel', tSat + 0.55, 0.8); ctx.cue('crowd', tEs, 0.4, 1.0);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [
        { t: 0, p: [1.2, 2.0, 5.8], l: [-0.4, 1.4, -1.0], fov: 50 }, { t: tRiv - 0.1, p: [0.9, 1.9, 5.0], l: [-0.4, 1.4, -1.0], fov: 50 },
        { t: tRiv - 0.1 + 1e-3, p: [-0.7, 1.35, 4.2], l: [-1.3, 1.18, 0.55], fov: 44, cut: true }, { t: tSat + 0.3, p: [-0.9, 1.32, 3.5], l: [-1.3, 1.18, 0.55], fov: 44 },
        { t: tSat + 0.3 + 1e-3, p: [0.15, 1.8, 2.0], l: [0, 1.7, -3.45], fov: 44, cut: true }, { t: ctx.D, p: [0.15, 1.8, 1.6], l: [0, 1.7, -3.45], fov: 44 }]);
      const n = Math.min(9, 1 + Math.floor(Math.max(0, lt - tDef) / 0.16));
      cnt.textContent = 'YAKALANDI ×' + (n >= 7 ? '∞' : n);
      const q = lt >= tQ;
      os.set({ face: 1, armL: q ? -1.5 : -0.9, elbowL: q ? 1.2 : -2.0, handL: 'open', armR: q ? 0.7 : 0.25, elbowR: q ? 1.9 : 0, handR: q ? 'point' : 'open',
               eyes: q ? 'happy' : 'sly', mouth: q ? 'talk' : 'smirk', talk: q ? ctx.talk('quote', lt) : 0, look: [0.6, -0.2], brows: q ? 'up' : null, tilt: q ? 0.06 : 0 });
      const slam = lt >= tSat + 0.3;
      judge.set({ face: 1, item: 'gavel', armR: slam ? 2.4 : 1.6, elbowR: slam ? 0.2 : 1.0, eyes: lt >= tEs ? 'wide' : 'dot', mouth: lt >= tEs ? 'wobbly' : 'flat', brows: 'angry', sweat: lt >= tEs });
      g1.set({ face: 1, eyes: 'dot', mouth: 'flat', armL: -0.1, armR: 0.1 });
      ctx.pop(cnt, lt, tDef, tRiv - 0.15, { type: 'slam', rot: -6 });
      ctx.pop(quoteMark, lt, tQ - 0.1, 1e9, { type: 'pop', rot: -8 });
      ctx.pop(qd, lt, tSat + 0.35, 1e9, { type: 'slam', rot: 8 });
      let sh = 0; const d = lt - (tSat + 0.35); if (d >= 0 && d < 0.25) sh = 1 - d / 0.25;
      ctx.shake(cam, T, sh * 0.03);
      return { vig: 0.55, tint: [1.05, 1.0, 0.92] };
    },
  };
}

// ---------------- 11. suing Aziz Nesin ----------------
function nesin(ctx) {
  const s = mkScene(ctx, 0x2a2230, [10, 25], 0.4);
  P.room(s, { w: 9, d: 9, h: 4.8, floor: 0xffffff, floorMap: P.woodTex('#7a5236', '#5e3c25', [5, 5]), wall: 0x5d6b5a, ceiling: false });
  // bookshelf
  const sh = new THREE.Group(); sh.position.set(-2.4, 0, -4.2); s.add(sh);
  C.rbox(2.4, 3.2, 0.5, M(0x5a3a22), 0, 1.6, 0, sh, 0.04);
  const r = P.rng(7);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { const h = 0.42 + r() * 0.18; C.rbox(0.2, h, 0.36, M(['#9b2226', '#005f73', '#ca6702', '#3d405b', '#606c38'][Math.floor(r() * 5)], { r: 0.7 }), -0.95 + i * 0.235, 0.3 + row * 0.75 + h / 2, 0.08, sh, 0.02, false); }
  const window_ = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.9), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); window_.position.set(1.8, 2.6, -4.48); s.add(window_);
  P.lamp(s, 1.2, 0.95, -0.6);
  C.rbox(2.2, 0.08, 1.0, M(0x6b4226), 0.6, 0.9, -0.7, s, 0.03);
  for (const [dx, dz] of [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]]) C.rbox(0.07, 0.86, 0.07, M(0x5a3a22), 0.6 + dx, 0.43, -0.7 + dz, s, 0.02);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.6, 0, 0.9); s.add(os.group);
  hemi(s, 0xffe3bd, 0x1a1410, 0.7);
  spotL(s, 0xffe0b0, 30, [1.5, 4.5, 3], [-0.4, 1.2, 0.6], 0.5, 0.6, true);
  const cam = mkCam(46);
  const tDal = ctx.at('nesin', 'dalga'), tAz = ctx.at('nesin', 'aziz'), tSer = ctx.at('nesin', 'şerefim'), tDava = ctx.at('nesin', 'dava');
  const chip = ctx.el('AZİZ NESİN<small style="display:block;font-size:38px;color:#555">ünlü mizah yazarı</small>', { cls: 'lower', x: 700, y: 350, style: { textAlign: 'center', background: '#fff' } });
  const stamp = ctx.el('DAVA AÇILDI!', { cls: 'stamp', x: 540, y: 470, style: { fontSize: '108px' } });
  const iron = ctx.el('Dolandırıcı,<br>yazara dava açtı?!', { cls: 'bubble', x: 560, y: 380, style: { fontSize: '58px', textAlign: 'center' } });
  ctx.cue('paper', 0.1, 0.6); ctx.cue('sting', tDal, 0.5); ctx.cue('pop', tAz, 0.6); ctx.cue('sad', tSer, 0.35); ctx.cue('gavel', tDava + 0.1, 1.0); ctx.cue('stamp', tDava + 0.12, 0.9);
  return {
    scene: s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [-0.1, 1.5, 5.0], l: [-0.45, 1.3, 0.9], fov: 46 }, { t: tDava, p: [-0.25, 1.45, 4.2], l: [-0.5, 1.32, 0.9], fov: 46 }, { t: ctx.D, p: [-0.3, 1.45, 3.8], l: [-0.55, 1.33, 0.9], fov: 46 }]);
      const angry = lt >= tDal, hurt = lt >= tSer && lt < tDava, sue = lt >= tDava;
      os.set({ face: 1, item: sue ? 'paper' : 'book', armR: sue ? 2.6 : hurt ? 0.4 : 0.6, elbowR: sue ? 0.2 : hurt ? 1.9 : 1.6, armL: hurt ? -0.5 : -0.4, elbowL: hurt ? 2.4 : -1.2,
               eyes: sue ? 'dot' : hurt ? 'closed' : angry ? 'dot' : 'dot', brows: angry ? (hurt ? 'worried' : 'angry') : null, mouth: sue ? 'shout' : hurt ? 'wobbly' : angry ? 'frown' : 'smile',
               look: [0.6, angry ? 0 : 0.5], tilt: hurt ? -0.12 : 0, sweat: angry && !sue, blush: hurt });
      ctx.pop(chip, lt, tAz - 0.05, tSer - 0.1, { type: 'left' });
      ctx.pop(iron, lt, tSer + 0.05, tDava - 0.1, { type: 'pop' });
      ctx.pop(stamp, lt, tDava + 0.1, 1e9, { type: 'slam', rot: -6 });
      return { vig: 0.55, tint: [1.05, 0.99, 0.92] };
    },
  };
}

// ---------------- 12. ending: night, the hat on the cobbles ----------------
function ending(ctx) {
  const st = street(ctx, { tod: 'night', towerZ: -18, seed: 3, gulls: false });
  const os = ctx.toon('sulun', { height: 1.75 }); st.s.add(os.group);
  const hat = new THREE.Group(); st.s.add(hat);
  const felt = M(0x8a8f99, { r: 0.9 });
  cyl(0.24, 0.28, 0.02, felt, 0, 0.01, 0, hat, 28);
  cyl(0.12, 0.14, 0.13, felt, 0, 0.08, 0, hat, 20);
  cyl(0.142, 0.142, 0.035, M(0x1c1c1c), 0, 0.045, 0, hat, 20);
  hat.position.set(0.35, 0, 1.6); hat.rotation.set(0.05, 0.4, 0.08); hat.visible = false;
  hat.children.forEach(c => { c.userData.solid = false; });
  const mo = motes(st.s, 120, [0, 2.5, -3], [8, 5, 12], 5);
  st.tower.traverse(o => { if (o.isMesh && o.name !== 'galata-roof') o.material = o.material.clone(); });
  const towerGlow = glow(st.s, 0xffd28a, 5, [0, 7.3, -18]);
  const pool = spotL(st.s, 0xffd9a0, 0, [1.0, 4.2, 2.6], [0.35, 0, 1.6], 0.3, 0.85, true);   // lone street-lamp pool on the hat
  const cam = mkCam(48);
  const tOl = ctx.at('end', 'öldü'), tVe = ctx.at('end', 've'), tKim = ctx.at('end', 'kimsesizler'), tGom = ctx.at('end', 'gömüldü');
  const yrs = ctx.el('1923 – 1984', { cls: 'chip dark', x: 540, y: 380, style: { fontSize: '64px' } });
  ctx.cue('sad', tOl - 0.4, 0.7); ctx.cue('rain', 0.0, 0.25, ctx.D); ctx.cue('shimmer', tGom, 0.35);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0.6, 1.5, 5.4], l: [0, 1.4, -2], fov: 48 }, { t: tVe, p: [0.5, 1.35, 4.6], l: [0, 1.2, -2], fov: 48 },
                            { t: tVe + 1e-3, p: [0.6, 0.9, 3.4], l: [0.35, 0.25, 1.6], fov: 44, cut: true }, { t: ctx.D, p: [0.55, 0.85, 3.0], l: [0.35, 0.2, 1.6], fov: 44 }]);
      mo.userData.update(lt);
      const walkK = lt * 0.5;
      os.group.position.set(0.1, 0, 0.6 - walkK * 1.1);
      os.walk(lt * 0.9, 0.8); os.set({ face: 1, back: true });
      // he walks away and fades: material opacity
      const fade = 1 - ctx.clamp((lt - tOl + 0.2) / 0.7);
      os.mat.opacity = fade; os.mat.alphaTest = fade < 0.99 ? 0.0 : 0.05; os.group.visible = fade > 0.01 && lt < tVe;
      os.shadow.material.opacity = fade;
      hat.visible = lt >= tVe;
      pool.intensity = lt >= tVe ? 26 * ctx.clamp((lt - tVe) / 0.5) : 0;
      towerGlow.material.opacity = 0.35 + 0.1 * Math.sin(T * 2);
      ctx.pop(yrs, lt, tOl - 0.3, tVe - 0.1, { type: 'fade', dur: 0.4 });
      return { vig: 0.7, tint: [0.86, 0.92, 1.12], exposure: 1.05 };
    },
  };
}

// ---------------- 13. CTA: who's guilty? ----------------
function cta(ctx) {
  const st = street(ctx, { tod: 'golden', towerZ: -9, seed: 7 });
  const sign = C.saleSign(st.tower, 'SATILIK', 2.3, 1.0); sign.position.set(0, 5.2, 1.42);
  const os = ctx.toon('sulun', { height: 1.75 }); os.group.position.set(-0.62, 0, 2.2); st.s.add(os.group);
  const ky = ctx.toon('koylu', { height: 1.65 }); ky.group.position.set(0.62, 0, 2.2); st.s.add(ky.group);
  const cam = mkCam(50);
  const tSen = ctx.at('cta', 'sence'), tSat = ctx.at('cta', 'satan'), tAl = ctx.at('cta', 'alan');
  const b1 = ctx.el('SATAN?', { cls: 'btn', x: 300, y: 380, style: { background: '#e63946' } });
  const b2 = ctx.el('ALAN?', { cls: 'btn', x: 780, y: 380, style: { background: '#3a86ff' } });
  const yz = ctx.el('YORUMLARA YAZ!', { cls: 'chip', x: 540, y: 560, style: { fontSize: '52px' } });
  ctx.cue('pop', tSat, 0.8); ctx.cue('pop', tAl, 0.8); ctx.cue('ding', tAl + 0.4, 0.5);
  return {
    scene: st.s, camera: cam,
    update(lt, T) {
      ctx.camPath(cam, lt, [{ t: 0, p: [0, 1.35, 7.6], l: [0, 1.2, 2.2], fov: 50 }, { t: ctx.D, p: [0, 1.35, 7.0], l: [0, 1.2, 2.2], fov: 50, ease: ctx.ease.sine }]);
      st.birds.update(T);
      const a = lt >= tSat && lt < tAl, b = lt >= tAl;
      os.set({ face: 1, armL: -0.9, elbowL: -2.0, armR: a ? 2.5 : 0.3, elbowR: 0.2, handR: 'open', eyes: a ? 'wink' : 'sly', mouth: a ? 'grin' : 'smirk', look: [0.5, 0] });
      ky.set({ face: -1, item: 'paper', armR: b ? 2.5 : 0.4, elbowR: b ? 0.2 : 1.2, armL: -0.2, eyes: b ? 'wide' : 'dot', mouth: b ? 'o' : 'smile', look: [0.5, 0], sweat: b });
      ctx.pop(b1, lt, tSat - 0.05, 1e9, { type: 'pop', bounce: a ? 0.05 : 0 });
      ctx.pop(b2, lt, tAl - 0.05, 1e9, { type: 'pop', bounce: b ? 0.05 : 0 });
      ctx.pop(yz, lt, tAl + 0.45, 1e9, { type: 'up' });
      sign.rotation.z = Math.sin(lt * 2.2) * 0.04;
      return { vig: 0.4, tint: [1.04, 1.0, 0.95] };
    },
  };
}

export const SHOTS = { tower, montage, wink, intro, arrival, pitch, deal, tram: tramShot, laststop, court, nesin, ending, cta };
