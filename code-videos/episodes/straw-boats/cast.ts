// The cast of straw-boats, on the kit's round-head rig (mascot.ts) in Three Kingdoms costume.
// Same art style as every story cast (printed anime face, noodle limbs, ink outlines); these are
// characters in a legend, drawn as our own figures.
//
//   zhuge()     the strategist: cream robe with a dark cross collar, a dark silk cap with two
//               ribbons, a long thin beard and the white feather fan (his silhouette)
//   zhouYu()    the jealous ally: red scale armour with a gold mirror plate, a gold crown on a
//               topknot and two long pheasant plumes arching back
//   caoCao()    the enemy: deep plum robe with gold collar, a tall black cap, a goatee
//   luSu()      the worried friend who lent the boats: teal robe, small black cap
//   sailor(i)   rowers and drummers: tunics, headbands
//   archer(i)   the enemy's archers: dark lamellar vests, round helmets, a bow in the left hand
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mix} from '@kit/theme';
import {Garment, Mascot, MascotOptions} from '@kit/world/mascot';
import {SKIN, dress, hair, skirt, tunic} from '@kit/world/cast';
import {canvasTexture, outline, toon} from '@kit/world/toon';

const HEAD_Y = 0.27;
const base = (o: Partial<MascotOptions> & {outfit: MascotOptions['outfit']}): MascotOptions => ({scarf: false, faceRes: 1024, line: 3, ...o});

// ------------------------------------------------------------------ garments (512 x 256, chest centre x 256)
/** A cross-collared robe, closed right-side (the wearer's left lapel over the right, so from the
 *  front the collar reads as a "y"), a white inner collar in the V, a wide sash with a knot.
 *  Texture x grows toward the viewer's right (the wearer's left). */
const hanfu = (collar: string, sash: string, trim?: string): Garment => (ctx, f) => {
  ctx.fillStyle = f.hoodie;
  ctx.fillRect(0, 0, 512, 256);
  const band = (x0: number, y0: number, x1: number, y1: number, w: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  // the white inner robe showing in the V of the neck
  ctx.fillStyle = '#F6F1E4';
  ctx.beginPath();
  ctx.moveTo(222, 0);
  ctx.lineTo(292, 0);
  ctx.lineTo(258, 66);
  ctx.closePath();
  ctx.fill();
  // collar round the back of the neck
  ctx.fillStyle = collar;
  ctx.fillRect(0, 0, 230, 14);
  ctx.fillRect(284, 0, 228, 14);
  // the short stroke: the inner lapel's edge, from the wearer's right of the neck to the crossing
  band(236, -4, 262, 60, 24, collar);
  // the long stroke on top: the outer lapel's edge, across to the wearer's right side
  band(282, -4, 196, 152, 28, collar);
  if (trim) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    band(296, -4, 210, 152, 3, trim);
    band(268, -4, 182, 152, 3, trim);
    ctx.restore();
  }
  // sash and knot
  ctx.fillStyle = sash;
  ctx.fillRect(0, 150, 512, 34);
  ctx.beginPath();
  ctx.ellipse(296, 167, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(286, 178, 9, 52);
  ctx.fillRect(300, 178, 9, 44);
};

/** Lamellar scale armour in a colour, edged in gold, with a round mirror plate on the chest. */
const scales = (plate: string, edge: string): Garment => (ctx, f) => {
  ctx.fillStyle = f.hoodie;
  ctx.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 9; row++) {
    const y = 18 + row * 22;
    for (let x = (row % 2) * 13 - 13; x < 512; x += 26) {
      ctx.fillStyle = plate;
      ctx.beginPath();
      ctx.roundRect(x + 2, y, 22, 20, [0, 0, 9, 9]);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 214, 512, 18);
  // mirror plate
  ctx.beginPath();
  ctx.arc(256, 92, 38, 0, Math.PI * 2);
  ctx.fillStyle = edge;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(256, 92, 28, 0, Math.PI * 2);
  ctx.fillStyle = mix(edge, '#ffffff', 0.45);
  ctx.fill();
};

// ------------------------------------------------------------------ headwear and props
/** A tube along a curve whose radius tapers from r0 (start) to r1 (end). */
function taperTube(curve: THREE.Curve<THREE.Vector3>, segs: number, r0: number, r1: number, radial = 8) {
  const g = new THREE.TubeGeometry(curve, segs, 1, radial);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, c);
    const r = r0 + (r1 - r0) * Math.pow(u, 0.8);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

const add = (m: Mascot, mesh: THREE.Mesh, parent: THREE.Object3D = m.head) => {
  parent.add(mesh);
  return mesh;
};

/** A point on the head sphere's surface (polar angle th from the crown, azimuth ph from the
 *  face's centre line, radius r), in head-local space (matches the kit's face layout). */
const onFace = (th: number, ph: number, r = 0.318) => {
  const t = (th * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(ph) * Math.sin(t) * r * 1.04, HEAD_Y + Math.cos(t) * r * 0.97, Math.cos(ph) * Math.sin(t) * r);
};

/** A thin drooping moustache: two tapered strands from under the nose. */
function moustache(m: Mascot, color: string, droop = 1, width = 0.016) {
  const mat = toon(color, {shade: 'crisp', rim: 0.8});
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([onFace(104, s * 0.03), onFace(106, s * 0.13), onFace(109 + 3 * droop, s * 0.22), onFace(114 + 8 * droop, s * 0.27, 0.322)]);
    add(m, new THREE.Mesh(taperTube(c, 20, width, 0.004, 6), mat));
  }
}

/** The strategist's beard: one long, tidy strand from the chin and a fine, short moustache
 *  that stops well clear of it (no side strands: hanging ends read as a caricature). */
function wispBeard(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.8});
  const chin = onFace(126, 0, 0.312);
  const centre = new THREE.CatmullRomCurve3([onFace(119, 0, 0.314), chin, chin.clone().add(new THREE.Vector3(0, -0.1, 0.035)), chin.clone().add(new THREE.Vector3(0, -0.21, 0.025)), chin.clone().add(new THREE.Vector3(0, -0.29, 0.0))]);
  add(m, new THREE.Mesh(taperTube(centre, 32, 0.034, 0.006, 10), mat));
  const lip = toon(color, {shade: 'crisp', rim: 0.8});
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([onFace(104.5, s * 0.03), onFace(106, s * 0.1), onFace(108.5, s * 0.17), onFace(111, s * 0.21, 0.32)]);
    add(m, new THREE.Mesh(taperTube(c, 16, 0.009, 0.003, 6), lip));
  }
}

/** A short pointed goatee and a moustache. */
function goatee(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.9});
  const chin = onFace(127, 0, 0.31);
  const tuft = new THREE.CatmullRomCurve3([onFace(119, 0, 0.314), chin, chin.clone().add(new THREE.Vector3(0, -0.08, 0.04)), chin.clone().add(new THREE.Vector3(0, -0.15, 0.05))]);
  add(m, new THREE.Mesh(taperTube(tuft, 24, 0.045, 0.006, 10), mat));
  moustache(m, color, 0.6, 0.02);
}

/** Zhuge Liang's silk cap: a soft skullcap, a squared crown and two ribbons down the back. */
function silkCap(m: Mascot, color: string) {
  const mat = toon(color, {shade: 'crisp', rim: 0.9});
  const cap = add(m, new THREE.Mesh(new THREE.SphereGeometry(0.318, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), mat));
  cap.position.y = HEAD_Y + 0.01;
  cap.scale.set(1.06, 0.98, 1.05);
  const crown = add(m, new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.3, 0.27, 4, 0.07), mat));
  crown.position.set(0, HEAD_Y + 0.36, -0.04);
  crown.rotation.x = -0.14;
  // a seam down the crown's front
  const seam = add(m, new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.27, 0.01), toon(mix(color, '#ffffff', 0.18), {shade: 'crisp'})));
  seam.position.set(0, HEAD_Y + 0.36, 0.1);
  seam.rotation.x = -0.14;
  for (const s of [-1, 1]) {
    const rib = add(m, new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.42, 0.014, 2, 0.006), mat));
    rib.position.set(s * 0.07, HEAD_Y - 0.06, -0.31);
    rib.rotation.set(0.12, 0, s * 0.1);
  }
}

/** The white crane-feather fan: a broad rounded blade of feathers on a short dark handle. */
export function featherFan() {
  const g = new THREE.Group();
  const {tex} = canvasTexture(256, 320, ctx => {
    ctx.fillStyle = '#FBF8F0';
    ctx.fillRect(0, 0, 256, 320);
    // feathers fanning out from the base: grey-tipped vanes with ink quills
    for (let i = 0; i < 13; i++) {
      const a = -1.05 + (i / 12) * 2.1;
      const x1 = 128 + Math.sin(a) * 300;
      const y1 = 312 - Math.cos(a) * 300;
      ctx.strokeStyle = 'rgba(40,36,52,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(128, 312);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    const gr = ctx.createRadialGradient(128, 312, 150, 128, 312, 320);
    gr.addColorStop(0, 'rgba(160,160,180,0)');
    gr.addColorStop(1, 'rgba(120,118,140,0.55)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 256, 320);
  });
  const shape = new THREE.Shape();
  const W = 0.15;
  const H = 0.34;
  shape.moveTo(0, 0);
  shape.bezierCurveTo(W * 0.5, 0.02, W * 1.1, H * 0.45, W * 0.95, H * 0.78);
  shape.bezierCurveTo(W * 0.8, H * 1.02, -W * 0.8, H * 1.02, -W * 0.95, H * 0.78);
  shape.bezierCurveTo(-W * 1.1, H * 0.45, -W * 0.5, 0.02, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.006, bevelSegments: 2, curveSegments: 24});
  geo.translate(0, 0, -0.006);
  // planar UVs over the blade
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / (2 * W * 1.1) + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / (H * 1.02);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const blade = new THREE.Mesh(geo, toon('#ffffff', {shade: 'crisp', map: tex, rim: 0.9, side: THREE.DoubleSide}));
  blade.position.y = 0.12;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.17, 12), toon('#3A2A24', {shade: 'crisp', rim: 0.8}));
  handle.position.y = 0.04;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), toon('#2A2232', {shade: 'crisp', highlight: 0.3}));
  cap.position.y = 0.125;
  cap.scale.y = 0.7;
  const tassel = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.06, 4, 8), toon('#C23A2E', {shade: 'crisp'}));
  tassel.position.set(0, -0.06, 0);
  g.add(blade, handle, cap, tassel);
  outline(g, 2.4);
  return g;
}

/** A small lacquered wine cup (held in a hand: its rim at y 0.05). */
export function wineCup() {
  const pts = [[0, 0], [0.028, 0], [0.03, 0.006], [0.045, 0.05], [0.04, 0.05], [0.025, 0.012], [0, 0.012]].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), toon('#9E2A22', {shade: 'crisp', highlight: 0.3, rim: 0.9, side: THREE.DoubleSide}));
  const g = new THREE.Group();
  g.add(cup);
  outline(g, 2);
  return g;
}

/** A recurve bow held at its grip; the limbs run along the hand's y. */
function bowProp() {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16 - 0.5;
    const y = u * 1.1;
    // a recurve: bowed forward (+z) in the middle, flicking back at the tips
    const z = 0.13 * (1 - (2 * u) ** 2) - 0.05 * Math.max(0, Math.abs(2 * u) - 0.75) * 4;
    pts.push(new THREE.Vector3(0, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.016, 6), toon('#4A2E22', {shade: 'crisp', rim: 0.8}));
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.06, 4), toon('#E8E0CC', {shade: 'crisp'}));
  string.position.z = -0.03;
  const g = new THREE.Group();
  g.add(limb, string);
  string.userData.noOutline = true;
  outline(limb, 2);
  return g;
}

// ------------------------------------------------------------------ the cast
/** The strategist. Fan in the right hand (raise it with fanUp()). */
export function zhuge() {
  const m = new Mascot(
    base({
      outfit: dress(SKIN[1], '#F1EBDB', '#E4DCC8', '#2A2632', '#2E3150'),
      garment: hanfu('#2E3150', '#2E3150', '#C9B27A'),
      faceRes: 2048,
      extras: mm => {
        hair(mm, '#211C24', 'short');
        silkCap(mm, '#2B2E48');
        wispBeard(mm, '#211C24');
        skirt(mm, '#EEE7D6', '#2E3150', 0.45);
      },
    }),
  );
  const fan = featherFan();
  fan.position.set(0.0, -0.02, 0.03);
  fan.rotation.set(0, 0, 0);
  m.hands.R.add(fan);
  return {m, fan};
}

/** Arm angles for the strategist's fan held up beside the chest (right forearm raised). */
export function fanUp(m: Mascot, amount = 1) {
  const a = amount;
  m.j.shR.rotation.set(-0.55 * a, 0.2 * a, -0.42 * a);
  m.j.elR.rotation.set(-1.75 * a, 0, 0.35 * a);
}

export function zhouYu() {
  const m = new Mascot(
    base({
      outfit: dress(SKIN[0], '#B32A2E', '#7A1F24', '#3A2A20', '#E8B640'),
      garment: scales('#C7393A', '#E8B640'),
      faceRes: 2048,
      extras: mm => {
        hair(mm, '#17131B', 'bun');
        // a gold crown on the topknot
        const gold = toon('#E8B640', {shade: 'crisp', highlight: 0.4, rim: 1});
        const crown = add(mm, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 20, 1, true), gold));
        crown.position.set(0, HEAD_Y + 0.31, -0.08);
        crown.rotation.x = -0.35;
        (crown.material as THREE.Material).side = THREE.DoubleSide;
        const gem = add(mm, new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), toon('#D2304A', {shade: 'crisp', highlight: 0.5})));
        gem.position.set(0, HEAD_Y + 0.32, 0.02);
        // two pheasant plumes, banded, arching up and back
        const {tex} = canvasTexture(256, 16, ctx => {
          ctx.fillStyle = '#C89A4A';
          ctx.fillRect(0, 0, 256, 16);
          ctx.fillStyle = '#4A2A1E';
          for (let x = 6; x < 256; x += 22) ctx.fillRect(x, 0, 6, 16);
          ctx.fillStyle = '#F2E2B8';
          ctx.fillRect(240, 0, 16, 16);
        });
        for (const s of [-1, 1]) {
          // rising from the crown, arching up, out and back, the tips falling behind the shoulders
          const c = new THREE.CatmullRomCurve3([
            new THREE.Vector3(s * 0.07, HEAD_Y + 0.36, -0.06),
            new THREE.Vector3(s * 0.13, HEAD_Y + 0.68, -0.22),
            new THREE.Vector3(s * 0.26, HEAD_Y + 0.92, -0.56),
            new THREE.Vector3(s * 0.43, HEAD_Y + 0.96, -0.94),
            new THREE.Vector3(s * 0.6, HEAD_Y + 0.82, -1.24),
            new THREE.Vector3(s * 0.7, HEAD_Y + 0.6, -1.4),
          ]);
          const plume = add(mm, new THREE.Mesh(taperTube(c, 64, 0.03, 0.007), toon('#ffffff', {shade: 'crisp', map: tex, rim: 0.9})));
          plume.userData.plume = true;
        }
        skirt(mm, '#9C2428', '#E8B640', 0.36);
      },
    }),
  );
  return m;
}

export function caoCao() {
  return new Mascot(
    base({
      outfit: dress(SKIN[2], '#4A2A4E', '#2E1C33', '#1E1622', '#E0B13A'),
      garment: hanfu('#E0B13A', '#2A1A2E', '#F2D27A'),
      faceRes: 2048,
      extras: mm => {
        hair(mm, '#1A1418', 'short');
        // a tall black cap with a gold band
        const black = toon('#1E1A22', {shade: 'crisp', rim: 0.9});
        const cap = add(mm, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.26, 28), black));
        cap.position.set(0, HEAD_Y + 0.34, -0.03);
        cap.rotation.x = -0.1;
        const top = add(mm, new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), black));
        top.scale.y = 0.4;
        top.position.set(0, HEAD_Y + 0.47, -0.045);
        top.rotation.x = -0.1;
        const band = add(mm, new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 8, 36), toon('#E0B13A', {shade: 'crisp', highlight: 0.4})));
        band.rotation.x = Math.PI / 2 - 0.1;
        band.position.set(0, HEAD_Y + 0.24, -0.02);
        goatee(mm, '#1A1418');
        skirt(mm, '#3E2442', '#E0B13A', 0.45);
      },
    }),
  );
}

export function luSu() {
  return new Mascot(
    base({
      outfit: dress(SKIN[3], '#2E8C84', '#256E68', '#2A2420', '#F2E2B8'),
      garment: hanfu('#F2E2B8', '#1F5A55'),
      extras: mm => {
        hair(mm, '#2A2024', 'short');
        const black = toon('#1E1A22', {shade: 'crisp', rim: 0.9});
        const cap = add(mm, new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.16, 0.22, 3, 0.05), black));
        cap.position.set(0, HEAD_Y + 0.3, -0.02);
        moustache(mm, '#2A2024', 0.4, 0.016);
        skirt(mm, '#2A7E77', '#F2E2B8', 0.44);
      },
    }),
  );
}

const CREW = ['#7A5638', '#3E5A7A', '#6E6A4A', '#8A4A3A'];
export function sailor(i: number) {
  return new Mascot(
    base({
      outfit: dress(SKIN[[2, 3, 1, 4][i % 4]], CREW[i % CREW.length], '#3A3430', '#2A2420'),
      garment: tunic,
      hat: 'bandana',
      hatColor: ['#2E3F6A', '#B8402E', '#2E3F6A', '#5A6A3A'][i % 4],
      extras: mm => {
        if (i % 2) moustache(mm, '#2A2024', 0.8, 0.02);
      },
    }),
  );
}

export function archer(i: number) {
  const m = new Mascot(
    base({
      outfit: dress(SKIN[[1, 2, 3][i % 3]], '#3A3448', '#2A2636', '#1E1A22', '#8A6A3A'),
      garment: scales('#4E4860', '#8A6A3A'),
      line: 2.6,
      extras: mm => {
        const steel = toon('#5A5A66', {shade: 'crisp', rim: 1, highlight: 0.3});
        // the dome's rim sits above the brows, like the strategist's cap, so the eyes stay readable
        const dome = add(mm, new THREE.Mesh(new THREE.SphereGeometry(0.325, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), steel));
        dome.position.y = HEAD_Y + 0.02;
        dome.scale.set(1.06, 0.9, 1.06);
        const rimBand = add(mm, new THREE.Mesh(new THREE.TorusGeometry(0.338, 0.018, 8, 40), toon('#3E3E4A', {shade: 'crisp', rim: 0.8})));
        rimBand.rotation.x = Math.PI / 2;
        rimBand.position.y = HEAD_Y + 0.075;
        const spike = add(mm, new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 10), steel));
        spike.position.y = HEAD_Y + 0.37;
        // neck guard: round the back and sides only (theta 0 is the face, +z)
        const guard = add(mm, new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.37, 0.2, 32, 1, true, Math.PI * 0.42, Math.PI * 1.16), toon('#3A3448', {shade: 'crisp', rim: 0.8, side: THREE.DoubleSide})));
        guard.position.y = HEAD_Y - 0.05;
      },
    }),
  );
  const bow = bowProp();
  bow.position.set(0, -0.02, 0);
  m.hands.L.add(bow);
  return {m, bow};
}

/** Draw pose: left arm straight out holding the bow, right hand drawn back to the cheek. */
export function drawPose(m: Mascot, aim = 0.35) {
  m.j.shL.rotation.set(-1.5 - aim, 0, 0.12);
  m.j.elL.rotation.set(0, 0, 0);
  m.j.shR.rotation.set(-1.45 - aim, 0, 0.55);
  m.j.elR.rotation.set(-2.0, 0, -0.2);
}
