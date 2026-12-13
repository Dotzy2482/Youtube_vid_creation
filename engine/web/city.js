// Old Istanbul set pieces: Galata Tower, 1950s tram, Bosphorus ferry, Beyoğlu buildings,
// street lamps, skyline backdrop, cobblestones, tea table, seagulls, smoke puff, signs.
// Everything is built from primitives with rounded edges and painted canvas textures.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, canvasTex, cyl, sph, rng } from './props.js';

export function rbox(w, h, d, mat, x = 0, y = 0, z = 0, parent, r = 0.06, shadow = true) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), mat);
  m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  if (parent) parent.add(m);
  return m;
}
const named = (o, n) => { o.name = n; return o; };

// ---------------- textures ----------------
export const cobbleTex = (rep = [6, 6], a = '#7d7468', b = '#5f574d') => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = b; c.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) {
    const ox = (y % 2) * 21, cx = x * 43 + ox + (r() - 0.5) * 6, cy = y * 32 + 16 + (r() - 0.5) * 4;
    const sh = 0.85 + r() * 0.3;
    c.fillStyle = `rgb(${125 * sh | 0},${116 * sh | 0},${104 * sh | 0})`;
    c.beginPath(); c.ellipse(cx, cy, 18 + r() * 3, 12 + r() * 2, (r() - 0.5) * 0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(cx - 5, cy - 4, 8, 4, 0, 0, Math.PI * 2); c.fill();
  }
}, { repeat: rep });

function stoneTex(rep = [3, 6], base = [214, 196, 168]) {
  return canvasTex(512, 512, (c, w, h) => {
    const r = rng(11);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const k = 0.86 + r() * 0.2, off = (y % 2) * 32;
      c.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`;
      c.fillRect(x * 64 + off - 64, y * 32, 64, 32);
      c.fillRect(x * 64 + off, y * 32, 64, 32);
    }
    c.strokeStyle = 'rgba(70,55,40,.45)'; c.lineWidth = 3;
    for (let y = 0; y <= 16; y++) { c.beginPath(); c.moveTo(0, y * 32); c.lineTo(w, y * 32); c.stroke(); }
    for (let y = 0; y < 16; y++) for (let x = 0; x <= 8; x++) { const X = x * 64 + (y % 2) * 32; c.beginPath(); c.moveTo(X, y * 32); c.lineTo(X, y * 32 + 32); c.stroke(); }
  }, { repeat: rep });
}

// ---------------- Galata Tower ----------------
// ~10.5 units tall, radius 1.3; origin at the ground centre.
export function galataTower(parent) {
  const g = named(new THREE.Group(), 'galata');
  const stone = M(0xffffff, { map: stoneTex([4, 7]), r: 0.85 });
  const stoneDark = M(0xb9a98e, { r: 0.85 });
  // body with painted window slits
  const bodyTex = canvasTex(1024, 1024, (c, w, h) => {
    c.drawImage(stone.map.image, 0, 0, w, h);
    const slit = (x, y, ww, hh) => { c.fillStyle = '#2b2320'; c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); c.lineTo(x + ww, y + hh); c.closePath(); c.fill();
                                  c.strokeStyle = '#efe6d2'; c.lineWidth = 6; c.stroke(); };
    for (let i = 0; i < 8; i++) for (const lv of [170, 420, 670]) slit(i * 128 + 50 + (lv === 420 ? 40 : 0), lv, 26, 70);
  });
  bodyTex.wrapS = THREE.RepeatWrapping;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 6.2, 48, 1, true), M(0xffffff, { map: bodyTex, r: 0.85 }));
  body.position.y = 3.6; body.castShadow = body.receiveShadow = true; g.add(named(body, 'galata-body'));
  cyl(1.5, 1.55, 0.5, stoneDark, 0, 0.25, 0, g, 48);
  cyl(1.36, 1.42, 0.25, stoneDark, 0, 0.62, 0, g, 48);
  // door
  const door = new THREE.Mesh(new THREE.CylinderGeometry(1.325, 1.325, 1.1, 16, 1, true, -0.22, 0.44), M(0x3a2618, { r: 0.6, side: THREE.DoubleSide }));
  door.position.y = 1.15; door.userData.solid = false; g.add(door);
  // upper arcade level (big arched windows)
  const arcTex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#e8dcc3'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      const x = i * (w / 12) + 14, ww = w / 12 - 28;
      c.fillStyle = '#20232e'; c.beginPath(); c.moveTo(x, h - 20); c.lineTo(x, 70); c.arc(x + ww / 2, 70, ww / 2, Math.PI, 0); c.lineTo(x + ww, h - 20); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,214,140,.35)'; c.fillRect(x + 8, 90, ww - 16, h - 120);
      c.strokeStyle = '#fff8e8'; c.lineWidth = 8; c.stroke();
    }
  });
  arcTex.wrapS = THREE.RepeatWrapping;
  const arc = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.22, 1.15, 48, 1, true), M(0xffffff, { map: arcTex, r: 0.7 }));
  arc.position.y = 7.3; arc.castShadow = true; g.add(arc);
  // balcony ring with railing
  cyl(1.62, 1.5, 0.16, stoneDark, 0, 6.72, 0, g, 48);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.025, 6, 64), M(0x222222, { m: 0.6, r: 0.4 })); rail.rotation.x = Math.PI / 2; rail.position.y = 7.2; g.add(rail);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; cyl(0.012, 0.012, 0.42, M(0x222222, { m: 0.6 }), Math.cos(a) * 1.58, 7.0, Math.sin(a) * 1.58, g, 4, false); }
  cyl(1.34, 1.26, 0.18, stoneDark, 0, 7.96, 0, g, 48);
  // conical lead roof, slightly flared at the eave
  const prof = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; prof.push(new THREE.Vector2(1.42 * (1 - t) + 0.12 * Math.pow(1 - t, 6) * (t < 0.08 ? 1 : 0), 8.05 + t * 2.6 - (1 - t) * (1 - t) * 0.08)); }
  prof.push(new THREE.Vector2(0.001, 10.66));
  const roofTex = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#56606e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(20,25,35,.45)'; c.lineWidth = 3; for (let x = 0; x < w; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } });
  roofTex.wrapS = THREE.RepeatWrapping; roofTex.repeat.set(6, 1);
  const roof = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), M(0xffffff, { map: roofTex, r: 0.45, m: 0.35 }));
  roof.castShadow = true; g.add(named(roof, 'galata-roof'));
  sph(0.1, M(0xd8b24a, { m: 0.8, r: 0.3 }), 0, 10.7, 0, g, 12);
  cyl(0.018, 0.018, 0.5, M(0xd8b24a, { m: 0.8 }), 0, 10.95, 0, g, 6);
  if (parent) parent.add(g);
  return g;
}

// a hanging "SATILIK" board (for the tower or anything else)
export function saleSign(parent, text = 'SATILIK', w = 2.2, h = 1.0, color = '#c1121f') {
  const g = named(new THREE.Group(), 'sale-sign');
  const tex = canvasTex(512, 240, (c, W, H) => {
    c.fillStyle = '#fff4d8'; c.fillRect(0, 0, W, H);
    c.strokeStyle = color; c.lineWidth = 18; c.strokeRect(14, 14, W - 28, H - 28);
    c.fillStyle = color; c.font = '900 122px Mont'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H / 2 + 8);
  });
  const board = rbox(w, h, 0.08, [M(0xd9c6a0), M(0xd9c6a0), M(0xd9c6a0), M(0xd9c6a0), M(0xffffff, { map: tex, r: 0.6 }), M(0xd9c6a0)], 0, 0, 0, g, 0.03);
  for (const sx of [-1, 1]) { const rope = cyl(0.012, 0.012, 0.9, M(0x5a4632), sx * w * 0.36, h / 2 + 0.38, 0, g, 5, false); rope.rotation.z = sx * 0.35; }
  if (parent) parent.add(g);
  return g;
}

// ---------------- 1950s Istanbul tram ----------------
// length ~4.4 along x, origin at rail level centre. Returns group with .userData.pole
// cutaway: the near (+z) side above the waist rail is open, so someone seated inside can be seen
export function tram(parent, { body = 0xb3261e, cream = 0xf0e2bf, number = '12', dest = 'TÜNEL – TAKSİM', cutaway = false } = {}) {
  const g = named(new THREE.Group(), 'tram');
  const red = M(body, { r: 0.45, m: 0.1 }), cr = M(cream, { r: 0.55 }), dark = M(0x1d1d22, { r: 0.6, m: 0.3 }), metal = M(0x9aa1a8, { m: 0.8, r: 0.35 });
  const glass = M(0x2b3d52, { r: 0.08, m: 0.2, e: 0x16202c });
  const lower = rbox(4.4, 0.95, 1.5, red, 0, 0.9, 0, g, 0.14);         // lower body
  if (cutaway) {
    lower.userData.solid = false;                                      // a seated passenger is meant to be inside
    rbox(4.3, 1.05, 0.1, cr, 0, 1.88, -0.67, g, 0.04);                 // far wall only
    for (let i = 0; i <= 6; i++) rbox(0.07, 1.05, 0.08, cr, -2.12 + i * 0.707, 1.88, 0.68, g, 0.02);   // window pillars
    for (const end of [-1, 1]) rbox(0.1, 1.05, 1.44, cr, end * 2.1, 1.88, 0, g, 0.04);
  } else rbox(4.3, 1.05, 1.44, cr, 0, 1.88, 0, g, 0.12);              // window band
  rbox(4.5, 0.18, 1.58, red, 0, 2.47, 0, g, 0.08);                     // roof edge
  rbox(4.2, 0.2, 1.3, M(0x6b6f76, { r: 0.6 }), 0, 2.64, 0, g, 0.08);   // roof
  // windows: separate glass panes slightly proud of the body (no z-fighting)
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    if (cutaway && side > 0) continue;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.62), glass);
    p.position.set(-1.68 + i * 0.67, 1.95, side * 0.725); p.rotation.y = side > 0 ? 0 : Math.PI; g.add(p);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.68), M(0xe9dcbd)); fr.position.copy(p.position); fr.position.z += side * -0.002; fr.rotation.y = p.rotation.y; g.add(fr);
  }
  for (const end of [-1, 1]) {
    const wsh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.66), glass); wsh.position.set(end * 2.156, 1.96, 0); wsh.rotation.y = end * Math.PI / 2; g.add(wsh);
    const destTex = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9a8'; c.font = '800 56px Baloo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(dest, w / 2, h / 2 + 4); });
    const ds = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.19), new THREE.MeshBasicMaterial({ map: destTex })); ds.position.set(end * 2.2, 2.47, 0); ds.rotation.y = end * Math.PI / 2; g.add(ds);
    const numTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill(); c.fillStyle = '#111'; c.font = '900 72px Mont'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(number, 64, 68); });
    const nb = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), new THREE.MeshBasicMaterial({ map: numTex })); nb.position.set(end * 2.206, 1.0, 0.42); nb.rotation.y = end * Math.PI / 2; g.add(nb);
    sph(0.1, M(0xfff3c4, { e: 0xffe9a0, ei: 1.5 }), end * 2.2, 1.12, -0.38, g, 14, false);
    rbox(0.12, 0.14, 1.5, dark, end * 2.25, 0.46, 0, g, 0.04);       // bumper
  }
  // gold pinstripe + company band
  rbox(4.42, 0.05, 1.52, M(0xd8b24a, { m: 0.6, r: 0.35 }), 0, 1.32, 0, g, 0.02, false);
  // bogies and wheels
  for (const bx of [-1.35, 1.35]) {
    rbox(1.2, 0.28, 1.2, dark, bx, 0.36, 0, g, 0.05);
    for (const wx of [-0.38, 0.38]) for (const wz of [-0.58, 0.58]) { const w = cyl(0.24, 0.24, 0.1, metal, bx + wx, 0.24, wz, g, 20); w.rotation.x = Math.PI / 2; }
  }
  // trolley pole up to the wire
  const pole = new THREE.Group(); pole.position.set(-0.6, 2.75, 0);
  const rod = cyl(0.03, 0.03, 2.4, dark, 0, 1.2, 0, pole, 8); rod.castShadow = true;
  sph(0.07, metal, 0, 2.4, 0, pole, 8);
  pole.rotation.z = -1.05; g.add(pole); g.userData.pole = pole;
  rbox(0.4, 0.12, 0.3, dark, -0.6, 2.76, 0, g, 0.04);
  if (parent) parent.add(g);
  return g;
}
export function rails(parent, len = 40, z = 0) {
  const g = named(new THREE.Group(), 'rails');
  for (const s of [-0.58, 0.58]) { const r = rbox(len, 0.05, 0.08, M(0x8e949b, { m: 0.8, r: 0.3 }), 0, 0.025, z + s, g, 0.01, false); r.receiveShadow = true; r.userData.solid = false; }
  if (parent) parent.add(g);
  return g;
}
export function wire(parent, len = 40, y = 5.0, z = 0) {
  const w = cyl(0.008, 0.008, len, M(0x111111), 0, y, z, parent, 4, false); w.rotation.z = Math.PI / 2; w.userData.solid = false; return w;
}

// ---------------- Bosphorus ferry (vapur) ----------------
// ~7 long along x, origin at waterline centre
export function ferry(parent) {
  const g = named(new THREE.Group(), 'ferry');
  const shape = new THREE.Shape();
  shape.moveTo(-3.4, -0.75); shape.lineTo(2.6, -0.75); shape.quadraticCurveTo(3.7, -0.7, 3.8, 0); shape.quadraticCurveTo(3.7, 0.7, 2.6, 0.75);
  shape.lineTo(-3.4, 0.75); shape.quadraticCurveTo(-3.8, 0.7, -3.8, 0); shape.quadraticCurveTo(-3.8, -0.7, -3.4, -0.75);
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2); hullGeo.translate(0, 0.85, 0);
  const hull = new THREE.Mesh(hullGeo, M(0xf4f1ea, { r: 0.5 })); hull.castShadow = true; g.add(named(hull, 'ferry-hull'));
  const low = new THREE.Mesh(hullGeo.clone(), M(0x1b1d22, { r: 0.6 })); low.scale.set(1.004, 0.45, 1.02); low.position.y = -0.47; g.add(low);
  rbox(5.0, 0.9, 1.3, M(0xfaf6ea, { r: 0.55 }), -0.3, 1.32, 0, g, 0.1);
  for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), M(0x2b3d52, { r: 0.1 })); w.position.set(-2.5 + i * 0.62, 1.38, side * 0.656); w.rotation.y = side > 0 ? 0 : Math.PI; g.add(w);
  }
  rbox(5.3, 0.08, 1.5, M(0x8a5a2b, { r: 0.6 }), -0.3, 1.8, 0, g, 0.03);
  rbox(1.6, 0.6, 1.0, M(0xfaf6ea), 1.2, 2.14, 0, g, 0.08);              // bridge
  const fun = cyl(0.3, 0.34, 1.5, M(0xf2c14e, { r: 0.5 }), -0.6, 2.55, 0, g, 24);   // funnel
  cyl(0.305, 0.305, 0.35, M(0x111111), -0.6, 3.15, 0, g, 24);
  cyl(0.31, 0.31, 0.1, M(0xd62828), -0.6, 2.75, 0, g, 24);
  g.userData.funnel = fun;
  if (parent) parent.add(g);
  return g;
}
export function water(parent, w = 80, d = 60, color = 0x2e6f8e) {
  const geo = new THREE.PlaneGeometry(w, d, 60, 40); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.35 }));
  m.receiveShadow = true; m.name = 'water'; m.userData.solid = false;
  const base = geo.attributes.position.array.slice();
  m.userData.update = (t) => {
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; a.setY(i, Math.sin(x * 0.6 + t * 1.3) * 0.05 + Math.cos(z * 0.8 + t) * 0.04); }
    a.needsUpdate = true; geo.computeVertexNormals();
  };
  if (parent) parent.add(m);
  return m;
}

// ---------------- Beyoğlu style buildings ----------------
const PALETTE = ['#d9a66b', '#e3b9a7', '#b9c9a7', '#e8d7a9', '#c99a86', '#a9bfcf', '#e6c48f'];
export function building(parent, x, z, { w = 3, h = 6, d = 2.5, color, seed = 1, floors = 3, shop = null, rotY = 0, cumba = true } = {}) {
  const g = named(new THREE.Group(), 'building'); g.position.set(x, 0, z); g.rotation.y = rotY;
  const r = rng(seed); color = color || PALETTE[Math.floor(r() * PALETTE.length)];
  const front = canvasTex(512, Math.round(512 * h / w), (c, W, H) => {
    c.fillStyle = color; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < 40; i++) c.fillRect(r() * W, r() * H, 30 + r() * 60, 4);
    const fh = (H * 0.82) / (floors + 1);
    // shop at street level
    c.fillStyle = '#3b2c22'; c.fillRect(0, H - fh * 1.05, W, fh * 1.05);
    c.fillStyle = '#ffdca0'; c.fillRect(W * 0.08, H - fh * 0.92, W * 0.5, fh * 0.75);
    c.fillStyle = '#2a1d14'; c.fillRect(W * 0.66, H - fh * 0.9, W * 0.24, fh * 0.9);
    if (shop) { c.fillStyle = '#1d3557'; c.fillRect(W * 0.04, H - fh * 1.32, W * 0.92, fh * 0.26); c.fillStyle = '#ffd23c'; c.font = `800 ${fh * 0.2 | 0}px Baloo`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(shop, W / 2, H - fh * 1.18); }
    for (let f = 0; f < floors; f++) for (let i = 0; i < 3; i++) {
      const wx = W * (0.12 + i * 0.29), wy = H - fh * (2.1 + f) + fh * 0.15, ww = W * 0.18, wh = fh * 0.62;
      c.fillStyle = '#f4eee0'; c.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
      c.fillStyle = r() < 0.3 ? '#ffd98a' : '#2d3a4a'; c.fillRect(wx, wy, ww, wh);
      c.fillStyle = '#f4eee0'; c.fillRect(wx + ww / 2 - 3, wy, 6, wh); c.fillRect(wx, wy + wh * 0.4, ww, 5);
      c.fillStyle = '#5d7b5a'; c.fillRect(wx - 22, wy, 16, wh); c.fillRect(wx + ww + 6, wy, 16, wh);
    }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, H * 0.09, W, 10);
  });
  const side = M(new THREE.Color(color).multiplyScalar(0.82).getHex(), { r: 0.9 });
  const mats = [side, side, M(0x6b4a3a), side, M(0xffffff, { map: front, r: 0.85 }), side];
  rbox(w, h, d, mats, 0, h / 2, 0, g, 0.03);
  rbox(w + 0.2, 0.22, d + 0.2, M(0xefe6d6), 0, h + 0.11, 0, g, 0.05);          // cornice
  // tiled roof
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.75, 0.9, 4, 1), M(0xa4452c, { r: 0.8 }));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = h + 0.65; roof.castShadow = true; g.add(roof);
  if (cumba && floors > 1) {                                                    // bay window
    const fh = (h * 0.82) / (floors + 1);
    rbox(w * 0.42, fh * 1.6, 0.5, M(new THREE.Color(color).multiplyScalar(0.92).getHex(), { r: 0.8 }), w * 0.12, h - fh * 1.6, d / 2 + 0.25, g, 0.05);
    for (let i = 0; i < 2; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.13, fh * 0.6), M(0x2d3a4a, { r: 0.1 })); p.position.set(w * 0.12 + (i - 0.5) * w * 0.18, h - fh * (1.6 + 0.1 * 0) + (i ? 0 : 0) - fh * 0.0, d / 2 + 0.501); g.add(p); }
  }
  if (parent) parent.add(g);
  return g;
}

// ---------------- street furniture ----------------
export function streetLamp(parent, x, z, { on = false, h = 3.4, light = 0 } = {}) {
  const g = named(new THREE.Group(), 'lamp'); g.position.set(x, 0, z);
  const iron = M(0x1e2124, { m: 0.5, r: 0.45 });
  cyl(0.11, 0.15, 0.3, iron, 0, 0.15, 0, g, 12);
  cyl(0.05, 0.07, h, iron, 0, h / 2, 0, g, 10);
  const head = new THREE.Group(); head.position.y = h; g.add(head);
  cyl(0.02, 0.2, 0.16, iron, 0, 0.42, 0, head, 6);
  const glassM = on ? M(0xfff1c1, { e: 0xffd27a, ei: 2.2, r: 0.3 }) : M(0xdfe6ea, { r: 0.1, t: true, o: 0.6 });
  cyl(0.18, 0.12, 0.34, glassM, 0, 0.18, 0, head, 6, false);
  cyl(0.13, 0.13, 0.05, iron, 0, 0.0, 0, head, 6);
  if (light) { const L = new THREE.PointLight(0xffc878, light, 7, 1.6); L.position.set(0, h + 0.15, 0); g.add(L); g.userData.light = L; }
  if (parent) parent.add(g);
  return g;
}
export function stopSign(parent, x, z, text = 'DURAK', big = false) {
  const g = named(new THREE.Group(), 'stop-sign'); g.position.set(x, 0, z);
  cyl(0.04, 0.04, 2.6, M(0x2b2d33, { m: 0.5 }), 0, 1.3, 0, g, 8);
  const tex = canvasTex(512, 512, (c, W, H) => {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(256, 256, 246, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c1121f'; c.beginPath(); c.arc(256, 256, 236, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(256, 256, 188, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (big) { c.font = '900 92px Mont'; c.fillText('SON', 256, 200); c.fillText('DURAK', 256, 312); }
    else { c.font = '900 96px Mont'; c.fillText(text, 256, 262); }
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 40), [M(0xc1121f), M(0xffffff, { map: tex }), M(0xffffff, { map: tex })]);
  disc.rotation.x = Math.PI / 2; disc.position.y = 2.6; disc.castShadow = true; g.add(disc);
  if (parent) parent.add(g);
  return g;
}

// tulip tea glass on a saucer
export function teaGlass(parent, x, y, z) {
  const g = named(new THREE.Group(), 'tea'); g.position.set(x, y, z);
  const pts = [[0.001, 0], [0.032, 0], [0.036, 0.01], [0.026, 0.05], [0.03, 0.085], [0.04, 0.12], [0.041, 0.125]].map(p => new THREE.Vector2(...p));
  const gl = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.45 }));
  gl.position.y = 0.012; g.add(gl);
  const tea = new THREE.Mesh(new THREE.LatheGeometry(pts.slice(0, 5).map(v => new THREE.Vector2(v.x * 0.9, v.y)), 24), M(0xb8401c, { r: 0.2 }));
  tea.position.y = 0.014; g.add(tea);
  const sau = cyl(0.07, 0.06, 0.012, M(0xf2efe8, { r: 0.4 }), 0, 0.006, 0, g, 24); sau.castShadow = true;
  if (parent) parent.add(g);
  return g;
}
export function cafeTable(parent, x, z, { h = 0.76, r = 0.48 } = {}) {
  const g = named(new THREE.Group(), 'cafe-table'); g.position.set(x, 0, z);
  const wood = M(0x7a4b2a, { r: 0.6 });
  cyl(r, r, 0.05, M(0xf3efe6, { r: 0.5 }), 0, h, 0, g, 32);
  cyl(0.04, 0.05, h - 0.02, M(0x2b2b2b, { m: 0.6 }), 0, h / 2, 0, g, 10);
  cyl(0.24, 0.26, 0.03, M(0x2b2b2b, { m: 0.6 }), 0, 0.015, 0, g, 20);
  teaGlass(g, -0.15, h + 0.025, 0.08); teaGlass(g, 0.17, h + 0.025, -0.05);
  g.userData.wood = wood;
  if (parent) parent.add(g);
  return g;
}

// ---------------- skyline & sky ----------------
export function skyDome(parent, top = '#6fa8dc', mid = '#f6c08a', bottom = '#f3d9b1') {
  const tex = canvasTex(16, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bottom); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.name = 'sky'; m.userData.solid = false; m.renderOrder = -10;
  if (parent) parent.add(m);
  return m;
}
// historic peninsula silhouette (domes + minarets) on a far plane
export function skyline(parent, z = -60, w = 120, h = 22, color = '#5b4a6b', seed = 3) {
  const r = rng(seed);
  const tex = canvasTex(2048, 384, (c, W, H) => {
    c.fillStyle = color;
    const base = H * 0.72;
    c.fillRect(0, base, W, H - base);
    for (let x = 0; x < W; x += 30 + r() * 40) { const bh = 20 + r() * 50; c.fillRect(x, base - bh, 26 + r() * 40, bh + 2); }
    const mosque = (cx, s) => {
      c.beginPath(); c.arc(cx, base - 60 * s, 70 * s, Math.PI, 0); c.fill();
      c.fillRect(cx - 110 * s, base - 60 * s, 220 * s, 60 * s);
      for (const dx of [-90, 90]) { c.beginPath(); c.arc(cx + dx * s, base - 40 * s, 32 * s, Math.PI, 0); c.fill(); }
      c.fillRect(cx - 3 * s, base - 150 * s, 6 * s, 25 * s);
      for (const mx of [-150, 150, -185, 185].slice(0, s > 1 ? 4 : 2)) {
        c.fillRect(cx + mx * s - 7 * s, base - 230 * s, 14 * s, 230 * s);
        c.beginPath(); c.moveTo(cx + mx * s - 8 * s, base - 230 * s); c.lineTo(cx + mx * s, base - 290 * s); c.lineTo(cx + mx * s + 8 * s, base - 230 * s); c.fill();
        c.fillRect(cx + mx * s - 11 * s, base - 170 * s, 22 * s, 6 * s);
      }
    };
    mosque(420, 1.15); mosque(1150, 0.95); mosque(1720, 0.8);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }));
  m.position.set(0, h * 0.36, z); m.name = 'skyline'; m.userData.solid = false; m.renderOrder = -5;
  if (parent) parent.add(m);
  return m;
}

// ---------------- life: seagulls, smoke puff ----------------
let _gullTex = null;
export function seagulls(parent, n = 6, center = [0, 7, -6], spread = [12, 3, 6], seed = 2) {
  if (!_gullTex) _gullTex = [0, 1].map(k => canvasTex(128, 64, (c, w, h) => {
    c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath();
    if (k === 0) { c.moveTo(8, 40); c.quadraticCurveTo(34, 8, 64, 34); c.quadraticCurveTo(94, 8, 120, 40); }
    else { c.moveTo(8, 20); c.quadraticCurveTo(34, 44, 64, 34); c.quadraticCurveTo(94, 44, 120, 20); }
    c.stroke(); c.strokeStyle = 'rgba(30,30,40,.8)'; c.lineWidth = 3; c.stroke();
  }));
  const r = rng(seed), birds = [];
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _gullTex[0], transparent: true, depthWrite: false }));
    sp.scale.set(0.7, 0.35, 1);
    const b = { sp, ph: r() * 10, sx: (r() - 0.5) * spread[0], sy: (r() - 0.5) * spread[1], sz: (r() - 0.5) * spread[2], sp2: 0.4 + r() * 0.5 };
    birds.push(b); parent.add(sp);
  }
  return { update(t) {
    for (const b of birds) {
      const a = t * b.sp2 * 0.35 + b.ph;
      b.sp.position.set(center[0] + b.sx + Math.sin(a) * 3, center[1] + b.sy + Math.sin(a * 2.3) * 0.3, center[2] + b.sz + Math.cos(a) * 1.5);
      b.sp.material.map = _gullTex[Math.floor(t * 6 + b.ph * 3) % 2];
    }
  } };
}
export function puff(parent, x, y, z, n = 9, color = 0xf4f1ea, seed = 4) {
  // cartoon smoke: toon-shaded balls with an ink outline shell, small enough to read as "poof", not fog
  const g = named(new THREE.Group(), 'puff'); g.position.set(x, y, z);
  const r = rng(seed), balls = [];
  const steps = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
  const mat = new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive: 0x9a9aa4, transparent: true, opacity: 1 });
  const ink = new THREE.MeshBasicMaterial({ color: 0x1b1b22, side: THREE.BackSide, transparent: true, opacity: 1 });
  for (let i = 0; i < n; i++) {
    const rad = 0.08 + r() * 0.08;
    const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 18, 12), mat); m.userData.solid = false;
    const o = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.12, 18, 12), ink); o.userData.solid = false; m.add(o);
    g.add(m);
    balls.push({ m, d: new THREE.Vector3((r() - 0.5) * 1.1, (r() - 0.3) * 1.0, (r() - 0.5) * 0.3) });
  }
  g.visible = false;
  if (parent) parent.add(g);
  return { group: g, set(k) {           // k: 0 -> start, 1 -> gone
    g.visible = k > 0 && k < 1;
    const s = k < 0.2 ? ctxEaseBack(k / 0.2) : 1 - Math.max(0, (k - 0.6) / 0.4) * 0.9;
    for (const b of balls) { b.m.scale.setScalar(Math.max(0.01, s * (1 + k * 0.35))); b.m.position.copy(b.d).multiplyScalar(0.25 + k * 0.3); }
    mat.opacity = ink.opacity = k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
  } };
}
const ctxEaseBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
if (typeof window !== 'undefined') window.__city = true;

// low wicker tea-house stool (hasır tabure)
export function stool(parent, x, z, h = 0.25) {
  const g = named(new THREE.Group(), 'stool'); g.position.set(x, 0, z);
  const wood = M(0x6b4226, { r: 0.6 });
  const seat = canvasTex(128, 128, (c, w) => { c.fillStyle = '#c9a25a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#8a6a32'; c.lineWidth = 4; for (let i = 0; i < w; i += 10) { c.beginPath(); c.moveTo(i, 0); c.lineTo(w - i, w); c.stroke(); } });
  rbox(0.36, 0.05, 0.36, [wood, wood, M(0xffffff, { map: seat }), wood, wood, wood], 0, h - 0.025, 0, g, 0.015);
  for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) rbox(0.035, h - 0.05, 0.035, wood, dx, (h - 0.05) / 2, dz, g, 0.01);
  if (parent) parent.add(g);
  return g;
}
