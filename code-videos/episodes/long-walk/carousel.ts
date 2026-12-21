// A flat-plate baggage carousel (long-walk): a stadium-shaped belt of fanned plates around a
// stainless island, an outer skirt with a rubber bumper, a feed chute from the hall's north wall,
// an amber beacon that turns while the belt starts, and a hanging number sign.
//
//   new Carousel({n, cx, cz, ls, r, wallZ})
//   c.dist(t)            belt travel (m) at time t: set it (default: stopped); runFrom(t0, v) helps
//   c.point(s)           a point on the belt's centreline at arc length s (s = 0 at the chute)
//   c.addBag(obj, drop)  a bag that slides down the chute and lands on the belt at time `drop`
//   c.update(t)          belt plates, bags, beacon (call every frame)
// Plates are a texture scrolled along the centreline's arc length, so they fan round the ends
// like real plates and never pop. World units are metres; the belt top is CAR.belt.
import * as THREE from 'three';
import {canvasTexture, outline, shadows, toon} from '@kit/world/toon';
import {FONTS} from '@kit/theme';

export const CAR = {
  /** Belt top height, belt width, plate pitch along the centreline. */
  belt: 0.32,
  width: 0.95,
  pitch: 0.36,
  /** Island top and the skirt height. */
  island: 0.44,
  skirt: 0.3,
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const STEEL = '#B9C0CC';
const STEEL_DARK = '#8D95A6';
const RUBBER = '#2A2A33';

/** Smooth start: travel of a belt that starts at t0 and reaches speed v after `ramp` s. */
export function runFrom(t0: number, v: number, ramp = 0.8) {
  return (t: number) => {
    const u = t - t0;
    if (u <= 0) return 0;
    if (u < ramp) return (v * u * u) / (2 * ramp);
    return v * (ramp / 2) + v * (u - ramp);
  };
}

interface Bag {
  obj: THREE.Object3D;
  drop: number;
  /** Offset across the belt (m, + outward) and a yaw jitter (rad). */
  lane: number;
  yaw: number;
  /** Lying flat (rotation about the bag's own x) once on the belt. */
  lie: number;
  /** When it leaves the belt (picked up): hide from then on (or set by the episode). */
  gone: number;
  slide: number;
  /** Height of the pivot above the belt when lying (half the bag's depth). */
  lift: number;
}

export class Carousel {
  public readonly group = new THREE.Group();
  public readonly n: number;
  public readonly cx: number;
  public readonly cz: number;
  public readonly ls: number;
  public readonly r: number;
  public readonly P: number;
  /** Belt travel (m) at time t. */
  public dist: (t: number) => number = () => 0;
  /** Beacon on (turning, amber light) at time t. */
  public beacon: (t: number) => boolean = () => false;
  public readonly bags: Bag[] = [];
  /** Chute top (at the wall) and foot (at the belt), world. */
  public readonly chuteTop: THREE.Vector3;
  public readonly chuteFoot: THREE.Vector3;
  public readonly sign: THREE.Group;
  public readonly lamp: THREE.PointLight;
  private readonly beltTex: THREE.Texture;
  private readonly rot: THREE.Object3D;
  private readonly dome: THREE.MeshToonMaterial;

  public constructor(o: {n: number; cx: number; cz: number; ls?: number; r?: number; wallZ: number; accent: string}) {
    this.n = o.n;
    this.cx = o.cx;
    this.cz = o.cz;
    this.ls = o.ls ?? 7;
    this.r = o.r ?? 2.7;
    this.P = 2 * this.ls + 2 * Math.PI * this.r;
    const g = this.group;
    const {belt, width} = CAR;

    // ---- belt: a ribbon along the centreline, plates printed along its arc length
    const {tex} = canvasTexture(128, 128, ctx => {
      ctx.fillStyle = '#5C6170';
      ctx.fillRect(0, 0, 128, 128);
      // plate face with a lighter leading lip and a dark seam
      ctx.fillStyle = '#6C7282';
      ctx.fillRect(8, 0, 104, 128);
      ctx.fillStyle = '#7E8596';
      ctx.fillRect(8, 0, 14, 128);
      ctx.fillStyle = '#2B2D36';
      ctx.fillRect(0, 0, 7, 128);
      // rubber edge strips at both ends of the plate (across the belt)
      ctx.fillStyle = '#3A3C46';
      ctx.fillRect(0, 0, 128, 10);
      ctx.fillRect(0, 118, 128, 10);
    });
    tex.wrapS = THREE.RepeatWrapping;
    this.beltTex = tex;
    const N = 240;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const s = (i / N) * this.P;
      const {p, out} = this.point(s);
      for (const k of [-1, 1]) {
        pos.push(p.x + out.x * k * width * 0.5, belt, p.z + out.z * k * width * 0.5);
        uv.push(s / CAR.pitch, k < 0 ? 0 : 1);
      }
      if (i < N) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bg.setIndex(idx);
    bg.computeVertexNormals();
    const beltMesh = new THREE.Mesh(bg, toon('#ffffff', {map: tex, shade: 'crisp', rim: 0.3, side: THREE.DoubleSide}));
    beltMesh.userData.noOutline = true;
    beltMesh.receiveShadow = true;
    g.add(beltMesh);

    // ---- island (inside) and skirt (outside), stadium shapes extruded up
    const stadium = (rr: number) => {
      const s = new THREE.Shape();
      const h = this.ls / 2;
      s.moveTo(-rr, -h);
      s.absarc(0, -h, rr, Math.PI, 0, false);
      s.lineTo(rr, h);
      s.absarc(0, h, rr, 0, Math.PI, false);
      s.lineTo(-rr, -h);
      return s;
    };
    const extrudeUp = (shape: THREE.Shape, h: number, mat: THREE.Material, y0 = 0) => {
      const eg = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 28});
      eg.rotateX(-Math.PI / 2);
      eg.translate(this.cx, y0, this.cz);
      const m = new THREE.Mesh(eg, mat);
      g.add(m);
      return m;
    };
    const ri = this.r - width / 2 - 0.05;
    extrudeUp(stadium(ri), CAR.island - 0.02, toon(STEEL, {shade: 'crisp', highlight: 0.25, rim: 0.8}));
    // a darker cap band on the island top
    extrudeUp(stadium(ri - 0.16), 0.05, toon(STEEL_DARK, {shade: 'crisp'}), CAR.island - 0.03);
    const ro = this.r + width / 2 + 0.04;
    const ring = stadium(ro + 0.1);
    ring.holes.push(stadium(ro) as unknown as THREE.Path);
    extrudeUp(ring, CAR.skirt - 0.02, toon(STEEL, {shade: 'crisp', highlight: 0.25, rim: 0.8}));
    // the belt bed under the plates (hides the gap between belt and skirt)
    const bed = stadium(ro);
    bed.holes.push(stadium(ri) as unknown as THREE.Path);
    extrudeUp(bed, belt - 0.04, toon('#3B3E48', {shade: 'crisp'}));
    // rubber bumper round the outside
    const bump: THREE.Vector3[] = [];
    for (let i = 0; i < 120; i++) {
      const {p, out} = this.point((i / 120) * this.P);
      bump.push(p.clone().addScaledVector(out, ro + 0.1 - this.r + 0.01).setY(CAR.skirt - 0.02));
    }
    const bumper = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bump, true), 160, 0.035, 8, true), toon(RUBBER, {shade: 'crisp'}));
    g.add(bumper);

    // ---- feed chute: a stainless slide with side walls, from the wall opening to the belt
    this.chuteTop = V(this.cx, 1.95, o.wallZ + 0.15);
    const foot = this.point(0).p;
    this.chuteFoot = V(foot.x, belt + 0.12, foot.z - 0.15);
    const len = this.chuteTop.distanceTo(this.chuteFoot);
    const chute = new THREE.Group();
    const floorM = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, len), toon(STEEL, {shade: 'crisp', highlight: 0.3, rim: 0.8}));
    chute.add(floorM);
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, len), toon(STEEL_DARK, {shade: 'crisp', rim: 0.8}));
      wall.position.set(s * 0.63, 0.14, 0);
      chute.add(wall);
    }
    // legs under the slide
    for (const f of [0.35, 0.7]) {
      const p = this.chuteTop.clone().lerp(this.chuteFoot, f);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, p.y, 0.08), toon(STEEL_DARK, {shade: 'crisp'}));
      leg.position.set(p.x + 0.55, p.y / 2, p.z);
      const leg2 = leg.clone();
      leg2.position.x = p.x - 0.55;
      g.add(leg, leg2);
    }
    chute.position.copy(this.chuteTop).lerp(this.chuteFoot, 0.5).add(V(0, -0.05, 0));
    chute.lookAt(this.chuteFoot.clone().add(V(0, -0.05, 0)));
    g.add(chute);

    // ---- beacon on a post beside the chute's top
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 10), toon(STEEL_DARK, {shade: 'crisp'}));
    const bx = this.cx + 0.95;
    const bz = o.wallZ + 0.35;
    post.position.set(bx, 2.75, bz);
    g.add(post);
    this.dome = toon('#F2A43A', {shade: 'crisp', emissive: '#FF9A1F', emissiveIntensity: 0, rim: 0.6});
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), this.dome);
    dome.position.set(bx, 3.2, bz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 20), toon(RUBBER, {shade: 'crisp'}));
    base.position.set(bx, 3.17, bz);
    g.add(dome, base);
    this.rot = new THREE.Object3D();
    this.rot.position.set(bx, 3.26, bz);
    g.add(this.rot);
    this.lamp = new THREE.PointLight('#FFA43A', 0, 9, 1.6);
    this.lamp.position.set(0.6, 0, 0);
    this.rot.add(this.lamp);

    // ---- hanging number sign above the south end (two-sided)
    this.sign = new THREE.Group();
    const {tex: st} = canvasTexture(512, 320, ctx => {
      ctx.fillStyle = '#232634';
      ctx.fillRect(0, 0, 512, 320);
      ctx.fillStyle = o.accent;
      ctx.beginPath();
      ctx.arc(150, 160, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E1A2B';
      ctx.font = `800 170px ${FONTS.caption}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(o.n), 150, 172);
      ctx.fillStyle = '#F4EEE2';
      ctx.font = `700 54px ${FONTS.tape}`;
      ctx.textAlign = 'left';
      ctx.fillText('BAGGAGE', 286, 126);
      ctx.fillText('CLAIM', 286, 192);
      // a small suitcase glyph
      ctx.fillRect(292, 232, 70, 44);
      ctx.fillStyle = '#232634';
      ctx.fillRect(312, 222, 30, 12);
      ctx.fillRect(298, 238, 58, 4);
    });
    const face = toon('#ffffff', {map: st, shade: 'crisp', rim: 0.2});
    const boxM = toon('#2C3040', {shade: 'crisp'});
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.25, 0.16), [boxM, boxM, boxM, boxM, face, face]);
    this.sign.add(box);
    for (const s of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 6), toon(STEEL_DARK, {shade: 'crisp'}));
      rod.position.set(s * 0.8, 2.6, 0);
      this.sign.add(rod);
    }
    this.sign.position.set(this.cx, 4.3, this.cz + this.ls / 2 + this.r + 1.2);
    g.add(this.sign);

    outline(g, 2.2);
    shadows(g, true, true);
    beltMesh.castShadow = false;
  }

  /** Centreline point at arc length s (wraps); `out` points away from the island. */
  public point(s: number) {
    const {ls, r, cx, cz, P} = this;
    let u = ((s % P) + P) % P;
    const q = (Math.PI * r) / 2;
    const north = cz - ls / 2;
    const south = cz + ls / 2;
    // s = 0 at the north apex, running east, south down the east side, round, north up the west side
    if (u < q) {
      const a = -Math.PI / 2 + u / r;
      return this.pt(cx + Math.cos(a) * r, north + Math.sin(a) * r, -Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a));
    }
    u -= q;
    if (u < ls) return this.pt(cx + r, north + u, 0, 1, 1, 0);
    u -= ls;
    if (u < Math.PI * r) {
      const a = u / r;
      return this.pt(cx + Math.cos(a) * r, south + Math.sin(a) * r, -Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a));
    }
    u -= Math.PI * r;
    if (u < ls) return this.pt(cx - r, south - u, 0, -1, -1, 0);
    u -= ls;
    const a = Math.PI + u / r;
    return this.pt(cx + Math.cos(a) * r, north + Math.sin(a) * r, -Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a));
  }

  private pt(x: number, z: number, tx: number, tz: number, ox: number, oz: number) {
    return {p: V(x, CAR.belt, z), tan: V(tx, 0, tz), out: V(ox, 0, oz)};
  }

  /** Add a bag (any Object3D, origin at its base): it rides down the chute and lands at `drop`. */
  public addBag(obj: THREE.Object3D, drop: number, o: {lane?: number; yaw?: number; lie?: number; slide?: number; lift?: number} = {}) {
    obj.visible = false;
    this.group.add(obj);
    this.bags.push({obj, drop, lane: o.lane ?? 0, yaw: o.yaw ?? 0, lie: o.lie ?? 0, gone: Infinity, slide: o.slide ?? 0.9, lift: o.lift ?? 0});
    return this.bags[this.bags.length - 1];
  }

  /** Take every bag off (re-staging for a new shot). */
  public clearBags() {
    for (const b of this.bags) this.group.remove(b.obj);
    this.bags.length = 0;
  }

  /** Where a bag is (world) at time t, or null before it appears / after it is gone. */
  public bagPos(b: Bag, t: number) {
    if (t < b.drop - b.slide || t >= b.gone) return null;
    if (t < b.drop) {
      const u = (t - (b.drop - b.slide)) / b.slide;
      const e = u * u; // gravity: slow at the top, fast at the foot
      // same heading as on landing (the belt tangent at s = 0 plus the bag's jitter): no snap
      const t0 = this.point(0).tan;
      return {p: this.chuteTop.clone().lerp(this.chuteFoot, e).add(V(0, 0.04 + b.lift * e, 0)), yaw: Math.atan2(t0.x, t0.z) + b.yaw, lie: b.lie * e, tumble: Math.sin(u * Math.PI) * 0.25};
    }
    const s = this.dist(t) - this.dist(b.drop);
    const {p, tan, out} = this.point(s);
    p.addScaledVector(out, b.lane);
    p.y += b.lift;
    const settle = Math.min(1, (t - b.drop) / 0.35);
    return {p, yaw: Math.atan2(tan.x, tan.z) + b.yaw, lie: b.lie, tumble: (1 - settle) * 0.18};
  }

  public update(t: number) {
    this.beltTex.offset.x = -(this.dist(t) / CAR.pitch);
    for (const b of this.bags) {
      const q = this.bagPos(b, t);
      b.obj.visible = !!q;
      if (!q) continue;
      b.obj.position.copy(q.p);
      b.obj.rotation.set(0, 0, 0);
      b.obj.rotateY(q.yaw);
      b.obj.rotateX(-q.lie + q.tumble);
    }
    const on = this.beacon(t);
    this.rot.rotation.y = on ? t * 7 : 0;
    this.lamp.intensity = on ? 6 : 0;
    this.dome.emissiveIntensity = on ? 1.2 + 0.6 * Math.max(0, Math.sin(t * 7 * 2)) : 0;
  }
}
