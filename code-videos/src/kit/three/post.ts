// Post passes for the GOLDEN HOUR look. Order in setupShort():
//   render -> [bokeh] -> bloom -> OutputPass (tone map + sRGB) -> grade -> whip blur
import * as THREE from 'three';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';

/**
 * Display-space colour grade: white balance (warmth), saturation, a gentle filmic S-curve,
 * shadow tint (anime shadows lean toward the sky colour) and an oval 9:16 vignette.
 */
export function gradePass() {
  return new ShaderPass({
    name: 'Grade',
    uniforms: {
      tDiffuse: {value: null},
      uSat: {value: 1.1},
      uWarm: {value: 0.05},
      uContrast: {value: 0.12},
      uShadowTint: {value: new THREE.Color('#3b3a6e')},
      uShadowAmt: {value: 0.05},
      uVig: {value: 0.25},
      uFlash: {value: 0},
      uFlashColor: {value: new THREE.Color('#ffffff')},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uSat, uWarm, uContrast, uShadowAmt, uVig, uFlash;
      uniform vec3 uShadowTint, uFlashColor;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec3 col = c.rgb;
        col *= vec3(1.0 + uWarm * 0.07, 1.0 + uWarm * 0.015, 1.0 - uWarm * 0.08);
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, uSat);
        // filmic S-curve around mid grey (keeps whites and blacks clean)
        col = mix(col, col * col * (3.0 - 2.0 * col), uContrast);
        // tint the shadows toward the sky (cel-anime look), fading out by the mid-tones
        float sh = 1.0 - smoothstep(0.0, 0.45, l);
        col = mix(col, col * (0.6 + uShadowTint * 1.2), sh * uShadowAmt);
        vec2 d = (vUv - 0.5) * vec2(1.0, 1.35);
        float v = smoothstep(0.95, 0.3, length(d));
        col *= mix(1.0 - uVig, 1.0, v);
        col = mix(col, uFlashColor, uFlash);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
      }`,
  });
}

/** Directional blur for whip pans (amount 0 disables the pass). */
export function whipPass() {
  const p = new ShaderPass({
    name: 'Whip',
    uniforms: {
      tDiffuse: {value: null},
      uDir: {value: new THREE.Vector2(1, 0)},
      uAmount: {value: 0},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      uniform float uAmount;
      varying vec2 vUv;
      void main() {
        vec2 step = uDir * uAmount * 0.012;
        vec4 acc = vec4(0.0);
        float wsum = 0.0;
        for (int i = -12; i <= 12; i++) {
          float f = float(i) / 12.0;
          float w = 1.0 - abs(f) * 0.6;
          acc += texture2D(tDiffuse, vUv + step * float(i)) * w;
          wsum += w;
        }
        gl_FragColor = acc / wsum;
      }`,
  });
  p.enabled = false;
  return p;
}

/**
 * Depth of field from the main render's own depth buffer (so wind-animated grass, instanced
 * props and outlines all blur correctly). Circle of confusion is physically shaped:
 * coc = bokeh * |1 - focus / z| px, clamped. `bokeh` = blur of the far background in px.
 */
export class DofPass extends ShaderPass {
  public constructor(camera: THREE.PerspectiveCamera, width: number, height: number) {
    super({
      name: 'Dof',
      uniforms: {
        tDiffuse: {value: null},
        tDepth: {value: null},
        uFocus: {value: 10},
        uBokeh: {value: 0},
        uMax: {value: 18},
        uNear: {value: camera.near},
        uFar: {value: camera.far},
        uRes: {value: new THREE.Vector2(width, height)},
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        #include <packing>
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform float uFocus, uBokeh, uMax, uNear, uFar;
        uniform vec2 uRes;
        varying vec2 vUv;
        float viewZ(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
        float coc(float z) { return clamp(uBokeh * abs(1.0 - uFocus / max(z, 0.01)), 0.0, uMax); }
        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          if (uBokeh < 0.05) { gl_FragColor = base; return; }
          float z = viewZ(vUv);
          float c = coc(z);
          vec3 acc = base.rgb;
          float wsum = 1.0;
          for (int i = 0; i < 40; i++) {
            float r = sqrt((float(i) + 0.5) / 40.0) * uMax;
            float a = float(i) * 2.39996323;
            vec2 uv2 = vUv + vec2(cos(a), sin(a)) * r / uRes;
            float z2 = viewZ(uv2);
            float c2 = coc(z2);
            // a sample counts if its own blur reaches this pixel; sharp things behind the
            // focal subject never bleed forward onto it
            float reach = z2 < z ? c2 : min(c2, c);
            float w = clamp(reach - r + 1.0, 0.0, 1.0);
            acc += texture2D(tDiffuse, uv2).rgb * w;
            wsum += w;
          }
          gl_FragColor = vec4(acc / wsum, base.a);
        }`,
    });
  }

  public override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget, deltaTime?: number, maskActive?: boolean) {
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
  }
}
