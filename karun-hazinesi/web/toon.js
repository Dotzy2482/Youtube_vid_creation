// 2D cartoon characters drawn on a canvas and shown as flat cut-outs inside the 3D sets.
// Big round white head, thin stick limbs, thick black outlines.
import * as THREE from 'three';

const W = 512, H = 800;           // canvas size
const HEAD = { x: 256, y: 250, r: 150 };
const LINE = 11;

export const SPECS = {
  director:  { shirt: '#2b3a67', collar: '#fff', tie: '#d62828', hair: 'slick', glasses: true, pants: '#1d2440' },
  karun:     { shirt: '#7b2cbf', cape: '#5a189a', hat: 'crown', beard: '#6b3e1f', pants: '#3c096c', belt: '#ffd23c' },
  villager1: { shirt: '#8d6e4f', vest: '#4e3b2a', hat: 'kasket', hatColor: '#5b5b5b', mustache: true, pants: '#3a3a44' },
  villager2: { shirt: '#3f7d58', vest: '#2d3e50', hat: 'kasket', hatColor: '#6d4c41', mustache: true, pants: '#40342b' },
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
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function strokeFill(ctx, fill, lw = LINE) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.lineWidth = lw; ctx.strokeStyle = '#000'; ctx.stroke(); }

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
    case 'letter':
      rr(ctx, -70, -110, 140, 170, 8); strokeFill(ctx, K || '#fffdf3', 9);
      if (!K) { ctx.fillStyle = '#555'; for (let i = 0; i < 5; i++) ctx.fillRect(-48, -80 + i * 26, 96 - (i % 2) * 24, 7); }
      break;
    case 'notebook':
      rr(ctx, -55, -80, 110, 140, 10); strokeFill(ctx, K || '#ffe066', 9);
      if (!K) { ctx.fillStyle = '#333'; for (let i = 0; i < 4; i++) ctx.fillRect(-36, -55 + i * 26, 72, 6); }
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
  }
  ctx.restore();
}

export class Toon {
  constructor(specName, opts = {}) {
    this.spec = { ...(SPECS[specName] || {}), ...(opts.spec || {}) };
    this.canvas = document.createElement('canvas');
    this.canvas.width = W; this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const height = opts.height || 1.7;
    const width = height * W / H;
    const geo = new THREE.PlaneGeometry(width, height);
    geo.translate(0, height / 2, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false });
    if (opts.tint) this.mat.color.set(opts.tint);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.renderOrder = 2;
    // soft blob shadow on the floor
    this.shadow = blobShadow(width * 0.75);
    this.group = new THREE.Group();
    this.group.add(this.mesh); this.group.add(this.shadow);
    this.pose = { armL: -0.2, armR: 0.2, legL: 0, legR: 0, eyes: 'dot', mouth: 'smile', brows: null, look: [0, 0],
                  tilt: 0, bob: 0, face: 1, item: null, itemL: null, blush: false, sweat: false, squash: 1, sil: false };
    this._last = '';
  }
  set(p) { Object.assign(this.pose, p); return this; }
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
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (p.face < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    // squash & stretch around the feet
    ctx.translate(W / 2, H); ctx.scale(1 / Math.sqrt(p.squash), p.squash); ctx.translate(-W / 2, -H);
    const by = -p.bob * 40;
    ctx.translate(0, by);
    const F = sil ? '#000' : null;          // silhouette fill override

    // legs
    const hipY = 590, footY = 770;
    for (const [side, a] of [[-1, p.legL], [1, p.legR]]) {
      const hx = 256 + side * 34;
      const fx = hx + Math.sin(a) * 180, fy = hipY + Math.cos(a) * 180;
      ctx.beginPath(); ctx.moveTo(hx, hipY); ctx.lineTo(fx, Math.min(fy, footY)); ctx.lineWidth = 15; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(fx + side * 12, Math.min(fy, footY) + 2, 34, 18, 0, 0, Math.PI * 2); strokeFill(ctx, F || '#222', 8);
    }

    // arms (behind body if robe/cape)
    const shY = 440;
    const arm = (side, ang, item) => {
      const sx = 256 + side * 70, len = 175;
      const handX = sx + Math.sin(ang) * len, handY = shY + Math.cos(ang) * len;
      ctx.beginPath(); ctx.moveTo(sx, shY); ctx.lineTo(handX, handY); ctx.lineWidth = 15; ctx.strokeStyle = '#000'; ctx.stroke();
      if (item) {
        // shovel: blade continues the arm; held-up tools point outward; hanging things hang straight
        let rot = 0;
        if (item === 'shovel') rot = -ang;
        else if (item === 'magnifier' || item === 'gavel' || item === 'flashlight') rot = Math.PI - ang;
        drawItem(ctx, item, handX, handY, rot + (p.itemRot || 0), sil);
      }
      ctx.beginPath(); ctx.arc(handX, handY, 24, 0, Math.PI * 2); strokeFill(ctx, F || '#fff', 9);
    };

    if (s.cape && !sil) { // cape behind
      ctx.beginPath(); ctx.moveTo(150, 400); ctx.quadraticCurveTo(110, 600, 130, 700); ctx.lineTo(382, 700); ctx.quadraticCurveTo(402, 600, 362, 400); ctx.closePath();
      strokeFill(ctx, s.cape);
    }

    // body
    if (s.robe || s.labcoat) {
      ctx.beginPath(); ctx.moveTo(180, 395); ctx.lineTo(332, 395); ctx.lineTo(372, 660); ctx.lineTo(140, 660); ctx.closePath();
      strokeFill(ctx, F || (s.labcoat ? '#fafafa' : '#141414'));
    } else {
      rr(ctx, 176, 390, 160, 220, 46); strokeFill(ctx, F || s.shirt || '#ddd');
    }
    if (!sil) {
      if (s.pants && !s.robe && !s.labcoat) { ctx.save(); rr(ctx, 176, 390, 160, 220, 46); ctx.clip(); ctx.fillStyle = s.pants; ctx.fillRect(170, 560, 175, 60); ctx.restore(); rr(ctx, 176, 390, 160, 220, 46); ctx.lineWidth = LINE; ctx.stroke(); }
      if (s.vest) { ctx.beginPath(); ctx.moveTo(182, 420); ctx.lineTo(232, 420); ctx.lineTo(232, 590); ctx.lineTo(182, 590); ctx.closePath(); strokeFill(ctx, s.vest, 8);
                    ctx.beginPath(); ctx.moveTo(330, 420); ctx.lineTo(280, 420); ctx.lineTo(280, 590); ctx.lineTo(330, 590); ctx.closePath(); strokeFill(ctx, s.vest, 8); }
      if (s.coat) { ctx.beginPath(); ctx.moveTo(176, 410); ctx.lineTo(236, 410); ctx.lineTo(250, 640); ctx.lineTo(166, 640); ctx.closePath(); strokeFill(ctx, s.coat, 9);
                    ctx.beginPath(); ctx.moveTo(336, 410); ctx.lineTo(276, 410); ctx.lineTo(262, 640); ctx.lineTo(346, 640); ctx.closePath(); strokeFill(ctx, s.coat, 9); }
      if (s.collar) { ctx.beginPath(); ctx.moveTo(220, 392); ctx.lineTo(256, 440); ctx.lineTo(292, 392); ctx.closePath(); strokeFill(ctx, s.collar, 7); }
      if (s.tie) { ctx.beginPath(); ctx.moveTo(256, 425); ctx.lineTo(240, 470); ctx.lineTo(256, 540); ctx.lineTo(272, 470); ctx.closePath(); strokeFill(ctx, s.tie, 7); }
      if (s.robe) { ctx.beginPath(); ctx.moveTo(214, 396); ctx.lineTo(256, 470); ctx.lineTo(298, 396); ctx.closePath(); strokeFill(ctx, '#c1121f', 7); }
      if (s.labcoat) { ctx.beginPath(); ctx.moveTo(256, 410); ctx.lineTo(256, 660); ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.stroke();
                       ctx.beginPath(); ctx.moveTo(220, 396); ctx.lineTo(256, 450); ctx.lineTo(292, 396); ctx.closePath(); strokeFill(ctx, '#7ec8e3', 7); }
      if (s.belt) { ctx.fillStyle = s.belt; ctx.fillRect(178, 540, 156, 22); ctx.lineWidth = 6; ctx.strokeRect(178, 540, 156, 22); }
      if (s.badge) { ctx.beginPath(); ctx.arc(300, 450, 18, 0, Math.PI * 2); strokeFill(ctx, '#ffd23c', 6); }
    }
    arm(-1, p.armL, p.itemL);
    arm(1, p.armR, p.item);

    // head
    ctx.save();
    ctx.translate(HEAD.x, HEAD.y + 90); ctx.rotate(p.tilt); ctx.translate(-HEAD.x, -HEAD.y - 90);
    const hx = HEAD.x, hy = HEAD.y, R = HEAD.r;
    // hair behind
    if (!sil && s.hair === 'bun') { ctx.beginPath(); ctx.arc(hx, hy - R - 10, 58, 0, Math.PI * 2); strokeFill(ctx, '#5a3825'); }
    ctx.beginPath(); ctx.arc(hx, hy, R, 0, Math.PI * 2);
    if (F) { ctx.fillStyle = F; ctx.fill(); }
    else {
      const g = ctx.createRadialGradient(hx - 40, hy - 50, 20, hx, hy, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#fbfbf7'); g.addColorStop(1, '#e4e2da');
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.lineWidth = LINE + 2; ctx.strokeStyle = '#000'; ctx.stroke();

    if (!sil) {
      // hair on top
      if (s.hair === 'slick') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.08, Math.PI * 1.92); ctx.quadraticCurveTo(hx + 40, hy - 70, hx - 60, hy - 90); ctx.closePath(); strokeFill(ctx, '#1a1a1a', 8); }
      if (s.hair === 'side') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.1, Math.PI * 1.9); ctx.quadraticCurveTo(hx, hy - 95, hx - 120, hy - 60); ctx.closePath(); strokeFill(ctx, '#6b4226', 8); }
      if (s.hair === 'gray') { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sx * 128, hy - 40, 34, 54, sx * 0.3, 0, Math.PI * 2); strokeFill(ctx, '#d9d9d9', 8); } }
      if (s.hair === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.13); ctx.beginPath(); ctx.arc(hx + Math.cos(a) * (R - 6), hy + Math.sin(a) * (R - 6), 34, 0, Math.PI * 2); strokeFill(ctx, '#8b4513', 7); } }
      if (s.hair === 'bun') { ctx.beginPath(); ctx.arc(hx, hy, R, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(hx, hy - 60, hx - 140, hy - 50); ctx.closePath(); strokeFill(ctx, '#5a3825', 8); }

      // face
      const lx = p.look[0] * 14, ly = p.look[1] * 10;
      const ex = 52, ey = hy - 8;
      ctx.fillStyle = '#000'; ctx.strokeStyle = '#000';
      if (s.shades) {
        rr(ctx, hx - 112, ey - 34, 96, 58, 20); ctx.fillStyle = '#111'; ctx.fill();
        rr(ctx, hx + 16, ey - 34, 96, 58, 20); ctx.fill();
        ctx.fillRect(hx - 20, ey - 20, 40, 10);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(hx - 95, ey - 22, 22, 10); ctx.fillRect(hx + 33, ey - 22, 22, 10);
      } else {
        for (const sd of [-1, 1]) {
          const x = hx + sd * ex + lx, y = ey + ly;
          ctx.fillStyle = '#000';
          switch (p.eyes) {
            case 'happy': ctx.beginPath(); ctx.arc(x, y + 10, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 11; ctx.stroke(); break;
            case 'closed': ctx.beginPath(); ctx.moveTo(x - 22, y + 4); ctx.lineTo(x + 22, y + 4); ctx.lineWidth = 10; ctx.stroke(); break;
            case 'sly': ctx.beginPath(); ctx.ellipse(x, y + 4, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.moveTo(x - 26, y - 8); ctx.lineTo(x + 26, y - 2); ctx.lineWidth = 9; ctx.stroke(); break;
            case 'wide': ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 8; ctx.stroke();
                         ctx.beginPath(); ctx.arc(x + lx * 0.4, y + ly * 0.4, 12, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill(); break;
            case 'heart': ctx.save(); ctx.translate(x, y); ctx.scale(1.2, 1.2); ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-30, -6, -14, -28, 0, -12); ctx.bezierCurveTo(14, -28, 30, -6, 0, 16); ctx.fillStyle = '#ff3b6b'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.restore(); break;
            case 'dollar': ctx.font = '800 64px Baloo'; ctx.textAlign = 'center'; ctx.fillStyle = '#2a9d3f'; ctx.fillText('$', x, y + 22); break;
            case 'sad': ctx.beginPath(); ctx.ellipse(x, y + 6, 12, 16, 0, 0, Math.PI * 2); ctx.fill();
                        ctx.beginPath(); ctx.moveTo(x - 24 * sd * -1, y - 22); ctx.lineTo(x + 22 * sd * -1, y - 34); ctx.lineWidth = 8; ctx.stroke(); break;
            default: ctx.beginPath(); ctx.ellipse(x, y, 13, 18, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      if (s.glasses) { ctx.lineWidth = 7; ctx.strokeStyle = '#000'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sd * ex, ey, 36, 0, Math.PI * 2); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(hx - 16, ey); ctx.lineTo(hx + 16, ey); ctx.stroke(); }
      if (s.goggles) { ctx.lineWidth = 9; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + sd * ex, ey, 40, 0, Math.PI * 2); ctx.fillStyle = 'rgba(120,200,255,.25)'; ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(hx - R, ey); ctx.lineTo(hx - ex - 40, ey); ctx.moveTo(hx + R, ey); ctx.lineTo(hx + ex + 40, ey); ctx.stroke(); }
      // brows
      if (p.brows) {
        ctx.lineWidth = 10; ctx.strokeStyle = '#000';
        for (const sd of [-1, 1]) {
          const x = hx + sd * ex, y = ey - 52;
          const tilt = p.brows === 'angry' ? 0.35 : p.brows === 'worried' ? -0.35 : 0;
          ctx.beginPath(); ctx.moveTo(x - 24, y - tilt * sd * 24 * -1); ctx.lineTo(x + 24, y + tilt * sd * 24 * -1); ctx.stroke();
        }
      }
      if (p.blush) { ctx.fillStyle = 'rgba(255,120,140,.45)'; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + sd * 92, hy + 40, 26, 14, 0, 0, Math.PI * 2); ctx.fill(); } }
      // mustache / beard
      const my = hy + 62;
      if (s.beard) { ctx.beginPath(); ctx.moveTo(hx - 110, hy + 40); ctx.quadraticCurveTo(hx - 80, hy + 175, hx, hy + 185); ctx.quadraticCurveTo(hx + 80, hy + 175, hx + 110, hy + 40); ctx.quadraticCurveTo(hx, hy + 110, hx - 110, hy + 40); strokeFill(ctx, s.beard, 8); }
      if (s.stubble) { ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 26; i++) { const a = 0.35 + i * 0.09; ctx.fillRect(hx + Math.cos(a) * 100 - 3, hy + Math.sin(a) * 100 - 3, 6, 6); } }
      // mouth
      ctx.lineWidth = 10; ctx.strokeStyle = '#000';
      const mx = hx + lx * 0.6;
      switch (p.mouth) {
        case 'smile': ctx.beginPath(); ctx.arc(mx, my - 18, 34, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); break;
        case 'grin': ctx.beginPath(); ctx.moveTo(mx - 46, my - 8); ctx.quadraticCurveTo(mx, my + 60, mx + 46, my - 8); ctx.closePath(); strokeFill(ctx, '#7a1f2b', 9);
                     ctx.beginPath(); ctx.moveTo(mx - 38, my - 4); ctx.lineTo(mx + 38, my - 4); ctx.lineTo(mx + 30, my + 10); ctx.lineTo(mx - 30, my + 10); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); break;
        case 'o': ctx.beginPath(); ctx.ellipse(mx, my + 8, 18, 24, 0, 0, Math.PI * 2); strokeFill(ctx, '#7a1f2b', 9); break;
        case 'flat': ctx.beginPath(); ctx.moveTo(mx - 28, my + 4); ctx.lineTo(mx + 28, my + 4); ctx.stroke(); break;
        case 'frown': ctx.beginPath(); ctx.arc(mx, my + 34, 30, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); break;
        case 'smirk': ctx.beginPath(); ctx.moveTo(mx - 30, my + 6); ctx.quadraticCurveTo(mx + 10, my + 14, mx + 36, my - 10); ctx.stroke(); break;
        case 'wobbly': ctx.beginPath(); ctx.moveTo(mx - 36, my + 8); for (let i = 1; i <= 6; i++) ctx.lineTo(mx - 36 + i * 12, my + 8 + (i % 2 ? -8 : 8)); ctx.stroke(); break;
      }
      if (s.mustache) { ctx.beginPath(); ctx.moveTo(hx, my - 24); ctx.quadraticCurveTo(hx - 40, my - 44, hx - 74, my - 6); ctx.quadraticCurveTo(hx - 34, my - 14, hx, my - 10); ctx.quadraticCurveTo(hx + 34, my - 14, hx + 74, my - 6); ctx.quadraticCurveTo(hx + 40, my - 44, hx, my - 24); strokeFill(ctx, '#2b1d14', 6); }
      if (p.sweat) { ctx.beginPath(); ctx.moveTo(hx + 118, hy - 70); ctx.quadraticCurveTo(hx + 140, hy - 30, hx + 118, hy - 18); ctx.quadraticCurveTo(hx + 96, hy - 30, hx + 118, hy - 70); strokeFill(ctx, '#8fd3ff', 6); }

      // hats
      const hc = s.hatColor || '#444';
      if (s.hat === 'crown') {
        ctx.beginPath(); ctx.moveTo(hx - 100, hy - 118); ctx.lineTo(hx - 110, hy - 220); ctx.lineTo(hx - 55, hy - 165); ctx.lineTo(hx, hy - 240); ctx.lineTo(hx + 55, hy - 165); ctx.lineTo(hx + 110, hy - 220); ctx.lineTo(hx + 100, hy - 118); ctx.closePath();
        strokeFill(ctx, '#ffd23c', 10);
        for (const [x, y, c] of [[hx, hy - 150, '#e63946'], [hx - 62, hy - 140, '#4cc9f0'], [hx + 62, hy - 140, '#52b788']]) { ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); strokeFill(ctx, c, 5); }
      }
      if (s.hat === 'kasket') {
        ctx.beginPath(); ctx.ellipse(hx, hy - 118, 150, 70, 0, Math.PI, Math.PI * 2); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.ellipse(hx + 70, hy - 112, 95, 26, 0.05, 0, Math.PI * 2); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.arc(hx, hy - 186, 10, 0, Math.PI * 2); strokeFill(ctx, hc, 6);
      }
      if (s.hat === 'beanie') {
        ctx.beginPath(); ctx.arc(hx, hy - 40, R - 4, Math.PI * 1.03, Math.PI * 1.97); ctx.closePath(); strokeFill(ctx, hc, 10);
        rr(ctx, hx - R + 6, hy - 92, 2 * R - 12, 48, 18); strokeFill(ctx, hc, 10);
      }
      if (s.hat === 'fedora') {
        ctx.beginPath(); ctx.ellipse(hx, hy - 112, 190, 34, 0, 0, Math.PI * 2); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.moveTo(hx - 110, hy - 115); ctx.lineTo(hx - 92, hy - 230); ctx.quadraticCurveTo(hx, hy - 200, hx + 92, hy - 230); ctx.lineTo(hx + 110, hy - 115); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.fillStyle = '#222'; ctx.fillRect(hx - 108, hy - 150, 216, 26);
      }
      if (s.hat === 'cap') {
        ctx.beginPath(); ctx.arc(hx, hy - 60, R - 14, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.ellipse(hx + 120, hy - 82, 80, 20, 0.1, 0, Math.PI * 2); strokeFill(ctx, hc, 9);
      }
      if (s.hat === 'police') {
        rr(ctx, hx - 120, hy - 200, 240, 90, 30); strokeFill(ctx, hc, 10);
        ctx.beginPath(); ctx.ellipse(hx, hy - 110, 150, 26, 0, 0, Math.PI * 2); strokeFill(ctx, '#111', 9);
        ctx.beginPath(); ctx.arc(hx, hy - 158, 20, 0, Math.PI * 2); strokeFill(ctx, '#ffd23c', 6);
      }
    } else {
      // silhouette: just a question mark where the face would be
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
