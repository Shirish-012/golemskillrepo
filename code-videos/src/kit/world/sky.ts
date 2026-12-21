// The painted sky: gradient dome with sun disc + halo + night stars, and cel-shaded cumulus
// cards (three tone bands, like anime background painting). Both follow the camera, so they
// sit "at infinity" however far the camera travels.
import * as THREE from 'three';
import {Sky} from '../theme';
import {prng} from './toon';

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // always at the far plane
}`;

const skyFrag = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uHaze;
uniform vec3 uSun;
uniform vec3 uSunDir;
uniform float uSunSize;
uniform float uGlow;
uniform float uStars;
varying vec3 vDir;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  float t = pow(clamp(h, 0.0, 1.0), 0.5);
  vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 1.0, t));
  float sd = dot(d, uSunDir);
  float sunSide = pow(max(sd, 0.0), 4.0);
  // warm wash along the horizon on the sun's side
  col = mix(col, mix(col, uSun, 0.6), sunSide * (1.0 - t) * uGlow);
  // under the horizon: the same haze as the fog, so the land melts into the sky
  col = mix(col, uHaze, smoothstep(0.015, -0.05, h));
  // sun disc + halo
  if (uSunSize > 0.0) {
    float c0 = cos(uSunSize);
    float disc = smoothstep(c0, mix(c0, 1.0, 0.25), sd);
    col += uSun * disc * 4.0;
    col += uSun * (pow(max(sd, 0.0), 300.0) * 1.2 + pow(max(sd, 0.0), 30.0) * 0.22) * uGlow;
  }
  // stars (night)
  if (uStars > 0.0 && h > 0.0) {
    vec3 q = floor(d * 420.0);
    float s = step(0.9972, hash(q));
    float tw = 0.6 + 0.4 * hash(q + 7.0);
    col += vec3(s * tw * uStars * smoothstep(0.02, 0.3, h));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const cloudVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const cloudFrag = /* glsl */ `
uniform sampler2D map;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uSun;
uniform float uSunSide;
uniform float uOpacity;
uniform float uNear;
uniform float uFade;
uniform vec3 uToSun; // xy: unit direction to the sun in billboard axes, z: how off-centre it is
varying vec2 vUv;
float inside(vec2 uv) { return smoothstep(0.25, 0.75, texture2D(map, uv).a); }
void main() {
  // R = lit band, G = crown highlight, B = scalloped underside, A = silhouette (all crisp masks)
  vec4 t = texture2D(map, vUv);
  float a = smoothstep(0.25, 0.75, t.a) * uOpacity * uFade;
  if (a < 0.003) discard;
  float low = uSunSide;
  // 0 when the sun sits right behind the cloud's centre (lining all round), 1 when off to a side
  float side = smoothstep(0.02, 0.1, uToSun.z);
  // a low sun under the cloud lights its scalloped underside warm (the sunset under-glow)
  float under = smoothstep(0.1, 0.7, -uToSun.y) * side * low;
  vec3 underCol = mix(uShade * vec3(0.82, 0.8, 0.9), mix(uLit, uSun, 0.55) * 1.05, under);
  vec3 front = mix(uShade, underCol, t.b);
  front = mix(front, uLit, t.r);
  front = mix(front, mix(uLit, uSun, 0.45) * 1.06, t.g);
  // back-lit (cloud near the sun): dusky body, hot lining only on the edge that faces the sun
  // Lining = how much coverage drops when stepping toward the sun (plus two taps fanned
  // +-35 deg): only edges that face the sun light, and the blurred fringe of a far, mipmapped
  // cloud can never light all round. Step: 6 texels, at least 3 screen px, so it stays crisp.
  // When the sun sits right behind the cloud's centre the lining runs all round (silver lining).
  float lining = 0.0;
  float inner = 0.0;
  if (uNear * low > 0.01) {
    float here = inside(vUv);
    vec2 st = max(vec2(1.0 / 1024.0, 1.0 / 512.0) * 6.0, fwidth(vUv) * 3.0);
    vec2 d0 = uToSun.xy;
    vec2 d1 = vec2(d0.x * 0.819 - d0.y * 0.574, d0.x * 0.574 + d0.y * 0.819);
    vec2 d2 = vec2(d0.x * 0.819 + d0.y * 0.574, -d0.x * 0.574 + d0.y * 0.819);
    float edge = max(0.0, here - inside(vUv + d0 * st));
    edge = max(edge, 0.45 * max(0.0, here - inside(vUv + d0 * st * 2.6)));
    edge = max(edge, 0.7 * max(0.0, here - inside(vUv + d1 * st)));
    edge = max(edge, 0.7 * max(0.0, here - inside(vUv + d2 * st)));
    lining = edge * side;
    if (side < 0.99) {
      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.7853982;
        vec2 dir = vec2(cos(ang), sin(ang));
        lining = max(lining, (1.0 - side) * max(0.0, here - inside(vUv + dir * st)));
      }
    }
    // a broad, soft brightening across the half of the cloud nearer the sun
    inner = side * max(0.0, here - inside(vUv + d0 * st * 9.0));
  }
  vec3 back = mix(uShade, uLit, 0.34 + 0.16 * inner);
  back = mix(back, underCol, t.b * 0.7);
  back = mix(back, uSun * 1.5 + 0.1, lining);
  vec3 c = mix(front, back, uNear * low);
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * Cel-shaded cumulus card. Puffs are unioned into a silhouette; the same puffs, shifted up and
 * shrunk, make the lit band; smaller crowns make the highlight; a row of low puffs makes the
 * darker scalloped underside. Every band edge follows the puff outlines, like painted anime skies.
 */
function cumulusTexture(seed: number, kind: 'tower' | 'bank' | 'wisp' = 'tower') {
  const W = 1024, H = 512;
  const r = prng(seed);
  const mk = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c.getContext('2d')!;
  };
  const base = H * (kind === 'wisp' ? 0.56 : 0.82);
  const puffs: [number, number, number][] = [];
  const n = kind === 'bank' ? 11 : kind === 'wisp' ? 13 : 8;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const bulge = Math.pow(Math.sin(t * Math.PI), kind === 'tower' ? 1.4 : 0.8);
    if (kind === 'wisp') {
      // a long thin streak: small puffs on a gentle line, fattest just off-centre
      // broad, flat puffs: each leaves a low dome above the cut, so the union is one long
      // bumpy streak that tapers at both ends (thin parts survive mip blur at distance)
      const rad = 34 + bulge * 46 * (0.8 + r() * 0.4);
      puffs.push([W * (0.06 + 0.88 * t) + (r() - 0.5) * 20, base + rad * (0.62 - 0.22 * bulge), rad]);
      continue;
    }
    const rad = 44 + bulge * (kind === 'tower' ? 130 : 70) * (0.7 + r() * 0.6);
    const x = W * (0.08 + 0.84 * t) + (r() - 0.5) * 40;
    puffs.push([x, base - rad * 0.62 - bulge * (kind === 'tower' ? 70 : 18), rad]);
  }
  if (kind !== 'wisp') {
    const crowns = kind === 'tower' ? 6 : 4;
    for (let i = 0; i < crowns; i++) {
      const p = puffs[1 + Math.floor(r() * (puffs.length - 2))];
      puffs.push([p[0] + (r() - 0.5) * p[2] * 1.2, p[1] - p[2] * (0.55 + r() * 0.25), p[2] * (0.42 + r() * 0.25)]);
    }
  }
  const circles = (ctx: CanvasRenderingContext2D, f: (p: [number, number, number]) => [number, number, number] | null) => {
    ctx.fillStyle = '#fff';
    for (const p of puffs) {
      const q = f(p);
      if (!q) continue;
      ctx.beginPath();
      ctx.arc(q[0], q[1], Math.max(1, q[2]), 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const clipBelow = (ctx: CanvasRenderingContext2D) => {
    // gently rounded flat base
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(0, base);
    ctx.quadraticCurveTo(W / 2, base + 26, W, base);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  };
  const A = mk();
  circles(A, p => p);
  clipBelow(A);
  const within = (ctx: CanvasRenderingContext2D) => {
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(A.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  };
  const R = mk();
  circles(R, ([x, y, rad]) => [x + rad * 0.12, y - rad * 0.24, rad * 0.86]);
  within(R);
  const G = mk();
  circles(G, ([x, y, rad]) => (y < base - 90 ? [x + rad * 0.18, y - rad * 0.4, rad * 0.5] : null));
  within(G);
  const B = mk();
  circles(B, ([x, y, rad]) => [x - rad * 0.05, base + rad * 0.12, rad * 0.62]);
  within(B);
  const a = A.getImageData(0, 0, W, H).data;
  const rr = R.getImageData(0, 0, W, H).data;
  const g = G.getImageData(0, 0, W, H).data;
  const bb = B.getImageData(0, 0, W, H).data;
  const out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    out[i * 4] = rr[i * 4 + 3];
    out[i * 4 + 1] = g[i * 4 + 3];
    out[i * 4 + 2] = bb[i * 4 + 3];
    out[i * 4 + 3] = a[i * 4 + 3];
  }
  const tex = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  tex.flipY = true;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export interface CloudOptions {
  count?: number;
  seed?: number;
  /** Distance of the cloud ring (world units). */
  distance?: number;
  /** Elevation range in degrees. */
  elev?: [number, number];
  /** Fraction of the sky covered (0..1) — scales the cards. */
  cover?: number;
}

export class SkyDome {
  public readonly group = new THREE.Group();
  private readonly dome: THREE.Mesh;
  private readonly clouds: {mesh: THREE.Mesh; az: number; el: number; dist: number; size: number}[] = [];
  private readonly u = {
    uZenith: {value: new THREE.Color()},
    uHorizon: {value: new THREE.Color()},
    uHaze: {value: new THREE.Color()},
    uSun: {value: new THREE.Color()},
    uSunDir: {value: new THREE.Vector3(0, 0.3, -1).normalize()},
    uSunSize: {value: 0.04},
    uGlow: {value: 1},
    uStars: {value: 0},
  };
  private readonly cu = {
    uLit: {value: new THREE.Color()},
    uShade: {value: new THREE.Color()},
    uSun: {value: new THREE.Color()},
    uSunSide: {value: 0},
    uOpacity: {value: 1},
  };
  /** Slow cloud drift in degrees per second. */
  public drift = 0.25;

  public constructor(o: CloudOptions = {}) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1000, 48, 24),
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);

    const r = prng(o.seed ?? 7);
    const kinds = ['tower', 'bank', 'tower', 'wisp', 'bank', 'wisp'] as const;
    const textures = kinds.map((kd, i) => cumulusTexture((o.seed ?? 7) * 31 + i, kd));
    const n = o.count ?? 18;
    const dist = o.distance ?? 600;
    const [e0, e1] = o.elev ?? [5, 30];
    const cover = o.cover ?? 0.55;
    for (let i = 0; i < n; i++) {
      const ti = i % textures.length;
      const tex = textures[ti];
      const mat = new THREE.ShaderMaterial({
        uniforms: {...this.cu, map: {value: tex}, uNear: {value: 0}, uFade: {value: 1}, uToSun: {value: new THREE.Vector3(0, -1, 1)}},
        vertexShader: cloudVert,
        fragmentShader: cloudFrag,
        transparent: true,
        depthWrite: false,
        fog: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), mat);
      mesh.renderOrder = -9;
      mesh.frustumCulled = false;
      const wisp = kinds[ti] === 'wisp';
      const el = wisp ? e0 + 10 + r() * (e1 - e0 - 6) : e0 + Math.pow(r(), 1.3) * (e1 - e0) * 0.8;
      const size = (wisp ? 200 + r() * 160 : 170 + r() * 230) * (0.6 + cover);
      this.clouds.push({mesh, az: (i / n) * 360 + (r() - 0.5) * (300 / n), el, dist: dist * (0.85 + r() * 0.3), size});
      this.group.add(mesh);
    }
  }

  public setSky(s: Sky, sunDir: THREE.Vector3) {
    this.u.uZenith.value.set(s.zenith);
    this.u.uHorizon.value.set(s.horizon);
    this.u.uHaze.value.set(s.haze);
    this.u.uSun.value.set(s.sun);
    this.u.uSunDir.value.copy(sunDir).normalize();
    this.u.uSunSize.value = s.sunSize;
    this.u.uGlow.value = s.sunGlow;
    this.u.uStars.value = s.stars;
    this.cu.uLit.value.set(s.cloudLit);
    this.cu.uShade.value.set(s.cloudShade);
    this.cu.uSun.value.set(s.sun);
    this.cu.uSunSide.value = s.sunElev < 20 ? 1 : 0.3;
    this.cu.uOpacity.value = s.clouds ?? 1;
  }

  /** Keep the sky centred on the camera and the cloud cards facing it. */
  private readonly tmp = new THREE.Vector3();
  private readonly invQ = new THREE.Quaternion();

  public update(camera: THREE.Camera, time: number) {
    this.group.position.copy(camera.position);
    for (const c of this.clouds) {
      const az = THREE.MathUtils.degToRad(c.az + time * this.drift);
      const el = THREE.MathUtils.degToRad(c.el);
      c.mesh.position.set(Math.sin(az) * Math.cos(el) * c.dist, Math.sin(el) * c.dist, -Math.cos(az) * Math.cos(el) * c.dist);
      c.mesh.quaternion.copy(camera.quaternion);
      c.mesh.scale.set(c.size, c.size * 0.5, 1);
      const u = (c.mesh.material as THREE.ShaderMaterial).uniforms;
      const d = c.mesh.position.clone().normalize();
      u.uNear.value = THREE.MathUtils.smoothstep(d.dot(this.u.uSunDir.value), 0.5, 0.95);
      u.uFade.value = THREE.MathUtils.smoothstep(c.el, 2, 7);
      // which way the sun lies from this cloud, in the billboard's own (camera) axes
      this.tmp.copy(this.u.uSunDir.value).sub(d).applyQuaternion(this.invQ.copy(camera.quaternion).invert());
      const len = Math.hypot(this.tmp.x, this.tmp.y);
      (u.uToSun.value as THREE.Vector3).set(this.tmp.x / (len || 1), this.tmp.y / (len || 1), len);
    }
  }
}
