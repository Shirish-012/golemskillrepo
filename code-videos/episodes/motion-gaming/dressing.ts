// Reusable anime-grade set-dressing builders for motion-gaming (benchmark: episodes/long-walk).
// Canvas textures carry rich graphic detail cheaply (posters, clocks, corkboards, skylines,
// pegboard, wood slats, garage-door panels, volumetric light shafts, floor shadow inlays).
// Every material uses toon() from the kit; every random draw uses seeded prng().
import * as THREE from 'three';
import {rbox} from '@kit/world/props';
import {canvasTexture, glow, outline, prng, shadows, toon} from '@kit/world/toon';
import {CYAN} from './models';

export function wallClock(radius = 0.24, hour = 4, min = 15) {
  const {tex} = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E2433';
    ctx.lineWidth = 14;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r0 = i % 3 === 0 ? 84 : 94;
      ctx.lineWidth = i % 3 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      ctx.stroke();
    }
    const ha = ((hour + min / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const ma = (min / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ha) * 58, 128 + Math.sin(ha) * 58);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(ma) * 82, 128 + Math.sin(ma) * 82);
    ctx.stroke();
    ctx.fillStyle = '#E84855';
    ctx.beginPath();
    ctx.arc(128, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.05, 24), toon('#262C3B', {shade: 'crisp', rim: 0.6}));
  rim.rotation.x = Math.PI / 2;
  const fMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.25});
  fMat.emissiveMap = tex;
  const face = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.94, 24), fMat);
  face.position.z = 0.028;
  face.userData.noOutline = true;
  g.add(rim, face);
  return g;
}

export function corkBoard(w = 1.25, h = 0.85, seed = 3) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 340, ctx => {
    ctx.fillStyle = '#C49A6C';
    ctx.fillRect(0, 0, 512, 340);
    ctx.fillStyle = 'rgba(110, 72, 36, 0.16)';
    for (let i = 0; i < 420; i++) ctx.fillRect(r() * 512, r() * 340, 3, 3);
    const notes = ['#FFF3B0', '#A8E6CF', '#FFD3B6', '#FFFFFF', '#BAE1FF', '#FFAAA5'];
    for (let i = 0; i < 11; i++) {
      const nx = 32 + (i % 4) * 116 + (r() - 0.5) * 18;
      const ny = 28 + Math.floor(i / 4) * 96 + (r() - 0.5) * 14;
      const nw = 74 + r() * 28;
      const nh = 68 + r() * 26;
      ctx.save();
      ctx.translate(nx + nw / 2, ny + nh / 2);
      ctx.rotate((r() - 0.5) * 0.16);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(-nw / 2 + 4, -nh / 2 + 5, nw, nh);
      ctx.fillStyle = notes[i % notes.length];
      ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
      ctx.fillStyle = 'rgba(40,44,58,0.38)';
      for (let ln = 0; ln < 3; ln++) ctx.fillRect(-nw / 2 + 10, -nh / 2 + 18 + ln * 14, nw * (0.45 + r() * 0.35), 5);
      ctx.fillStyle = i % 2 ? '#E84855' : '#2E86C1';
      ctx.beginPath();
      ctx.arc(0, -nh / 2 + 7, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  const g = new THREE.Group();
  const fr = rbox(w, h, 0.05, toon('#6B472B', {shade: 'crisp'}), 0.015);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), toon('#ffffff', {map: tex, shade: 'soft'}));
  face.position.z = 0.03;
  face.userData.noOutline = true;
  g.add(fr, face);
  return g;
}

/** Painted twilight/dusk anime city skyline with lit apartment/office windows (for boardroom & studio windows). */
export function skylinePanel(w = 4.2, h = 3.2, seed = 17, night = false) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 384, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    if (night) {
      g.addColorStop(0, '#0D1326');
      g.addColorStop(0.55, '#1D294D');
      g.addColorStop(1, '#3A4670');
    } else {
      g.addColorStop(0, '#2B3560');
      g.addColorStop(0.5, '#6C5E8A');
      g.addColorStop(0.82, '#D88C7E');
      g.addColorStop(1, '#F2BE8C');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    // Soft painted dusk clouds / stars
    ctx.fillStyle = 'rgba(255,244,218,0.55)';
    for (let i = 0; i < 24; i++) ctx.fillRect(r() * 512, r() * 140, 2.5, 2.5);
    // Far hazy skyline layer
    ctx.fillStyle = night ? '#16203C' : '#3E3A5E';
    for (let x = 0; x < 512; ) {
      const bw = 34 + r() * 44;
      const bh = 95 + r() * 155;
      ctx.fillRect(x, 384 - bh, bw - 3, bh);
      x += bw;
    }
    // Near detailed towers with glowing warm amber & cool cyan office windows
    for (let x = -10; x < 520; ) {
      const bw = 42 + r() * 52;
      const bh = 110 + r() * 195;
      const top = 384 - bh;
      ctx.fillStyle = night ? '#0F162B' : '#24253D';
      ctx.fillRect(x, top, bw - 5, bh);
      for (let wy = top + 14; wy < 368; wy += 16) {
        for (let wx = x + 8; wx < x + bw - 14; wx += 14) {
          if (r() > 0.42) {
            ctx.fillStyle = r() > 0.25 ? '#FFE09E' : '#96E8FF';
            ctx.fillRect(wx, wy, 8, 9);
          }
        }
      }
      x += bw;
    }
  });
  const mat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.78});
  mat.emissiveMap = tex;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.userData.noOutline = true;
  return m;
}

/** Lush painted sunlit garden view placed inside interior windows (replaces flat cream panes!). */
export function gardenWindowBackdrop(w = 2.7, h = 1.9, seed = 8) {
  const r = prng(seed);
  const {tex} = canvasTexture(512, 360, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 360);
    g.addColorStop(0, '#88C4E8');
    g.addColorStop(0.55, '#F5DEB3');
    g.addColorStop(1, '#FFD59A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 360);
    // Fluffy sunlit clouds
    ctx.fillStyle = 'rgba(255,250,238,0.88)';
    for (const [cx, cy, cr] of [[110, 92, 42], [150, 82, 52], [198, 96, 38], [375, 112, 36], [412, 104, 46]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hazy blue-lavender hills
    ctx.fillStyle = '#8FA0B2';
    ctx.beginPath();
    ctx.moveTo(0, 240);
    ctx.quadraticCurveTo(160, 175, 340, 228);
    ctx.quadraticCurveTo(440, 200, 512, 232);
    ctx.lineTo(512, 360);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();
    // Neighbor cozy roof peeking in background
    ctx.fillStyle = '#D9CBB6';
    ctx.fillRect(320, 218, 92, 55);
    ctx.fillStyle = '#A85D4A';
    ctx.beginPath();
    ctx.moveTo(310, 220);
    ctx.lineTo(366, 178);
    ctx.lineTo(422, 220);
    ctx.closePath();
    ctx.fill();
    // Layered olive-gold anime trees & sunlit bushes
    const leaf = ['#45683D', '#62864B', '#92B066'];
    for (let i = 0; i < 9; i++) {
      const tx = i * 68 - 10 + (r() - 0.5) * 24;
      const ty = 225 + (r() - 0.5) * 48;
      ctx.fillStyle = leaf[i % 3];
      ctx.beginPath();
      ctx.arc(tx, ty, 44 + r() * 28, 0, Math.PI * 2);
      ctx.fill();
    }
    // Warm sunlit lawn + white garden fence line
    ctx.fillStyle = '#8CA05C';
    ctx.fillRect(0, 278, 512, 82);
    ctx.fillStyle = '#F7F2E6';
    for (let fx = 0; fx < 512; fx += 20) ctx.fillRect(fx, 258, 12, 34);
    ctx.fillRect(0, 268, 512, 6);
  });
  const mat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.62});
  mat.emissiveMap = tex;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.userData.noOutline = true;
  return m;
}

/** Crisp panelled suburban garage door texture with top row of frosted glass windows! */
export function garageDoorTex() {
  const {tex} = canvasTexture(512, 384, ctx => {
    ctx.fillStyle = '#E6DFD2';
    ctx.fillRect(0, 0, 512, 384);
    for (let row = 0; row < 4; row++) {
      const y = row * 96;
      ctx.strokeStyle = '#9E9689';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      for (let col = 0; col < 4; col++) {
        const x = 18 + col * 122;
        if (row === 0) {
          ctx.fillStyle = '#53687E';
          ctx.fillRect(x, y + 18, 96, 56);
          ctx.fillStyle = 'rgba(255,244,214,0.35)';
          ctx.fillRect(x + 4, y + 22, 42, 48);
          ctx.strokeStyle = '#D2CBBF';
          ctx.lineWidth = 5;
          ctx.strokeRect(x, y + 18, 96, 56);
          ctx.beginPath();
          ctx.moveTo(x + 48, y + 18);
          ctx.lineTo(x + 48, y + 74);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#C4BCB0';
          ctx.lineWidth = 5;
          ctx.strokeRect(x, y + 16, 96, 62);
          ctx.strokeStyle = '#F5F0E6';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 21, 86, 52);
        }
      }
    }
    ctx.fillStyle = '#3B404C';
    ctx.beginPath();
    ctx.roundRect(232, 336, 48, 12, 5);
    ctx.fill();
  });
  return tex;
}

/** Subtle retail pegboard + slat texture so store shelves never sit against a blank white slab. */
export function pegboardTex() {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#EAE6DC';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(92, 86, 78, 0.22)';
    for (let y = 16; y < 512; y += 24) {
      for (let x = 16; x < 512; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(110, 104, 96, 0.22)';
    ctx.lineWidth = 4;
    for (let x = 128; x < 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Warm acoustic wood-slat wall paneling texture (boardroom, news, studio). */
export function slatWallTex(base = '#5A3E2B', gap = '#241810') {
  const {tex} = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = gap;
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = base;
      ctx.fillRect(x + 2, 0, 11, 256);
      ctx.fillStyle = 'rgba(255,235,205,0.08)';
      ctx.fillRect(x + 2, 0, 3, 256);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft tapered vertical-gradient volumetric light beam shaft (keynote spots, window shafts, alley lamp). */
export function lightBeam(topW = 0.4, botW = 2.6, h = 5.5, color = '#D8F2FF', opacity = 0.22) {
  const {tex} = canvasTexture(64, 256, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, `rgba(255,255,255,${opacity})`);
    g.addColorStop(0.55, `rgba(255,255,255,${(opacity * 0.45).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
  });
  const shape = new THREE.Shape();
  shape.moveTo(-topW / 2, h / 2);
  shape.lineTo(topW / 2, h / 2);
  shape.lineTo(botW / 2, -h / 2);
  shape.lineTo(-botW / 2, -h / 2);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  // Normalize UVs 0..1 across bounds so gradient fades cleanly top->bottom
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + botW / 2) / botW, (pos.getY(i) + h / 2) / h);
  }
  const mat = toon(color, {map: tex, shade: 'soft', transparent: true, emissive: color, emissiveIntensity: 0.9, side: THREE.DoubleSide});
  mat.emissiveMap = tex;
  mat.depthWrite = false;
  const m = new THREE.Mesh(geo, mat);
  m.userData.noOutline = true;
  return m;
}

/** Crisp museum-grade retro gaming blueprint poster (for studio & charts gallery walls!). */
export function blueprintPoster(w = 0.92, h = 1.18, kind: 'remote' | 'console' | 'pad' | 'switch' = 'remote') {
  const {tex} = canvasTexture(256, 320, ctx => {
    ctx.fillStyle = '#1B3554';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = 'rgba(130, 212, 240, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 320);
      ctx.stroke();
    }
    for (let i = 0; i <= 320; i += 24) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.strokeStyle = '#9CEEFF';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, 228, 292);
    if (kind === 'remote') {
      ctx.strokeRect(98, 56, 60, 190);
      ctx.beginPath();
      ctx.moveTo(128, 76);
      ctx.lineTo(128, 108);
      ctx.moveTo(112, 92);
      ctx.lineTo(144, 92);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(128, 134, 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'console') {
      ctx.strokeRect(72, 62, 112, 180);
      ctx.beginPath();
      ctx.moveTo(148, 86);
      ctx.lineTo(148, 196);
      ctx.stroke();
    } else if (kind === 'switch') {
      ctx.strokeRect(52, 108, 152, 92);
      ctx.strokeRect(82, 116, 92, 76);
      ctx.beginPath();
      ctx.arc(67, 138, 7, 0, Math.PI * 2);
      ctx.arc(189, 170, 7, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(52, 108, 152, 86, 36);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(96, 152, 14, 0, Math.PI * 2);
      ctx.arc(160, 152, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#9CEEFF';
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FIG. ${kind.toUpperCase()}`, 128, 282);
  });
  const g = new THREE.Group();
  const fr = rbox(w, h, 0.04, toon('#272E3E', {shade: 'crisp'}), 0.01);
  const fMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.35});
  fMat.emissiveMap = tex;
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), fMat);
  cv.position.z = 0.026;
  cv.userData.noOutline = true;
  g.add(fr, cv);
  return g;
}

/** Framed specialty chart poster (rehab stretching, bowling leaderboard, store sale). */
export function chartPoster(w = 0.85, h = 1.05, kind: 'stretch' | 'scores' | 'sale' | 'data' = 'stretch') {
  const {tex} = canvasTexture(256, 320, ctx => {
    ctx.fillStyle = kind === 'sale' ? '#E63946' : kind === 'scores' ? '#1E3A5F' : '#FAF7F0';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = kind === 'scores' ? '#F4D35E' : '#2C5E5A';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 236, 300);
    ctx.textAlign = 'center';
    if (kind === 'stretch') {
      ctx.fillStyle = '#234E52';
      ctx.font = '900 30px "Barlow Condensed", sans-serif';
      ctx.fillText('DAILY MOBILITY', 128, 54);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#81E6D9';
        ctx.beginPath();
        ctx.roundRect(28, 84 + i * 72, 200, 56, 12);
        ctx.fill();
        ctx.fillStyle = '#234E52';
        ctx.beginPath();
        ctx.arc(62, 112 + i * 72, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(92, 100 + i * 72, 116, 10);
        ctx.fillRect(92, 118 + i * 72, 82, 8);
      }
    } else if (kind === 'scores') {
      ctx.fillStyle = '#F4D35E';
      ctx.font = '900 32px "Barlow Condensed", sans-serif';
      ctx.fillText('HALL OF FAME', 128, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px "Barlow Condensed", sans-serif';
      ctx.fillText('1. MARTHA  280', 128, 120);
      ctx.fillText('2. ARTHUR  265', 128, 174);
      ctx.fillText('3. HELEN   242', 128, 228);
      ctx.fillText('4. GEORGE  229', 128, 282);
    } else if (kind === 'sale') {
      ctx.fillStyle = '#FFE066';
      ctx.font = '900 58px "Barlow Condensed", sans-serif';
      ctx.fillText('HOT', 128, 118);
      ctx.fillText('DEALS!', 128, 184);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px "Barlow Condensed", sans-serif';
      ctx.fillText('NEW ARRIVALS', 128, 248);
    } else {
      ctx.fillStyle = '#1E2433';
      ctx.font = '900 28px "Barlow Condensed", sans-serif';
      ctx.fillText('MARKET SHARE', 128, 52);
      const bars = [[58, 160, '#E85D68'], [114, 195, '#64E05A'], [170, 235, CYAN]] as [number, number, string][];
      for (const [bx, bh, col] of bars) {
        ctx.fillStyle = col;
        ctx.fillRect(bx, 280 - bh, 36, bh);
      }
    }
  });
  const g = new THREE.Group();
  const fr = rbox(w, h, 0.04, toon('#2E3442', {shade: 'crisp'}), 0.01);
  const fMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.3});
  fMat.emissiveMap = tex;
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), fMat);
  cv.position.z = 0.026;
  cv.userData.noOutline = true;
  g.add(fr, cv);
  return g;
}

export function cardboardBox(w = 0.56, h = 0.42, d = 0.44, label?: string) {
  const g = new THREE.Group();
  const box = rbox(w, h, d, toon('#C29362', {shade: 'crisp', rim: 0.45}), 0.015);
  box.position.y = h / 2;
  const tape = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.06, 0.08), toon('#DFC49B', {shade: 'soft'}));
  tape.position.y = h - 0.01;
  tape.userData.noOutline = true;
  g.add(box, tape);
  if (label) {
    const {tex} = canvasTexture(256, 96, ctx => {
      ctx.fillStyle = '#F7F1E1';
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = '#1E2433';
      ctx.font = '900 44px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, 48, 224);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.65, h * 0.35), toon('#ffffff', {map: tex, shade: 'soft'}));
    m.position.set(0, h * 0.55, d / 2 + 0.008);
    m.userData.noOutline = true;
    g.add(m);
  }
  return g;
}

export function trophy(scale = 1) {
  const g = new THREE.Group();
  const base = rbox(0.14, 0.07, 0.14, toon('#4A2E1B', {shade: 'crisp'}), 0.01);
  base.position.y = 0.035;
  const gold = toon('#F2C230', {shade: 'crisp', rim: 1.0, highlight: 0.6});
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 10), gold);
  stem.position.y = 0.12;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.035, 0.13, 14), gold);
  cup.position.y = 0.22;
  g.add(base, stem, cup);
  g.scale.setScalar(scale);
  return g;
}

export function ceilingLightStrip(w = 1.8, d = 0.35, intensity = 0.85) {
  const g = new THREE.Group();
  const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.05, d + 0.08), toon('#383E4C', {shade: 'crisp'}));
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon('#FFF8E8', {shade: 'soft', emissive: '#FFF0D0', emissiveIntensity: intensity}));
  pan.rotation.x = Math.PI / 2;
  pan.position.y = -0.028;
  pan.userData.noOutline = true;
  g.add(fr, pan);
  return g;
}

/** Crisp glowing world-map graphic for the TV news anchor studio (S24). */
export function worldMapBackdrop(w = 8.4, h = 3.2) {
  const {tex} = canvasTexture(1024, 384, ctx => {
    const g = ctx.createLinearGradient(0, 0, 1024, 384);
    g.addColorStop(0, '#0F1E3A');
    g.addColorStop(0.5, '#1B3A6B');
    g.addColorStop(1, '#102140');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 384);
    ctx.strokeStyle = 'rgba(92,225,230,0.14)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 384);
      ctx.stroke();
    }
    for (let y = 0; y < 384; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    // Stylized geometric continent silhouettes
    ctx.fillStyle = 'rgba(92, 225, 230, 0.28)';
    const blobs: [number, number, number, number][] = [
      [185, 130, 95, 62], [250, 245, 52, 74], [495, 118, 72, 46],
      [515, 218, 66, 72], [690, 135, 140, 68], [805, 258, 62, 42],
    ];
    for (const [cx, cy, rx, ry] of blobs) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const mat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.72});
  mat.emissiveMap = tex;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.userData.noOutline = true;
  return m;
}

export function sidewalkLamp(h = 3.4, on = true) {
  const g = new THREE.Group();
  const iron = toon('#262B36', {shade: 'crisp', rim: 0.6});
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.35, 12), iron);
  base.position.y = 0.175;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, h, 10), iron);
  pole.position.y = h / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.12, 12), iron);
  collar.position.y = h;
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12),
    on ? glow('#FFE4A8', 2.0) : toon('#F4EFE4', {shade: 'soft', rim: 0.8}),
  );
  globe.position.y = h + 0.22;
  globe.userData.noOutline = true;
  g.add(base, pole, collar, globe);
  return outline(shadows(g), 1.8);
}

export function waterCooler() {
  const g = new THREE.Group();
  const body = rbox(0.38, 0.82, 0.38, toon('#F0F3F6', {shade: 'crisp'}), 0.03);
  body.position.y = 0.41;
  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.38, 16),
    toon('#8AD8F5', {shade: 'soft', transparent: true, opacity: 0.78, emissive: '#6CCCEB', emissiveIntensity: 0.22}),
  );
  jug.position.y = 1.02;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), toon('#3B6EA5', {shade: 'crisp'}));
  cap.position.y = 0.84;
  g.add(body, jug, cap);
  return g;
}

export function trashBin(col = '#3A4656') {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 0.68, 14), toon(col, {shade: 'crisp', rim: 0.5}));
  b.position.y = 0.34;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.10, 14), toon('#262C36', {shade: 'crisp'}));
  lid.position.y = 0.70;
  g.add(b, lid);
  return g;
}

export function pottedPalm(scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.42, 16), toon('#E8E1D3', {shade: 'crisp', rim: 0.6}));
  pot.position.y = 0.21;
  g.add(pot);
  const cols = ['#3E6E46', '#4F8452', '#61965C'];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = rbox(0.18, 0.92, 0.04, toon(cols[i % 3], {shade: 'soft', rim: 0.75}), 0.04);
    frond.position.set(Math.cos(a) * 0.26, 0.82 + (i % 2) * 0.12, Math.sin(a) * 0.26);
    frond.rotation.set(Math.sin(a) * 0.48, -a, -Math.cos(a) * 0.48);
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

export function deskLamp(col = '#2E6A73') {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 14), toon('#2A2F3A', {shade: 'crisp'}));
  base.position.y = 0.02;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.36, 8), toon('#D0D5DE', {shade: 'crisp'}));
  arm.position.set(-0.04, 0.20, 0);
  arm.rotation.z = 0.22;
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.14, 14),
    toon(col, {shade: 'crisp', rim: 0.8, emissive: '#FFD08A', emissiveIntensity: 0.18}),
  );
  shade.position.set(0.04, 0.34, 0);
  shade.rotation.z = -0.35;
  g.add(base, arm, shade);
  return g;
}

export function flowerTuft(seed = 1) {
  const r = prng(seed);
  const g = new THREE.Group();
  const cols = ['#FFF6D6', '#F4C95D', '#F28482', '#A8E6CF'];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), toon(cols[i % 4], {shade: 'soft'}));
    f.position.set((r() - 0.5) * 0.32, 0.09 + r() * 0.08, (r() - 0.5) * 0.28);
    g.add(f);
  }
  return g;
}

/** Subtle painted diagonal lavender-blue window shadow bands for sunlit indoor floors (long-walk vibe!). */
export function floorShadowStripes(w = 8, d = 6, opacity = 0.16) {
  const {tex} = canvasTexture(512, 512, ctx => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(-0.42);
    ctx.fillStyle = `rgba(58, 48, 92, ${opacity})`;
    for (let x = -460; x < 460; x += 118) {
      ctx.fillRect(x, -460, 42, 920);
    }
    ctx.restore();
  });
  const mat = toon('#ffffff', {map: tex, shade: 'soft', transparent: true});
  mat.depthWrite = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.userData.noOutline = true;
  return m;
}
