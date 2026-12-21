// Anime cel shading for three.js: one material family + ink outlines.
//
//  toon(color, opts)  MeshToonMaterial with an anti-aliased two-band terminator (crisp for
//                     characters, softer for scenery), an optional highlight band and a sunlit
//                     rim light (the bright edge anime puts on the side facing the sun).
//  outline(obj, px)   inverted-hull ink lines with constant screen thickness that thin out
//                     with distance and fade into the fog like everything else.
//  TOON               shared per-frame uniforms (sun direction in view space, resolution);
//                     World.update() keeps them current.
import * as THREE from 'three';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TOON = {
  rimDir: {value: new THREE.Vector3(0, 1, 0)},
  rimColor: {value: new THREE.Color('#fff4dc')},
  rimStrength: {value: 0.55},
  resolution: {value: new THREE.Vector2(1080, 1920)},
  /** Ink colour for all default outlines (moods change it: warmer by day, deeper at night). */
  ink: {value: new THREE.Color('#1d1626')},
  /** Sun colour x intensity share (backlit grass, glints). */
  sunColor: {value: new THREE.Color('#ffd9a0')},
};

export interface ToonOptions {
  /** 'crisp' for characters and hero props, 'soft' for scenery. */
  shade?: 'crisp' | 'soft';
  /** Fraction of direct light kept in the shadow band (0 = ambient only). */
  low?: number;
  /** Terminator position (0.5 = 90° to the light; higher = more shadow). */
  edge?: number;
  /** Rim light amount (0 = off). */
  rim?: number;
  /** Small specular-like highlight band. */
  highlight?: number;
  map?: THREE.Texture | null;
  vertexColors?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  side?: THREE.Side;
  transparent?: boolean;
  opacity?: number;
  /** Anime glass: two fixed diagonal glare streaks (object space, so they ride with the prop). */
  streaks?: number;
  /** Set false for materials that get extra shader injections (never shared). */
  cache?: boolean;
}

const cache = new Map<string, THREE.MeshToonMaterial>();

/** Anime-shaded material. Plain colours are cached per scene build (call resetToon()). */
export function toon(color: string, o: ToonOptions = {}): THREE.MeshToonMaterial {
  const cacheable = o.cache !== false && !o.map && !o.emissive && !o.transparent && !o.streaks;
  const key = cacheable ? `${color}|${JSON.stringify(o)}` : '';
  if (key && cache.has(key)) return cache.get(key)!;
  const crisp = (o.shade ?? 'crisp') === 'crisp';
  const m = new THREE.MeshToonMaterial({
    color,
    map: o.map ?? null,
    vertexColors: !!o.vertexColors,
    emissive: o.emissive ? new THREE.Color(o.emissive) : new THREE.Color(0, 0, 0),
    emissiveIntensity: o.emissiveIntensity ?? 1,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
  });
  const u = {
    uToonLow: {value: o.low ?? (crisp ? 0.08 : 0.22)},
    uToonEdge: {value: o.edge ?? (crisp ? 0.53 : 0.5)},
    uToonSoft: {value: crisp ? 0.004 : 0.06},
    uToonHi: {value: o.highlight ?? (crisp ? 0.1 : 0.0)},
    uRimAmt: {value: o.rim ?? (crisp ? 1 : 0.45)},
    uStreaks: {value: o.streaks ?? 0},
  };
  if (o.streaks) m.defines = {...m.defines, TOON_STREAKS: ''};
  m.userData.toon = u;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u, {
      uRimDir: TOON.rimDir,
      uRimColor: TOON.rimColor,
      uRimStrength: TOON.rimStrength,
    });
    if (o.streaks) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vToonObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvToonObj = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vToonObj;\nuniform float uStreaks;');
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <gradientmap_pars_fragment>',
        /* glsl */ `
uniform float uToonLow;
uniform float uToonEdge;
uniform float uToonSoft;
uniform float uToonHi;
uniform float uRimAmt;
uniform vec3 uRimDir;
uniform vec3 uRimColor;
uniform float uRimStrength;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float x = dot( normal, lightDirection ) * 0.5 + 0.5;
  float fw = fwidth( x ) * 0.75 + uToonSoft;
  float lit = smoothstep( uToonEdge - fw, uToonEdge + fw, x );
  float hi = smoothstep( 0.9 - fw, 0.9 + fw, x ) * uToonHi;
  return vec3( mix( uToonLow, 1.0, lit ) + hi );
}`,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
{
  vec3 vdir = normalize( vViewPosition );
  float fres = 1.0 - clamp( dot( normal, vdir ), 0.0, 1.0 );
  float fw = fwidth( fres ) * 0.75;
  float rimMask = smoothstep( 0.62 - fw, 0.68 + fw, fres ) * smoothstep( -0.05, 0.45, dot( normal, uRimDir ) );
  outgoingLight += uRimColor * ( 0.55 + 0.45 * diffuseColor.rgb ) * rimMask * uRimStrength * uRimAmt;
}
#ifdef TOON_STREAKS
{
  float s = ( vToonObj.z * 0.8 - vToonObj.y * 1.25 + vToonObj.x * 0.35 ) * 1.15;
  float f = fract( s );
  float w = fwidth( s ) * 1.2;
  float b1 = smoothstep( 0.0, w, f ) * ( 1.0 - smoothstep( 0.13, 0.13 + w, f ) );
  float b2 = smoothstep( 0.2, 0.2 + w, f ) * ( 1.0 - smoothstep( 0.245, 0.245 + w, f ) );
  outgoingLight = mix( outgoingLight, outgoingLight * 0.4 + vec3( 0.75, 0.85, 1.0 ), ( b1 + b2 ) * uStreaks );
}
#endif
#include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'toon-anime-v1';
  if (key) cache.set(key, m);
  return m;
}

/** Glowing practicals: lamps, screens, brake lights (bloom picks these up). */
export function glow(color: string, strength = 2.5): THREE.MeshBasicMaterial {
  const c = new THREE.Color(color).multiplyScalar(strength);
  return new THREE.MeshBasicMaterial({color: c, toneMapped: true});
}

export function resetToon() {
  for (const m of cache.values()) m.dispose();
  cache.clear();
}

// ------------------------------------------------------------------ outlines
const hulls = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** Position-only copy with welded vertices and averaged normals: continuous inverted hull. */
function hullGeometry(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let h = hulls.get(g);
  if (h) return h;
  const p = new THREE.BufferGeometry();
  p.setAttribute('position', g.getAttribute('position'));
  if (g.index) p.setIndex(g.index);
  h = mergeVertices(p, 1e-4);
  h.computeVertexNormals();
  hulls.set(g, h);
  return h;
}

const outlineMats = new Map<string, THREE.ShaderMaterial>();

function outlineMaterial(color: string | undefined, px: number): THREE.ShaderMaterial {
  const key = `${color ?? 'ink'}|${px}`;
  let m = outlineMats.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {uPx: {value: px}},
    ]),
    vertexShader: /* glsl */ `
      uniform float uPx;
      uniform vec2 uRes;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
        vec4 clip = projectionMatrix * mvPosition;
        vec3 n = normalize( normalMatrix * normal );
        vec2 nClip = ( projectionMatrix * vec4( n, 0.0 ) ).xy;
        vec2 dir = normalize( nClip * uRes + 1e-6 );
        // full width up close, thinner far away (keeps distant scenery clean)
        float k = clamp( 9.0 / max( -mvPosition.z, 0.001 ), 0.35, 1.0 );
        clip.xy += dir * uPx * k * 2.0 / uRes * clip.w;
        gl_Position = clip;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4( uColor, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  m.uniforms.uRes = TOON.resolution;
  m.uniforms.uColor = color ? {value: new THREE.Color(color)} : TOON.ink;
  outlineMats.set(key, m);
  return m;
}

/**
 * Add ink outlines to every mesh under `root` (skips meshes with userData.noOutline).
 * Lines are `px` pixels wide at 1080×1920 up close.
 */
export function outline<T extends THREE.Object3D>(root: T, px = 3.2, color?: string): T {
  const meshes: THREE.Mesh[] = [];
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.noOutline && !m.userData.isOutline && !(m as any).isInstancedMesh) meshes.push(m);
  });
  for (const m of meshes) {
    const o = new THREE.Mesh(m.userData.liveGeometry ? m.geometry : hullGeometry(m.geometry), outlineMaterial(color, px));
    o.userData.isOutline = true;
    o.castShadow = false;
    o.receiveShadow = false;
    o.raycast = () => {};
    m.add(o);
  }
  return root;
}

/** Recolour/rethicken all outlines under root (e.g. lighter ink at night). */
export function setOutline(root: THREE.Object3D, px: number, color?: string) {
  const mat = outlineMaterial(color, px);
  root.traverse(o => {
    if (o.userData.isOutline) (o as THREE.Mesh).material = mat;
  });
}

export function resetOutlines() {
  for (const m of outlineMats.values()) m.dispose();
  outlineMats.clear();
}

/** Shadow flags for a whole subtree. */
export function shadows<T extends THREE.Object3D>(root: T, cast = true, receive = true): T {
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.userData.isOutline) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
  return root;
}

/** A canvas-backed texture you can redraw (faces, signs, screens). */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return {
    tex,
    ctx,
    canvas,
    redraw(fn: (ctx: CanvasRenderingContext2D) => void) {
      ctx.clearRect(0, 0, w, h);
      fn(ctx);
      tex.needsUpdate = true;
    },
  };
}

/** Deterministic PRNG for scene building (mulberry32). */
export function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
