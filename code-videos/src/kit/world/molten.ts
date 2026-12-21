// Molten metal in the GOLDEN HOUR look: flat cel bands of colour (deep red, orange, yellow,
// white-hot) that bloom only where they are hottest, never a photo texture.
//
//  MoltenCurtain  a falling sheet of molten iron (two layered shader planes): streaks fall and
//                 ripple, the edges wobble, thin gaps show what is behind it, and a hole can
//                 open around a hand or arm with a white-hot rim while the flow parts around it.
//  MoltenPool     a glowing strip of molten metal (the slot a curtain falls into, a crucible).
//  Sparks         deterministic spark streams and bursts: ballistic streaks with one bounce,
//                 hot white-yellow cooling to red, stretched along their velocity.
//  heatGlow       a soft additive halo (reads as heat in the air around the metal).
//  TimeWarp       slow motion as a pure function of time (flow and sparks take warped time).
// Everything is a pure function of the time it is given, so frames re-render identically.
import * as THREE from 'three';
import {canvasTexture, prng} from './toon';

const NOISE = /* glsl */ `
float mHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float mNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x), mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// cel bands: dark crust (the ink edge round every gap) -> deep red -> orange -> yellow streaks
// -> rare white-hot cores. Linear HDR: only the yellow and white bands reach the bloom threshold.
vec3 mBands(float v, float fw, float glow) {
  vec3 c = vec3(0.42, 0.05, 0.03) * 0.9;
  c = mix(c, vec3(0.9, 0.13, 0.03) * 1.25, smoothstep(0.375 - fw, 0.375 + fw, v));
  c = mix(c, vec3(1.0, 0.36, 0.04) * 1.6, smoothstep(0.5 - fw, 0.5 + fw, v));
  c = mix(c, vec3(1.0, 0.68, 0.18) * 2.4, smoothstep(0.64 - fw, 0.64 + fw, v));
  c = mix(c, vec3(1.0, 0.92, 0.66) * 3.4, smoothstep(0.76 - fw, 0.76 + fw, v));
  return c * glow;
}`;

export interface CurtainOptions {
  width: number;
  height: number;
  seed?: number;
}

/** A falling sheet of molten iron. Its local origin is the bottom centre; it hangs in x-y. */
export class MoltenCurtain {
  public readonly group = new THREE.Group();
  public readonly uniforms = {
    uTime: {value: 0},
    uSize: {value: new THREE.Vector2(1, 1)},
    /** Hole: local x, y, radius, amount (0 = closed). */
    uHole: {value: new THREE.Vector4(0, 1, 0.1, 0)},
    uGlow: {value: 1},
    /** Fall speed of the streaks (m/s of pattern). */
    uSpeed: {value: 2.3},
    /** Streams per metre once the sheet breaks up below the lip. */
    uStreams: {value: 7.0},
  };

  public constructor(o: CurtainOptions) {
    this.uniforms.uSize.value.set(o.width, o.height);
    const r = prng(o.seed ?? 7);
    // one layer: the sheet pours over the lip and breaks into streams, and what is behind it
    // (the crown) shows between them; a second layer would close those windows
    for (const [dz, seed, glow] of [[0.0, r() * 50, 1]] as const) {
      const geo = new THREE.PlaneGeometry(o.width, o.height, 16, 48);
      geo.translate(0, o.height / 2, 0);
      const mat = new THREE.ShaderMaterial({
        uniforms: {...this.uniforms, uSeed: {value: seed}, uLayerGlow: {value: glow}},
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform vec2 uSize;
          uniform float uSeed;
          uniform vec4 uHole;
          varying vec2 vP;
          void main() {
            vec3 p = position;
            float y = uSize.y - p.y;
            // ripples running down the sheet, bigger lower down where the stream has sped up
            float amp = 0.006 + 0.014 * clamp(y / uSize.y, 0.0, 1.0);
            p.z += sin(y * 6.5 - uTime * 7.0 + p.x * 3.0 + uSeed) * amp + sin(y * 13.0 - uTime * 12.0 - p.x * 5.0) * amp * 0.45;
            // the flow bulges toward the viewer around whatever pushes through it
            vec2 d = p.xy - uHole.xy;
            p.z += uHole.w * 0.05 * exp(-dot(d, d) / (uHole.z * uHole.z * 3.0));
            vP = p.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec2 uSize;
          uniform float uSeed;
          uniform vec4 uHole;
          uniform float uGlow;
          uniform float uLayerGlow;
          uniform float uSpeed;
          uniform float uStreams;
          varying vec2 vP;
          ${NOISE}
          void main() {
            vec2 p = vP;
            // the flow parts around a hole
            vec2 d = p - uHole.xy;
            float dl = length(d);
            float part = uHole.w * exp(-dl * dl / (uHole.z * uHole.z * 5.0));
            p.x += sign(d.x) * part * uHole.z * 0.9;
            float y = uSize.y - p.y;                 // distance below the lip
            float s = y * 0.9 + uTime * uSpeed + uSeed;
            float v = mNoise(vec2(p.x * 10.0 + uSeed, s * 1.1)) * 0.55
                    + mNoise(vec2(p.x * 26.0 - uSeed * 2.0, s * 2.4)) * 0.3
                    + mNoise(vec2(p.x * 3.6, s * 0.45 + 3.0)) * 0.15;
            // thick and hot where it pours over the lip
            float lip = smoothstep(0.22, 0.0, y);
            v = mix(v, 0.68, lip * 0.7);
            // wobbling side edges, narrowing a little as the stream falls
            float halfW = uSize.x * 0.5 - 0.015 - 0.05 * mNoise(vec2(s * 1.3, p.x > 0.0 ? 3.0 : 9.0)) - 0.03 * clamp(y / uSize.y, 0.0, 1.0);
            float fw = fwidth(v) * 0.8 + 0.003;
            float fe = fwidth(p.x) * 1.5 + 0.002;
            // the sheet leaves the lip whole and breaks into wavering streams as it falls
            float sx = p.x * uStreams + (mNoise(vec2(p.x * 2.0 + uSeed, s * 0.3)) - 0.5) * 1.1;
            float cell = fract(sx) - 0.5;
            float sw = 0.3 + 0.16 * mNoise(vec2(floor(sx) * 3.7 + uSeed, s * 0.22));
            sw = mix(sw, 0.62, smoothstep(0.5, 0.0, y));
            float fs = fwidth(sx) * 1.2 + 0.004;
            float stream = 1.0 - smoothstep(sw - fs, sw + fs, abs(cell));
            float a = stream * smoothstep(0.335 - fw, 0.335 + fw, v) * (1.0 - smoothstep(halfW - fe, halfW + fe, abs(p.x)));
            // dark crust down each stream's edges (the ink line of the cel look)
            float crust = smoothstep(sw - 0.075 - fs, sw - 0.075 + fs, abs(cell));
            v = mix(v, min(v, 0.35), crust);
            vec3 c = mBands(v, fw, uGlow * uLayerGlow);
            // hole: cut out round the limb, with a ragged white-hot lip where the iron parts
            float ang = atan(d.y, d.x);
            float rag = 1.0 + 0.22 * (mNoise(vec2(ang * 2.2 + uSeed, uTime * 3.0)) - 0.5) + 0.12 * (mNoise(vec2(ang * 5.0 - uSeed, uTime * 5.0)) - 0.5);
            float hr = uHole.z * rag;
            float hole = smoothstep(hr * 0.9, hr * 1.02, dl);
            float rim = (1.0 - smoothstep(hr * 1.02, hr * 1.28, dl)) * hole * uHole.w;
            c = mix(c, vec3(1.0, 0.8, 0.42) * 2.3 * uGlow, rim);
            a *= mix(1.0, hole, uHole.w);
            a *= smoothstep(0.0, 0.05, p.y);
            if (a < 0.01) discard;
            gl_FragColor = vec4(c, a);
          }`,
      });
      const m = new THREE.Mesh(geo, mat);
      m.position.z = dz;
      m.userData.noOutline = true;
      m.renderOrder = 2;
      this.group.add(m);
    }
  }

  /** Set the flow clock (seconds; pass warped time for slow motion). */
  public update(flowTime: number) {
    this.uniforms.uTime.value = flowTime;
  }

  /**
   * Open a hole where a limb crosses the sheet: give the world points of the limb's two ends
   * (elbow and hand). The hole follows the crossing point; it closes when nothing crosses.
   */
  public pierce(a: THREE.Vector3 | null, b: THREE.Vector3 | null, radius = 0.09, amount = 1) {
    const h = this.uniforms.uHole.value;
    if (!a || !b || amount <= 0) {
      h.w = 0;
      return;
    }
    this.group.updateMatrixWorld();
    const inv = new THREE.Matrix4().copy(this.group.matrixWorld).invert();
    const la = a.clone().applyMatrix4(inv);
    const lb = b.clone().applyMatrix4(inv);
    // crossing of segment a-b with the plane z = 0 (or the nearest end when it doesn't cross)
    let p: THREE.Vector3;
    let near = 1;
    if (Math.sign(la.z) !== Math.sign(lb.z)) {
      const u = la.z / (la.z - lb.z);
      p = la.clone().lerp(lb, u);
    } else {
      p = Math.abs(la.z) < Math.abs(lb.z) ? la : lb;
      near = THREE.MathUtils.smoothstep(0.12 - Math.abs(p.z), 0, 0.12);
    }
    h.set(p.x, p.y, radius, amount * near);
  }
}

/** A glowing strip of molten metal, lying flat (x-z), centred on its origin. */
export class MoltenPool {
  public readonly mesh: THREE.Mesh;
  public readonly uniforms = {uTime: {value: 0}, uGlow: {value: 1}};

  public constructor(width: number, depth: number, seed = 3) {
    const mat = new THREE.ShaderMaterial({
      uniforms: {...this.uniforms, uSeed: {value: seed}},
      vertexShader: /* glsl */ `
        varying vec2 vP;
        void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uGlow;
        uniform float uSeed;
        varying vec2 vP;
        ${NOISE}
        void main() {
          vec2 p = vP * 7.0;
          float v = mNoise(p + vec2(uTime * 0.6 + uSeed, uTime * 0.9)) * 0.6 + mNoise(p * 2.3 - vec2(uTime * 1.3, uSeed)) * 0.4;
          v = 0.38 + v * 0.62;
          float fw = fwidth(v) * 0.8 + 0.003;
          gl_FragColor = vec4(mBands(v, fw, uGlow), 1.0);
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.userData.noOutline = true;
  }

  public update(flowTime: number) {
    this.uniforms.uTime.value = flowTime;
  }
}

/** A soft additive halo (heat in the air). Faces the camera when `billboard` is set each frame. */
export function heatGlow(size: number, color = '#FF7A2E', strength = 0.9) {
  const {tex} = canvasTexture(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(color).multiplyScalar(strength),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.userData.noOutline = true;
  m.renderOrder = 3;
  return m;
}

// ------------------------------------------------------------------ sparks
export interface SparkSource {
  /** Where sparks are born (world), evaluated at each spark's birth time. */
  at: (t: number) => THREE.Vector3Like;
  /** Mean launch direction (normalised inside) and cone half-angle (radians). */
  dir: THREE.Vector3Like;
  spread: number;
  speed: [number, number];
  life: [number, number];
  /** Floor height for the single bounce (default 0). */
  floor?: number;
  /** Size scale. */
  size?: number;
}

interface Stream extends SparkSource {
  kind: 'stream';
  rate: number;
  from: number;
  to: number;
  slots: number;
  first: number;
}
interface Burst extends SparkSource {
  kind: 'burst';
  t0: number;
  n: number;
  first: number;
}

const G = 9.8;
const hash = (a: number, b: number, c = 0) => {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Deterministic sparks (one InstancedMesh). Add streams and bursts, then update(t) per frame. */
export class Sparks {
  public readonly mesh: THREE.InstancedMesh;
  private readonly sources: (Stream | Burst)[] = [];
  private used = 0;
  private readonly m4 = new THREE.Matrix4();
  private readonly col = new THREE.Color();

  public constructor(private readonly max = 600, private readonly seed = 1) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0, -0.5); // the streak trails behind its head
    const mat = new THREE.MeshBasicMaterial({color: '#ffffff', fog: false});
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.frustumCulled = false;
    this.mesh.userData.noOutline = true;
    this.mesh.castShadow = false;
    this.mesh.count = 0;
  }

  /** A steady stream: `rate` sparks a second between `from` and `to`. */
  public stream(s: SparkSource & {rate: number; from?: number; to?: number}) {
    const slots = Math.ceil(s.rate * s.life[1]) + 2;
    const first = this.alloc(slots);
    this.sources.push({...s, kind: 'stream', from: s.from ?? -1e9, to: s.to ?? 1e9, slots, first});
  }

  /** A one-off burst of `n` sparks at time t0. */
  public burst(t0: number, n: number, s: SparkSource) {
    const first = this.alloc(n);
    this.sources.push({...s, kind: 'burst', t0, n, first});
  }

  private alloc(n: number) {
    const first = this.used;
    this.used = Math.min(this.max, this.used + n);
    this.mesh.count = this.used;
    return first;
  }

  public update(t: number) {
    const hide = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.used; i++) this.mesh.setMatrixAt(i, hide);
    this.sources.forEach((s, si) => {
      if (s.kind === 'burst') {
        for (let k = 0; k < s.n && s.first + k < this.max; k++) this.place(s.first + k, s, si, k, 0, s.t0 + hash(si, k, 9) * 0.05, t);
      } else {
        const period = s.slots / s.rate;
        for (let k = 0; k < s.slots && s.first + k < this.max; k++) {
          const off = k / s.rate + hash(si, k, 7) / s.rate;
          const cycle = Math.floor((t - off) / period);
          const birth = off + cycle * period;
          if (birth < s.from || birth > s.to) continue;
          this.place(s.first + k, s, si, k, cycle, birth, t);
        }
      }
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  private place(slot: number, s: SparkSource, si: number, k: number, cycle: number, birth: number, t: number) {
    const r = (j: number) => hash(this.seed * 131 + si, k * 977 + cycle, j);
    const life = s.life[0] + (s.life[1] - s.life[0]) * r(1);
    const age = t - birth;
    if (age < 0 || age > life) return;
    const o = s.at(birth);
    // launch direction inside the cone
    const d = new THREE.Vector3(s.dir.x, s.dir.y, s.dir.z).normalize();
    const side = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(d, side).normalize();
    const w = new THREE.Vector3().crossVectors(d, u);
    const ang = s.spread * Math.sqrt(r(2));
    const rot = r(3) * Math.PI * 2;
    const dir = d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, Math.sin(ang) * Math.cos(rot)).addScaledVector(w, Math.sin(ang) * Math.sin(rot));
    const v0 = dir.multiplyScalar(s.speed[0] + (s.speed[1] - s.speed[0]) * r(4));
    const floor = s.floor ?? 0;
    // ballistic flight with one damped bounce off the floor
    const y0 = o.y - floor;
    const disc = v0.y * v0.y + 2 * G * Math.max(0, y0);
    const tHit = (v0.y + Math.sqrt(disc)) / G;
    const p = new THREE.Vector3();
    const v = new THREE.Vector3();
    if (age < tHit) {
      p.set(o.x + v0.x * age, o.y + v0.y * age - 0.5 * G * age * age, o.z + v0.z * age);
      v.set(v0.x, v0.y - G * age, v0.z);
    } else {
      const a2 = age - tHit;
      const vy = -(v0.y - G * tHit) * 0.32;
      const hx = o.x + v0.x * tHit;
      const hz = o.z + v0.z * tHit;
      p.set(hx + v0.x * 0.55 * a2, floor + Math.max(0, vy * a2 - 0.5 * G * a2 * a2), hz + v0.z * 0.55 * a2);
      v.set(v0.x * 0.55, vy - G * a2, v0.z * 0.55);
    }
    const u01 = age / life;
    const speed = v.length();
    const len = THREE.MathUtils.clamp(speed * 0.022, 0.015, 0.14) * (s.size ?? 1);
    const thick = 0.011 * (s.size ?? 1) * (1 - u01 * 0.6);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.clone().normalize());
    this.m4.compose(p, q, new THREE.Vector3(thick, thick, len));
    this.mesh.setMatrixAt(slot, this.m4);
    // white-yellow when fresh, cooling to orange and dull red (HDR: fresh sparks bloom)
    const heat = 1 - u01;
    this.col.setRGB(1, 0.35 + 0.55 * heat, 0.08 + 0.5 * heat * heat).multiplyScalar(1.2 + 3.2 * heat);
    this.mesh.setColorAt(slot, this.col);
  }
}

// ------------------------------------------------------------------ slow motion
/**
 * Slow motion as a pure function of time: speed(t) keys ([time, speed], smooth steps), and
 * warp(t) = integral of speed from 0 (precomputed). Feed warp(t) to flows and sparks.
 */
export class TimeWarp {
  private readonly table: Float32Array;
  private readonly dt = 1 / 240;

  public constructor(private readonly keys: [number, number][], private readonly end = 120) {
    const n = Math.ceil(end / this.dt) + 1;
    this.table = new Float32Array(n);
    let acc = 0;
    for (let i = 1; i < n; i++) {
      acc += this.speed((i - 0.5) * this.dt) * this.dt;
      this.table[i] = acc;
    }
  }

  public speed(t: number) {
    const k = this.keys;
    if (!k.length) return 1;
    if (t <= k[0][0]) return k[0][1];
    for (let i = 0; i < k.length - 1; i++) {
      const [t0, v0] = k[i];
      const [t1, v1] = k[i + 1];
      if (t <= t1) {
        const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1;
        return v0 + (v1 - v0) * u * u * (3 - 2 * u);
      }
    }
    return k[k.length - 1][1];
  }

  public warp(t: number) {
    if (t <= 0) return t * this.speed(0);
    const x = t / this.dt;
    const i = Math.min(this.table.length - 2, Math.floor(x));
    return this.table[i] + (this.table[i + 1] - this.table[i]) * (x - i);
  }
}
