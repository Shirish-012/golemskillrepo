// Complaint forms for long-walk: thin paper sheets (printed COMPLAINT form on top, plain back)
// that sit in a pile, flutter in to land on it, lift off and whoosh away, or rise from a crowd.
// Every sheet is a pure function of time: give it a rest pose and a list of flights, then call
// update(t) each frame. Scrub-safe and deterministic.
//
//   const f = new Forms(40)                 a pool of sheets (add f.group to the scene)
//   f.pile(i, base, k)                      pose of the k-th sheet of a pile at `base`
//   f.sheets[i].rest = pose | null          where it is before its first flight (null: hidden)
//   f.sheets[i].fly({t0, dur, to, ...})     a flight from wherever it is to `to` (null: away)
import * as THREE from 'three';
import {FONTS} from '@kit/theme';
import {canvasTexture, outline, prng, toon} from '@kit/world/toon';

export interface Pose {
  p: THREE.Vector3;
  /** Heading about y (rad); the sheet lies flat when tilt is 0. */
  yaw: number;
  tilt?: number;
}

export interface Flight {
  t0: number;
  dur: number;
  /** Start pose (default: the pose the sheet is in when the flight starts). */
  from?: Pose;
  /** End pose; null = gone (hidden once the flight ends). */
  to: Pose | null;
  /** Arc height (m) and sideways flutter (m). */
  lift?: number;
  sway?: number;
  /** Turns of spin about y over the flight. */
  spin?: number;
  /** 'in' decelerates to land, 'out' accelerates away, 'float' drifts evenly. */
  ease?: 'in' | 'out' | 'float';
  /** For a gone flight (to: null): where it heads, relative to its start (m). */
  away?: THREE.Vector3;
  /** Hide the sheet once it arrives (posted through a window, out of shot). */
  hide?: boolean;
}

const SHEET = {w: 0.2, d: 0.27, t: 0.003};

function formTexture() {
  return canvasTexture(256, 346, ctx => {
    ctx.fillStyle = '#FBF8F1';
    ctx.fillRect(0, 0, 256, 346);
    ctx.fillStyle = '#E2475B';
    ctx.fillRect(0, 0, 256, 54);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 34px ${FONTS.caption}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('COMPLAINT', 128, 29);
    // tick boxes and scribbled lines
    ctx.strokeStyle = '#2C3040';
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) ctx.strokeRect(18, 74 + k * 30, 18, 18);
    ctx.beginPath();
    ctx.moveTo(20, 84);
    ctx.lineTo(27, 91);
    ctx.lineTo(40, 70);
    ctx.stroke();
    ctx.fillStyle = '#9AA3B5';
    for (let k = 0; k < 3; k++) ctx.fillRect(48, 79 + k * 30, 150 - k * 30, 8);
    ctx.strokeStyle = '#3D4A7A';
    ctx.lineWidth = 3.5;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      const y = 186 + k * 24;
      ctx.moveTo(20, y);
      for (let x = 20; x < 230 - (k === 5 ? 90 : 0); x += 14) ctx.lineTo(x + 7, y + (x % 28 ? -4 : 3));
      ctx.stroke();
    }
    // an angry underline
    ctx.strokeStyle = '#E2475B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(150, 336);
    ctx.lineTo(236, 330);
    ctx.stroke();
  }).tex;
}

export class Sheet {
  public readonly mesh: THREE.Mesh;
  public rest: Pose | null = null;
  public readonly flights: Flight[] = [];
  private readonly seed: number;

  public constructor(geo: THREE.BufferGeometry, mats: THREE.Material[], seed: number) {
    this.mesh = new THREE.Mesh(geo, mats);
    this.seed = seed;
    this.mesh.visible = false;
  }

  /** Add a flight (keep them in time order). */
  public fly(f: Flight) {
    this.flights.push(f);
    this.flights.sort((a, b) => a.t0 - b.t0);
    return this;
  }

  /** Drop all flights and the rest pose (re-staging for a new shot). */
  public clear() {
    this.flights.length = 0;
    this.rest = null;
    return this;
  }

  /** The pose at time t (null: hidden), plus how much it flutters (0 flat .. 1 in the air). */
  public pose(t: number): {p: THREE.Vector3; yaw: number; tilt: number; air: number} | null {
    let cur: Pose | null = this.rest;
    for (const f of this.flights) {
      if (t < f.t0) break;
      const from = f.from ?? cur;
      if (!from) {
        cur = f.to;
        continue;
      }
      const u = Math.min(1, (t - f.t0) / f.dur);
      if (u < 1) return this.inFlight(f, from, u);
      cur = f.hide ? null : f.to;
    }
    return cur ? {p: cur.p.clone(), yaw: cur.yaw, tilt: cur.tilt ?? 0, air: 0} : null;
  }

  private inFlight(f: Flight, from: Pose, u: number) {
    const r = prng(this.seed);
    const ph = r() * 6.28;
    const e = f.ease === 'out' ? u * u * (1.4 - 0.4 * u) : f.ease === 'in' ? 1 - (1 - u) ** 2.2 : u;
    // a gone flight still needs a destination: keep going the way it was thrown
    const to = f.to ?? {p: from.p.clone().add(f.away ?? new THREE.Vector3(0.9, 2.4, -0.6)), yaw: from.yaw + 3};
    const p = from.p.clone().lerp(to.p, e);
    p.y += (f.lift ?? 0.3) * 4 * u * (1 - u);
    const side = new THREE.Vector3(to.p.z - from.p.z, 0, from.p.x - to.p.x);
    if (side.lengthSq() > 1e-6) side.normalize();
    const damp = f.ease === 'in' ? 1 - u : 1;
    p.addScaledVector(side, Math.sin(u * Math.PI * 3 + ph) * (f.sway ?? 0.12) * damp);
    const yaw = from.yaw + (to.yaw - from.yaw) * e + (f.spin ?? 0.5) * Math.PI * 2 * e;
    const air = f.ease === 'in' ? Math.sin(Math.min(1, u * 1.15) * Math.PI) : f.ease === 'out' ? Math.min(1, u * 3) : 1;
    const tilt = Math.sin(u * Math.PI * 4 + ph) * 0.55 * air;
    return {p, yaw, tilt, air};
  }

  public update(t: number) {
    const q = this.pose(t);
    this.mesh.visible = !!q;
    if (!q) return;
    this.mesh.position.copy(q.p);
    this.mesh.rotation.set(0, 0, 0);
    this.mesh.rotateY(q.yaw);
    this.mesh.rotateX(q.tilt * 0.6);
    this.mesh.rotateZ(q.tilt);
  }
}

export class Forms {
  public readonly group = new THREE.Group();
  public readonly sheets: Sheet[] = [];

  public constructor(n: number) {
    const geo = new THREE.BoxGeometry(SHEET.w, SHEET.t, SHEET.d);
    const paper = toon('#F4F0E6', {shade: 'crisp', rim: 0.5});
    const front = toon('#ffffff', {map: formTexture(), shade: 'crisp', rim: 0.3});
    // box faces: +x, -x, +y (top: the printed form), -y (back), +z, -z
    const mats = [paper, paper, front, paper, paper, paper];
    for (let i = 0; i < n; i++) {
      const s = new Sheet(geo, mats, 101 + i * 17);
      s.mesh.castShadow = true;
      s.mesh.receiveShadow = true;
      this.group.add(s.mesh);
      this.sheets.push(s);
    }
    outline(this.group, 1.4);
  }

  /** The k-th sheet of a neat-ish pile whose bottom sheet lies at `base` (world). */
  public pile(base: THREE.Vector3, k: number, yaw = 0): Pose {
    const r = prng(900 + k * 31);
    return {p: base.clone().add(new THREE.Vector3((r() - 0.5) * 0.03, k * 0.0045, (r() - 0.5) * 0.03)), yaw: yaw + (r() - 0.5) * 0.22};
  }

  public update(t: number) {
    for (const s of this.sheets) s.update(t);
  }
}
