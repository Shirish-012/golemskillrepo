// Skinning helpers for the giant-nail Sculta models (models/nail.mjs -> public/models/*.glb)
// plus kit vehicles reused for ministry sedans and background factory-road traffic.
// Every material uses toon() from the kit; unmapped material names show magenta on purpose.
import * as THREE from 'three';
import {contactShadow, model} from '@kit/world/models';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';

/**
 * Colossal 5.2 m sculpted steel nail lying horizontally along X:
 * head flange (r = 0.56) at x = -2.55 resting on y = 0, grip grooves around x = -1.7,
 * four-faceted diamond point at x = +2.65, axis centreline at y = 0.56.
 *
 * When `rusty` is false (courtyard / factory / scale), the conformal `rust` patches are skinned
 * identically to brushed steel so the fresh nail gleams cleanly. When `rusty` is true (meadow
 * finale), they take warm weathered burnt-orange rust on oxidized slate iron!
 */
/** Hand-painted muted mottled Ghibli-style rust texture (blends organically with oxidized iron). */
function rustTexture() {
  const {tex} = canvasTexture(256, 256, ctx => {
    ctx.fillStyle = '#925238';
    ctx.fillRect(0, 0, 256, 256);
    const cols = ['#7A422C', '#9E5C40', '#A86747', '#864A32', '#6E3C2A'];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
      ctx.globalAlpha = 0.45 + rand() * 0.4;
      ctx.beginPath();
      ctx.ellipse(rand() * 256, rand() * 256, 5 + rand() * 20, 4 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function giantNail(o: {rusty?: boolean; hot?: boolean; line?: number; shadow?: boolean} = {}) {
  const rusty = o.rusty ?? false;
  const hot = o.hot ?? false;
  const steelMat = hot
    ? toon('#C8C2C6', {shade: 'crisp', rim: 1.0, highlight: 0.45, emissive: '#FF5A1F', emissiveIntensity: 0.35})
    : rusty
      ? toon('#7F7472', {shade: 'crisp', rim: 0.85, highlight: 0.18})
      : toon('#C6CEDB', {shade: 'crisp', rim: 1.0, highlight: 0.42});
  const collarMat = hot
    ? toon('#7F6D72', {shade: 'crisp', rim: 0.85, highlight: 0.3, emissive: '#FF4514', emissiveIntensity: 0.28})
    : rusty
      ? toon('#635958', {shade: 'crisp', rim: 0.65, highlight: 0.12})
      : toon('#6E788C', {shade: 'crisp', rim: 0.9, highlight: 0.28});
  const rustHidden = toon('#000000');
  const rustMat = rusty
    ? toon('#ffffff', {map: rustTexture(), shade: 'soft', rim: 0.55})
    : rustHidden;

  const group = model(
    'prop-giant-nail',
    {
      steel: steelMat,
      collar: collarMat,
      rust: rustMat,
    },
    {line: o.line ?? 2.6, bare: ['rust']},
  );
  // Hide the conformal rust patch shells completely when fresh so zero subtle z-seam speckles appear!
  if (!rusty) {
    group.traverse(obj => {
      if ((obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).material === rustHidden) {
        obj.visible = false;
      }
    });
  }
  if (o.shadow !== false) {
    const cs = contactShadow(5.4, 1.35, 0.46);
    cs.position.set(0.05, 0.03, 0);
    group.add(cs);
  }
  return group;
}

export interface FloorScaleRig {
  group: THREE.Group;
  /** Set pointer angle from u in [0 .. 1.15]: 0 = 0 mark, 0.88 = MAX, >0.95 = pinned into red overload! */
  setNeedle(u: number): void;
  /** Shake the dial head subtly when overloaded. */
  setOverload(v: number): void;
}

/**
 * Heavy industrial dial platform floor scale (2.44 x 1.72 m base, deck top at y = 0.29,
 * dial centre at (0, 2.08, -0.80) facing +Z). Includes a crisp high-res canvas dial face
 * (0 .. MAX with crimson overload band, NO invented weights!) and an animated 3D red pointer.
 */
export function floorScale(line = 2.6): FloorScaleRig {
  const group = model(
    'prop-scale',
    {
      base: toon('#313E4C', {shade: 'crisp', rim: 0.72, highlight: 0.16}),
      steel: toon('#B8C1CE', {shade: 'crisp', rim: 0.9, highlight: 0.36}),
      body: toon('#39545A', {shade: 'crisp', rim: 0.82, highlight: 0.2}),
      brass: toon('#DFA947', {shade: 'crisp', rim: 0.95, highlight: 0.42}),
      dial: toon('#FBF6E8', {shade: 'soft', rim: 0.35}),
    },
    {line, bare: ['dial']},
  );
  group.add(contactShadow(2.7, 2.0, 0.5));

  // High-res dial graphic disc sitting cleanly inside the brass bezel at z = -0.790 facing +Z
  const {tex} = canvasTexture(512, 512, ctx => {
    const cx = 256;
    const cy = 256;
    const R = 244;
    ctx.fillStyle = '#FBF6E8';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric rings
    ctx.strokeStyle = '#D7CEBA';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 18, 0, Math.PI * 2);
    ctx.stroke();

    // Overload red arc from +25 deg to +65 deg (right-lower quadrant, 135 deg -> +135 deg clock sweep)
    // Dial runs from -225 deg (7:30 = 0) clockwise to +45 deg (4:30 = OVERLOAD MAX)
    const a0 = (135 * Math.PI) / 180; // 7:30 on canvas (y down)
    const span = (270 * Math.PI) / 180; // 270 deg clockwise sweep to 4:30
    ctx.strokeStyle = '#E0434B';
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 40, a0 + span * 0.78, a0 + span * 1.03);
    ctx.stroke();

    // Tick marks (24 ticks around the 270 deg arc)
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const a = a0 + f * span;
      const major = i % 4 === 0;
      const rIn = major ? R - 68 : R - 48;
      const rOut = R - 20;
      ctx.strokeStyle = f > 0.78 ? '#C92B36' : '#1F2332';
      ctx.lineWidth = major ? 9 : 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      ctx.stroke();
    }

    // Crisp labels: 0 on bottom-left, WEIGHT centre, MAX on bottom-right (no invented units!)
    ctx.fillStyle = '#1E2230';
    ctx.font = '800 44px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', cx - 118, cy + 114);
    ctx.fillStyle = '#C92B36';
    ctx.font = '900 48px "Barlow Condensed", sans-serif';
    ctx.fillText('MAX', cx + 106, cy + 112);

    ctx.fillStyle = '#4B5568';
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.fillText('WEIGHT', cx, cy - 86);
    ctx.fillText('SCALE', cx, cy + 154);
  });
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.475, 48),
    toon('#ffffff', {map: tex, shade: 'soft', rim: 0.1}),
  );
  face.position.set(0, 2.08, -0.788);
  face.userData.noOutline = true;
  group.add(face);

  // Red overload warning lamp on top of dial housing
  const warnMat = toon('#D63A3A', {shade: 'crisp', emissive: '#FF3B2F', emissiveIntensity: 0});
  const warnBulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), warnMat);
  warnBulb.position.set(0, 2.68, -0.94);
  const warnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 16), toon('#2A2E3A', {shade: 'crisp'}));
  warnBase.position.set(0, 2.63, -0.94);
  const warnGrp = new THREE.Group();
  warnGrp.add(warnBase, warnBulb);
  outline(warnGrp, 2.0);
  group.add(warnGrp);

  // 3D crimson pointer needle pivoted at dial centre (0, 2.08, -0.772)
  const pivot = new THREE.Group();
  pivot.position.set(0, 2.08, -0.772);
  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.37, 0.016),
    toon('#DF343E', {shade: 'crisp', rim: 0.5, highlight: 0.2}),
  );
  hand.position.set(0, 0.145, 0);
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.11, 0.016),
    toon('#1E2230', {shade: 'crisp'}),
  );
  tail.position.set(0, -0.055, 0);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.026, 20),
    toon('#DFA947', {shade: 'crisp', highlight: 0.4}),
  );
  cap.rotation.x = Math.PI / 2;
  pivot.add(hand, tail, cap);
  outline(pivot, 1.8);
  group.add(pivot);

  const setNeedle = (u: number) => {
    // Three.js +Z rotation is counter-clockwise; dial zero is +135 deg (+3*PI/4 from +Y)
    // Sweeps clockwise (-rotation.z) through 270 deg (-3*PI/2) to -135 deg at u = 1.0,
    // and pins past MAX to -148 deg at u = 1.1!
    const clamped = Math.max(-0.04, Math.min(1.16, u));
    pivot.rotation.z = (135 * Math.PI) / 180 - clamped * ((270 * Math.PI) / 180);
  };
  setNeedle(0);

  return {
    group,
    setNeedle,
    setOverload(v: number) {
      warnMat.emissiveIntensity = Math.max(0, v) * 3.4;
    },
  };
}

/**
 * Heavy industrial cast-iron nail-stamping press (output chute faces +Z).
 * Built in Sculta (`prop-press`); returns group + visual pump/vibrate helper.
 */
export function nailPress(accent = '#FF8A3D', line = 2.5) {
  const group = model(
    'prop-press',
    {
      body: toon('#3E5D57', {shade: 'crisp', rim: 0.85, highlight: 0.18}),
      metal: toon('#C6CEDB', {shade: 'crisp', rim: 0.92, highlight: 0.38}),
      trim: toon('#2A303D', {shade: 'crisp', rim: 0.55}),
      chute: toon('#A9B3C2', {shade: 'crisp', rim: 0.85, highlight: 0.28}),
      accent: toon(accent, {shade: 'crisp', rim: 0.85, highlight: 0.2}),
    },
    {line},
  );
  group.add(contactShadow(2.05, 1.55, 0.48));
  return group;
}

/** Bureaucratic turned-wood rubber hand stamp (resting on y = 0, height 0.27 m). */
export function handStamp(line = 2.2) {
  return model(
    'prop-stamp',
    {
      rubber: toon('#C8323B', {shade: 'crisp', rim: 0.55}),
      wood: toon('#8E5531', {shade: 'crisp', rim: 0.85, highlight: 0.25}),
      brass: toon('#DFA947', {shade: 'crisp', rim: 0.9, highlight: 0.42}),
    },
    {line},
  );
}

/** Carpenter's claw hammer (hickory handle along +Y 0..0.37 m, steel head along +-Z at y = 0.36). */
export function clawHammer(line = 2.2) {
  return model(
    'prop-hammer',
    {
      wood: toon('#C48D52', {shade: 'crisp', rim: 0.8, highlight: 0.2}),
      steel: toon('#4C5465', {shade: 'crisp', rim: 0.95, highlight: 0.4}),
    },
    {line},
  );
}

/** Wooden craftsman's open carry toolbox with small visible tools inside. */
export function carpenterToolbox() {
  const g = new THREE.Group();
  const wood = toon('#9B6436', {shade: 'crisp', rim: 0.72});
  const darkWood = toon('#744723', {shade: 'crisp', rim: 0.55});
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.24), wood);
  box.position.y = 0.095;
  const endL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.31, 0.24), darkWood);
  endL.position.set(-0.22, 0.155, 0);
  const endR = endL.clone();
  endR.position.x = 0.22;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 12), toon('#CFA16A', {shade: 'crisp'}));
  handle.rotation.z = Math.PI / 2;
  handle.position.y = 0.28;
  // Steel hand saw blade peeking out of toolbox
  const saw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.01), toon('#BAC3D1', {shade: 'crisp', highlight: 0.35}));
  saw.position.set(0.02, 0.20, 0.04);
  saw.rotation.z = 0.14;
  // Wooden square handle
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 0.026), toon('#C84D38', {shade: 'crisp'}));
  grip.position.set(-0.14, 0.21, 0.04);
  g.add(box, endL, endR, handle, saw, grip);
  return outline(shadows(g), 2.1);
}
