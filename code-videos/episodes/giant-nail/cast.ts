// The cast of giant-nail on the kit mascot rig — matching the exact clean, crisp character
// craft of long-walk and slow-train (faceRes 2048, line 3.1-3.2, fullShort crowns, warm SKIN
// tones, unobstructed anime eyes with zero blocking glasses, and official kit polar-angle
// moustaches & lanyards). Never uses the long-form host's cream hoodie + scarf.
//
// Motion helpers are pure deterministic functions of story time s.
import * as THREE from 'three';
import {Outfit, mix} from '@kit/theme';
import {SKIN, apron, dress, hair} from '@kit/world/cast';
import {Garment, Mascot, MascotOptions} from '@kit/world/mascot';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';

const HEAD_Y = 0.27;
const fill = (ctx: CanvasRenderingContext2D, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 256);
};

// ------------------------------------------------------------------ custom garments (512 x 256)
/** Soviet-retro double-breasted ministry bureaucrat jacket with crimson tie & breast pocket. */
const ministrySuit: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  // Crisp shirt V-opening
  ctx.fillStyle = '#F2EFE6';
  ctx.beginPath();
  ctx.moveTo(220, 0);
  ctx.lineTo(292, 0);
  ctx.lineTo(256, 108);
  ctx.closePath();
  ctx.fill();
  // Crimson tie
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.moveTo(248, 4);
  ctx.lineTo(264, 4);
  ctx.lineTo(269, 86);
  ctx.lineTo(256, 104);
  ctx.lineTo(243, 86);
  ctx.closePath();
  ctx.fill();
  // Broad notched lapels
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.36);
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(256 + s * 38, 0);
    ctx.lineTo(256 + s * 52, 54);
    ctx.lineTo(256 + s * 14, 114);
    ctx.stroke();
  }
  // Double-breasted buttons
  ctx.fillStyle = '#20222B';
  for (const y of [134, 184]) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(256 + s * 22, y, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Small white pocket square
  ctx.fillStyle = '#FAF8F2';
  ctx.fillRect(298, 92, 34, 10);
};

/** Factory manager jacket: tailored olive-slate coat, gold tie, brass director badge. */
const managerSuit: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#FAF5E8';
  ctx.beginPath();
  ctx.moveTo(216, 0);
  ctx.lineTo(296, 0);
  ctx.lineTo(256, 116);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#DFA947';
  ctx.beginPath();
  ctx.moveTo(247, 4);
  ctx.lineTo(265, 4);
  ctx.lineTo(271, 90);
  ctx.lineTo(256, 112);
  ctx.lineTo(241, 90);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.32);
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(256 + s * 42, 0);
    ctx.lineTo(256 + s * 8, 122);
    ctx.lineTo(256 + s * 8, 256);
    ctx.stroke();
  }
  // Gold manager lapel badge on left chest
  ctx.fillStyle = '#FF8A3D';
  ctx.beginPath();
  ctx.arc(306, 98, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFD25A';
  ctx.lineWidth = 4;
  ctx.stroke();
};

/** Factory worker: rugged denim overalls with brass clasps over a work shirt. */
function workerOveralls(overallColor: string): Garment {
  return (ctx, f) => {
    fill(ctx, f.hoodie);
    // Horizontal subtle work-shirt weave lines
    ctx.fillStyle = mix(f.hoodie, '#000000', 0.08);
    for (let y = 18; y < 240; y += 26) ctx.fillRect(0, y, 512, 6);
    // Denim bib
    ctx.fillStyle = overallColor;
    ctx.fillRect(190, 82, 132, 174);
    ctx.fillRect(0, 198, 512, 58);
    // Straps
    ctx.fillRect(196, 0, 26, 90);
    ctx.fillRect(290, 0, 26, 90);
    // Contrast stitching
    ctx.strokeStyle = '#E5B85C';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(194, 86, 124, 166);
    // Bib pocket + brass buttons
    ctx.fillStyle = mix(overallColor, '#000000', 0.14);
    ctx.fillRect(218, 114, 76, 52);
    ctx.strokeRect(218, 114, 76, 52);
    ctx.fillStyle = '#EAB84A';
    for (const x of [209, 303]) {
      ctx.beginPath();
      ctx.arc(x, 90, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

/** Carpenter: warm brick-plaid flannel shirt under a tan leather apron with ruler & pencil. */
const carpenterGarment: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  // Warm plaid pattern
  ctx.fillStyle = mix(f.hoodie, '#1E1418', 0.28);
  for (let x = 0; x < 512; x += 44) ctx.fillRect(x, 0, 14, 256);
  for (let y = 0; y < 256; y += 44) ctx.fillRect(0, y, 512, 12);
  ctx.fillStyle = 'rgba(255, 224, 165, 0.25)';
  for (let x = 22; x < 512; x += 44) ctx.fillRect(x, 0, 4, 256);
  // Leather carpenter's apron bib
  ctx.fillStyle = '#B57B45';
  ctx.beginPath();
  ctx.moveTo(202, 58);
  ctx.lineTo(310, 58);
  ctx.lineTo(324, 256);
  ctx.lineTo(188, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6E4521';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 8;
  for (const [x0, x1] of [[212, 152], [300, 360]]) {
    ctx.beginPath();
    ctx.moveTo(x0, 62);
    ctx.lineTo(x1, 0);
    ctx.stroke();
  }
  // Front tool pouch with yellow folding ruler & carpenter pencil peeking out
  ctx.fillStyle = '#8F5B2E';
  ctx.fillRect(216, 134, 80, 56);
  ctx.strokeRect(216, 134, 80, 56);
  ctx.fillStyle = '#F4C644';
  ctx.fillRect(228, 108, 14, 30);
  ctx.fillStyle = '#D9433B';
  ctx.fillRect(256, 112, 10, 26);
};

// ------------------------------------------------------------------ 3D costume extras
function fullShort(m: Mascot, color: string) {
  hair(m, color, 'short');
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.318, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.29),
    toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide}),
  );
  cap.position.y = HEAD_Y;
  cap.scale.set(1.04, 0.97, 1);
  m.head.add(cap);
}

/** Official GOLDEN HOUR two-lobed moustache curved right onto the face surface (polar 106 deg). */
function tidyMoustache(m: Mascot, color: string) {
  const solid = toon(color, {shade: 'crisp', rim: 1});
  for (const s of [-1, 1]) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 10), solid);
    lobe.scale.set(1.65, 0.56, 0.62);
    const th = (106 * Math.PI) / 180;
    const ph = s * 0.16;
    lobe.position.set(
      Math.sin(ph) * Math.sin(th) * 0.302 * 1.04,
      HEAD_Y + Math.cos(th) * 0.302 * 0.97,
      Math.cos(ph) * Math.sin(th) * 0.302,
    );
    lobe.rotation.set(0, s * 0.16, -s * 0.28);
    m.head.add(lobe);
  }
}

/** Ministry ID pass lanyard (same clean silhouette as long-walk's duty manager). */
function lanyard(m: Mascot, color: string) {
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 6, 30, Math.PI), toon(color, {shade: 'crisp'}));
  cord.rotation.set(Math.PI / 2 + 1.2, 0, Math.PI);
  cord.position.set(0, 0.36, 0.05);
  const {tex} = canvasTexture(64, 96, ctx => {
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, 64, 96);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 22);
    ctx.fillStyle = '#9AA6B8';
    ctx.fillRect(12, 32, 40, 34);
    ctx.fillStyle = '#2C3040';
    ctx.fillRect(10, 74, 44, 6);
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.01), toon('#ffffff', {map: tex, shade: 'crisp'}));
  card.position.set(0, 0.2, 0.205);
  card.rotation.x = -0.12;
  m.torso.add(cord, card);
}

/** Heavy leather factory work gloves. */
function workGloves(m: Mascot, color = '#6E4A2E') {
  const mat = toon(color, {shade: 'crisp', rim: 0.55});
  for (const h of [m.hands.L, m.hands.R]) {
    h.material = mat;
    for (const c of h.children) {
      if ((c as THREE.Mesh).isMesh && !c.userData.isOutline) (c as THREE.Mesh).material = mat;
    }
  }
}

// ------------------------------------------------------------------ cast constructors
const base = (o: Partial<MascotOptions> & {outfit: Outfit}): MascotOptions => ({scarf: false, faceRes: 2048, line: 3.2, ...o});

/** Ministry bureaucrat official (0 = senior silver-haired chief like long-walk's manager, 1 = deputy). */
export function official(i = 0) {
  const senior = i % 2 === 0;
  return new Mascot(
    base({
      outfit: dress(senior ? SKIN[2] : SKIN[3], senior ? '#2B3656' : '#354A5E', '#2A3042', '#26252B', senior ? '#C9383E' : '#E0A838'),
      garment: ministrySuit,
      extras: m => {
        fullShort(m, senior ? '#B9B6B0' : '#2E221D');
        lanyard(m, senior ? '#C9383E' : '#2E5B88');
        if (senior) tidyMoustache(m, '#B9B6B0');
      },
    }),
  );
}

/** Clever factory manager (sleek dark fullShort hair — no cap shading eyes! — olive suit & gold tie). */
export function manager() {
  return new Mascot(
    base({
      outfit: dress(SKIN[2], '#3E5446', '#2D3A32', '#262320', '#DFA947'),
      garment: managerSuit,
      extras: m => {
        fullShort(m, '#35261F');
      },
    }),
  );
}

const WORKER_SHIRTS = ['#EFE8D8', '#D8E3EC', '#DAE3D4', '#F0DDD2'];
const WORKER_DENIM = ['#2F4B70', '#2A4364', '#38577A', '#2D455E'];
const HARDHATS = ['#EBB538', '#E07A38', '#EBB538', '#E3A432'];

/** Factory workers in denim overalls, crisp hardhats with full hair underneath, and leather gloves. */
export function worker(i: number) {
  const denim = WORKER_DENIM[i % WORKER_DENIM.length];
  return new Mascot(
    base({
      outfit: dress([SKIN[4], SKIN[1], SKIN[5], SKIN[2]][i % 4], WORKER_SHIRTS[i % WORKER_SHIRTS.length], denim, '#3E2B1E', '#E5B85C'),
      garment: workerOveralls(denim),
      hat: 'hardhat',
      hatColor: HARDHATS[i % HARDHATS.length],
      line: 3.1,
      extras: m => {
        hair(m, ['#2A1F1A', '#6A492C', '#1D1A18', '#523A24'][i % 4], 'short');
        workGloves(m, '#6A482B');
      },
    }),
  );
}

/** Friendly neighborhood carpenter (cozy knit beanie — clean eyes, no cap scale hack! — plaid shirt & leather apron). */
export function carpenter() {
  return new Mascot(
    base({
      outfit: dress(SKIN[3], '#B8523E', '#48413A', '#4A311E', '#A8723E'),
      garment: carpenterGarment,
      hat: 'beanie',
      hatColor: '#6B4E3B',
      extras: m => {
        hair(m, '#4A3424', 'short');
        apron(m, '#A8723E');
        tidyMoustache(m, '#4A3424');
      },
    }),
  );
}

// ------------------------------------------------------------------ deterministic motion & hand props
/** Keep shoes level after posing joints directly (matches long-walk/cast.ts). */
function levelFeet(m: Mascot) {
  for (const [hip, kn] of [[m.j.hipL, m.j.knL], [m.j.hipR, m.j.knR]] as const) {
    const shoe = kn.children.find(c => (c as THREE.Mesh).isMesh && c.position.y < -0.2) as THREE.Mesh | undefined;
    if (shoe) shoe.rotation.x = -(hip.rotation.x + kn.rotation.x) * 0.9;
  }
}

/** Walk cycle from distance d (m), pure function of time. */
export function gait(m: Mascot, d: number, amp = 1, o: {armL?: boolean; armR?: boolean} = {}) {
  const ph = (d / 0.74) * Math.PI * 2;
  const s = Math.sin(ph) * 0.55 * amp;
  m.j.hipL.rotation.set(s, 0, 0.03);
  m.j.hipR.rotation.set(-s, 0, -0.03);
  m.j.knL.rotation.set(Math.max(0, -Math.sin(ph)) * 0.72 * amp, 0, 0);
  m.j.knR.rotation.set(Math.max(0, Math.sin(ph)) * 0.72 * amp, 0, 0);
  if (o.armL !== false) {
    m.j.shL.rotation.set(0.05 - s * 0.8, 0, 0.14);
    m.j.elL.rotation.set(-0.18 - 0.35 * amp, 0, 0);
  }
  if (o.armR !== false) {
    m.j.shR.rotation.set(0.05 + s * 0.8, 0, -0.14);
    m.j.elR.rotation.set(-0.18 - 0.35 * amp, 0, 0);
  }
  m.body.position.set(0, Math.abs(Math.cos(ph)) * 0.03 * amp, 0);
  m.torso.rotation.set(0.06 * amp, s * 0.12, 0);
  levelFeet(m);
}

/** Deterministic rhythmic applause pose for cheering officials. */
export function clapPose(m: Mascot, t: number, phase = 0) {
  const c = Math.abs(Math.sin((t + phase) * 8.5));
  m.setPose('rest');
  m.torso.rotation.set(-0.04, 0, Math.sin((t + phase) * 4.2) * 0.03);
  m.j.shL.rotation.set(-1.18, 0, -0.22 + c * 0.28);
  m.j.shR.rotation.set(-1.18, 0, 0.22 - c * 0.28);
  m.j.elL.rotation.set(-0.85, 0, -0.35 + c * 0.25);
  m.j.elR.rotation.set(-0.85, 0, 0.35 - c * 0.25);
  m.body.position.y = c * 0.018;
}

/** Deterministic heavy pushing stride for factory workers heaving the giant nail cart. */
export function pushStride(m: Mascot, d: number, phase = 0) {
  const ph = ((d + phase) / 0.66) * Math.PI * 2;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  m.setPose('rest');
  m.torso.rotation.set(0.36, 0, s * 0.04);
  m.head.rotation.set(-0.22, 0, 0);
  m.j.hipL.rotation.set(s * 0.56 - 0.18, 0, 0.05);
  m.j.hipR.rotation.set(-s * 0.56 - 0.18, 0, -0.05);
  m.j.knL.rotation.set(Math.max(0, -c) * 0.52 + 0.14, 0, 0);
  m.j.knR.rotation.set(Math.max(0, c) * 0.52 + 0.14, 0, 0);
  // Both arms bracing forward into the dolly / giant nail
  m.j.shL.rotation.set(-1.55, 0, 0.12);
  m.j.shR.rotation.set(-1.55, 0, -0.12);
  m.j.elL.rotation.set(-0.22, 0, 0);
  m.j.elR.rotation.set(-0.22, 0, 0);
  m.body.position.y = Math.abs(Math.sin(ph)) * 0.02 - 0.03;
  levelFeet(m);
}

/** Thick gold-sealed bonus envelope handed to the factory manager in S4. */
export function bonusEnvelope() {
  const g = new THREE.Group();
  const {tex} = canvasTexture(256, 160, ctx => {
    ctx.fillStyle = '#F7DF9C';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#C69236';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 144);
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(128, 86);
    ctx.lineTo(248, 8);
    ctx.stroke();
    // Red wax seal + BONUS label
    ctx.fillStyle = '#C9383E';
    ctx.beginPath();
    ctx.arc(128, 84, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241C18';
    ctx.font = '900 32px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BONUS', 128, 132);
  });
  const env = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.032),
    toon('#ffffff', {map: tex, shade: 'crisp', rim: 0.7}),
  );
  g.add(env);
  return outline(shadows(g), 2.0);
}

/** Manager's factory tally clipboard. */
export function quotaClipboard() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.016), toon('#7D5333', {shade: 'crisp', rim: 0.6}));
  const {tex} = canvasTexture(128, 160, ctx => {
    ctx.fillStyle = '#FAF8F2';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = '#1E2230';
    ctx.font = '800 24px "Barlow Condensed", sans-serif';
    ctx.fillText('QUOTA OK!', 14, 34);
    ctx.fillStyle = '#2BA86C';
    ctx.fillRect(14, 48, 96, 10);
    ctx.fillStyle = '#7E8696';
    for (let y = 74; y < 145; y += 22) ctx.fillRect(14, y, 92, 6);
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.27), toon('#ffffff', {map: tex, shade: 'soft'}));
  paper.position.z = 0.01;
  paper.userData.noOutline = true;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.024), toon('#C6CBD4', {shade: 'crisp'}));
  clip.position.set(0, 0.145, 0.008);
  g.add(board, paper, clip);
  return outline(g, 2.0);
}

/**
 * Bendable thin needle-nail prop for the carpenter workshop (S6):
 * segmented silver wire nail whose upper shank curls smoothly into a limp `U` as bend goes 0 -> 1!
 */
export function bendableNail() {
  const g = new THREE.Group();
  const mat = toon('#F2F7FF', {shade: 'crisp', rim: 1.0, highlight: 0.6});
  // Stylized thicker-than-wire anime hero prop so the limp U-bend reads crisply on mobile screens!
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.007, 0.13, 12), mat);
  lower.position.y = 0.065;
  g.add(lower);

  // Articulated 3-joint upper wire so bending curves smoothly into a comical U-hook!
  const j1 = new THREE.Group();
  j1.position.y = 0.125;
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.08, 12), mat);
  seg1.position.y = 0.04;
  j1.add(seg1);

  const j2 = new THREE.Group();
  j2.position.y = 0.076;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.08, 12), mat);
  seg2.position.y = 0.04;
  j2.add(seg2);

  const j3 = new THREE.Group();
  j3.position.y = 0.076;
  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.068, 12), mat);
  seg3.position.y = 0.034;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.011, 16), mat);
  head.position.y = 0.068;
  j3.add(seg3, head);

  j2.add(j3);
  j1.add(j2);
  g.add(j1);
  outline(g, 2.5);

  return {
    group: g,
    /** bend in [0..1]: 0 = straight needle nail, 1 = bent over ~135 deg in a floppy hook! */
    setBend(b: number) {
      const k = Math.max(0, Math.min(1, b));
      j1.rotation.z = -k * 0.65;
      j2.rotation.z = -k * 0.85;
      j3.rotation.z = -k * 0.72;
    },
  };
}
