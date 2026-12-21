// Lush stylised grass (or wheat): ~100k instanced blades, root-to-tip colour ramp, wind sway
// with travelling gusts. The patch wraps around a moving centre (the camera's view), so a
// field never ends; rectangles (roads, paths, buildings) can be masked out.
import * as THREE from 'three';
import {Biome} from '../theme';
import {TOON, prng, toon} from './toon';

export interface GrassOptions {
  count?: number;
  /** Patch size (m). Blades fade out towards the edge. */
  size?: number;
  seed?: number;
  /** Blade width range (m). */
  width?: [number, number];
  /** Override the biome's blade height range. */
  height?: [number, number];
  /** Fraction of blades tinted with flower colours. */
  flowers?: number;
}

export class Grass {
  public readonly mesh: THREE.Mesh;
  public readonly uniforms = {
    uTime: {value: 0},
    uCenter: {value: new THREE.Vector2()},
    uSize: {value: 64},
    uMask: {value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0))},
    /** Round clearings (x, z, radius); radius 0 = off. */
    uCircle: {value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, 0))},
    uWind: {value: new THREE.Vector2(0.55, 0.25)},
    uGust: {value: 0.35},
    uGroundY: {value: 0},
  };

  public constructor(biome: Biome, o: GrassOptions = {}) {
    const n = o.count ?? 110000;
    const size = o.size ?? 64;
    this.uniforms.uSize.value = size;
    const r = prng(o.seed ?? 11);

    // One blade: 4 quads + tip, height 1, base width 1, slight forward curl.
    const levels = [0, 0.28, 0.55, 0.8];
    const half = [0.5, 0.42, 0.3, 0.16];
    const pos: number[] = [];
    const hAttr: number[] = [];
    const col: number[] = [];
    const c0 = new THREE.Color(biome.grass[0]);
    const c1 = new THREE.Color(biome.grass[1]);
    const c2 = new THREE.Color(biome.grass[2]);
    const ramp = (y: number) => (y < 0.5 ? c0.clone().lerp(c1, y / 0.5) : c1.clone().lerp(c2, (y - 0.5) / 0.5));
    levels.forEach((y, i) => {
      for (const s of [-1, 1]) {
        pos.push(s * half[i], y, 0.16 * y * y);
        hAttr.push(y);
        const c = ramp(y);
        col.push(c.r, c.g, c.b);
      }
    });
    pos.push(0, 1, 0.16);
    hAttr.push(1);
    col.push(c2.r, c2.g, c2.b);
    const idx: number[] = [];
    for (let i = 0; i < levels.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const last = (levels.length - 1) * 2;
    idx.push(last, last + 1, levels.length * 2);

    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 3).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('aH', new THREE.Float32BufferAttribute(hAttr, 1));
    geo.setIndex(idx);

    const off = new Float32Array(n * 3);
    const par = new Float32Array(n * 4);
    const tint = new Float32Array(n * 3);
    const [h0, h1] = o.height ?? biome.grassHeight;
    const [w0, w1] = o.width ?? [0.05, 0.085];
    const flowers = biome.flowers.map(f => new THREE.Color(f));
    const fr = o.flowers ?? 0.006;
    for (let i = 0; i < n; i++) {
      off[i * 3] = (r() - 0.5) * size;
      off[i * 3 + 1] = 0;
      off[i * 3 + 2] = (r() - 0.5) * size;
      par[i * 4] = r() * Math.PI * 2;
      par[i * 4 + 1] = w0 + r() * (w1 - w0);
      par[i * 4 + 2] = h0 + Math.pow(r(), 1.3) * (h1 - h0);
      par[i * 4 + 3] = r() * 6.28;
      const b = 0.82 + r() * 0.3;
      if (r() < fr && flowers.length) {
        const f = flowers[Math.floor(r() * flowers.length)];
        tint[i * 3] = f.r / Math.max(0.05, c2.r);
        tint[i * 3 + 1] = f.g / Math.max(0.05, c2.g);
        tint[i * 3 + 2] = f.b / Math.max(0.05, c2.b);
        par[i * 4 + 1] *= 1.8;
        par[i * 4 + 2] *= 0.8;
      } else {
        tint[i * 3] = b * (0.96 + r() * 0.08);
        tint[i * 3 + 1] = b;
        tint[i * 3 + 2] = b * (0.92 + r() * 0.1);
      }
    }
    geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(off, 3));
    geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(par, 4));
    geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
    geo.instanceCount = n;

    // Cel-shaded like the ground (lit = full sun, shade = sky fill), normals forced up so both
    // faces of a blade light the same; tips glow when the camera looks toward the sun.
    const mat = toon('#ffffff', {shade: 'soft', vertexColors: true, side: THREE.DoubleSide, rim: 0, low: 0.42, cache: false});
    const toonCompile = mat.onBeforeCompile;
    const u = this.uniforms;
    mat.onBeforeCompile = (shader, renderer) => {
      toonCompile.call(mat, shader, renderer);
      Object.assign(shader.uniforms, u, {uSunCol: TOON.sunColor});
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGrassH;\nuniform vec3 uSunCol;')
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );',
        )
        .replace(
          '#include <opaque_fragment>',
          `{
  float back = max( dot( -normalize( vViewPosition ), uRimDir ), 0.0 );
  float trans = pow( back, 2.5 ) * smoothstep( 0.2, 1.0, vGrassH );
  outgoingLight += uSunCol * ( diffuseColor.rgb * 1.5 + 0.06 ) * trans;
}
#include <opaque_fragment>`,
        );
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `#include <common>
attribute vec3 aOffset;
attribute vec4 aParams;
attribute vec3 aTint;
attribute float aH;
uniform float uTime;
uniform vec2 uCenter;
uniform float uSize;
uniform vec4 uMask[4];
uniform vec3 uCircle[4];
uniform vec2 uWind;
uniform float uGust;
uniform float uGroundY;
varying float vGrassH;`,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
vec3 transformed = vec3(position);
transformed.x *= aParams.y;
transformed.yz *= aParams.z;
float ca = cos(aParams.x), sa = sin(aParams.x);
transformed.xz = vec2(ca * transformed.x - sa * transformed.z, sa * transformed.x + ca * transformed.z);
vec2 rel = mod(aOffset.xz - uCenter + 0.5 * uSize, uSize) - 0.5 * uSize;
vec2 wxz = uCenter + rel;
float keep = 1.0;
for (int i = 0; i < 4; i++) {
  vec4 m = uMask[i];
  if (m.z > m.x && wxz.x > m.x && wxz.x < m.z && wxz.y > m.y && wxz.y < m.w) keep = 0.0;
}
for (int i = 0; i < 4; i++) {
  vec3 c = uCircle[i];
  // blades shorten over the last 0.7 m, so a round clearing has a natural, ragged rim
  if (c.z > 0.0) keep = min(keep, smoothstep(c.z, c.z + 0.7, distance(wxz, c.xy)));
}
float edge = 1.0 - smoothstep(0.34 * uSize, 0.5 * uSize, max(abs(rel.x), abs(rel.y)));
float s = keep * edge;
transformed *= s;
float h = aH;
vGrassH = aH;
float w = sin(uTime * 1.7 + wxz.x * 0.23 + wxz.y * 0.17 + aParams.w) * 0.5
        + sin(uTime * 2.9 + wxz.x * 0.9 - wxz.y * 0.6) * 0.18
        + uGust * (0.55 + 0.45 * sin(uTime * 0.8 - wxz.x * 0.06 - wxz.y * 0.045));
transformed.xz += uWind * w * h * h * aParams.z * 0.75 * s;
transformed.y -= abs(w) * length(uWind) * h * h * aParams.z * 0.18 * s;
transformed.x += wxz.x;
transformed.z += wxz.y;
transformed.y += uGroundY;`,
        )
        .replace(
          '#include <color_vertex>',
          /* glsl */ `#include <color_vertex>
vColor.rgb *= aTint;`,
        );
    };
    mat.customProgramCacheKey = () => 'grass-toon-v3';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.mesh.userData.noOutline = true;
  }

  /** Remove grass inside a world rectangle (x0, z0)-(x1, z1). Up to 4 masks. */
  public mask(i: number, x0: number, z0: number, x1: number, z1: number) {
    this.uniforms.uMask.value[i].set(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
  }

  /** Clear a round patch of radius r around (x, z) (plazas, clearings). Up to 4. */
  public clearCircle(i: number, x: number, z: number, r: number) {
    this.uniforms.uCircle.value[i].set(x, z, r);
  }

  public update(time: number, center: THREE.Vector2Like) {
    this.uniforms.uTime.value = time;
    this.uniforms.uCenter.value.set(center.x, center.y);
  }
}
