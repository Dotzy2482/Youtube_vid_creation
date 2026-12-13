// 2D cartoon characters drawn on a canvas and shown as flat cut-outs inside the 3D sets.
// Big round white head, stick limbs with elbows and knees, cartoon gloves and shoes,
// thick black outlines and simple cel shading (light from the upper left).
//
// Drawing happens in a 512 x 800 design space (feet at y ~ 785) on a canvas 1.25x larger.
import * as THREE from 'three';

const W = 512, H = 800, SC = 1.25;
const HEAD = { x: 256, y: 250, r: 150 };
const LINE = 12;
const SHADE = 'rgba(20,24,40,0.16)';
const SHOULDER_Y = 432, HIP_Y = 596, FOOT_Y = 784;
const UPPER = 92, FORE = 86, THIGH = 98, SHIN = 92;

export const SPECS = {
  // ---- engine regulars ----
  director:  { shirt: '#2b3a67', collar: '#fff', tie: '#d62828', hair: 'slick', glasses: true, pants: '#1d2440' },
  karun:     { shirt: '#7b2cbf', cape: '#5a189a', hat: 'crown', beard: '#6b3e1f', pants: '#3c096c', belt: '#ffd23c' },
  villager1: { shirt: '#8d6e4f', vest: '#4e3b2a', hat: 'kasket', hatColor: '#5b5b5b', mustache: 'big', pants: '#3a3a44' },
  villager2: { shirt: '#3f7d58', vest: '#2d3e50', hat: 'kasket', hatColor: '#6d4c41', mustache: 'big', pants: '#40342b' },
  villager3: { shirt: '#c06c34', hat: 'beanie', hatColor: '#a33', stubble: true, pants: '#2f3542' },
  smuggler:  { shirt: '#222', coat: '#3a3a3a', hat: 'beanie', hatColor: '#111', shades: true, pants: '#151515' },
  journalist:{ shirt: '#e9e0c9', coat: '#b08a57', hat: 'fedora', hatColor: '#5d4630', glasses: true, pants: '#4b3b2a' },
  judge:     { shirt: '#111', robe: true, collar: '#fff', hair: 'gray', glasses: true, pants: '#111' },
  official:  { shirt: '#5f6b7a', collar: '#fff', tie: '#1d3557', hair: 'side', pants: '#3a4250' },
  expert:    { shirt: '#f4f4f4', labcoat: true, goggles: true, hair: 'curly', pants: '#556' },
  visitorA:  { shirt: '#ff7aa2', hair: 'bun', pants: '#3b4a6b' },
  visitorB:  { shirt: '#4cc9f0', hat: 'cap', hatColor: '#f77f00', pants: '#2b2d42' },
  visitorC:  { shirt: '#90be6d', hair: 'side', glasses: true, pants: '#5c4d3c' },
  guard:     { shirt: '#1e2d4f', hat: 'police', hatColor: '#14213d', pants: '#14213d', badge: true },
  shadowman: { silhouette: true },
  // ---- 1950s Istanbul ----
  sulun:     { suit: '#22304f', lapel: '#18223a', shirt: '#f6f3ea', bowtie: '#d62839', pocket: '#fff', hat: 'fedora', hatColor: '#8a8f99',
               hatBand: '#1c1c1c', mustache: 'pencil', pants: '#1b2440', shoes: '#f4efe4', shoes2: '#2a1c14', hair: 'slickshort' },
  koylu:     { shirt: '#d9c7a3', vest: '#6b4a2f', hat: 'kasket', hatColor: '#4a4f57', mustache: 'big', pants: '#3b3a40', shoes: '#3a2618', blushy: true },
  vatman:    { suit: '#2d4a6b', lapel: '#22384f', shirt: '#e9edf2', tie: '#16283c', hat: 'conductor', hatColor: '#1f3550', mustache: 'big',
               pants: '#22384f', badge: true, shoes: '#151515' },
  nesinFan:  { shirt: '#e8e2d0', coat: '#6b6f5a', hair: 'side', glasses: true, pants: '#3e3a33' },
  passerA:   { shirt: '#c44536', hair: 'bun', pants: '#283d3b', shoes: '#1a1a1a' },
  passerB:   { suit: '#5b4b3a', lapel: '#4a3c2e', shirt: '#eee', tie: '#2a4d69', hat: 'fedora', hatColor: '#4a3b2b', hatBand: '#111', pants: '#3e3428' },
  passerC:   { shirt: '#3d6b9e', hat: 'cap', hatColor: '#283d5a', pants: '#2a2a2a', stubble: true },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function strokeFill(ctx, fill, lw = LINE) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.lineWidth = lw; ctx.strokeStyle = '#000'; ctx.stroke(); }
function shadeClip(ctx, pathFn, draw) { ctx.save(); pathFn(); ctx.clip(); draw(); ctx.restore(); }

function torsoPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(206, 388);
  ctx.lineTo(306, 388);
  ctx.quadraticCurveTo(346, 390, 344, 432);
  ctx.lineTo(332, 590);
  ctx.quadraticCurveTo(330, 614, 306, 614);
  ctx.lineTo(206, 614);
  ctx.quadraticCurveTo(182, 614, 180, 590);
  ctx.lineTo(168, 432);
  ctx.quadraticCurveTo(166, 390, 206, 388);
  ctx.closePath();
}

function drawItem(ctx, item, x, y, ang, sil) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const K = sil ? '#000' : null;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  switch (item) {
    case 'shovel':
      ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, 150); ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.lineWidth = 9; ctx.strokeStyle = K || '#9c6b3c'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-42, 150); ctx.lineTo(42, 150); ctx.lineTo(34, 230); ctx.quadraticCurveTo(0, 262, -34, 230); ctx.closePath();
      strokeFill(ctx, K || '#b8c2cc', 9); break;
    case 'magnifier':
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 110); ctx.lineWidth = 26; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.lineWidth = 14; ctx.strokeStyle = K || '#6b3e1f'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -60, 70, 0, Math.PI * 2); strokeFill(ctx, K || 'rgba(190,235,255,.55)', 14);
      if (!K) { ctx.beginPath(); ctx.arc(-22, -82, 18, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(); }
      break;
    case 'gavel':
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -120); ctx.lineWidth = 22; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.lineWidth = 11; ctx.strokeStyle = K || '#8b5a2b'; ctx.stroke();
      rr(ctx, -70, -175, 140, 66, 18); strokeFill(ctx, K || '#a0632e', 10); break;
    case 'keys':
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.lineWidth = 10; ctx.strokeStyle = '#000'; ctx.stroke();
      for (const [dx, a] of [[-10, 0.5], [12, -0.3], [0, 0.1]]) {
        ctx.save(); ctx.translate(dx, 24); ctx.rotate(a);
        rr(ctx, -9, 0, 18, 70, 6); strokeFill(ctx, K || '#ffd23c', 6);
        ctx.restore();
      }
      break;
    case 'coin':
      ctx.beginPath(); ctx.ellipse(0, -10, 46, 46, 0, 0, Math.PI * 2); strokeFill(ctx, K || '#ffd23c', 10);
      if (!K) { ctx.beginPath(); ctx.ellipse(0, -10, 26, 26, 0, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = '#d19a00'; ctx.stroke(); }
      break;
    case 'letter': case 'paper':
      rr(ctx, -70, -120, 140, 176, 8); strokeFill(ctx, K || '#fffdf3', 9);
      if (!K) {
        ctx.fillStyle = '#555'; for (let i = 0; i < 4; i++) ctx.fillRect(-48, -92 + i * 24, 96 - (i % 2) * 24, 7);
        if (item === 'paper') { ctx.font = '800 30px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#b3202a'; ctx.fillText('SENET', 0, 30); }
      }
      break;
    case 'notebook':
      rr(ctx, -55, -80, 110, 140, 10); strokeFill(ctx, K || '#ffe066', 9);
      if (!K) { ctx.fillStyle = '#333'; for (let i = 0; i < 4; i++) ctx.fillRect(-36, -55 + i * 26, 72, 6); }
      break;
    case 'book':
      rr(ctx, -66, -96, 132, 170, 10); strokeFill(ctx, K || '#c8553d', 10);
      if (!K) {
        ctx.fillStyle = '#f3e3c3'; ctx.fillRect(-50, -72, 100, 44); ctx.lineWidth = 5; ctx.strokeRect(-50, -72, 100, 44);
        ctx.font = '800 27px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#2b1d14'; ctx.fillText('ÖYKÜLER', 0, -42);
      }
      break;
    case 'flashlight':
      rr(ctx, -16, -20, 32, 120, 10); strokeFill(ctx, K || '#444', 9);
      ctx.beginPath(); ctx.moveTo(-26, -20); ctx.lineTo(26, -20); ctx.lineTo(20, -60); ctx.lineTo(-20, -60); ctx.closePath(); strokeFill(ctx, K || '#777', 9);
      break;
    case 'lantern':
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 30); ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.stroke();
      rr(ctx, -34, 30, 68, 90, 14); strokeFill(ctx, K || '#ffcf5a', 9);
      if (!K) { ctx.beginPath(); ctx.arc(0, 75, 20, 0, Math.PI * 2); ctx.fillStyle = '#fff6c9'; ctx.fill(); }
      break;
    case 'suitcase':
      ctx.beginPath(); ctx.moveTo(-26, 18); ctx.quadraticCurveTo(-26, -6, 0, -6); ctx.quadraticCurveTo(26, -6, 26, 18); ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.stroke();
      rr(ctx, -95, 16, 190, 130, 16); strokeFill(ctx, K || '#8a5a2b', 10);
      if (!K) {
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-85, 100, 170, 36);
        for (const sx of [-50, 50]) { ctx.fillStyle = '#d9b44a'; ctx.fillRect(sx - 9, 14, 18, 132); ctx.lineWidth = 4; ctx.strokeRect(sx - 9, 14, 18, 132); }
        // banknotes peeking out
        ctx.save(); ctx.translate(30, 20); ctx.rotate(-0.25); rr(ctx, -40, -26, 80, 34, 4); strokeFill(ctx, '#7fbf7f', 5); ctx.restore();
        ctx.save(); ctx.translate(-20, 18); ctx.rotate(0.18); rr(ctx, -40, -24, 80, 32, 4); strokeFill(ctx, '#9ed29e', 5); ctx.restore();
      }
      break;
    case 'money':
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.rotate(-0.5 + i * 0.25); rr(ctx, -22, -120, 44, 110, 5); strokeFill(ctx, K || (i % 2 ? '#8fcf8f' : '#a8dca8'), 6);
        if (!K) { ctx.beginPath(); ctx.arc(0, -66, 12, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.stroke(); }
        ctx.restore();
      }
      break;
    case 'tea':
      ctx.beginPath(); ctx.moveTo(-22, -70); ctx.quadraticCurveTo(-8, -40, -18, -10); ctx.lineTo(18, -10); ctx.quadraticCurveTo(8, -40, 22, -70); ctx.closePath();
      strokeFill(ctx, K || 'rgba(196,72,32,.92)', 7);
      ctx.beginPath(); ctx.ellipse(0, -6, 34, 10, 0, 0, Math.PI * 2); strokeFill(ctx, K || '#e9e2d0', 6);
      break;
    case 'sign':
      ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, -120); ctx.lineWidth = 18; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = K || '#9c6b3c'; ctx.stroke();
      rr(ctx, -110, -230, 220, 110, 14); strokeFill(ctx, K || '#fff3d6', 10);
      if (!K) { ctx.font = '800 50px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#c1121f'; ctx.fillText('SATILIK', 0, -158); }
      break;
  }
  ctx.restore();
}

function drawHand(ctx, x, y, ang, side, kind, fill) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-ang);
  ctx.lineJoin = 'round';
  if (kind === 'fist' || kind === 'point') {
    ctx.beginPath(); ctx.arc(0, 14, 23, 0, Math.PI * 2); strokeFill(ctx, fill, 9);
    if (kind === 'point') { rr(ctx, -8, 24, 16, 46, 8); strokeFill(ctx, fill, 8); }
    ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(10, 4); ctx.lineWidth = 4; ctx.stroke();
  } else {
    // mitten glove with a thumb
    ctx.beginPath(); ctx.ellipse(side * -15, 12, 10, 15, side * 0.7, 0, Math.PI * 2); strokeFill(ctx, fill, 8);
    ctx.beginPath(); ctx.ellipse(0, 22, 22, 28, 0, 0, Math.PI * 2); strokeFill(ctx, fill, 9);
    ctx.beginPath(); ctx.moveTo(-6, 30); ctx.lineTo(-6, 44); ctx.moveTo(6, 30); ctx.lineTo(6, 44); ctx.lineWidth = 3.5; ctx.stroke();
  }
  ctx.restore();
}

export class Toon {
  constructor(specName, opts = {}) {
    this.spec = { ...(SPECS[specName] || {}), ...(opts.spec || {}) };
    this.canvas = document.createElement('canvas');
    this.canvas.width = W * SC; this.canvas.height = H * SC;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const height = opts.height || 1.7;
    const width = height * W / H;
    this.height = height; this.width = width;
    const geo = new THREE.PlaneGeometry(width, height);
    geo.translate(0, height / 2, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false });
    if (opts.tint) this.mat.color.set(opts.tint);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.renderOrder = 2;
    this.shadow = blobShadow(width * 0.75);
    this.group = new THREE.Group();
    this.group.add(this.mesh); this.group.add(this.shadow);
    this.group.userData.toon = this;
    this.name = specName;
    this.pose = { armL: -0.2, armR: 0.2, elbowL: 0, elbowR: 0, legL: 0, legR: 0, kneeL: 0, kneeR: 0, eyes: 'dot', mouth: 'smile', talk: 0,
                  brows: null, look: [0, 0], tilt: 0, lean: 0, bob: 0, face: 1, item: null, itemL: null, itemRot: 0, handL: 'open', handR: 'open',
                  blush: false, sweat: false, squash: 1, sil: false, hatLift: 0, back: false };
    this._last = '';
  }
  set(p) { Object.assign(this.pose, p); return this; }
  // standard walk cycle; phase in cycles
  walk(phase, amt = 1) {
    const s = Math.sin(phase * Math.PI * 2), c = Math.cos(phase * Math.PI * 2);
    return this.set({ legL: s * 0.45 * amt, legR: -s * 0.45 * amt, kneeL: Math.max(0, -c) * 0.5 * amt, kneeR: Math.max(0, c) * 0.5 * amt,
                      armL: -0.15 - s * 0.35 * amt, armR: 0.15 - s * 0.35 * amt, elbowL: 0.3 * amt, elbowR: 0.3 * amt, bob: Math.abs(c) * 0.05 * amt });
  }
  // turn the flat card toward the camera (yaw only) so it reads like a cut-out standing in the set
  face(camera) {
    const g = this.group, wp = new THREE.Vector3();
    g.getWorldPosition(wp);
    this.mesh.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z) - g.rotation.y;
  }
  draw() {
    const key = JSON.stringify(this.pose);
    if (key === this._last) return;
    this._last = key;
    const ctx = this.ctx, p = this.pose, s = this.spec;
    const sil = p.sil || s.silhouette;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(SC, 0, 0, SC, 0, 0);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (p.face < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.translate(W / 2, FOOT_Y); ctx.rotate(p.lean); ctx.scale(1 / Math.sqrt(p.squash), p.squash); ctx.translate(-W / 2, -FOOT_Y);
    ctx.translate(0, -p.bob * 40);
    const F = sil ? '#000' : null;
    const glove = F || '#fff';

    // ---- legs with knees and shoes ----
    for (const [side, a, k] of [[-1, p.legL, p.kneeL], [1, p.legR, p.kneeR]]) {
      const hx = 256 + side * 36;
      const kx = hx + Math.sin(a) * THIGH, ky = HIP_Y + Math.cos(a) * THIGH;
      const sa = a - k;
      let fx = kx + Math.sin(sa) * SHIN, fy = ky + Math.cos(sa) * SHIN;
      if (fy > FOOT_Y - 8) fy = FOOT_Y - 8;
      ctx.beginPath(); ctx.moveTo(hx, HIP_Y); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.lineWidth = 17; ctx.strokeStyle = '#000'; ctx.stroke();
      if (s.pants && !sil) { ctx.lineWidth = 7; ctx.strokeStyle = s.pants; ctx.beginPath(); ctx.moveTo(hx, HIP_Y); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke(); }
      // shoe points forward (to +x, the card is mirrored for face < 0)
      ctx.save(); ctx.translate(fx, fy + 4);
      ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(-28, -14, -4, -16); ctx.lineTo(18, -14); ctx.quadraticCurveTo(48, -10, 50, 8); ctx.quadraticCurveTo(50, 18, 36, 18); ctx.lineTo(-18, 18); ctx.quadraticCurveTo(-26, 18, -26, 8); ctx.closePath();
      strokeFill(ctx, F || s.shoes || '#262626', 8);
      if (!F && s.shoes2) { ctx.save(); ctx.clip(); ctx.fillStyle = s.shoes2; ctx.fillRect(22, -20, 40, 40); ctx.fillRect(-30, -20, 14, 40); ctx.restore(); ctx.lineWidth = 8; ctx.stroke(); }
      if (!F) { ctx.beginPath(); ctx.ellipse(24, -6, 10, 4, -0.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill(); }
      ctx.restore();
    }

    // ---- cape behind ----
    if (s.cape && !sil) {
      ctx.beginPath(); ctx.moveTo(150, 400); ctx.quadraticCurveTo(110, 600, 130, 700); ctx.lineTo(382, 700); ctx.quadraticCurveTo(402, 600, 362, 400); ctx.closePath();
      strokeFill(ctx, s.cape);
    }

    // ---- body ----
    if (s.robe || s.labcoat) {
      ctx.beginPath(); ctx.moveTo(180, 395); ctx.lineTo(332, 395); ctx.lineTo(372, 660); ctx.lineTo(140, 660); ctx.closePath();
      strokeFill(ctx, F || (s.labcoat ? '#fafafa' : '#141414'));
    } else {
      torsoPath(ctx); strokeFill(ctx, F || s.suit || s.shirt || '#ddd', LINE + 1);
    }
    if (!sil) {
      const back = p.back;
      if (s.pants && !s.robe && !s.labcoat) {
        shadeClip(ctx, () => torsoPath(ctx), () => { ctx.fillStyle = s.pants; ctx.fillRect(160, 566, 200, 60); ctx.fillStyle = '#000'; ctx.fillRect(160, 562, 200, 6); });
        if (s.suit) shadeClip(ctx, () => torsoPath(ctx), () => { ctx.fillStyle = '#2b2116'; ctx.fillRect(160, 556, 200, 12); ctx.fillStyle = '#d8b24a'; ctx.fillRect(244, 554, 24, 16); });
      }
      if (back) { ctx.beginPath(); ctx.moveTo(256, 396); ctx.lineTo(256, 560); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.stroke();
                  ctx.beginPath(); ctx.moveTo(214, 392); ctx.quadraticCurveTo(256, 410, 298, 392); ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.stroke(); }
      if (s.suit && !back) {
        // shirt V, lapels, buttons, pocket square
        ctx.beginPath(); ctx.moveTo(222, 390); ctx.lineTo(256, 486); ctx.lineTo(290, 390); ctx.closePath(); strokeFill(ctx, s.shirt || '#fff', 7);
        ctx.beginPath(); ctx.moveTo(214, 390); ctx.lineTo(256, 500); ctx.lineTo(238, 452); ctx.lineTo(196, 430); ctx.closePath(); strokeFill(ctx, s.lapel || '#000', 6);
        ctx.beginPath(); ctx.moveTo(298, 390); ctx.lineTo(256, 500); ctx.lineTo(274, 452); ctx.lineTo(316, 430); ctx.closePath(); strokeFill(ctx, s.lapel || '#000', 6);
        for (const by of [516, 544]) { ctx.beginPath(); ctx.arc(256, by, 7, 0, Math.PI * 2); strokeFill(ctx, '#111', 3); }
        if (s.pocket) { ctx.beginPath(); ctx.moveTo(206, 470); ctx.lineTo(216, 452); ctx.lineTo(224, 464); ctx.lineTo(232, 452); ctx.lineTo(240, 470); ctx.closePath(); strokeFill(ctx, s.pocket, 5);
                        ctx.beginPath(); ctx.moveTo(202, 470); ctx.lineTo(244, 470); ctx.lineWidth = 6; ctx.stroke(); }
      }
      if (!back && s.vest) { ctx.beginPath(); ctx.moveTo(184, 422); ctx.lineTo(234, 422); ctx.lineTo(234, 590); ctx.lineTo(188, 590); ctx.closePath(); strokeFill(ctx, s.vest, 8);
                    ctx.beginPath(); ctx.moveTo(328, 422); ctx.lineTo(278, 422); ctx.lineTo(278, 590); ctx.lineTo(324, 590); ctx.closePath(); strokeFill(ctx, s.vest, 8); }
      if (!back && s.coat) { ctx.beginPath(); ctx.moveTo(172, 410); ctx.lineTo(236, 410); ctx.lineTo(250, 640); ctx.lineTo(166, 640); ctx.closePath(); strokeFill(ctx, s.coat, 9);
                    ctx.beginPath(); ctx.moveTo(340, 410); ctx.lineTo(276, 410); ctx.lineTo(262, 640); ctx.lineTo(346, 640); ctx.closePath(); strokeFill(ctx, s.coat, 9); }
      if (!back && s.collar) { ctx.beginPath(); ctx.moveTo(220, 392); ctx.lineTo(256, 440); ctx.lineTo(292, 392); ctx.closePath(); strokeFill(ctx, s.collar, 7); }
      if (!back && s.tie) { ctx.beginPath(); ctx.moveTo(256, 425); ctx.lineTo(242, 470); ctx.lineTo(256, 540); ctx.lineTo(270, 470); ctx.closePath(); strokeFill(ctx, s.tie, 7); }
      if (!back && s.bowtie) { ctx.beginPath(); ctx.moveTo(256, 404); ctx.lineTo(224, 388); ctx.lineTo(224, 420); ctx.closePath(); strokeFill(ctx, s.bowtie, 6);
                      ctx.beginPath(); ctx.moveTo(256, 404); ctx.lineTo(288, 388); ctx.lineTo(288, 420); ctx.closePath(); strokeFill(ctx, s.bowtie, 6);
                      ctx.beginPath(); ctx.arc(256, 404, 9, 0, Math.PI * 2); strokeFill(ctx, s.bowtie, 5); }
      if (s.robe) { ctx.beginPath(); ctx.moveTo(214, 396); ctx.lineTo(256, 470); ctx.lineTo(298, 396); ctx.closePath(); strokeFill(ctx, '#c1121f', 7); }
      if (s.labcoat) { ctx.beginPath(); ctx.moveTo(256, 410); ctx.lineTo(256, 660); ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.stroke();
                       ctx.beginPath(); ctx.moveTo(220, 396); ctx.lineTo(256, 450); ctx.lineTo(292, 396); ctx.closePath(); strokeFill(ctx, '#7ec8e3', 7); }
      if (s.belt) { ctx.fillStyle = s.belt; ctx.fillRect(180, 540, 152, 22); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeRect(180, 540, 152, 22); }
      if (!back && s.badge) { ctx.beginPath(); ctx.arc(306, 452, 17, 0, Math.PI * 2); strokeFill(ctx, '#ffd23c', 6); }
      // cel shading: darker right side, light rim on the left
      if (!s.robe && !s.labcoat) {
        shadeClip(ctx, () => torsoPath(ctx), () => {
          ctx.fillStyle = SHADE; ctx.beginPath(); ctx.moveTo(300, 380); ctx.quadraticCurveTo(286, 500, 306, 620); ctx.lineTo(360, 620); ctx.lineTo(360, 380); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(170, 400, 14, 200);
        });
        torsoPath(ctx); ctx.lineWidth = LINE + 1; ctx.strokeStyle = '#000'; ctx.stroke();
      }
    }

    // ---- arms with elbows, gloves, held items ----
    const arm = (side, a, e, item, hand) => {
      const sx = 256 + side * 76, sy = SHOULDER_Y;
      const ex = sx + Math.sin(a) * UPPER, ey = sy + Math.cos(a) * UPPER;
      const fa = a + side * e;
      const hx = ex + Math.sin(fa) * FORE, hy = ey + Math.cos(fa) * FORE;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.lineWidth = 17; ctx.strokeStyle = '#000'; ctx.stroke();
      if (!F && (s.suit || s.coat)) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(ex + Math.sin(fa) * FORE * 0.55, ey + Math.cos(fa) * FORE * 0.55); ctx.lineWidth = 7; ctx.strokeStyle = s.suit || s.coat; ctx.stroke(); }
      if (item) {
        let rot = 0;
        if (item === 'shovel') rot = -fa;
        else if (item === 'magnifier' || item === 'gavel' || item === 'flashlight') rot = Math.PI - fa;   // extends the forearm
        else if (item === 'paper' || item === 'book' || item === 'money') rot = 0.25;                       // held up, facing us
        // sign, tea, suitcase, keys, lantern: hang or stand upright
        drawItem(ctx, item, hx, hy, rot + (p.itemRot || 0), sil);
      }
      drawHand(ctx, hx, hy, fa, side, item ? 'fist' : hand, glove);
    };
    arm(-1, p.armL, p.elbowL, p.itemL, p.handL);
    arm(1, p.armR, p.elbowR, p.item, p.handR);

    // ---- head ----
    ctx.save();
    ctx.translate(HEAD.x, HEAD.y + 90); ctx.rotate(p.tilt); ctx.translate(-HEAD.x, -HEAD.y - 90);
    const hx = HEAD.x, hy = HEAD.y, R = HEAD.r;
    if (!sil && s.hair === 'bun') { ctx.beginPath(); ctx.arc(hx, hy - R - 10, 58, 0, Math.PI * 2); strokeFill(ctx, '#5a3825'); }
    const headPath = () => { ctx.beginPath(); ctx.arc(hx, hy, R, 0, Math.PI * 2); };
    headPath();
    if (F) { ctx.fillStyle = F; ctx.fill(); }
    else {
      const g = ctx.createRadialGradient(hx - 50, hy - 60, 10, hx, hy, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#fbfaf5'); g.addColorStop(1, '#ebe8de');
      ctx.fillStyle = g; ctx.fill();
      // crescent cel shadow on the lower right + soft highlight
      shadeClip(ctx, headPath, () => {
        ctx.fillStyle = 'rgba(40,40,70,0.10)'; ctx.beginPath(); ctx.arc(hx, hy, R + 2, 0, Math.PI * 2); ctx.arc(hx - 26, hy - 30, R, 0, Math.PI * 2, true); ctx.fill('evenodd');
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(hx - 74, hy - 84, 26, 15, -0.7, 0, Math.PI * 2); ctx.fill();
      });
    }
    headPath(); ctx.lineWidth = LINE + 3; ctx.strokeStyle = '#000'; ctx.stroke();

    if (!sil) {
      // hair
      if (s.hair === 'slick') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(hx + 40, hy - 70, hx - 60, hy - 90); ctx.closePath(); strokeFill(ctx, '#1a1a1a', 8); }
      if (s.hair === 'slickshort') { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sx * 134, hy - 30, 18, 40, sx * 0.25, 0, Math.PI * 2); strokeFill(ctx, '#1b1b1b', 7); } }
      if (s.hair === 'side') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.1, Math.PI * 1.9); ctx.quadraticCurveTo(hx, hy - 95, hx - 120, hy - 60); ctx.closePath(); strokeFill(ctx, '#6b4226', 8); }
      if (s.hair === 'gray') { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sx * 128, hy - 40, 34, 54, sx * 0.3, 0, Math.PI * 2); strokeFill(ctx, '#d9d9d9', 8); } }
      if (s.hair === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.13); ctx.beginPath(); ctx.arc(hx + Math.cos(a) * (R - 6), hy + Math.sin(a) * (R - 6), 34, 0, Math.PI * 2); strokeFill(ctx, '#8b4513', 7); } }
      if (s.hair === 'bun') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(hx, hy - 60, hx - 140, hy - 50); ctx.closePath(); strokeFill(ctx, '#5a3825', 8); }

      if (p.back) {
        // back of the head: a little hair at the nape, no face
        ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 0.18, Math.PI * 0.82); ctx.quadraticCurveTo(hx, hy + 60, hx + Math.cos(Math.PI * 0.18) * R, hy + Math.sin(Math.PI * 0.18) * R); ctx.closePath();
        strokeFill(ctx, '#1b1b1b', 7);
      }
      if (!p.back) {
      // eyes
      const lx = p.look[0] * 14, ly = p.look[1] * 10;
      const ex = 52, ey = hy - 6;
      const dot = (x, y, rx = 14, ry = 20) => {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
        ctx.beginPath(); ctx.arc(x - rx * 0.35, y - ry * 0.4, rx * 0.36, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      };
      ctx.strokeStyle = '#000';
      if (s.shades) {
        rr(ctx, hx - 112, ey - 34, 96, 58, 20); ctx.fillStyle = '#111'; ctx.fill();
        rr(ctx, hx + 16, ey - 34, 96, 58, 20); ctx.fill();
        ctx.fillRect(hx - 20, ey - 20, 40, 10);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(hx - 95, ey - 22, 22, 10); ctx.fillRect(hx + 33, ey - 22, 22, 10);
      } else {
        for (const sd of [-1, 1]) {
          const x = hx + sd * ex + lx, y = ey + ly;
          let kind = p.eyes;
          if (kind === 'wink') kind = sd > 0 ? 'happy' : 'dot';
          switch (kind) {
            case 'happy': ctx.beginPath(); ctx.arc(x, y + 10, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 11; ctx.stroke(); break;
            case 'closed': ctx.beginPath(); ctx.moveTo(x - 22, y + 4); ctx.lineTo(x + 22, y + 4); ctx.lineWidth = 10; ctx.stroke(); break;
            case 'sly': dot(x, y + 6, 14, 11);
                        ctx.beginPath(); ctx.moveTo(x - 26, y - 6); ctx.lineTo(x + 26, y + 0); ctx.lineWidth = 9; ctx.stroke(); break;
            case 'wide': ctx.beginPath(); ctx.arc(x, y, 31, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
                         dot(x + lx * 0.4, y + ly * 0.4, 12, 13); break;
            case 'heart': ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3); ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-30, -6, -14, -28, 0, -12); ctx.bezierCurveTo(14, -28, 30, -6, 0, 16); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); break;
            case 'dollar': case 'lira': ctx.font = '800 70px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#2a9d3f'; ctx.lineWidth = 6; ctx.strokeText(kind === 'lira' ? '₺' : '$', x, y + 24); ctx.fillText(kind === 'lira' ? '₺' : '$', x, y + 24); break;
            case 'sad': dot(x, y + 6, 12, 16);
                        ctx.beginPath(); ctx.moveTo(x + 24 * sd, y - 22); ctx.lineTo(x - 22 * sd, y - 34); ctx.lineWidth = 8; ctx.stroke(); break;
            case 'spiral': ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.45, r = i * 0.6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.lineWidth = 5; ctx.stroke(); break;
            default: dot(x, y);
          }
        }
      }
      if (s.glasses) { ctx.lineWidth = 7; ctx.strokeStyle = '#000'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sd * ex, ey, 36, 0, Math.PI * 2); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(hx - 16, ey); ctx.lineTo(hx + 16, ey); ctx.stroke(); }
      if (s.goggles) { ctx.lineWidth = 9; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sd * ex, ey, 40, 0, Math.PI * 2); ctx.fillStyle = 'rgba(120,200,255,.25)'; ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(hx - R, ey); ctx.lineTo(hx - ex - 40, ey); ctx.moveTo(hx + R, ey); ctx.lineTo(hx + ex + 40, ey); ctx.stroke(); }
      // brows
      if (p.brows) {
        ctx.lineWidth = 11; ctx.strokeStyle = '#000';
        for (const sd of [-1, 1]) {
          const x = hx + sd * ex, y = ey - 54 - (p.brows === 'up' ? 12 : 0);
          const tilt = p.brows === 'angry' ? 0.38 : p.brows === 'worried' ? -0.38 : 0;
          ctx.beginPath(); ctx.moveTo(x - 24, y + tilt * sd * 24); ctx.quadraticCurveTo(x, y - 6, x + 24, y - tilt * sd * 24); ctx.stroke();
        }
      }
      if (p.blush || s.blushy) { ctx.fillStyle = p.blush ? 'rgba(255,110,130,.5)' : 'rgba(255,140,140,.28)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sd * 94, hy + 42, 26, 14, 0, 0, Math.PI * 2); ctx.fill(); } }
      // beard / stubble
      const my = hy + 64;
      if (s.beard) { ctx.beginPath(); ctx.moveTo(hx - 110, hy + 40); ctx.quadraticCurveTo(hx - 80, hy + 175, hx, hy + 185); ctx.quadraticCurveTo(hx + 80, hy + 175, hx + 110, hy + 40); ctx.quadraticCurveTo(hx, hy + 110, hx - 110, hy + 40); strokeFill(ctx, s.beard, 8); }
      if (s.stubble) { ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 26; i++) { const a = 0.35 + i * 0.09; ctx.fillRect(hx + Math.cos(a) * 100 - 3, hy + Math.sin(a) * 100 - 3, 6, 6); } }
      // mouth
      ctx.lineWidth = 10; ctx.strokeStyle = '#000';
      const mx = hx + lx * 0.6;
      const mouth = p.talk > 0.05 ? 'talk' : p.mouth;
      switch (mouth) {
        case 'smile': ctx.beginPath(); ctx.arc(mx, my - 20, 36, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); break;
        case 'grin': ctx.beginPath(); ctx.moveTo(mx - 48, my - 8); ctx.quadraticCurveTo(mx, my + 62, mx + 48, my - 8); ctx.closePath(); strokeFill(ctx, '#7a1f2b', 9);
                     ctx.beginPath(); ctx.moveTo(mx - 40, my - 4); ctx.lineTo(mx + 40, my - 4); ctx.lineTo(mx + 32, my + 10); ctx.lineTo(mx - 32, my + 10); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); break;
        case 'talk': case 'shout': {
          const o = mouth === 'shout' ? 1 : Math.min(1, p.talk);
          const h = 8 + 34 * o, w = 30 + 10 * o;
          ctx.beginPath(); ctx.ellipse(mx, my + 4, w, h, 0, 0, Math.PI * 2); strokeFill(ctx, '#6b1a26', 9);
          ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my + 4, w - 4, h - 4, 0, 0, Math.PI * 2); ctx.clip();
          ctx.fillStyle = '#ff7b8a'; ctx.beginPath(); ctx.ellipse(mx + 4, my + 4 + h * 0.8, w * 0.7, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(mx - w, my + 4 - h, 2 * w, Math.min(10, h * 0.4));
          ctx.restore(); ctx.beginPath(); ctx.ellipse(mx, my + 4, w, h, 0, 0, Math.PI * 2); ctx.lineWidth = 9; ctx.stroke();
          break;
        }
        case 'o': ctx.beginPath(); ctx.ellipse(mx, my + 8, 18, 24, 0, 0, Math.PI * 2); strokeFill(ctx, '#6b1a26', 9); break;
        case 'flat': ctx.beginPath(); ctx.moveTo(mx - 28, my + 4); ctx.lineTo(mx + 28, my + 4); ctx.stroke(); break;
        case 'frown': ctx.beginPath(); ctx.arc(mx, my + 36, 30, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
        case 'smirk': ctx.beginPath(); ctx.moveTo(mx - 32, my + 6); ctx.quadraticCurveTo(mx + 10, my + 16, mx + 40, my - 12); ctx.stroke(); break;
        case 'wobbly': ctx.beginPath(); ctx.moveTo(mx - 36, my + 8); for (let i = 1; i <= 6; i++) ctx.lineTo(mx - 36 + i * 12, my + 8 + (i % 2 ? -8 : 8)); ctx.stroke(); break;
      }
      // mustaches
      if (s.mustache === 'big' || s.mustache === true) { ctx.beginPath(); ctx.moveTo(hx, my - 26); ctx.quadraticCurveTo(hx - 44, my - 48, hx - 80, my - 4); ctx.quadraticCurveTo(hx - 36, my - 14, hx, my - 10); ctx.quadraticCurveTo(hx + 36, my - 14, hx + 80, my - 4); ctx.quadraticCurveTo(hx + 44, my - 48, hx, my - 26); strokeFill(ctx, '#2b1d14', 6); }
      if (s.mustache === 'pencil') { ctx.beginPath(); ctx.moveTo(hx - 50, my - 16); ctx.quadraticCurveTo(hx - 20, my - 30, hx, my - 22); ctx.quadraticCurveTo(hx + 20, my - 30, hx + 50, my - 16); ctx.quadraticCurveTo(hx + 20, my - 22, hx, my - 16); ctx.quadraticCurveTo(hx - 20, my - 22, hx - 50, my - 16); ctx.closePath(); strokeFill(ctx, '#121212', 4); }
      }
      if (p.sweat && !p.back) { ctx.beginPath(); ctx.moveTo(hx + 118, hy - 70); ctx.quadraticCurveTo(hx + 140, hy - 30, hx + 118, hy - 18); ctx.quadraticCurveTo(hx + 96, hy - 30, hx + 118, hy - 70); strokeFill(ctx, '#8fd3ff', 6); }

      // hats
      ctx.save(); ctx.translate(0, -p.hatLift * 60); ctx.rotate(-p.hatLift * 0.15);
      const hc = s.hatColor || '#444';
      if (s.hat === 'crown') {
        ctx.beginPath(); ctx.moveTo(hx - 100, hy - 118); ctx.lineTo(hx - 110, hy - 220); ctx.lineTo(hx - 55, hy - 165); ctx.lineTo(hx, hy - 240); ctx.lineTo(hx + 55, hy - 165); ctx.lineTo(hx + 110, hy - 220); ctx.lineTo(hx + 100, hy - 118); ctx.closePath();
        strokeFill(ctx, '#ffd23c', 10);
        for (const [x, y, c] of [[hx, hy - 150, '#e63946'], [hx - 62, hy - 140, '#4cc9f0'], [hx + 62, hy - 140, '#52b788']]) { ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); strokeFill(ctx, c, 5); }
      }
      if (s.hat === 'kasket') {
        ctx.beginPath(); ctx.ellipse(hx, hy - 116, 154, 74, 0, Math.PI, Math.PI * 2); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(hx - 50, hy - 150, 50, 18, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx + 74, hy - 110, 98, 26, 0.05, 0, Math.PI * 2); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.arc(hx, hy - 188, 10, 0, Math.PI * 2); strokeFill(ctx, hc, 6);
      }
      if (s.hat === 'beanie') {
        ctx.beginPath(); ctx.arc(hx, hy - 40, R - 4, Math.PI * 1.03, Math.PI * 1.97); ctx.closePath(); strokeFill(ctx, hc, 10);
        rr(ctx, hx - R + 6, hy - 92, 2 * R - 12, 48, 18); strokeFill(ctx, hc, 10);
      }
      if (s.hat === 'fedora') {
        ctx.beginPath(); ctx.ellipse(hx, hy - 110, 196, 36, -0.04, 0, Math.PI * 2); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.moveTo(hx - 112, hy - 112); ctx.lineTo(hx - 96, hy - 228); ctx.quadraticCurveTo(hx - 40, hy - 250, hx, hy - 214); ctx.quadraticCurveTo(hx + 40, hy - 250, hx + 96, hy - 228); ctx.lineTo(hx + 112, hy - 112); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.fillStyle = s.hatBand || '#222'; ctx.fillRect(hx - 109, hy - 152, 218, 30); ctx.lineWidth = 6; ctx.strokeRect(hx - 109, hy - 152, 218, 30);
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(hx - 80, hy - 210); ctx.lineTo(hx - 70, hy - 160); ctx.lineTo(hx - 52, hy - 160); ctx.lineTo(hx - 60, hy - 222); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(hx + 50, hy - 224); ctx.lineTo(hx + 96, hy - 228); ctx.lineTo(hx + 109, hy - 152); ctx.lineTo(hx + 64, hy - 152); ctx.closePath(); ctx.fill();
      }
      if (s.hat === 'cap') {
        ctx.beginPath(); ctx.arc(hx, hy - 60, R - 14, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.ellipse(hx + 120, hy - 82, 80, 20, 0.1, 0, Math.PI * 2); strokeFill(ctx, hc, 9);
      }
      if (s.hat === 'police' || s.hat === 'conductor') {
        rr(ctx, hx - 124, hy - 204, 248, 94, 30); strokeFill(ctx, hc, 10);
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(hx - 100, hy - 194, 80, 14);
        ctx.beginPath(); ctx.ellipse(hx + 30, hy - 108, 150, 26, 0.03, 0, Math.PI * 2); strokeFill(ctx, '#111', 9);
        if (s.hat === 'conductor') { ctx.fillStyle = '#d8b24a'; ctx.fillRect(hx - 122, hy - 134, 244, 12); }
        ctx.beginPath(); ctx.arc(hx, hy - 160, 20, 0, Math.PI * 2); strokeFill(ctx, '#ffd23c', 6);
      }
      ctx.restore();
    } else {
      ctx.font = '800 170px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('?', hx, hy + 60);
    }
    ctx.restore();
    ctx.restore();
    this.tex.needsUpdate = true;
  }
}

let _blobTex = null;
export function blobShadow(size) {
  if (!_blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    _blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.45),
    new THREE.MeshBasicMaterial({ map: _blobTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.01;
  return m;
}
