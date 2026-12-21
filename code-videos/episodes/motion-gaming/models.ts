// Skinning helpers for all 14 bespoke Sculta hero models (models/gaming.mjs -> public/models/*.glb)
// plus reusable kit props (prop-phone, prop-laptop, car-*). Every material uses toon() from the kit.
import * as THREE from 'three';
import {Biome} from '@kit/theme';
import {contactShadow, model} from '@kit/world/models';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';

export const CYAN = '#5CE1E6';

/** Tailored painterly GOLDEN HOUR biome (inspired by long-walk's AIRFIELD — warm olive-gold, never neon lime). */
export const GAMING_BIOME: Biome = {
  name: 'golden-suburb',
  ground: '#7C8E54',
  ground2: '#6B7C48',
  grass: ['#445E30', '#7B964B', '#D0D97C'],
  grassHeight: [0.28, 0.58],
  foliage: ['#3B5838', '#5C7D4A', '#98B46E'],
  trunk: '#5E4434',
  rock: '#948F86',
  hills: '#6D7F94',
  road: '#7D808C',
  roadLine: '#F2EBDD',
  flowers: ['#F5EED8', '#ECCB6A', '#9CD8E8'],
};

/** Build a sleek white motion remote (`prop-wiimote`) with glowing cyan LEDs & optional animated strap! */
export function wiimote(o: {line?: number; strap?: boolean; led?: number} = {}) {
  const ledMat = toon('#7CEEF5', {shade: 'crisp', emissive: '#38D9F5', emissiveIntensity: o.led ?? 2.4});
  const group = model(
    'prop-wiimote',
    {
      body: toon('#F7F8FB', {shade: 'crisp', rim: 0.95, highlight: 0.35}),
      ir: toon('#181B24', {shade: 'crisp', rim: 0.5, highlight: 0.45}),
      button: toon('#D0D6E2', {shade: 'crisp', rim: 0.7}),
      accent: toon('#C6ECFA', {shade: 'crisp', rim: 0.85, highlight: 0.4}),
      led: ledMat,
    },
    {line: o.line ?? 2.2, bare: ['led']},
  );

  // Detachable procedural wrist strap hanging from bottom (y = 0) so we can visibly snap it in S1!
  let strapIntact: THREE.Object3D | null = null;
  let strapSnapped: THREE.Object3D | null = null;
  if (o.strap !== false) {
    const sMat = toon('#C8CEDB', {shade: 'soft', rim: 0.6});
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0085, 8, 24), sMat);
    loop.position.set(0, -0.072, 0);
    loop.scale.set(0.68, 1.25, 1);
    const tether = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 8), sMat);
    tether.position.set(0, -0.016, 0);
    const ig = new THREE.Group();
    ig.add(loop, tether);
    outline(ig, 1.6);
    group.add(ig);
    strapIntact = ig;

    // Two frayed halves when snapped in slow motion!
    const sg = new THREE.Group();
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.055, 8), sMat);
    a.position.set(0.01, -0.025, 0.01);
    a.rotation.set(0.45, 0, -0.5);
    const b = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.0085, 8, 20, Math.PI * 1.65), sMat);
    b.position.set(-0.04, -0.16, -0.05);
    b.rotation.set(0.6, 0.4, 0.8);
    sg.add(a, b);
    sg.visible = false;
    outline(sg, 1.6);
    group.add(sg);
    strapSnapped = sg;
  }

  return {
    group,
    setLed(v: number) {
      ledMat.emissiveIntensity = Math.max(0, v) * 2.8;
    },
    setSnapped(snapped: boolean, sep = 0) {
      if (strapIntact) strapIntact.visible = !snapped;
      if (strapSnapped) {
        strapSnapped.visible = snapped;
        strapSnapped.children[1].position.set(-0.04 - sep * 0.25, -0.15 - sep * 0.35, -0.05 - sep * 0.2);
        strapSnapped.children[1].rotation.z = 0.8 + sep * 2.8;
      }
    },
  };
}

export function consoleWii(o: {line?: number; led?: number; shadow?: boolean} = {}) {
  const led = toon('#6EEAF5', {shade: 'crisp', emissive: '#2ED2F5', emissiveIntensity: o.led ?? 2.6});
  const group = model(
    'prop-console-wii',
    {
      body: toon('#F7F8FB', {shade: 'crisp', rim: 0.95, highlight: 0.35}),
      stand: toon('#B8C0CE', {shade: 'crisp', rim: 0.85, highlight: 0.3}),
      trim: toon('#8E96A6', {shade: 'crisp', rim: 0.6}),
      led,
    },
    {line: o.line ?? 2.2, bare: ['led']},
  );
  if (o.shadow) group.add(contactShadow(0.32, 0.38, 0.42));
  return {
    group,
    setLed(v: number) {
      led.emissiveIntensity = v * 2.8;
    },
  };
}

export function consolePs3(o: {line?: number; shadow?: boolean} = {}) {
  const led = toon('#5AE87A', {shade: 'crisp', emissive: '#38E060', emissiveIntensity: 1.8});
  const group = model(
    'prop-console-ps3',
    {
      body: toon('#2B3242', {shade: 'crisp', rim: 0.95, highlight: 0.55}),
      trim: toon('#D8DEE8', {shade: 'crisp', rim: 0.95, highlight: 0.55}),
      vent: toon('#3E4658', {shade: 'crisp', rim: 0.5}),
      led,
    },
    {line: o.line ?? 2.2, bare: ['led']},
  );
  if (o.shadow) group.add(contactShadow(0.36, 0.48, 0.48));
  return group;
}

export function console360(o: {line?: number; shadow?: boolean} = {}) {
  const ring = toon('#64E85A', {shade: 'crisp', emissive: '#45E038', emissiveIntensity: 2.2});
  const group = model(
    'prop-console-360',
    {
      body: toon('#EFEFF3', {shade: 'crisp', rim: 0.9, highlight: 0.25}),
      trim: toon('#C6CCD6', {shade: 'crisp', rim: 0.85, highlight: 0.35}),
      vent: toon('#6D7482', {shade: 'crisp', rim: 0.5}),
      ring,
    },
    {line: o.line ?? 2.2, bare: ['ring']},
  );
  if (o.shadow) group.add(contactShadow(0.32, 0.46, 0.44));
  return group;
}

export function consoleGameCube(o: {line?: number; shadow?: boolean} = {}) {
  const group = model(
    'prop-gamecube',
    {
      body: toon('#574DAE', {shade: 'crisp', rim: 0.9, highlight: 0.25}),
      lid: toon('#3D3482', {shade: 'crisp', rim: 0.8, highlight: 0.35}),
      trim: toon('#CFD2DA', {shade: 'crisp', rim: 0.65}),
      button: toon('#B8BCC8', {shade: 'crisp', rim: 0.6}),
    },
    {line: o.line ?? 2.2},
  );
  if (o.shadow) group.add(contactShadow(0.38, 0.38, 0.42));
  return group;
}

export function gamepadCtrl(o: {line?: number; glowButtons?: number} = {}) {
  const btn = toon('#E84855', {shade: 'crisp', emissive: '#FF384B', emissiveIntensity: o.glowButtons ?? 0});
  const group = model(
    'prop-gamepad',
    {
      body: toon('#353B4A', {shade: 'crisp', rim: 0.85, highlight: 0.22}),
      stick: toon('#1D202A', {shade: 'crisp', rim: 0.55}),
      dpad: toon('#1D202A', {shade: 'crisp', rim: 0.5}),
      button: btn,
    },
    {line: o.line ?? 2.2},
  );
  return {
    group,
    setGlow(v: number) {
      btn.emissiveIntensity = v * 2.8;
    },
  };
}

export function balanceBoard(o: {line?: number; shadow?: boolean} = {}) {
  const led = toon('#6EEAF5', {shade: 'crisp', emissive: '#2ED2F5', emissiveIntensity: 2.2});
  const group = model(
    'prop-balance-board',
    {
      body: toon('#F7F8FB', {shade: 'crisp', rim: 0.88, highlight: 0.25}),
      pad: toon('#DCE2EC', {shade: 'soft', rim: 0.45}),
      foot: toon('#565D6C', {shade: 'crisp', rim: 0.4}),
      led,
    },
    {line: o.line ?? 2.1, bare: ['led']},
  );
  if (o.shadow) group.add(contactShadow(0.95, 0.62, 0.42));
  return group;
}

export function kinectBar(o: {line?: number; led?: number; shadow?: boolean} = {}) {
  const led = toon('#5AE86E', {shade: 'crisp', emissive: '#38E052', emissiveIntensity: o.led ?? 2.0});
  const group = model(
    'prop-kinect',
    {
      body: toon('#1C2029', {shade: 'crisp', rim: 0.9, highlight: 0.38}),
      trim: toon('#323846', {shade: 'crisp', rim: 0.65}),
      lens: toon('#101522', {shade: 'crisp', highlight: 0.55, streaks: 0.5}),
      led,
    },
    {line: o.line ?? 2.1, bare: ['led']},
  );
  if (o.shadow) group.add(contactShadow(0.42, 0.22, 0.38));
  return {
    group,
    setLed(v: number) {
      led.emissiveIntensity = v * 2.4;
    },
  };
}

export function moveWand(orbColor = '#FF52A8', o: {line?: number; glow?: number} = {}) {
  const orb = toon(orbColor, {shade: 'soft', emissive: orbColor, emissiveIntensity: o.glow ?? 2.4, rim: 0.9});
  const group = model(
    'prop-move-wand',
    {
      body: toon('#1E222C', {shade: 'crisp', rim: 0.85, highlight: 0.3}),
      button: toon('#6E7484', {shade: 'crisp'}),
      orb,
    },
    {line: o.line ?? 2.1, bare: ['orb']},
  );
  return {
    group,
    setGlow(v: number, col?: string) {
      if (col) {
        orb.color.set(col);
        orb.emissive.set(col);
      }
      orb.emissiveIntensity = v * 2.8;
    },
  };
}

export function wiiuPad(o: {line?: number} = {}) {
  const scr = toon('#5CCBF2', {shade: 'soft', emissive: '#38B8EB', emissiveIntensity: 0.7});
  return model(
    'prop-wiiu-pad',
    {
      body: toon('#F7F8FB', {shade: 'crisp', rim: 0.92, highlight: 0.32}),
      bezel: toon('#20242E', {shade: 'crisp', rim: 0.55}),
      screen: scr,
      button: toon('#CFD5E2', {shade: 'crisp', rim: 0.6}),
    },
    {line: o.line ?? 2.1, bare: ['screen']},
  );
}

export function switchConsole(o: {line?: number} = {}) {
  const scr = toon('#4AC2EC', {shade: 'soft', emissive: '#28A8E0', emissiveIntensity: 0.85});
  const group = model(
    'prop-switch',
    {
      body: toon('#1F232C', {shade: 'crisp', rim: 0.85, highlight: 0.28}),
      screen: scr,
      joyl: toon('#26C2F0', {shade: 'crisp', rim: 0.9, highlight: 0.22}),
      joyr: toon('#FA5852', {shade: 'crisp', rim: 0.9, highlight: 0.22}),
      button: toon('#1A1D24', {shade: 'crisp'}),
    },
    {line: o.line ?? 2.1, bare: ['screen']},
  );
  const joyL: THREE.Object3D[] = [];
  const joyR: THREE.Object3D[] = [];
  group.traverse(obj => {
    if (obj.name.toLowerCase().includes('joyl')) joyL.push(obj);
    if (obj.name.toLowerCase().includes('joyr')) joyR.push(obj);
  });
  return {
    group,
    /** 0 = snapped tightly onto tablet, 1 = lifted up along vertical rail ready to click in! */
    setDetach(u: number) {
      const k = Math.max(0, Math.min(1, u));
      for (const j of joyL) j.position.y = k * 0.14;
      for (const j of joyR) j.position.y = k * 0.14;
    },
  };
}

export function vrController(o: {line?: number} = {}) {
  const led = toon('#6EEAF5', {shade: 'crisp', emissive: '#38D9F5', emissiveIntensity: 2.2});
  return model(
    'prop-vr-ctrl',
    {
      body: toon('#F4F5F8', {shade: 'crisp', rim: 0.92, highlight: 0.3}),
      face: toon('#1E222B', {shade: 'crisp', rim: 0.55}),
      button: toon('#464D5E', {shade: 'crisp'}),
      led,
    },
    {line: o.line ?? 2.1, bare: ['led']},
  );
}

export type TvMode =
  | 'off'
  | 'tennis'
  | 'bowling'
  | 'shatter'
  | 'hd'
  | 'blur'
  | 'fitness'
  | 'saber'
  | 'dance'
  | 'party'
  | 'waggle'
  | 'shooter'
  | 'privacy'
  | 'race';

function makeTvTex(mode: TvMode) {
  return canvasTexture(512, 288, ctx => {
    if (mode === 'off') {
      const g = ctx.createLinearGradient(0, 0, 512, 288);
      g.addColorStop(0, '#181C26');
      g.addColorStop(1, '#262C3B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 288);
      return;
    }
    if (mode === 'tennis' || mode === 'blur') {
      // Rich original cel-shaded tennis court (sky, stadium rim, grass, blue hardcourt, net, 2 players, ball arc, score)
      const sky = ctx.createLinearGradient(0, 0, 0, 108);
      sky.addColorStop(0, '#3C9AE8');
      sky.addColorStop(1, '#9DD8FA');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 108);
      // Soft cartoon clouds + sunny stadium crowd band
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(92, 42, 22, 0, Math.PI * 2);
      ctx.arc(118, 38, 28, 0, Math.PI * 2);
      ctx.arc(146, 44, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(390, 52, 18, 0, Math.PI * 2);
      ctx.arc(414, 48, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B6E44';
      ctx.fillRect(0, 96, 512, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 114, 512, 6);
      ctx.fillStyle = '#47A258';
      ctx.fillRect(0, 120, 512, 168);
      ctx.fillStyle = '#2E78C9';
      ctx.beginPath();
      ctx.moveTo(114, 130);
      ctx.lineTo(398, 130);
      ctx.lineTo(482, 288);
      ctx.lineTo(30, 288);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Singles sidelines, center service line, service lines
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(148, 130);
      ctx.lineTo(94, 288);
      ctx.moveTo(364, 130);
      ctx.lineTo(418, 288);
      ctx.moveTo(256, 152);
      ctx.lineTo(256, 232);
      ctx.moveTo(126, 232);
      ctx.lineTo(386, 232);
      ctx.moveTo(138, 152);
      ctx.lineTo(374, 152);
      ctx.stroke();
      // Far opponent (blue shirt) + white net with subtle mesh + near player (coral shirt) with racket
      ctx.fillStyle = '#2C498A';
      ctx.beginPath();
      ctx.arc(298, 128, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FCEBD9';
      ctx.beginPath();
      ctx.arc(298, 108, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(88, 168, 336, 22);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      for (let x = 96; x < 420; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 168);
        ctx.lineTo(x, 190);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(84, 164, 344, 6);
      // Glowing curved yellow motion arc + bright tennis ball
      ctx.strokeStyle = 'rgba(255, 240, 110, 0.72)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(212, 208);
      ctx.quadraticCurveTo(268, 116, 332, 136);
      ctx.stroke();
      ctx.fillStyle = '#EBF84B';
      ctx.strokeStyle = '#1E2430';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(334, 136, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Near player + racket
      ctx.fillStyle = '#1C2230';
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(176, 268, 28, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#F06449';
      ctx.strokeStyle = '#1C2230';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(176, 232, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FCEBD9';
      ctx.beginPath();
      ctx.arc(176, 196, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(196, 224);
      ctx.lineTo(222, 198);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(230, 188, 12, 16, 0.65, 0, Math.PI * 2);
      ctx.stroke();
      // Crisp corner scoreboard pill
      ctx.fillStyle = 'rgba(20, 26, 40, 0.86)';
      ctx.beginPath();
      ctx.roundRect(16, 14, 118, 38, 10);
      ctx.fill();
      ctx.fillStyle = '#FFE84D';
      ctx.font = '900 24px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('15  —  0', 75, 41);
      if (mode === 'blur') {
        // Simulated stretched fuzzy 480p pixel blocks + scanlines
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        for (let y = 0; y < 288; y += 6) ctx.fillRect(0, y, 512, 3);
        ctx.fillStyle = 'rgba(20,24,36,0.16)';
        for (let x = 0; x < 512; x += 8) ctx.fillRect(x, 0, 2, 288);
        ctx.fillStyle = 'rgba(232, 72, 85, 0.9)';
        ctx.beginPath();
        ctx.roundRect(360, 14, 134, 38, 10);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 24px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('480p SD', 427, 41);
      }
      return;
    }
    if (mode === 'bowling') {
      ctx.fillStyle = '#2B3A63';
      ctx.fillRect(0, 0, 512, 110);
      ctx.fillStyle = '#E6BD82';
      ctx.beginPath();
      ctx.moveTo(165, 110);
      ctx.lineTo(347, 110);
      ctx.lineTo(445, 288);
      ctx.lineTo(67, 288);
      ctx.closePath();
      ctx.fill();
      // 10 crisp white bowling pins
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i <= row; i++) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(256 + (i - row / 2) * 26, 98 + row * 12, 7, 16, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E84855';
          ctx.fillRect(250 + (i - row / 2) * 26, 89 + row * 12, 12, 4);
        }
      }
      ctx.fillStyle = '#5CE1E6';
      ctx.beginPath();
      ctx.arc(256, 232, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD23F';
      ctx.font = '900 42px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STRIKE!', 256, 56);
      return;
    }
    if (mode === 'shatter') {
      ctx.fillStyle = '#12151E';
      ctx.fillRect(0, 0, 512, 288);
      // Glitchy vertical RGB bands + dramatic spiderweb glass crack!
      const bands = ['#5CE1E6', '#FF52A8', '#FFE84D', '#FFFFFF', '#5CE1E6'];
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = bands[i % bands.length];
        ctx.globalAlpha = 0.35;
        ctx.fillRect(42 + i * 38, 0, 10 + (i % 3) * 14, 288);
      }
      ctx.globalAlpha = 1;
      const cx = 278;
      const cy = 142;
      ctx.strokeStyle = '#FFFFFF';
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + (i % 2) * 0.14;
        ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 75);
        ctx.lineTo(cx + Math.cos(a + 0.12) * 320, cy + Math.sin(a + 0.12) * 240);
        ctx.stroke();
      }
      for (const r of [24, 56, 104, 165]) {
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    if (mode === 'saber') {
      ctx.fillStyle = '#121028';
      ctx.fillRect(0, 0, 512, 288);
      ctx.strokeStyle = '#5CE1E6';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(110, 260);
      ctx.lineTo(220, 120);
      ctx.stroke();
      ctx.strokeStyle = '#FF528E';
      ctx.beginPath();
      ctx.moveTo(402, 260);
      ctx.lineTo(292, 120);
      ctx.stroke();
      ctx.fillStyle = '#FF528E';
      ctx.fillRect(202, 122, 48, 48);
      ctx.fillStyle = '#5CE1E6';
      ctx.fillRect(262, 122, 48, 48);
      return;
    }
    if (mode === 'dance') {
      const g = ctx.createLinearGradient(0, 0, 512, 288);
      g.addColorStop(0, '#FF4D94');
      g.addColorStop(0.5, '#7B3FE4');
      g.addColorStop(1, '#26C6DA');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 288);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(256, 150, 38 + i * 38, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Three energetic neon dancer silhouettes
      for (const [dx, col] of [[156, '#FFE84D'], [256, '#FFFFFF'], [356, '#5CE1E6']] as [number, string][]) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(dx, 108, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(dx - 24, 134, 48, 86, 18);
        ctx.fill();
      }
      ctx.fillStyle = '#FFE84D';
      ctx.font = '900 40px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DANCE NIGHT!', 256, 52);
      return;
    }
    if (mode === 'party') {
      ctx.fillStyle = '#FFE680';
      ctx.fillRect(0, 0, 512, 288);
      const cols = ['#FF595E', '#1982C4', '#8AC926', '#6A4C93'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.roundRect(24 + i * 118, 92, 104, 140, 18);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(76 + i * 118, 146, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1E2230';
      ctx.font = '900 42px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PARTY MINI-GAMES!', 256, 54);
      return;
    }
    if (mode === 'waggle') {
      ctx.fillStyle = '#567D9A';
      ctx.fillRect(0, 0, 512, 288);
      ctx.fillStyle = '#3B5A45';
      ctx.fillRect(0, 192, 512, 96);
      // Confused crooked little avatar spinning sideways with "???"
      ctx.save();
      ctx.translate(256, 162);
      ctx.rotate(-0.62);
      ctx.fillStyle = '#E85D4A';
      ctx.beginPath();
      ctx.roundRect(-24, -10, 48, 66, 14);
      ctx.fill();
      ctx.fillStyle = '#FCEBD9';
      ctx.beginPath();
      ctx.arc(0, -32, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#FFE84D';
      ctx.font = '900 44px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?  SHAKE AGAIN!  ?', 256, 58);
      return;
    }
    if (mode === 'shooter') {
      const g = ctx.createLinearGradient(0, 0, 0, 288);
      g.addColorStop(0, '#141924');
      g.addColorStop(0.55, '#2A3342');
      g.addColorStop(1, '#10141B');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 288);
      // Crisp sci-fi skyline + glowing orange reticle
      ctx.fillStyle = '#0D1118';
      for (let i = 0; i < 8; i++) {
        const h = 80 + ((i * 47) % 110);
        ctx.fillRect(i * 66, 200 - h, 56, h);
      }
      ctx.strokeStyle = '#FF7A2F';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(256, 144, 42, 0, Math.PI * 2);
      ctx.moveTo(202, 144);
      ctx.lineTo(310, 144);
      ctx.moveTo(256, 90);
      ctx.lineTo(256, 198);
      ctx.stroke();
      ctx.fillStyle = '#5CE1E6';
      ctx.font = '800 22px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HP 100   |   HD', 20, 34);
      return;
    }
    if (mode === 'privacy') {
      ctx.fillStyle = '#151926';
      ctx.fillRect(0, 0, 512, 288);
      ctx.strokeStyle = '#E84855';
      ctx.lineWidth = 6;
      ctx.strokeRect(18, 18, 476, 252);
      ctx.fillStyle = '#E84855';
      ctx.beginPath();
      ctx.arc(62, 54, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 32px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('REC  ·  SENSOR ACTIVE', 88, 65);
      // Stylized couch wireframe box
      ctx.strokeStyle = 'rgba(92, 225, 230, 0.7)';
      ctx.lineWidth = 4;
      ctx.strokeRect(142, 122, 228, 112);
      ctx.fillStyle = '#5CE1E6';
      ctx.font = '800 22px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LIVING ROOM', 256, 185);
      return;
    }
    if (mode === 'race') {
      ctx.fillStyle = '#4BA3E3';
      ctx.fillRect(0, 0, 512, 116);
      ctx.fillStyle = '#549E5A';
      ctx.fillRect(0, 116, 512, 172);
      ctx.fillStyle = '#3B4252';
      ctx.beginPath();
      ctx.moveTo(192, 116);
      ctx.lineTo(320, 116);
      ctx.lineTo(445, 288);
      ctx.lineTo(67, 288);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFE84D';
      ctx.lineWidth = 6;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.moveTo(256, 116);
      ctx.lineTo(256, 288);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#E84855';
      ctx.beginPath();
      ctx.roundRect(210, 198, 92, 54, 14);
      ctx.fill();
      return;
    }
    // fitness / hd generic crisp original graphic
    const g = ctx.createLinearGradient(0, 0, 0, 288);
    g.addColorStop(0, mode === 'hd' ? '#1E3A6E' : '#8AD8C0');
    g.addColorStop(1, mode === 'hd' ? '#F29A62' : '#EBF5D8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 288);
    if (mode === 'hd') {
      ctx.fillStyle = '#FDE4A6';
      ctx.beginPath();
      ctx.arc(360, 86, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#253D63';
      ctx.beginPath();
      ctx.moveTo(0, 230);
      ctx.lineTo(140, 130);
      ctx.lineTo(280, 200);
      ctx.lineTo(410, 118);
      ctx.lineTo(512, 190);
      ctx.lineTo(512, 288);
      ctx.lineTo(0, 288);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5CE1E6';
      ctx.beginPath();
      ctx.roundRect(356, 14, 140, 38, 10);
      ctx.fill();
      ctx.fillStyle = '#121826';
      ctx.font = '900 24px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CRISP HD', 426, 41);
    } else {
      ctx.fillStyle = '#1D4D4F';
      ctx.font = '900 44px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BALANCE FIT', 256, 98);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(126, 144, 260, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#5CE1E6';
      ctx.beginPath();
      ctx.arc(256, 162, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }).tex;
}

const TV_TEX: Partial<Record<TvMode, THREE.CanvasTexture>> = {};
export function flatTv(initial: TvMode = 'tennis', line = 2.3) {
  const get = (m: TvMode) => (TV_TEX[m] ??= makeTvTex(m));
  const initTex = get(initial);
  const scrMat = toon('#ffffff', {map: initTex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.62});
  scrMat.emissiveMap = initTex;
  const led = toon('#6EEAF5', {shade: 'crisp', emissive: '#38D9F5', emissiveIntensity: 2.0});
  const group = model(
    'prop-tv-flat',
    {
      bezel: toon('#1D212B', {shade: 'crisp', rim: 0.75, highlight: 0.25}),
      stand: toon('#3A4150', {shade: 'crisp', rim: 0.7, highlight: 0.3}),
      screen: toon('#12151E', {shade: 'soft'}),
      led,
    },
    {line, bare: ['screen', 'led']},
  );
  // Crisp UV-mapped canvas plane mounted flush on the front screen (+Z = +0.064, y = 0.89)
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 1.16), scrMat);
  plane.position.set(0, 0.89, 0.065);
  plane.userData.noOutline = true;
  group.add(plane);
  return {
    group,
    setMode(m: TvMode) {
      const tex = get(m);
      scrMat.map = tex;
      scrMat.emissiveMap = tex;
      scrMat.emissiveIntensity = m === 'off' ? 0.04 : m === 'shatter' ? 0.85 : 0.62;
      scrMat.needsUpdate = true;
    },
  };
}

/** Stylized cel-shaded ocean shark swimming toward +Z (for S18 Red vs Blue Ocean).
 *  Label placard is double-faced (never mirrored!) and stored on `group.userData.tag` so callers
 *  can keep it facing the camera as the shark circles. */
export function shark(color = '#445268', label?: string, line = 2.4) {
  const group = model(
    'prop-shark',
    {
      body: toon(color, {shade: 'crisp', rim: 0.9, highlight: 0.22}),
      eye: toon('#12141C', {shade: 'crisp'}),
    },
    {line},
  );
  if (label) {
    const {tex} = canvasTexture(320, 96, ctx => {
      ctx.fillStyle = '#191D2A';
      ctx.beginPath();
      ctx.roundRect(6, 6, 308, 84, 18);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 46px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 160, 50);
    });
    const tagMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.72, side: THREE.FrontSide});
    tagMat.emissiveMap = tex;
    const tag = new THREE.Group();
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.44), tagMat);
    front.position.z = 0.012;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.44), tagMat);
    back.position.z = -0.012;
    back.rotation.y = Math.PI;
    front.userData.noOutline = true;
    back.userData.noOutline = true;
    tag.add(front, back);
    tag.position.set(0, 1.48, 0.0);
    group.add(tag);
    group.userData.tag = tag;
  }
  return group;
}

/** Sleek smartphone prop with crisp emissive canvas screen (S58, S61, S88, S89, S94). */
export function smartphone(screen: 'home' | 'race' | 'ar' | 'glow' | 'game' = 'home', scale = 1, line = 1.8) {
  const {tex} = canvasTexture(160, 300, ctx => {
    const g = ctx.createLinearGradient(0, 0, 0, 300);
    if (screen === 'race') {
      g.addColorStop(0, '#3C9AE8');
      g.addColorStop(1, '#3B4252');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 300);
      ctx.fillStyle = '#4CA65A';
      ctx.fillRect(0, 96, 160, 204);
      ctx.fillStyle = '#363D4D';
      ctx.beginPath();
      ctx.moveTo(52, 96);
      ctx.lineTo(108, 96);
      ctx.lineTo(150, 300);
      ctx.lineTo(10, 300);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E84855';
      ctx.beginPath();
      ctx.roundRect(58, 212, 44, 52, 10);
      ctx.fill();
    } else if (screen === 'ar') {
      g.addColorStop(0, '#6AD4A8');
      g.addColorStop(1, '#4EA8DE');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 300);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(80, 195, 22 + i * 24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(80, 132, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E84855';
      ctx.beginPath();
      ctx.arc(80, 195, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (screen === 'glow') {
      g.addColorStop(0, '#5CE1E6');
      g.addColorStop(1, '#2D5DA1');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 300);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '800 44px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('9:41', 80, 95);
    } else {
      g.addColorStop(0, '#1B3A6B');
      g.addColorStop(1, '#4682B4');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 300);
      const ic = ['#5CE1E6', '#FF6B6B', '#FFD93D', '#6BCB77', '#9B72CF', '#FF9F45', '#4D96FF', '#FF78C4'];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = ic[(r * 3 + c) % ic.length];
          ctx.beginPath();
          ctx.roundRect(18 + c * 44, 34 + r * 52, 34, 34, 8);
          ctx.fill();
        }
      }
    }
  });
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.27, 0.018), toon('#1D212B', {shade: 'crisp', rim: 0.9, highlight: 0.4}));
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.276, 0.012), toon('#CFD5E0', {shade: 'crisp', rim: 0.85}));
  const sMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.95});
  sMat.emissiveMap = tex;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22), sMat);
  scr.position.z = 0.0105;
  scr.userData.noOutline = true;
  const home = new THREE.Mesh(new THREE.CircleGeometry(0.011, 14), toon('#3A4152', {shade: 'crisp'}));
  home.position.set(0, -0.122, 0.0105);
  home.userData.noOutline = true;
  g.add(body, trim, scr, home);
  g.scale.setScalar(scale);
  return outline(shadows(g), line);
}

/** Crisp tablet prop (S62 grandpa on tablet). */
export function tablet(scale = 1, line = 1.9) {
  const {tex} = canvasTexture(300, 220, ctx => {
    const g = ctx.createLinearGradient(0, 0, 300, 220);
    g.addColorStop(0, '#3AAFA9');
    g.addColorStop(1, '#2B7A78');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 300, 220);
    const cols = ['#FFE66D', '#FF6B6B', '#5CE1E6', '#FFFFFF'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = cols[(r + c) % cols.length];
        ctx.beginPath();
        ctx.roundRect(24 + c * 66, 28 + r * 58, 52, 44, 10);
        ctx.fill();
      }
    }
  });
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.02), toon('#232836', {shade: 'crisp', rim: 0.85}));
  const sMat = toon('#ffffff', {map: tex, shade: 'soft', emissive: '#ffffff', emissiveIntensity: 0.82});
  sMat.emissiveMap = tex;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.21), sMat);
  scr.position.z = 0.0115;
  scr.userData.noOutline = true;
  g.add(body, scr);
  g.scale.setScalar(scale);
  return outline(shadows(g), line);
}

/** Clean typographic retail console box (no copied logos!). */
export function consoleBox(title: string, bg: string, accent: string, w = 0.42, h = 0.30, d = 0.14, line = 1.8) {
  const {tex} = canvasTexture(320, 240, ctx => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 320, 240);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 320, 42);
    const isLight = bg === '#F5F7FA' || bg === '#EAECEF' || bg === '#D8DCE2';
    ctx.fillStyle = isLight ? '#181E2B' : '#FFFFFF';
    ctx.font = '900 84px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 160, 134);
    ctx.fillStyle = accent;
    ctx.font = '800 22px "Barlow Condensed", sans-serif';
    ctx.fillText('HOME CONSOLE', 160, 202);
  });
  const sideMat = toon(bg, {shade: 'crisp', rim: 0.7});
  const faceMat = toon('#ffffff', {map: tex, shade: 'crisp', rim: 0.4, emissive: '#ffffff', emissiveIntensity: 0.28});
  faceMat.emissiveMap = tex;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, toon(accent, {shade: 'crisp'}), sideMat, faceMat, sideMat]);
  return outline(shadows(box), line);
}

/** Slim game-case box with crisp colored cover band (S53, S65, S66). */
export function gameBox(title: string, color: string, banner = '#F4F5F8', w = 0.16, h = 0.23, d = 0.025) {
  const {tex} = canvasTexture(160, 230, ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 160, 230);
    ctx.fillStyle = banner;
    ctx.fillRect(0, 0, 160, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(80, 126, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#181C26';
    ctx.lineWidth = 5;
    ctx.font = '900 28px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(title, 80, 188);
    ctx.fillText(title, 80, 188);
  });
  const s = toon(banner, {shade: 'crisp'});
  const f = toon('#ffffff', {map: tex, shade: 'crisp'});
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [s, s, s, s, f, s]);
}

/** Shiny cel-shaded gold coin (S30/S31). */
export function goldCoin(r = 0.14) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.036, 20), toon('#F2C230', {shade: 'crisp', rim: 0.95, highlight: 0.55}));
  c.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.012, 8, 20), toon('#C89218', {shade: 'crisp'}));
  rim.position.z = 0.018;
  g.add(c, rim);
  return outline(shadows(g), 1.6);
}

/** Blocky retro low-poly character for S16 graphics-morph comparison. */
export function blockyAvatar() {
  const g = new THREE.Group();
  const skin = toon('#F2D0B4', {shade: 'crisp'});
  const blue = toon('#3B6EA5', {shade: 'crisp'});
  const dark = toon('#2E3442', {shade: 'crisp'});
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), skin);
  head.position.y = 1.18;
  // Retro pixel-blocky hair cap + square eyes & mouth on front (+Z) face!
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.14, 0.47), toon('#3E281B', {shade: 'crisp'}));
  hair.position.set(0, 1.38, 0);
  const eyeMat = toon('#1A1D26', {shade: 'crisp'});
  for (const ex of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.02), eyeMat);
    eye.position.set(ex, 1.19, 0.22);
    eye.userData.noOutline = true;
    g.add(eye);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.02), eyeMat);
  mouth.position.set(0, 1.07, 0.22);
  mouth.userData.noOutline = true;
  g.add(hair, mouth);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.28), blue);
  torso.position.y = 0.68;
  for (const sx of [-0.34, 0.34]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), blue);
    arm.position.set(sx, 0.68, 0);
    g.add(arm);
  }
  for (const sx of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.19), dark);
    leg.position.set(sx, 0.21, 0);
    g.add(leg);
  }
  g.add(head, torso);
  return outline(shadows(g), 2.4);
}
