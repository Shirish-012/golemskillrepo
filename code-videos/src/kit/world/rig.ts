// Camera rig: a cinematographer's vocabulary for 9:16 and 16:9 shots.
//
//   Lenses   lens(mm): 18 ultra-wide · 24 wide · 35 standard · 50 normal · 85 portrait · 135 tele.
//            (a 36 x 20.25 mm film back, portrait or landscape: FILM.height is set per format, so a
//            lens has the same field of view along the long side in both; wide = space and speed,
//            tele = compression)
//   Framing  aim(pos, yaw, {horizon})   place the horizon on a chosen screen line (0 top .. 1 bottom)
//            frame(subject, {dist, yaw, height, mm})   classic subject framing
//   Moves    to · dolly · truck · crane · orbit · track (procedural path) · follow (damped chase)
//            whip (fast pan transition, drives the post motion blur) · punchIn · shake · dive/emerge
//   Life     drift(): a slow steadicam float so no frame is ever frozen.
//
// Conventions: world y is up, ground y = 0; yaw 0 looks down -z (the way traffic drives), yaw 90
// looks toward +x. All moves are tween-based (deterministic, scrub-safe).
import * as THREE from 'three';
import {ThreadGenerator, TimingFunction, easeInOutCubic, easeInOutSine, easeOutCubic, tween, useRandom, useTime} from '@motion-canvas/core';

export interface Shot {
  pos?: THREE.Vector3Like;
  target?: THREE.Vector3Like;
  /** Vertical field of view in degrees (or give mm). */
  fov?: number;
  /** Focal length in mm (35 mm-equivalent along the frame's long side). Overrides fov. */
  mm?: number;
  /** Dutch roll in degrees. */
  roll?: number;
}

const V = (v: THREE.Vector3Like) => new THREE.Vector3(v.x, v.y, v.z);
const D2R = Math.PI / 180;

/** Film-back height (mm): 36 for a 9:16 frame, 20.25 for 16:9. Set by setupShort / setupLong. */
export const FILM = {height: 36};

/** Vertical FOV (deg) of a focal length on the current film back. */
export function lens(mm: number) {
  return (2 * Math.atan(FILM.height / 2 / mm)) / D2R;
}

/** Unit view direction for yaw/pitch in degrees (yaw 0 = -z, pitch > 0 looks up). */
export function heading(yawDeg: number, pitchDeg = 0) {
  const y = yawDeg * D2R;
  const p = pitchDeg * D2R;
  return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

/**
 * Aim from `pos` along `yawDeg`, pitched so the horizon lands on screen line `horizon`
 * (0 = top edge, 0.5 = centre, 0.66 = lower third: big-sky establishing shots).
 */
export function aim(pos: THREE.Vector3Like, yawDeg: number, o: {horizon?: number; mm?: number; roll?: number; dist?: number} = {}): Shot {
  const mm = o.mm ?? 35;
  const half = (lens(mm) / 2) * D2R;
  const ndcY = 1 - 2 * (o.horizon ?? 0.5);
  const pitch = -Math.atan(ndcY * Math.tan(half)) / D2R;
  const p = V(pos);
  return {pos: p, target: p.clone().addScaledVector(heading(yawDeg, pitch), o.dist ?? 60), mm, roll: o.roll ?? 0};
}

/**
 * Classic subject framing: camera `dist` metres from the subject (horizontal), at `height` above
 * the ground, looking along `yawDeg` at the subject (+ lookUp metres).
 */
export function frame(subject: THREE.Vector3Like, o: {dist?: number; yaw?: number; height?: number; mm?: number; lookUp?: number; roll?: number} = {}): Shot {
  const s = V(subject);
  const dir = heading(o.yaw ?? 0);
  const pos = s.clone().addScaledVector(dir, -(o.dist ?? 8));
  pos.y = o.height ?? 1.6;
  return {pos, target: s.clone().add(new THREE.Vector3(0, o.lookUp ?? 0, 0)), mm: o.mm ?? 50, roll: o.roll ?? 0};
}

export class Rig {
  public readonly pos = new THREE.Vector3(0, 6, 18);
  public readonly target = new THREE.Vector3(0, 0.6, 0);
  public fov = lens(35);
  public roll = 0;
  /** 0..1 directional blur amount for whip pans (read by the post pass every frame). */
  public whipAmount = 0;
  /** Screen-space direction of the current whip (x, y). */
  public readonly whipDir = new THREE.Vector2(1, 0);
  private readonly driftOff = new THREE.Vector3();
  private readonly driftLook = new THREE.Vector3();
  private readonly shakeOff = new THREE.Vector3();
  private punch = 0;
  /** Viewport size in Motion Canvas pixels (for project()); set from the format by the setup. */
  public view = {w: 1080, h: 1920};

  public constructor(public readonly camera: THREE.PerspectiveCamera) {
    this.apply();
  }

  /** Jump to a shot. A new position starts a new shot, so it also clears a held punch-in. */
  public set(shot: Shot) {
    if (shot.pos) {
      this.pos.copy(V(shot.pos));
      this.punch = 0;
    }
    if (shot.target) this.target.copy(V(shot.target));
    if (shot.mm !== undefined) this.fov = lens(shot.mm);
    else if (shot.fov !== undefined) this.fov = shot.fov;
    if (shot.roll !== undefined) this.roll = shot.roll;
    this.apply();
    return this;
  }

  /** Write the rig state into the camera. */
  public apply() {
    const c = this.camera;
    const p = this.pos.clone().add(this.driftOff).add(this.shakeOff);
    c.position.copy(p);
    c.up.set(0, 1, 0);
    c.lookAt(this.target.clone().add(this.driftLook).add(this.shakeOff.clone().multiplyScalar(0.4)));
    if (this.roll) c.rotateZ(this.roll * D2R);
    // punch-in is a lens zoom (like a digital punch in the edit): independent of how far the
    // look target is, so it never lurches the camera
    const fov = (2 * Math.atan(Math.tan((this.fov * D2R) / 2) / (1 + this.punch))) / D2R;
    if (c.fov !== fov) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld();
  }

  /** Move to a shot (all fields optional). Position, look direction, lens and roll blend together. */
  public *to(shot: Shot, duration = 1.2, ease: TimingFunction = easeInOutCubic): ThreadGenerator {
    const fp = this.pos.clone();
    const ft = this.target.clone();
    const ff = this.fov;
    const fr = this.roll;
    const tp = shot.pos ? V(shot.pos) : fp;
    const tt = shot.target ? V(shot.target) : ft;
    const tf = shot.mm !== undefined ? lens(shot.mm) : shot.fov ?? ff;
    const tr = shot.roll ?? fr;
    // Blend the look DIRECTION (slerp), not just the aim point, so long moves never swing wildly.
    const d0 = ft.clone().sub(fp);
    const d1 = tt.clone().sub(tp);
    const l0 = d0.length();
    const l1 = d1.length();
    const fwd = new THREE.Vector3(0, 0, -1);
    const q0 = new THREE.Quaternion().setFromUnitVectors(fwd, d0.normalize());
    const q1 = new THREE.Quaternion().setFromUnitVectors(fwd, d1.normalize());
    const q = new THREE.Quaternion();
    yield* tween(duration, v => {
      const t = ease(v);
      this.pos.lerpVectors(fp, tp, t);
      q.slerpQuaternions(q0, q1, t);
      this.target.copy(this.pos).addScaledVector(fwd.clone().applyQuaternion(q), l0 + (l1 - l0) * t);
      this.fov = ff + (tf - ff) * t;
      this.roll = fr + (tr - fr) * t;
      this.apply();
    });
    this.target.copy(tt);
    this.apply();
  }

  /** Push in (positive) or pull out (negative) along the view axis, aim fixed. */
  public *dolly(metres: number, duration = 2, ease: TimingFunction = easeInOutSine): ThreadGenerator {
    const dir = this.target.clone().sub(this.pos).normalize();
    yield* this.to({pos: this.pos.clone().addScaledVector(dir, metres)}, duration, ease);
  }

  /** Slide sideways (positive = camera right); the aim point travels with the camera. */
  public *truck(metres: number, duration = 2, ease: TimingFunction = easeInOutSine): ThreadGenerator {
    const fwd = this.target.clone().sub(this.pos);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const off = right.multiplyScalar(metres);
    yield* this.to({pos: this.pos.clone().add(off), target: this.target.clone().add(off)}, duration, ease);
  }

  /** Rise (positive) or sink. `tilt`: keep the aim point (camera tilts) or carry it (pedestal). */
  public *crane(metres: number, duration = 2.5, tilt = true, ease: TimingFunction = easeInOutSine): ThreadGenerator {
    const up = new THREE.Vector3(0, metres, 0);
    yield* this.to({pos: this.pos.clone().add(up), target: tilt ? this.target.clone() : this.target.clone().add(up)}, duration, ease);
  }

  /** Orbit around `center` (default: the aim point) by `degrees` about the vertical axis. */
  public *orbit(degrees: number, duration = 2, ease: TimingFunction = easeInOutCubic, center?: THREE.Vector3Like): ThreadGenerator {
    const c = center ? V(center) : this.target.clone();
    const off = this.pos.clone().sub(c);
    const r = Math.hypot(off.x, off.z);
    const a0 = Math.atan2(off.x, off.z);
    const y = off.y;
    yield* tween(duration, v => {
      const a = a0 + degrees * D2R * ease(v);
      this.pos.set(c.x + Math.sin(a) * r, c.y + y, c.z + Math.cos(a) * r);
      this.apply();
    });
  }

  /** Procedural shot: `path(u)` returns the camera for u in 0..1 (eased). Tracking shots, arcs. */
  public *track(path: (u: number) => Shot, duration: number, ease: TimingFunction = t => t): ThreadGenerator {
    yield* tween(duration, v => this.set(path(ease(v))));
  }

  /**
   * Chase a moving subject with critically damped smoothing (no jitter, no overshoot).
   * `offset` is world-space relative to the subject; aim = subject + lookAt.
   * Steps with the project frame rate, so it is deterministic.
   */
  public *follow(
    /** Subject position; take the time argument (t => pos(t)) for exact velocity feed-forward. */
    subject: (t: number) => THREE.Vector3Like,
    offset: THREE.Vector3Like,
    duration: number,
    o: {
      lag?: number;
      lookAt?: THREE.Vector3Like;
      snap?: boolean;
      /** Ease the offset here over the shot: a push-in, pull-out or arc while tracking. */
      offsetTo?: THREE.Vector3Like;
      /** Ease the look point here over the shot (a slow pan or tilt while tracking). */
      lookAtTo?: THREE.Vector3Like;
      ease?: TimingFunction;
    } = {},
  ): ThreadGenerator {
    const omega = 2 / (o.lag ?? 0.35);
    const vel = new THREE.Vector3();
    const tvel = new THREE.Vector3();
    const off0 = V(offset);
    const off1 = V(o.offsetTo ?? offset);
    const look0 = V(o.lookAt ?? {x: 0, y: 0, z: 0});
    const look1 = V(o.lookAtTo ?? o.lookAt ?? {x: 0, y: 0, z: 0});
    const ease = o.ease ?? easeInOutSine;
    const off = new THREE.Vector3();
    const look = new THREE.Vector3();
    const at = (u: number) => {
      const e = ease(Math.min(1, Math.max(0, u)));
      off.lerpVectors(off0, off1, e);
      look.lerpVectors(look0, look1, e);
    };
    // A critically damped spring trails a subject moving at v by 2v/omega: lead the goal by
    // that much (velocity feed-forward), so the framing holds at any speed while starts,
    // stops and swerves are still smoothed.
    const leadP = 2 / omega;
    const leadT = 2 / (omega * 1.6);
    const timed = subject.length >= 1;
    let prevS: THREE.Vector3 | null = null;
    const velocity = (now: number, s: THREE.Vector3, dt: number) => {
      if (timed) {
        const t0 = Math.max(0, now - 1 / 240);
        const t1 = now + 1 / 240;
        return V(subject(t1)).sub(V(subject(t0))).divideScalar(t1 - t0);
      }
      const v = prevS && dt > 0 ? s.clone().sub(prevS).divideScalar(dt) : new THREE.Vector3();
      prevS = s.clone();
      return v;
    };
    let last = useTime();
    const start = last;
    const end = last + duration;
    if (o.snap) {
      at(0);
      const s = V(subject(start));
      const v0 = velocity(start, s, 0);
      this.pos.copy(s.clone().add(off));
      this.target.copy(s.clone().add(look));
      vel.copy(v0);
      tvel.copy(v0);
      this.apply();
    }
    while (useTime() < end) {
      const now = useTime();
      const dt = Math.max(0, now - last);
      last = now;
      at((now - start) / duration);
      const s = V(subject(now));
      const vs = velocity(now, s, dt);
      damp(this.pos, vel, s.clone().add(off).addScaledVector(vs, leadP), omega, dt);
      damp(this.target, tvel, s.clone().add(look).addScaledVector(vs, leadT), omega * 1.6, dt);
      this.apply();
      yield;
    }
  }

  /** Whip pan: fast swing to a new shot with directional motion blur (a clean anime cut). */
  public *whip(shot: Shot, duration = 0.45, dir: 'left' | 'right' | 'up' | 'down' = 'right'): ThreadGenerator {
    this.whipDir.set(dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir === 'up' ? 1 : dir === 'down' ? -1 : 0);
    const fromP = this.pos.clone();
    const fromT = this.target.clone();
    const tp = shot.pos ? V(shot.pos) : fromP;
    const tt = shot.target ? V(shot.target) : fromT;
    const ff = this.fov;
    const tf = shot.mm !== undefined ? lens(shot.mm) : shot.fov ?? ff;
    yield* tween(duration, v => {
      const t = v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
      this.pos.lerpVectors(fromP, tp, t);
      this.target.lerpVectors(fromT, tt, t);
      this.fov = ff + (tf - ff) * t;
      this.whipAmount = Math.sin(v * Math.PI) ** 1.5;
      this.apply();
    });
    this.whipAmount = 0;
    if (shot.roll !== undefined) this.roll = shot.roll;
    this.apply();
  }

  /** Quick push toward the target on a key word, then settle back (or hold). */
  public *punchIn(amount = 0.1, duration = 0.3, hold = false): ThreadGenerator {
    const from = this.punch;
    yield* tween(duration, v => {
      this.punch = from + (amount - from) * easeOutCubic(v);
      this.apply();
    });
    if (!hold) {
      yield* tween(duration * 1.8, v => {
        this.punch = amount * (1 - easeInOutCubic(v));
        this.apply();
      });
    }
  }

  /** Impact shake that decays (impacts only). */
  public *shake(amp = 0.08, duration = 0.3): ThreadGenerator {
    const rnd = useRandom();
    yield* tween(duration, v => {
      const k = (1 - v) ** 2 * amp;
      this.shakeOff.set((rnd.nextFloat() - 0.5) * k, (rnd.nextFloat() - 0.5) * k, (rnd.nextFloat() - 0.5) * k * 0.5);
      this.apply();
    });
    this.shakeOff.set(0, 0, 0);
    this.apply();
  }

  /**
   * Background life: a slow, smooth float of position and aim (a steadicam, not a shaky cam).
   * `yield rig.drift()` once per scene; it runs until the scene ends.
   */
  public *drift(amount = 0.04, speed = 0.3): ThreadGenerator {
    while (true) {
      this.driftAt(useTime(), amount, speed);
      this.apply();
      yield;
    }
  }

  /** Set the handheld offsets for `time` (call once at setup so frame 0 matches frame 1). */
  public driftAt(time: number, amount = 0.04, speed = 0.3) {
    const t = time * speed;
    this.driftOff.set(Math.sin(t * 2.1) * amount, Math.sin(t * 1.3 + 1) * amount * 0.6, Math.cos(t * 1.7) * amount * 0.4);
    this.driftLook.set(Math.sin(t * 1.1 + 2) * amount * 0.5, Math.sin(t * 0.9) * amount * 0.35, 0);
  }

  /** Lens dive into `portal` until it fills the frame (cut on the last frame, then emerge()). */
  public *dive(portal: THREE.Vector3Like, duration = 0.7): ThreadGenerator {
    const p = V(portal);
    const from = this.pos.clone();
    const ft = this.target.clone();
    const f0 = this.fov;
    yield* tween(duration, v => {
      const t = v * v * v;
      this.target.lerpVectors(ft, p, Math.min(1, v * 2.5));
      this.pos.lerpVectors(from, p, t * 0.985);
      this.fov = f0 + t * 18;
      this.apply();
    });
  }

  /** Arrive in a new place moving fast and decelerating (pair with dive()). */
  public *emerge(shot: Shot, duration = 0.8): ThreadGenerator {
    const tp = V(shot.pos ?? this.pos);
    const tt = V(shot.target ?? this.target);
    const dir = tp.clone().sub(tt).normalize();
    const f = shot.mm !== undefined ? lens(shot.mm) : shot.fov ?? this.fov;
    this.set({pos: tp.clone().addScaledVector(dir, -2.5), target: tt, fov: f + 16});
    yield* this.to({pos: tp, target: tt, fov: f, roll: shot.roll ?? 0}, duration, easeOutCubic);
  }

  /** Project a world point to Motion Canvas view coordinates (origin centre, +y down). */
  public project(p: THREE.Vector3Like): [number, number] {
    const v = V(p).project(this.camera);
    return [(v.x * this.view.w) / 2, (-v.y * this.view.h) / 2];
  }

  /** True when a world point is in front of the camera. */
  public inFront(p: THREE.Vector3Like) {
    const d = V(p).sub(this.camera.position);
    const f = new THREE.Vector3();
    this.camera.getWorldDirection(f);
    return d.dot(f) > 0;
  }

  /** Distance from camera to a point (for depth-of-field focus). */
  public distanceTo(p: THREE.Vector3Like): number {
    return this.camera.position.distanceTo(V(p));
  }
}

/** Critically damped spring step ("smooth damp", Game Programming Gems 4). */
function damp(x: THREE.Vector3, v: THREE.Vector3, goal: THREE.Vector3, omega: number, dt: number) {
  const k = omega * dt;
  const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const change = x.clone().sub(goal);
  const temp = v.clone().addScaledVector(change, omega).multiplyScalar(dt);
  v.sub(temp.clone().multiplyScalar(omega)).multiplyScalar(e);
  x.copy(goal.clone().add(change.add(temp).multiplyScalar(e)));
}
