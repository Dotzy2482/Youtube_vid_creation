// Shared building blocks for shot files: scenes, cameras, lights, light beams, glows, particles.
import * as THREE from 'three';
import * as P from './props.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function mkScene(ctx, bg, fog, envInt = 0.5) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(bg);
  if (fog) s.fog = new THREE.Fog(bg, fog[0], fog[1]);
  s.environment = ctx.env; s.environmentIntensity = envInt;
  return s;
}
export const mkCam = (fov = 58) => new THREE.PerspectiveCamera(fov, 1080 / 1920, 0.05, 500);
export function hemi(s, sky, ground, i) { const h = new THREE.HemisphereLight(sky, ground, i); s.add(h); return h; }
export function dirL(s, color, i, pos, target = [0, 0, 0], shadow = true, size = 8) {
  const d = new THREE.DirectionalLight(color, i); d.position.set(...pos); d.target.position.set(...target); s.add(d); s.add(d.target);
  if (shadow) { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = -size; c.right = size; c.top = size; c.bottom = -size; c.near = 0.5; c.far = 60; d.shadow.bias = -0.0004; d.shadow.normalBias = 0.02; }
  return d;
}
export function spotL(s, color, i, pos, target, angle = 0.4, pen = 0.6, shadow = true) {
  const l = new THREE.SpotLight(color, i, 0, angle, pen, 1.6); l.position.set(...pos); l.target.position.set(...target); s.add(l); s.add(l.target);
  if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.02; }
  return l;
}
export function pointL(s, color, i, pos, dist = 8) { const l = new THREE.PointLight(color, i, dist, 1.6); l.position.set(...pos); s.add(l); return l; }

let _grad = null, _radial = null;
export function gradTex() {
  if (!_grad) _grad = P.canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  return _grad;
}
export function radialTex() {
  if (!_radial) _radial = P.canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  return _radial;
}
export function beam(s, from, to, radius, color = 0xfff0c0, opacity = 0.12) {
  const len = from.distanceTo(to);
  const geo = new THREE.ConeGeometry(radius, len, 32, 1, true); geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, alphaMap: gradTex(), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.copy(from);
  m.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().sub(from).normalize());
  m.renderOrder = 5; s.add(m); return m;
}
export function glow(s, color, size, pos) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.scale.set(size, size, 1); sp.position.set(...pos); sp.renderOrder = 6; s.add(sp); return sp;
}
export function stars(s, n = 500, r = 120, seed = 4) {
  const rr = P.rng(seed), pos = [];
  for (let i = 0; i < n; i++) { const a = rr() * Math.PI * 2, e = 0.08 + rr() * 1.3; pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false })); s.add(p); return p;
}
export function motes(s, n, center, size, seed = 9) {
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
export const textTex = (w, h, draw) => P.canvasTex(w, h, draw);
