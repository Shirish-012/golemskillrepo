// The river for straw-boats: a wide slow river running east-west (+x is east, where the sun
// rises), the enemy's water camp on the north bank (-z) and the allies' bank to the south (+z).
//
//   RIVER          the biome: olive banks, reedy grass, willow greens, blue-green misty hills
//   buildRiver()   cel water (fresnel to the haze, drifting ripple streaks, a glitter path to
//                  the sun or moon), the two banks with mud slopes, grass kept off the water,
//                  and soft fog banks drifting over it; call `update(t)` every frame
//   glowTexture()  a soft round halo for lamps seen through fog
// World units are metres; the water surface is y = WATER_Y (the land is y = 0).
import * as THREE from 'three';
import {Biome, mix} from '@kit/theme';
import {World} from '@kit/world/env';
import {canvasTexture, prng, toon} from '@kit/world/toon';

export const WATER_Y = -0.5;
/** Shore lines (z): the enemy's bank to the north, the allies' to the south. */
export const SHORE = {north: -122, south: 140};

export const RIVER: Biome = {
  name: 'river',
  ground: '#738F52', ground2: '#62803F',
  grass: ['#3E5F33', '#76A04E', '#CFE08E'], grassHeight: [0.3, 0.7],
  foliage: ['#3B5B3E', '#5E8A50', '#A2C97C'], trunk: '#5A4434', rock: '#8E8A84',
  hills: '#5D7E86', road: '#857C6C', roadLine: '#F2EBDD', flowers: ['#F2E9D0', '#F7C1C9'],
};

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A soft round glow (white; tint it with the material colour). */
let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const {tex} = canvasTexture(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  glowTex = tex;
  return tex;
}

// ------------------------------------------------------------------ water
const waterVert = /* glsl */ `
varying vec3 vWorld;
#include <common>
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4( position, 1.0 );
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const waterFrag = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec3 uLight;
uniform vec3 uSunCol;
uniform vec3 uSunDir;
uniform float uGlint;
uniform float uBands;
varying vec3 vWorld;
#include <common>
#include <fog_pars_fragment>
float h21( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float vnoise( vec2 p ) {
  vec2 i = floor( p ); vec2 f = fract( p ); vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( h21( i ), h21( i + vec2( 1.0, 0.0 ) ), u.x ), mix( h21( i + vec2( 0.0, 1.0 ) ), h21( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}
void main() {
  vec3 toCam = cameraPosition - vWorld;
  float dist = length( toCam );
  vec3 V = toCam / dist;
  vec2 p = vWorld.xz;
  float t = uTime;
  // gentle travelling swell (normal only; the surface stays flat)
  vec2 g = vec2( 0.0 );
  g += vec2( 0.21, 0.06 ) * cos( dot( p, vec2( 0.21, 0.06 ) ) + t * 1.1 );
  g += vec2( -0.11, 0.33 ) * cos( dot( p, vec2( -0.11, 0.33 ) ) + t * 1.7 + 1.3 );
  g += vec2( 0.52, -0.27 ) * cos( dot( p, vec2( 0.52, -0.27 ) ) + t * 2.3 + 2.1 ) * 0.5;
  float calm = 1.0 - smoothstep( 25.0, 160.0, dist );
  vec3 N = normalize( vec3( -g.x * 0.09 * calm, 1.0, -g.y * 0.09 * calm ) );
  float fres = pow( 1.0 - max( dot( N, V ), 0.0 ), 4.0 );
  vec3 col = mix( uDeep, uSky, clamp( fres * 1.15, 0.0, 1.0 ) );
  // ripple streaks: long thin bands drifting with the current, crisp edged
  vec2 q = vec2( p.x * 0.075 + t * 0.06, p.y * 0.62 + sin( p.x * 0.05 + t * 0.4 ) * 0.5 );
  float n = vnoise( q ) * 0.62 + vnoise( q * 2.17 + 7.1 ) * 0.38;
  float w = fwidth( n ) * 1.2 + 0.002;
  float band = smoothstep( 0.668 - w, 0.668 + w, n ) * ( 1.0 - smoothstep( 0.69 - w, 0.69 + w, n ) );
  float fadeB = 1.0 - smoothstep( 40.0, 170.0, dist );
  // from above the streaks would read as squiggles: keep them for grazing views
  float graze = 1.0 - smoothstep( 0.2, 0.75, V.y );
  col = mix( col, uLight, band * uBands * fadeB * mix( 0.18, 0.8, graze ) );
  // the glitter path toward the sun (or moon): sparkles inside a soft column
  vec3 R = reflect( -V, N );
  float path = smoothstep( 0.9, 0.995, dot( R, uSunDir ) );
  vec2 sq = vec2( p.x * 0.9 + t * 0.35, p.y * 3.2 - t * 0.2 );
  float sp = vnoise( sq ) * vnoise( sq * 1.9 + 3.7 );
  float sw = fwidth( sp ) + 0.002;
  float spark = smoothstep( 0.42 - sw, 0.42 + sw, sp + path * 0.3 - 0.3 + 0.12 ) * path;
  col += uSunCol * ( spark * 1.6 + path * path * 0.25 ) * uGlint;
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export interface River {
  water: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
  banks: THREE.Group;
  fog: FogBanks;
  /** Ripple streak strength (0 off) and glint strength; set per shot if needed. */
  bands: number;
  glint: number;
  update(t: number): void;
}

export function buildRiver(world: World): River {
  world.ground.visible = false;
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: {value: 0},
      uDeep: {value: new THREE.Color()},
      uSky: {value: new THREE.Color()},
      uLight: {value: new THREE.Color()},
      uSunCol: {value: new THREE.Color()},
      uSunDir: {value: new THREE.Vector3(0, 1, 0)},
      uGlint: {value: 1},
      uBands: {value: 1},
    },
  ]);
  const mat = new THREE.ShaderMaterial({uniforms, vertexShader: waterVert, fragmentShader: waterFrag, fog: true});
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), mat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = WATER_Y;
  water.userData.noOutline = true;
  water.receiveShadow = false;
  world.scene.add(water);

  // ---- land: two planes at y = 0 with the world's painted ground, and mud slopes into the water
  const banks = new THREE.Group();
  const gm = world.ground.material as THREE.MeshToonMaterial;
  const land = (z0: number, z1: number) => {
    const w = 3000;
    const d = Math.abs(z1 - z0);
    const tex = gm.map!.clone();
    tex.needsUpdate = true;
    tex.repeat.set(w / 40, d / 40);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(world.style.biome.ground, {shade: 'soft', map: tex, rim: 0}));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, 0, (z0 + z1) / 2);
    m.receiveShadow = true;
    m.userData.noOutline = true;
    banks.add(m);
  };
  land(-1500, SHORE.north);
  land(SHORE.south, 1500);
  const mud = toon('#8A7756', {shade: 'soft', rim: 0.2, side: THREE.DoubleSide});
  const slope = (z: number, dir: number, seed: number) => {
    // dir +1: the water is toward +z of the shore line
    const r = prng(seed);
    const ph = [r() * 6, r() * 6, r() * 6];
    const cols = 1200;
    const rows = 6;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const x = -1500 + (3000 * i) / cols;
      const wob = 2.6 * Math.sin(x * 0.013 + ph[0]) + 1.3 * Math.sin(x * 0.041 + ph[1]) + 0.6 * Math.sin(x * 0.11 + ph[2]);
      for (let j = 0; j <= rows; j++) {
        const u = j / rows;
        const reach = 5 + Math.max(0, wob) * 0.8;
        pos.push(x, -u * u * 1.4 + 0.002, z + dir * u * reach);
      }
      if (i < cols)
        for (let j = 0; j < rows; j++) {
          const a = i * (rows + 1) + j;
          const b = a + rows + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mud);
    m.receiveShadow = true;
    m.userData.noOutline = true;
    banks.add(m);
  };
  slope(SHORE.north, 1, 11);
  slope(SHORE.south, -1, 23);
  world.scene.add(banks);
  // no grass on the water
  world.grass?.mask(0, -3000, SHORE.north + 1, 3000, SHORE.south - 1);

  const fog = new FogBanks(world, 7);
  const c = new THREE.Color();
  const river: River = {
    water,
    uniforms,
    banks,
    fog,
    bands: 1,
    glint: 1,
    update(t) {
      const s = world.sky0;
      uniforms.uTime.value = t;
      // deep water takes the sky's zenith and the ground bounce; grazing angles reflect the haze
      (uniforms.uDeep.value as THREE.Color).set(mix(mix(s.zenith, s.hemiGround, 0.35), '#000000', 0.12));
      (uniforms.uSky.value as THREE.Color).set(mix(s.horizon, s.haze, 0.5));
      (uniforms.uLight.value as THREE.Color).set(mix(s.haze, '#ffffff', 0.3));
      c.set(s.sun).multiplyScalar(Math.min(1.6, s.sunIntensity / 1.6));
      (uniforms.uSunCol.value as THREE.Color).copy(c);
      (uniforms.uSunDir.value as THREE.Vector3).copy(world.sunDir());
      uniforms.uGlint.value = river.glint * THREE.MathUtils.smoothstep(s.fogFar, 120, 300);
      uniforms.uBands.value = river.bands;
      fog.update(t);
    },
  };
  return river;
}

// ------------------------------------------------------------------ fog banks
/** Soft horizontal wisps of fog that drift low over the water and face the camera. */
export class FogBanks {
  public readonly group = new THREE.Group();
  /** 0 (none) .. 1 (thick); set by the scene's mood. */
  public density = 0;
  /** Where the banks live: a box around this centre (half sizes in x and z). */
  public center = V3(0, 0, -30);
  public half = V3(70, 0, 55);
  /** Drift (m/s) along +x (the current and the night breeze). */
  public drift = 1.2;
  private readonly cards: {mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; x: number; z: number; y: number; a: number; s: number}[] = [];

  /** Keep-out bands where the cards fade to nothing, so no card plane cuts a hard line through a
   *  boat or the wall: x = the fleet line's z, y = its half-width (clear), z = the fade width, w = the camp wall's z. */
  public readonly keep = {value: new THREE.Vector4(-20, 8, 6, -95)};

  public constructor(private readonly world: World, seed = 7, count = 46) {
    const r = prng(seed);
    const tex = fogTexture(seed);
    const keep = this.keep;
    const soften = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      sh.uniforms.uKeep = keep;
      sh.uniforms.uWaterY = {value: WATER_Y};
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvFogW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vFogW;\nuniform vec4 uKeep;\nuniform float uWaterY;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float kLine = smoothstep( uKeep.y, uKeep.y + uKeep.z, abs( vFogW.z - uKeep.x ) );
          float kWall = smoothstep( uKeep.w + 4.0, uKeep.w + 4.0 + uKeep.z, vFogW.z );
          float kWater = smoothstep( uWaterY + 0.1, uWaterY + 1.6, vFogW.y );
          diffuseColor.a *= kLine * kWall * kWater;`,
        );
    };
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, fog: true, color: '#ffffff', opacity: 0});
      mat.onBeforeCompile = soften;
      mat.customProgramCacheKey = () => 'fogcard';
      const s = 14 + r() * 22;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s, s * (0.22 + r() * 0.12)), mat);
      mesh.userData.noOutline = true;
      mesh.renderOrder = 2;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.cards.push({mesh, mat, x: r() * 2 - 1, z: r() * 2 - 1, y: 0.6 + r() * 5.5, a: 0.35 + r() * 0.45, s});
    }
    world.scene.add(this.group);
  }

  public update(t: number) {
    const cam = this.world.camera.position;
    const tint = new THREE.Color(mix(this.world.sky0.haze, '#ffffff', 0.16));
    const span = this.half.x * 2;
    this.group.visible = this.density > 0.001;
    for (const c of this.cards) {
      let x = this.center.x + c.x * this.half.x + this.drift * t;
      x = this.center.x - this.half.x + ((((x - (this.center.x - this.half.x)) % span) + span) % span);
      const z = this.center.z + c.z * this.half.z;
      c.mesh.position.set(x, WATER_Y + c.y, z);
      c.mesh.rotation.set(0, Math.atan2(cam.x - x, cam.z - z), 0);
      const d = Math.hypot(cam.x - x, cam.z - z);
      // fade near the lens (no blobs over the camera) and at the box's ends (seamless wrap)
      const edge = Math.min(1, (x - (this.center.x - this.half.x)) / 12, (this.center.x + this.half.x - x) / 12);
      const near = THREE.MathUtils.smoothstep(d, c.s * 0.25, c.s * 0.7);
      c.mat.opacity = this.density * c.a * near * Math.max(0, edge);
      c.mat.color.copy(tint);
    }
  }
}

function fogTexture(seed: number) {
  const r = prng(seed * 13 + 1);
  const W = 512;
  const H = 128;
  const {tex} = canvasTexture(W, H, ctx => {
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const x = W * (0.12 + r() * 0.76);
      const y = H * (0.35 + r() * 0.35);
      const rad = 18 + r() * 46;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });
  return tex;
}
