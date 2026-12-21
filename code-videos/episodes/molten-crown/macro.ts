// The Leidenfrost cutaway: a cross-section block floating in a plum void, as if we sliced
// through the hero's fingertip and the iron touching it. From the bottom: skin (dermis, then
// epidermis with fingerprint ridges), the water film, the steam cushion it flashes into, and the
// molten iron pressing down, held off by the steam (iron droplets bounce off the cushion).
// A finite block with ink edges and a crusted, glowing top reads at once as a diagram, never as
// a landscape. Built underground inside its own backdrop dome, so no other camera ever sees it.
// The cut face (local +z) faces the low sun, so the diagram is front-lit. Everything is a
// function of time.
import * as THREE from 'three';
import {canvasTexture, outline, toon} from '@kit/world/toon';

const W = 1.4; // block width (m)
const D = 0.8; // block depth
export const MACRO = {
  skinBottom: -0.36,
  skinTop: 0,
  filmTop: 0.065,
  steamTop: 0.3,
  ironBottom: 0.31,
  ironTop: 0.72,
};
const INK = new THREE.Color('#1E1A2B');

const IRON_GLSL = /* glsl */ `
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec2 h22(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
  // distance to the nearest seam between Voronoi cells (0 on a seam)
  float seams(vec2 p) {
    vec2 n = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 r = g + 0.15 + 0.7 * h22(n + g) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return sqrt(d2) - sqrt(d1);
  }
  vec3 molten(float v, float fw) {
    vec3 c = vec3(0.30, 0.045, 0.035);
    c = mix(c, vec3(0.9, 0.13, 0.03) * 1.25, smoothstep(0.30 - fw, 0.30 + fw, v));
    c = mix(c, vec3(1.0, 0.36, 0.04) * 1.6, smoothstep(0.45 - fw, 0.45 + fw, v));
    c = mix(c, vec3(1.0, 0.68, 0.18) * 2.4, smoothstep(0.62 - fw, 0.62 + fw, v));
    c = mix(c, vec3(1.0, 0.92, 0.66) * 3.2, smoothstep(0.8 - fw, 0.8 + fw, v));
    return c;
  }
`;

export function buildMacro(parent: THREE.Object3D, at: THREE.Vector3) {
  const g = new THREE.Group();
  g.position.copy(at);
  g.rotation.y = Math.PI; // the cut face (local +z) faces the low sun at -z
  parent.add(g);

  // ---- backdrop dome: deep plum, a warm haze behind the block
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(12, 48, 24),
    new THREE.ShaderMaterial({
      // writes depth: the world's sky dome (drawn later, far away) stays hidden behind it
      side: THREE.BackSide,
      uniforms: {uTop: {value: new THREE.Color('#3A2346')}, uBot: {value: new THREE.Color('#150F24')}, uGlow: {value: new THREE.Color('#6A2C3A')}},
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uGlow;
        varying vec3 vDir;
        void main() {
          vec3 c = mix(uBot, uTop, smoothstep(-0.5, 0.7, vDir.y));
          // a soft warm haze behind the block (the block sits in front of local -z)
          c += uGlow * 0.6 * exp(-pow(length(vDir - vec3(0.0, 0.05, -1.0)) * 1.6, 2.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  dome.userData.noOutline = true;
  dome.renderOrder = -1;
  g.add(dome);

  // ---- skin: dermis, epidermis, fingerprint ridges on top
  const {tex: dermTex} = canvasTexture(512, 256, ctx => {
    ctx.fillStyle = '#E58F96';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#D27383';
    for (let i = 0; i < 46; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 97) % 512, 18 + ((i * 53) % 220), 9 + (i % 3) * 3, 6 + (i % 2) * 2, (i % 5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // two capillaries
    ctx.strokeStyle = '#B8465E';
    ctx.lineWidth = 7;
    for (const y0 of [90, 190]) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) ctx.lineTo(x, y0 + Math.sin(x * 0.03 + y0) * 14);
      ctx.stroke();
    }
  });
  const dermH = 0.26;
  const derm = new THREE.Mesh(new THREE.BoxGeometry(W, dermH, D), toon('#ffffff', {shade: 'crisp', map: dermTex, rim: 0.3}));
  derm.position.y = MACRO.skinBottom + dermH / 2;
  const epiH = MACRO.skinTop - (MACRO.skinBottom + dermH);
  const epiMat = toon('#F6C3B0', {shade: 'crisp', rim: 0.5});
  const epi = new THREE.Mesh(new THREE.BoxGeometry(W, epiH, D), epiMat);
  epi.position.y = MACRO.skinTop - epiH / 2;
  g.add(derm, epi);
  const RIDGES = 6;
  for (let i = 0; i < RIDGES; i++) {
    // a half-cylinder along z, bulging up
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, D, 24, 1, false, -Math.PI / 2, Math.PI), epiMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(-W / 2 + (i + 0.5) * (W / RIDGES), MACRO.skinTop, 0);
    g.add(r);
  }

  // ---- water film (flashes into steam)
  const film = new THREE.Mesh(new THREE.BoxGeometry(W, MACRO.filmTop, D), toon('#7FD6F2', {shade: 'crisp', highlight: 0.5, rim: 0.6}));
  g.add(film);

  // ---- steam cushion: puffy white balls in three rows, the front row bulging out of the cut
  const ROW = 11;
  const BALLS = ROW * 3;
  const steamMat = toon('#F6F4FF', {shade: 'soft', rim: 0.8, low: 0.75, emissive: '#F6F4FF', emissiveIntensity: 0.6});
  const balls = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), steamMat, BALLS);
  balls.userData.noOutline = true;
  balls.frustumCulled = false;
  g.add(balls);
  const seed = (i: number, j: number) => {
    const x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const spots = Array.from({length: BALLS}, (_, i) => {
    const row = Math.floor(i / ROW);
    const k = i % ROW;
    return {
      x: -W / 2 + 0.07 + k * ((W - 0.14) / (ROW - 1)) + (seed(i, 1) - 0.5) * 0.03,
      z: [0.3, 0.0, -0.28][row] + (seed(i, 2) - 0.5) * 0.08,
      y: 0.175 + (seed(i, 3) - 0.5) * 0.03,
      r: 0.078 + seed(i, 4) * 0.03,
      ph: seed(i, 5) * 6.28,
    };
  });

  // ---- the iron: a glowing block with a crusted, cracked top, streaming sideways
  const ironH = MACRO.ironTop - MACRO.ironBottom;
  const ironU = {uTime: {value: 0}, uGap: {value: 0}, uSize: {value: new THREE.Vector3(W, ironH, D)}, uInk: {value: INK}};
  const iron = new THREE.Mesh(
    new THREE.BoxGeometry(W, ironH, D, 72, 6, 8),
    new THREE.ShaderMaterial({
      uniforms: ironU,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uGap;
        uniform vec3 uSize;
        varying vec3 vO;
        varying vec3 vN;
        void main() {
          vO = position;
          vN = normal;
          vec3 p = position;
          // the underside ripples where the steam pushes back (fading out toward the middle)
          float low = clamp(-p.y / (uSize.y * 0.5), 0.0, 1.0);
          p.y += (0.016 * sin(p.x * 9.0 - uTime * 5.0) + 0.01 * sin(p.x * 17.0 + uTime * 3.0) + uGap) * low;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSize;
        uniform vec3 uInk;
        varying vec3 vO;
        varying vec3 vN;
        ${IRON_GLSL}
        void main() {
          vec3 h = uSize * 0.5;
          vec3 n = normalize(vN);
          float v;
          if (n.y > 0.5) {
            // top: dark crust plates drifting with the flow, white-hot seams between them
            vec2 q = vec2(vO.x - uTime * 0.1, vO.z) * 6.0;
            float s = seams(q + (vec2(n2(q * 0.7), n2(q * 0.7 + 3.0)) - 0.5) * 0.5);
            float seam = 1.0 - smoothstep(0.03, 0.17, s);
            v = mix(0.16, 0.86, seam) + (n2(q * 2.3) - 0.5) * 0.08;
          } else {
            // sides and underside: molten iron streaming past, hotter toward the bottom,
            // a cooler crust skin along the top edge
            vec2 q = vec2(vO.x * 2.4 + vO.z * 1.4 - uTime * 0.9, vO.y * 8.0 + sin(vO.x * 3.0 - uTime * 1.2) * 0.8);
            v = n2(q) * 0.5 + n2(q * 2.3 + 7.0) * 0.25 + 0.06;
            float fromTop = (h.y - vO.y) / uSize.y;
            v += 0.14 * smoothstep(0.4, 1.0, fromTop);
            v -= 0.5 * (1.0 - smoothstep(0.0, 0.18, fromTop));
          }
          float fw = fwidth(v) * 0.8 + 0.003;
          vec3 c = molten(v, fw);
          // ink along the block's edges (a fake outline: two coordinates on their bounds)
          vec3 a = abs(vO) - (h - fwidth(vO) * 2.6);
          float edges = step(0.0, a.x) + step(0.0, a.y) + step(0.0, a.z);
          c = mix(c, uInk, step(1.5, edges));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  iron.position.y = (MACRO.ironTop + MACRO.ironBottom) / 2;
  iron.userData.noOutline = true;
  g.add(iron);
  // the iron lights the top of the cushion, not the skin below it
  const ironLight = new THREE.PointLight('#FF8A3D', 1.3, 0.5, 0);
  ironLight.position.set(0, MACRO.ironBottom - 0.02, D / 2 + 0.05);
  g.add(ironLight);

  outline(g, 2.6);

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  /** steam 0..1 = cushion grown (the film flashes into it), thin 0..1 = cushion thinning. */
  const state = {steam: 0, thin: 0};
  const local = {
    iron: new THREE.Vector3(-0.36, 0.56, D / 2),
    steam: new THREE.Vector3(0.43, 0.19, 0.4),
    skin: new THREE.Vector3(-0.4, -0.22, D / 2),
    center: new THREE.Vector3(0, 0.17, 0),
  };

  return {
    group: g,
    state,
    /** Anchor points (world) for pins. */
    point(name: keyof typeof local) {
      g.updateMatrixWorld(true);
      return g.localToWorld(local[name].clone());
    },
    /** The framing: 3/4 from above, so the crusted top reads; the block sits above the captions. */
    shot(push = 0) {
      g.updateMatrixWorld(true);
      const pos = new THREE.Vector3(0.42, 1.5, 3.05).multiplyScalar(1 - push * 0.12);
      return {pos: g.localToWorld(pos), target: g.localToWorld(new THREE.Vector3(0, -0.18, 0)), mm: 35};
    },
    update(t: number) {
      ironU.uTime.value = t;
      // the iron sinks a little toward the skin as the cushion thins
      ironU.uGap.value = -0.05 * state.thin;
      film.scale.set(1, Math.max(0.12, 1 - state.steam * 0.85), 1);
      film.position.y = (MACRO.filmTop * film.scale.y) / 2;
      for (let i = 0; i < BALLS; i++) {
        const b = spots[i];
        const grow = THREE.MathUtils.clamp(state.steam * 1.4 - seed(i, 6) * 0.4, 0, 1);
        if (grow <= 0.001) {
          balls.setMatrixAt(i, zero);
          continue;
        }
        const boil = Math.sin(t * 6 + b.ph) * 0.008;
        const r = b.r * grow * (1 - 0.4 * state.thin) * (1 + 0.07 * Math.sin(t * 9 + b.ph));
        m4.compose(new THREE.Vector3(b.x, 0.07 + (b.y - 0.07) * grow - 0.03 * state.thin + boil, b.z), q, new THREE.Vector3(r * 1.15, r, r));
        balls.setMatrixAt(i, m4);
      }
      balls.instanceMatrix.needsUpdate = true;
    },
  };
}

export type Macro = ReturnType<typeof buildMacro>;
