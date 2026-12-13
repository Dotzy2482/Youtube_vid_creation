// Low-poly 3D props and sets built from primitives.
import * as THREE from 'three';

export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function M(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.8, metalness: o.m ?? 0, flatShading: o.flat ?? false,
    emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.o ?? 1,
    map: o.map || null, side: o.side ?? THREE.FrontSide, depthWrite: o.dw ?? true,
  });
}
export const GOLD = () => new THREE.MeshStandardMaterial({ color: 0xffc23a, metalness: 1, roughness: 0.22 });
export const FAKE_GOLD = () => new THREE.MeshStandardMaterial({ color: 0x8f8a52, metalness: 0.25, roughness: 0.85 });

function place(mesh, x, y, z, parent, shadow = true) {
  mesh.position.set(x, y, z);
  if (shadow) { mesh.castShadow = true; mesh.receiveShadow = true; }
  if (parent) parent.add(mesh);
  return mesh;
}
export const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent, sh) => place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, parent, sh);
export const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 24, sh) => place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat), x, y, z, parent, sh);
export const sph = (r, mat, x = 0, y = 0, z = 0, parent, seg = 24, sh) => place(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.66 | 0)), mat), x, y, z, parent, sh);

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  return t;
}

// ---------- the star: a stylised winged seahorse brooch ----------
export function seahorse(mat = GOLD(), opts = {}) {
  const g = new THREE.Group();
  const pts = [
    [0.02, 1.02, 0], [-0.10, 0.88, 0], [-0.08, 0.66, 0], [0.02, 0.45, 0], [0.0, 0.24, 0],
    [-0.10, 0.06, 0], [-0.06, -0.12, 0], [0.08, -0.20, 0], [0.18, -0.10, 0], [0.13, 0.0, 0], [0.06, -0.05, 0],
  ].map(p => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const TS = 140, RS = 18;
  const geo = new THREE.TubeGeometry(curve, TS, 1, RS, false);
  const rad = (t) => {
    const k = [[0, 0.13], [0.1, 0.1], [0.2, 0.125], [0.32, 0.165], [0.45, 0.15], [0.58, 0.1], [0.72, 0.062], [0.86, 0.04], [1, 0.016]];
    for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u; }
    return 0.012;
  };
  const pos = geo.attributes.position;
  for (let i = 0; i <= TS; i++) {
    const t = i / TS, c = curve.getPointAt(t), r = rad(t);
    for (let j = 0; j <= RS; j++) {
      const idx = i * (RS + 1) + j;
      const v = new THREE.Vector3().fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, mat); body.castShadow = true; g.add(body);
  // head + snout + eye
  const head = sph(0.13, mat, 0.04, 1.03, 0, g, 24); head.scale.set(1.1, 0.95, 0.9);
  const snout = cyl(0.04, 0.055, 0.32, mat, 0.22, 0.99, 0, g, 16); snout.rotation.z = Math.PI / 2 + 0.12;
  sph(0.055, mat, 0.37, 0.975, 0, g, 12);
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x8a1c1c, metalness: 0.3, roughness: 0.3 });
  sph(0.03, eyeM, 0.08, 1.07, 0.1, g, 12); sph(0.03, eyeM, 0.08, 1.07, -0.1, g, 12);
  // crest
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), mat); c.position.set(-0.04 - i * 0.03, 1.13 - i * 0.07, 0); c.rotation.z = 0.6 + i * 0.12; g.add(c); }
  // wings: scalloped feather fans
  const wing = new THREE.Shape();
  wing.moveTo(0, 0); wing.quadraticCurveTo(-0.15, 0.25, -0.55, 0.55);
  const tips = 6;
  for (let i = 0; i < tips; i++) {
    const a0 = 0.55 + i * 0.13, a1 = a0 + 0.13;
    const p1 = [-0.55 + i * 0.08, 0.55 - i * 0.1], p2 = [-0.55 + (i + 1) * 0.08, 0.55 - (i + 1) * 0.1];
    wing.quadraticCurveTo(p1[0] - 0.12 + a0 * 0, p1[1] - 0.02, p2[0], p2[1]);
  }
  wing.quadraticCurveTo(-0.05, 0.05, 0, 0);
  const wgeo = new THREE.ExtrudeGeometry(wing, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 });
  for (const [z, s, r] of [[0.1, 1, 0], [-0.12, 0.92, 0.08]]) {
    const w = new THREE.Mesh(wgeo, mat); w.position.set(-0.06, 0.72, z); w.scale.setScalar(s * 1.2); w.rotation.set(0, z > 0 ? 0.25 : -0.25, r); w.castShadow = true; g.add(w);
    // feather lines
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42 - k * 0.06, 6), mat); f.position.set(-0.06 - 0.12 - k * 0.07, 0.72 + 0.2 - k * 0.04, z + (z > 0 ? 0.03 : -0.03)); f.rotation.z = 0.9 + k * 0.12; g.add(f); }
  }
  // dangling pendants (as on the real brooch)
  if (opts.pendants !== false) {
    for (let i = 0; i < 3; i++) {
      const x = -0.06 + i * 0.08, y = 0.3 - i * 0.02;
      const chain = cyl(0.008, 0.008, 0.22, mat, x, y - 0.12, 0.1, g, 6, false);
      const drop = sph(0.04, mat, x, y - 0.26, 0.1, g, 12); drop.scale.set(1, 1.35, 1);
    }
  }
  // granulation dots
  const dotGeo = new THREE.SphereGeometry(0.014, 6, 4);
  const dots = new THREE.InstancedMesh(dotGeo, mat, 90);
  const r = rng(7), m4 = new THREE.Matrix4();
  for (let i = 0; i < 90; i++) {
    const t = 0.05 + r() * 0.6, c = curve.getPointAt(t), rr = rad(t);
    const a = r() * Math.PI * 2;
    m4.setPosition(c.x + Math.cos(a) * rr * 0.98, c.y, Math.sin(a) * rr * 0.98);
    dots.setMatrixAt(i, m4);
  }
  g.add(dots);
  // centre it around its middle
  g.children.forEach(ch => { ch.position.y -= 0.45; });
  return g;
}

// ---------- museum pieces ----------
export function pedestal(parent, x = 0, z = 0, h = 1.1) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  box(0.9, h, 0.9, M(0xf1ece2, { r: 0.6 }), 0, h / 2, 0, g);
  box(1.0, 0.08, 1.0, M(0x2a2a2a, { r: 0.4 }), 0, h + 0.04, 0, g);
  if (parent) parent.add(g);
  return g;
}
export function glassCase(parent, x = 0, y = 1.18, z = 0, w = 0.9, h = 0.95) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }));
  glass.position.y = h / 2; g.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
  edges.position.y = h / 2; g.add(edges);
  if (parent) parent.add(g);
  return g;
}
export function goldBowl(mat = GOLD()) {
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.05 + Math.sin(t * Math.PI * 0.5) * 0.25, t * 0.14)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), mat); m.material.side = THREE.DoubleSide; m.castShadow = true; return m;
}
export function goldJug(mat = GOLD()) {
  const prof = [[0, 0], [0.12, 0], [0.16, 0.08], [0.17, 0.2], [0.1, 0.32], [0.06, 0.4], [0.09, 0.46]].map(p => new THREE.Vector2(...p));
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), mat); m.castShadow = true; return m;
}
export function coinPile(parent, x, z, radius, height, n, seed = 1, mat = GOLD()) {
  const geo = new THREE.CylinderGeometry(0.06, 0.06, 0.012, 14);
  const inst = new THREE.InstancedMesh(geo, mat, n);
  const r = rng(seed), q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
    const y = Math.max(0, height * (1 - d / radius)) * (0.85 + r() * 0.15);
    e.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x + Math.cos(a) * d, y + 0.01, z + Math.sin(a) * d), q, s);
    inst.setMatrixAt(i, m4);
  }
  inst.castShadow = true; inst.receiveShadow = true;
  // a cone underneath so the pile looks solid
  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.92, height * 0.92, 24), mat);
  cone.position.set(x, height * 0.46, z);
  if (parent) { parent.add(inst); parent.add(cone); }
  return inst;
}
export function column(parent, x, z, h = 3, r = 0.22, mat = M(0xece4d4, { r: 0.7 })) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  box(r * 2.6, 0.16, r * 2.6, mat, 0, 0.08, 0, g);
  const shaft = cyl(r * 0.9, r, h - 0.4, mat, 0, h / 2, 0, g, 20);
  // fluting look: thin dark strips
  box(r * 2.8, 0.22, r * 2.8, mat, 0, h - 0.11, 0, g);
  if (parent) parent.add(g);
  return g;
}

// ---------- outdoors ----------
export function tree(parent, x, z, s = 1, color = 0x2f5d3a) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
  cyl(0.08, 0.12, 0.8, M(0x5b3a24), 0, 0.4, 0, g, 8);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 8), M(color, { flat: true })); c1.position.y = 1.2; c1.castShadow = true; g.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.0, 8), M(color, { flat: true })); c2.position.y = 1.75; c2.castShadow = true; g.add(c2);
  if (parent) parent.add(g);
  return g;
}
export function mound(parent, r = 4, h = 1.8, color = 0x4f7a3a, seed = 3) {
  const geo = new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.attributes.position, rr = rng(seed);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setY(i, y * h / r);
    const n = 1 + (rr() - 0.5) * 0.05;
    pos.setX(i, pos.getX(i) * n); pos.setZ(i, pos.getZ(i) * n);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M(color, { flat: true, r: 1 }));
  m.receiveShadow = true; m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function house(parent, x, z, w = 1.6, h = 1.2, d = 1.4, wall = 0xe8dcc5, roof = 0xa4452c, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  box(w, h, d, M(wall, { flat: true }), 0, h / 2, 0, g);
  const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 0.8, 4), M(roof, { flat: true }));
  rf.position.y = h + 0.4; rf.rotation.y = Math.PI / 4; rf.castShadow = true; g.add(rf);
  box(0.3, 0.55, 0.05, M(0x5a3b22), 0, 0.28, d / 2 + 0.01, g);
  box(0.3, 0.3, 0.05, M(0xffd77a, { e: 0xffb84a, ei: 0.8 }), -w * 0.28, h * 0.6, d / 2 + 0.01, g, false);
  if (parent) parent.add(g);
  return g;
}
export function cloud(parent, x, y, z, s = 1, color = 0x3d3f52) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  const m = M(color, { flat: true, r: 1 });
  for (const [px, py, pz, r] of [[0, 0, 0, 0.9], [0.9, -0.15, 0.1, 0.7], [-0.9, -0.2, 0, 0.7], [0.45, 0.45, -0.1, 0.65], [-0.4, 0.4, 0.1, 0.6], [1.6, -0.3, 0, 0.45], [-1.6, -0.35, 0, 0.45]]) sph(r, m, px, py, pz, g, 12, false);
  if (parent) parent.add(g);
  return g;
}
export function bolt(seed = 1) {
  const r = rng(seed), pts = [];
  let x = 0, y = 0;
  for (let i = 0; i < 9; i++) { pts.push(new THREE.Vector3(x, y, 0)); x += (r() - 0.5) * 0.7; y -= 0.45; }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01), 40, 0.05, 6);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff7b0, toneMapped: false }));
}
export function ship(parent) {
  const g = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.6, 0.5); hullShape.lineTo(1.9, 0.5); hullShape.lineTo(1.4, -0.3); hullShape.lineTo(-1.4, -0.3); hullShape.closePath();
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 1.1, bevelEnabled: false }), M(0x9b2226, { flat: true }));
  hull.position.z = -0.55; hull.castShadow = true; g.add(hull);
  box(3.5, 0.06, 1.1, M(0x6d4c41), 0.15, 0.52, 0, g);
  box(0.8, 0.7, 0.8, M(0xf1faee), -1.0, 0.9, 0, g);
  box(0.9, 0.08, 0.9, M(0x264653), -1.0, 1.28, 0, g);
  cyl(0.1, 0.12, 0.6, M(0x222222), -1.0, 1.6, 0, g, 10);
  const crateTex = canvasTex(128, 128, (c) => { c.fillStyle = '#b07a43'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#6b4423'; c.lineWidth = 10; c.strokeRect(5, 5, 118, 118); c.beginPath(); c.moveTo(5, 5); c.lineTo(123, 123); c.stroke(); c.font = '800 70px Baloo'; c.fillStyle = '#3b2412'; c.textAlign = 'center'; c.fillText('?', 64, 90); });
  const cm = M(0xffffff, { map: crateTex });
  for (const [x, y, z] of [[0.2, 0.8, 0.2], [0.9, 0.8, -0.2], [0.55, 1.3, 0], [1.4, 0.8, 0.15]]) box(0.55, 0.55, 0.55, cm, x, y, z, g);
  if (parent) parent.add(g);
  return g;
}
export function facade(parent, z = 0) {
  const g = new THREE.Group(); g.position.z = z;
  const stone = M(0xe9e2d0, { r: 0.75 });
  for (let i = 0; i < 4; i++) box(9 - i * 0.3, 0.22, 2.2 - i * 0.3, stone, 0, 0.11 + i * 0.22, 1.4 - i * 0.15, g);
  box(8.4, 4.2, 0.6, M(0xd8cfba), 0, 3.0, -0.3, g);
  for (let i = 0; i < 8; i++) column(g, -3.5 + i * 1.0, 0.9, 4.0, 0.2, stone).position.y = 0.88;
  box(8.4, 0.6, 1.6, stone, 0, 5.15, 0.4, g);
  const ped = new THREE.Shape(); ped.moveTo(-4.3, 0); ped.lineTo(4.3, 0); ped.lineTo(0, 1.2); ped.closePath();
  const pm = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 1.5, bevelEnabled: false }), stone);
  pm.position.set(0, 5.45, -0.35); pm.castShadow = true; g.add(pm);
  // banners
  for (const x of [-2.5, 2.5]) box(0.7, 2.0, 0.05, M(0xc1121f), x, 3.2, 1.0, g);
  if (parent) parent.add(g);
  return g;
}

// ---------- interiors ----------
export function room(parent, { w = 10, d = 10, h = 5, floor = 0x6b4f3a, wall = 0x2b2f3a, floorMap = null, wallMap = null, ceiling = true } = {}) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(floor, { map: floorMap, r: 0.55 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
  const wm = M(wall, { map: wallMap, r: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); back.position.set(0, h / 2, -d / 2); back.receiveShadow = true; g.add(back);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm); l.rotation.y = Math.PI / 2; l.position.set(-w / 2, h / 2, 0); l.receiveShadow = true; g.add(l);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(d, h), wm); r.rotation.y = -Math.PI / 2; r.position.set(w / 2, h / 2, 0); r.receiveShadow = true; g.add(r);
  if (ceiling) { const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(0x1a1a1f)); c.rotation.x = Math.PI / 2; c.position.y = h; g.add(c); }
  if (parent) parent.add(g);
  return g;
}
export const woodTex = (base = '#7a5236', line = '#5e3c25', rep = [4, 4]) => canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  const r = rng(11);
  for (let i = 0; i < 8; i++) { c.fillStyle = line; c.fillRect(0, i * 32, w, 3); for (let k = 0; k < 6; k++) { c.globalAlpha = 0.25; c.fillRect(r() * w, i * 32 + 6 + r() * 20, 40 + r() * 60, 2); c.globalAlpha = 1; } c.fillRect(((i * 97) % w), i * 32, 3, 32); }
}, { repeat: rep });
export const tileTex = (a = '#e9e4da', b = '#d4cdbf', rep = [6, 6]) => canvasTex(256, 256, (c, w, h) => {
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? a : b; c.fillRect(x * 128, y * 128, 128, 128); }
  c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 4; c.strokeRect(0, 0, w, h);
}, { repeat: rep });
export const brickTex = (rep = [3, 2]) => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#5c6b73'; c.fillRect(0, 0, w, h);
  const r = rng(5);
  for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) {
    const ox = (y % 2) * 32, l = 60 + r() * 20 | 0;
    c.fillStyle = `rgb(${120 + r() * 30 | 0},${132 + r() * 30 | 0},${140 + r() * 30 | 0})`;
    c.fillRect(x * 64 + ox + 3, y * 32 + 3, 58, 26);
  }
}, { repeat: rep });

export function desk(parent, x, z, w = 2.4, d = 1.1, h = 0.9, color = 0x6b4226) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = M(color, { r: 0.6 });
  box(w, 0.1, d, m, 0, h, 0, g);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.1, h, 0.1, m, sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.1), g);
  if (parent) parent.add(g);
  return g;
}
export function lamp(parent, x, y, z, color = 0xffc56b, intensity = 6) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  cyl(0.15, 0.18, 0.05, M(0x1d3557), 0, 0.025, 0, g, 16);
  const arm = cyl(0.02, 0.02, 0.6, M(0x1d3557), 0, 0.3, 0, g, 8);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.25, 16, 1, true), M(0x2a9d8f, { side: THREE.DoubleSide })); shade.position.set(0.08, 0.62, 0); shade.rotation.z = -0.5; g.add(shade);
  sph(0.06, new THREE.MeshBasicMaterial({ color: 0xfff1c1 }), 0.1, 0.56, 0, g, 10, false);
  const L = new THREE.PointLight(color, intensity, 6, 1.6); L.position.set(0.12, 0.5, 0); L.castShadow = true; L.shadow.mapSize.set(512, 512); g.add(L);
  if (parent) parent.add(g);
  return g;
}
export function gavel3D(parent) {
  const g = new THREE.Group();
  const w = M(0x7a4a24, { r: 0.5 });
  const head = cyl(0.12, 0.12, 0.5, w, 0, 0, 0, g, 16); head.rotation.z = Math.PI / 2;
  cyl(0.035, 0.035, 0.8, w, 0, -0.4, 0, g, 8);
  if (parent) parent.add(g);
  return g;
}
export function bars(parent, w = 3, h = 3, n = 9, color = 0x2b2d33) {
  const g = new THREE.Group();
  const m = M(color, { m: 0.8, r: 0.35 });
  for (let i = 0; i < n; i++) cyl(0.045, 0.045, h, m, -w / 2 + (i + 0.5) * (w / n), h / 2, 0, g, 10);
  box(w + 0.1, 0.12, 0.12, m, 0, h - 0.2, 0, g); box(w + 0.1, 0.12, 0.12, m, 0, 0.3, 0, g);
  if (parent) parent.add(g);
  return g;
}
export function envelope(parent) {
  const g = new THREE.Group();
  const paper = M(0xf3e9d2, { r: 0.9 });
  box(1.2, 0.04, 0.8, paper, 0, 0, 0, g);
  const flapShape = new THREE.Shape(); flapShape.moveTo(-0.6, 0); flapShape.lineTo(0.6, 0); flapShape.lineTo(0, -0.45); flapShape.closePath();
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(flapShape), M(0xe6d6b5, { side: THREE.DoubleSide }));
  const pivot = new THREE.Group(); pivot.position.set(0, 0.025, -0.4); flap.rotation.x = -Math.PI / 2; flap.position.z = 0; pivot.add(flap); g.add(pivot);
  // wax seal
  const seal = cyl(0.1, 0.1, 0.03, M(0xb5179e), 0, 0.04, 0, g, 16);
  g.userData.flap = pivot; g.userData.seal = seal;
  if (parent) parent.add(g);
  return g;
}

export function flagTex() {
  // Turkish flag, official proportions (G = flag height, length 1.5 G)
  return canvasTex(600, 400, (c, w, h) => {
    const G = h, cy = G / 2;
    c.fillStyle = '#E30A17'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(G / 2, cy, G / 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#E30A17'; c.beginPath(); c.arc(G / 2 + G / 16, cy, G / 5, 0, Math.PI * 2); c.fill();
    const sx = G / 2 + G / 16 + G / 3 + G / 8, R = G / 8;
    c.fillStyle = '#fff'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.382 : R, a = Math.PI + i * Math.PI / 5; c.lineTo(sx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath(); c.fill();
  });
}
