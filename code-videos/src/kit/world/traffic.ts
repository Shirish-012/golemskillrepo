// Highway traffic. Every lane has a speed profile v(t); car positions are integrated from t = 0
// on every frame, so scrubbing, seeking and re-rendering always give the same picture.
// Cars inside a lane keep their spacing (no overtakes, no collisions); a lane that slows lights
// its brake lights; wheels roll with the distance travelled; cars recycle out of sight.
// The hero can change lanes: it steers across, blends into the new lane's speed, and the cars
// that would sit where it merges are removed up front, so a merge never overlaps another car.
import * as THREE from 'three';
import {CAR_KINDS, CAR_PAINTS, Car, CarKind, car} from './models';
import {prng} from './toon';

export interface Lane {
  /** Lane centre x (see Highway.laneX). */
  x: number;
  /** Speed in m/s at time t (s). Traffic drives toward -z. */
  speed: (t: number) => number;
}

export interface LaneSwitch {
  /** Start time (s). */
  at: number;
  /** Target lane index. */
  to: number;
  /** Seconds to cross (default 1.4). */
  dur?: number;
}

interface Slot {
  car: Car;
  lane: number;
  /** Position along the lane at t = 0 (z). */
  z0: number;
  hero: boolean;
  switches: Required<LaneSwitch>[];
}

export class Traffic {
  public readonly group = new THREE.Group();
  private readonly slots: Slot[] = [];
  private readonly lanes: Lane[];
  /** Loop length (m): cars recycle within +-loop/2 of the focus point. */
  private readonly loop: number;
  private readonly dt = 1 / 120;

  public constructor(lanes: Lane[], o: {spacing?: [number, number]; loop?: number; seed?: number; kinds?: CarKind[]; paints?: string[]; keepClear?: {lane: number; z: number; gap: number}[]} = {}) {
    this.lanes = lanes;
    this.loop = o.loop ?? 420;
    const r = prng(o.seed ?? 7);
    const [s0, s1] = o.spacing ?? [12, 26];
    const kinds = o.kinds ?? CAR_KINDS;
    const paints = o.paints ?? CAR_PAINTS;
    lanes.forEach((_, li) => {
      let z = this.loop / 2 - r() * s0;
      while (z > -this.loop / 2) {
        const clear = (o.keepClear ?? []).every(k => k.lane !== li || Math.abs(k.z - z) > k.gap);
        if (clear) {
          const c = car(kinds[Math.floor(r() * kinds.length)], paints[Math.floor(r() * paints.length)]);
          this.group.add(c.group);
          this.slots.push({car: c, lane: li, z0: z, hero: false, switches: []});
        }
        z -= s0 + r() * (s1 - s0);
      }
    });
  }

  /**
   * Add the hero: starts in `lane` at z0, moves with that lane, and changes lanes at the given
   * times. Traffic is cleared +-gap metres around it in its start lane and wherever it merges.
   */
  public add(c: Car, lane: number, z0: number, o: {switches?: LaneSwitch[]; gap?: number} = {}) {
    const switches = (o.switches ?? []).map(w => ({at: w.at, to: w.to, dur: w.dur ?? 1.4})).sort((a, b) => a.at - b.at);
    const slot: Slot = {car: c, lane, z0, hero: true, switches};
    this.group.add(c.group);
    this.slots.push(slot);
    const gap = o.gap ?? 15;
    this.clear(lane, z0, gap);
    for (const w of switches) {
      // z0 of a car in the target lane that is level with the hero halfway through the merge
      const tm = w.at + w.dur / 2;
      this.clear(w.to, z0 - this.heroDistance(slot, tm) + this.distance(w.to, tm), gap);
    }
    return c;
  }

  /** Remove traffic within +-gap of z0-position zc in a lane (positions wrap with the loop). */
  private clear(lane: number, zc: number, gap: number) {
    const L = this.loop;
    for (let i = this.slots.length - 1; i >= 0; i--) {
      const s = this.slots[i];
      if (s.hero || s.lane !== lane) continue;
      const dz = ((((s.z0 - zc + L / 2) % L) + L) % L) - L / 2;
      if (Math.abs(dz) < gap) {
        this.group.remove(s.car.group);
        this.slots.splice(i, 1);
      }
    }
  }

  private static ease(u: number) {
    const x = Math.min(1, Math.max(0, u));
    return x * x * (3 - 2 * x);
  }

  /** Hero speed: its lane's speed, blended into the next lane's while it changes lanes. */
  private heroSpeed(slot: Slot, t: number) {
    let lane = slot.lane;
    let v = this.lanes[lane].speed(t);
    for (const w of slot.switches) {
      if (t <= w.at) break;
      v = THREE.MathUtils.lerp(this.lanes[lane].speed(t), this.lanes[w.to].speed(t), Traffic.ease((t - w.at) / w.dur));
      lane = w.to;
    }
    return v;
  }

  private heroX(slot: Slot, t: number) {
    let lane = slot.lane;
    let x = this.lanes[lane].x;
    for (const w of slot.switches) {
      if (t <= w.at) break;
      x = THREE.MathUtils.lerp(this.lanes[lane].x, this.lanes[w.to].x, Traffic.ease((t - w.at) / w.dur));
      lane = w.to;
    }
    return x;
  }

  private heroDistance(slot: Slot, t: number) {
    if (!slot.switches.length) return this.distance(slot.lane, t);
    let d = 0;
    let s = 0;
    for (; s + this.dt <= t; s += this.dt) d += this.heroSpeed(slot, s + this.dt / 2) * this.dt;
    return d + this.heroSpeed(slot, t) * (t - s);
  }

  /** The lane the hero is in (or entering) at time t. */
  public laneOf(c: Car, t: number) {
    const slot = this.slot(c);
    let lane = slot.lane;
    for (const w of slot.switches) if (t > w.at + w.dur * 0.5) lane = w.to;
    return lane;
  }

  private slot(c: Car) {
    const slot = this.slots.find(s => s.car === c);
    if (!slot) throw new Error('car is not in this traffic');
    return slot;
  }

  /** Distance a lane has travelled by time t. */
  public distance(lane: number, t: number) {
    const v = this.lanes[lane].speed;
    let d = 0;
    let s = 0;
    for (; s + this.dt <= t; s += this.dt) d += v(s + this.dt / 2) * this.dt;
    return d + v(t) * (t - s);
  }

  /** World position of a car at time t (heroes never wrap). */
  public positionOf(c: Car, t: number, focusZ = 0) {
    const slot = this.slot(c);
    if (slot.hero) return new THREE.Vector3(this.heroX(slot, t), 0, slot.z0 - this.heroDistance(slot, t));
    return new THREE.Vector3(this.lanes[slot.lane].x, 0, this.zOf(slot, this.distance(slot.lane, t), focusZ));
  }

  private zOf(slot: Slot, dist: number, focusZ: number) {
    const z = slot.z0 - dist;
    if (slot.hero) return z;
    const L = this.loop;
    return focusZ + ((((z - focusZ + L / 2) % L) + L) % L) - L / 2;
  }

  /** Call every frame with the time and the camera z (cars recycle around it). */
  public update(t: number, focusZ = 0, lights = 0) {
    const dists = this.lanes.map((_, i) => this.distance(i, t));
    const brake = this.lanes.map(l => {
      const a = (l.speed(t + 0.15) - l.speed(Math.max(0, t - 0.15))) / 0.3;
      return THREE.MathUtils.clamp(-a / 2.5, 0, 1) + (l.speed(t) < 1.5 ? 1 : 0);
    });
    for (const s of this.slots) {
      if (s.hero) {
        const d = this.heroDistance(s, t);
        const v = this.heroSpeed(s, t);
        const vx = (this.heroX(s, t + 0.05) - this.heroX(s, Math.max(0, t - 0.05))) / 0.1;
        s.car.group.position.set(this.heroX(s, t), 0, s.z0 - d);
        s.car.group.rotation.y = Math.atan2(-vx, Math.max(v, 2));
        s.car.roll(d);
        const a = (this.heroSpeed(s, t + 0.15) - this.heroSpeed(s, Math.max(0, t - 0.15))) / 0.3;
        s.car.setBrake(Math.min(1, THREE.MathUtils.clamp(-a / 2.5, 0, 1) + (v < 1.5 ? 1 : 0)));
        s.car.setLights(lights);
        continue;
      }
      const z = this.zOf(s, dists[s.lane], focusZ);
      s.car.group.position.set(this.lanes[s.lane].x, 0, z);
      s.car.roll(dists[s.lane] + s.z0);
      s.car.setBrake(Math.min(1, brake[s.lane]));
      s.car.setLights(lights);
    }
  }
}
