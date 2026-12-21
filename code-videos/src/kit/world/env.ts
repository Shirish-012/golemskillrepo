// The world: an open landscape under a painted sky. Sun + coloured ambient (anime shadows take
// the sky's tint), painted ground, two rings of hazy hills, wind-blown grass, fog that melts
// the land into the horizon, and time-of-day moods you can blend between mid-shot.
// World units are metres. Ground is y = 0. The camera usually looks down -z.
import * as THREE from 'three';
import {ThreadGenerator, easeInOutCubic, tween} from '@motion-canvas/core';
import {MoodName, SKIES, Sky, Style, mix} from '../theme';
import {Grass, GrassOptions} from './grass';
import {SkyDome, CloudOptions} from './sky';
import {TOON, canvasTexture, prng, resetOutlines, resetToon, toon} from './toon';

export interface WorldOptions {
  mood?: MoodName;
  /** Grass options, or false for none (towns, snow, interiors). */
  grass?: GrassOptions | false;
  clouds?: CloudOptions;
  /** Hills on the horizon. */
  hills?: boolean;
  /** Shadow box size (m) around the shadow focus. */
  shadowSize?: number;
}

export function sunDirection(azDeg: number, elDeg: number) {
  const az = THREE.MathUtils.degToRad(azDeg);
  const el = THREE.MathUtils.degToRad(elDeg);
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}

export class World {
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly sky: SkyDome;
  public readonly sun: THREE.DirectionalLight;
  public readonly hemi: THREE.HemisphereLight;
  public readonly ground: THREE.Mesh;
  public readonly hills = new THREE.Group();
  public readonly grass: Grass | null;
  /** Put props/characters here. */
  public readonly root = new THREE.Group();
  /** Sun azimuth (deg); 0 = sun ahead of a camera looking down -z, 180 = behind it. */
  public sunAzim: number;
  /** Point the shadow box follows (default: 14 m in front of the camera). */
  public shadowFocus: THREE.Vector3 | null = null;
  public sky0: Sky;
  public time = 0;
  private readonly shadowSize: number;
  private readonly fog: THREE.Fog;

  public constructor(public readonly style: Style, o: WorldOptions = {}) {
    resetToon();
    resetOutlines();
    const b = style.biome;
    this.sunAzim = style.sunAzim;
    this.sky0 = {...SKIES[o.mood ?? 'golden']};
    this.shadowSize = o.shadowSize ?? 46;

    this.camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.2, 2500);
    this.camera.position.set(0, 1.6, 8);
    this.camera.lookAt(0, 1.2, 0);

    this.sky = new SkyDome({seed: style.seed % 997, ...o.clouds});
    this.scene.add(this.sky.group);
    this.fog = new THREE.Fog('#ffffff', 60, 800);
    this.scene.fog = this.fog;

    // Ground: painted patches, tiled every 40 m.
    const gtex = this.groundTexture();
    gtex.repeat.set(75, 75);
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(3000, 3000),
      toon(b.ground, {shade: 'soft', map: gtex, rim: 0}),
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.ground.userData.noOutline = true;
    this.scene.add(this.ground);

    if (o.hills !== false) this.buildHills();
    this.scene.add(this.hills);

    this.grass = o.grass === false ? null : new Grass(b, {seed: style.seed % 1009, ...(o.grass ?? {})});
    if (this.grass) this.scene.add(this.grass.mesh);

    this.hemi = new THREE.HemisphereLight('#ffffff', '#666666', 1);
    this.sun = new THREE.DirectionalLight('#ffffff', 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    const sc = this.sun.shadow.camera;
    const hs = this.shadowSize / 2;
    sc.left = sc.bottom = -hs;
    sc.right = sc.top = hs;
    sc.near = 1;
    sc.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 1.6;
    this.scene.add(this.hemi, this.sun, this.sun.target, this.root);
    this.apply();
  }

  private groundTexture() {
    const b = this.style.biome;
    const r = prng(this.style.seed % 7919);
    const W = 1024;
    const {tex} = canvasTexture(W, W, ctx => {
      ctx.fillStyle = b.ground;
      ctx.fillRect(0, 0, W, W);
      const blot = (x: number, y: number, rad: number, color: string, a: number) => {
        for (const dx of [-W, 0, W])
          for (const dy of [-W, 0, W]) {
            const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = a;
            ctx.fillStyle = g;
            ctx.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
          }
      };
      for (let i = 0; i < 26; i++) blot(r() * W, r() * W, 80 + r() * 220, b.ground2, 0.55);
      for (let i = 0; i < 18; i++) blot(r() * W, r() * W, 60 + r() * 160, mix(b.ground, '#ffffff', 0.18), 0.35);
      ctx.globalAlpha = 1;
      for (let i = 0; i < 2500; i++) {
        ctx.fillStyle = r() > 0.5 ? mix(b.ground, '#000000', 0.12) : mix(b.ground, '#ffffff', 0.12);
        ctx.globalAlpha = 0.35;
        ctx.fillRect(r() * W, r() * W, 2 + r() * 4, 2 + r() * 4);
      }
      ctx.globalAlpha = 1;
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  private buildHills() {
    const b = this.style.biome;
    const r = prng(this.style.seed % 3571);
    const ring = (radius: number, hMin: number, hMax: number, color: string, waves: number) => {
      const N = 256;
      const pos: number[] = [];
      const idx: number[] = [];
      const ph = [r() * 6, r() * 6, r() * 6];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const h =
          hMin +
          (hMax - hMin) *
            (0.5 + 0.28 * Math.sin(a * waves + ph[0]) + 0.16 * Math.sin(a * waves * 2.3 + ph[1]) + 0.08 * Math.sin(a * waves * 5.1 + ph[2]));
        const x = Math.sin(a) * radius;
        const z = -Math.cos(a) * radius;
        // three rows: foot, shoulder, crest (rounded profile)
        pos.push(x, -4, z, x * 0.985, h * 0.72, z * 0.985, x * 0.97, h, z * 0.97);
        if (i < N) {
          const k = i * 3;
          for (const [a0, a1] of [[0, 1], [1, 2]]) idx.push(k + a0, k + 3 + a0, k + a1, k + a1, k + 3 + a0, k + 3 + a1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, toon(color, {shade: 'soft', rim: 0.3, side: THREE.DoubleSide}));
      m.userData.noOutline = true;
      this.hills.add(m);
    };
    ring(330, 10, 42, b.hills, 5);
    ring(600, 30, 110, mix(b.hills, '#8899bb', 0.35), 3);
  }

  /** Current sun direction (world). */
  public sunDir() {
    return sunDirection(this.sunAzim, this.sky0.sunElev);
  }

  /** Push the current mood into lights, fog, sky and shared toon uniforms. */
  public apply() {
    const s = this.sky0;
    this.fog.color.set(s.haze);
    this.fog.near = s.fogNear;
    this.fog.far = s.fogFar;
    this.hemi.color.set(s.hemiSky);
    this.hemi.groundColor.set(s.hemiGround);
    this.hemi.intensity = s.hemiIntensity;
    this.sun.color.set(s.sun);
    this.sun.intensity = s.sunIntensity;
    TOON.rimColor.value.set(s.rim);
    TOON.rimStrength.value = s.rimStrength;
    TOON.ink.value.set(s.ink);
    TOON.sunColor.value.set(s.sun).multiplyScalar(Math.min(1.2, s.sunIntensity / 2.6));
    this.sky.setSky(s, this.sunDir());
  }

  public mood(name: MoodName) {
    this.sky0 = {...SKIES[name]};
    this.apply();
  }

  /** Blend to another time of day over `duration` seconds (colour script transitions). */
  public *toMood(name: MoodName, duration = 1.5): ThreadGenerator {
    const from = {...this.sky0};
    const to = SKIES[name];
    const ca = new THREE.Color();
    const cb = new THREE.Color();
    yield* tween(duration, v => {
      const t = easeInOutCubic(v);
      const out: any = {};
      for (const k of new Set([...Object.keys(from), ...Object.keys(to)]) as Set<keyof Sky>) {
        // optional numeric fields (clouds) default to 1 on the side that leaves them out
        const a = from[k] ?? 1;
        const b = to[k] ?? 1;
        out[k] = typeof a === 'number' ? a + ((b as number) - a) * t : '#' + ca.set(a as string).lerp(cb.set(b as string), t).getHexString();
      }
      this.sky0 = out;
      this.apply();
    });
  }

  /** Per-frame upkeep (called from the Three node's onBeforeRender). */
  public update(time: number) {
    this.time = time;
    const cam = this.camera;
    cam.updateMatrixWorld();
    this.sky.update(cam, time);
    this.hills.position.set(cam.position.x * 0.9, 0, cam.position.z * 0.9);
    const fwd = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    if (this.grass) {
      const size = this.grass.uniforms.uSize.value;
      this.grass.update(time, {x: cam.position.x + fwd.x * size * 0.3, y: cam.position.z + fwd.z * size * 0.3});
    }
    const focus = this.shadowFocus ?? cam.position.clone().addScaledVector(fwd, this.shadowSize * 0.32).setY(0);
    const dir = this.sunDir();
    this.sun.position.copy(focus).addScaledVector(dir, 120);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    TOON.rimDir.value.copy(dir).transformDirection(cam.matrixWorldInverse);
  }

  public get exposure() {
    return this.sky0.exposure;
  }
}
