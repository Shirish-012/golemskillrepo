// A Motion Canvas node that draws a three.js scene, so real 3D sits in the same
// timeline as captions, UI and 2D motion graphics.
//
// Rules that keep it deterministic and leak-free (see the skill's references/engine.md):
//  - Build the THREE.Scene inside the scene generator, so every seek/replay starts clean.
//  - The WebGLRenderer (and its GL context) is shared per `id` across replays; never
//    create one per frame or per replay: browsers cap live GL contexts (~16).
//  - Animate three.js objects from the generator with tween()/loops, or from `onBeforeRender`
//    with the node's own `time` signal. Never read wall-clock time.
import {Rect, RectProps, initial, signal} from '@motion-canvas/2d';
import {SimpleSignal} from '@motion-canvas/core';
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import type {Pass} from 'three/examples/jsm/postprocessing/Pass.js';
import {tick} from '../tick';

export interface ThreeProps extends RectProps {
  /** Shares one GL context per id across replays. Use a distinct id per simultaneous 3D view. */
  id?: string;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  /** Supersampling factor for the GL canvas (1 = node size in px). 1.25–1.5 for final renders. */
  quality?: number;
  /** Extra post passes (bloom, AO, DOF ...) added after the render pass, before output. */
  passes?: (ctx: PassContext) => Pass[];
  /** Display-space passes added after tone mapping (grade, whip blur, ...). */
  after?: (ctx: PassContext) => Pass[];
  /** Called right before each GL render: move things, aim cameras, etc. */
  onBeforeRender?: (r: THREE.WebGLRenderer) => void;
  /** Tone mapping exposure. */
  exposure?: number;
}

export interface PassContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  width: number;
  height: number;
}

interface Shared {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer | null;
  composerKey: string;
}
const SHARED = new Map<string, Shared>();

// Cel tone curve: shadows and mid-tones stay exactly linear (flat anime colours: no toe that
// crushes lavender shadows to navy, as three's Neutral curve does), highlights roll off
// smoothly above 0.7 with hue preserved, and very hot values bloom toward white like film.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float peak = max( color.r, max( color.g, color.b ) );
  const float s = 0.7;
  if ( peak <= s ) return color;
  float d = 1.0 - s;
  float np = s + d * ( 1.0 - exp( -( peak - s ) / d ) );
  color *= np / peak;
  float g = 1.0 - 1.0 / ( 0.15 * ( peak - np ) + 1.0 );
  return mix( color, vec3( np ), g );
}`,
);

function sharedRenderer(id: string): Shared {
  let s = SHARED.get(id);
  if (!s) {
    const canvas = document.createElement('canvas');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.CustomToneMapping;
    renderer.setPixelRatio(1);
    s = {renderer, composer: null, composerKey: ''};
    SHARED.set(id, s);
  }
  return s;
}

export class Three extends Rect {
  @initial(1)
  @signal()
  public declare readonly quality: SimpleSignal<number, this>;

  @initial(1)
  @signal()
  public declare readonly exposure: SimpleSignal<number, this>;

  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  private readonly glId: string;
  private readonly passes?: (ctx: PassContext) => Pass[];
  private readonly after?: (ctx: PassContext) => Pass[];
  private readonly beforeRender?: (r: THREE.WebGLRenderer) => void;
  private passList: Pass[] = [];
  private builtFor: THREE.Scene | null = null;

  public constructor(props: ThreeProps) {
    super(props);
    this.glId = props.id ?? 'main';
    this.scene = props.scene;
    this.camera = props.camera;
    this.passes = props.passes;
    this.after = props.after;
    this.beforeRender = props.onBeforeRender;
  }

  /** The post passes, e.g. to animate bloom strength or focus distance from the generator. */
  public pass<T extends Pass>(i: number): T {
    return this.passList[i] as T;
  }

  protected override draw(context: CanvasRenderingContext2D) {
    tick(); // re-render every frame even inside a cached (faded/filtered) parent
    this.drawShape(context);
    const size = this.computedSize();
    const q = this.quality();
    const w = Math.max(2, Math.round(size.x * q));
    const h = Math.max(2, Math.round(size.y * q));
    const shared = sharedRenderer(this.glId);
    const {renderer} = shared;
    renderer.toneMappingExposure = this.exposure();
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
      renderer.setSize(w, h, false);
    }
    const cam = this.camera;
    if (cam instanceof THREE.PerspectiveCamera) {
      const aspect = w / h;
      if (Math.abs(cam.aspect - aspect) > 1e-6) {
        cam.aspect = aspect;
        cam.updateProjectionMatrix();
      }
    }
    // Rebuild the composer when the scene object (a new replay) or the size changes.
    const key = `${w}x${h}`;
    if (this.passes || this.after) {
      if (!shared.composer || this.builtFor !== this.scene || shared.composerKey !== key) {
        shared.composer?.dispose();
        // MSAA scene target with a depth texture (crisp ink edges; depth for the DOF pass).
        const rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4});
        rt.depthTexture = new THREE.DepthTexture(w, h);
        const composer = new EffectComposer(renderer, rt);
        composer.setPixelRatio(1);
        composer.setSize(w, h);
        composer.addPass(new RenderPass(this.scene, cam));
        const ctx = {renderer, scene: this.scene, camera: cam, width: w, height: h};
        this.passList = this.passes?.(ctx) ?? [];
        for (const p of this.passList) composer.addPass(p);
        composer.addPass(new OutputPass());
        for (const p of this.after?.(ctx) ?? []) composer.addPass(p);
        shared.composer = composer;
        shared.composerKey = key;
        this.builtFor = this.scene;
      }
    }
    // After the composer exists, so the first frame's passes get their uniforms too.
    this.beforeRender?.(renderer);
    if ((this.passes || this.after) && shared.composer) {
      shared.composer.render();
    } else {
      renderer.render(this.scene, cam);
    }

    // Opacity, filters and shadows are applied by Motion Canvas's cache step, not here.
    context.drawImage(renderer.domElement, -size.x / 2, -size.y / 2, size.x, size.y);
    this.drawChildren(context);
  }
}
