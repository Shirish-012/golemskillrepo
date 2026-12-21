// One call that sets up a GOLDEN HOUR video in either format: the world (sky, land, grass, light),
// the camera rig, the post chain, the 2D layers in the right order, and the always-on background
// life (frame tick, steadicam drift, captions, punch-ins on key words).
//
//   setupShort(view, o)  9:16, 1080x1920 (YouTube Shorts, Reels, TikTok)
//   setupLong(view, o)   16:9, 1920x1080 (YouTube long-form)
//
// Both frames are a 36 x 20.25 mm film back (portrait or landscape), so a lens has the same field
// of view along the frame's long side, and a subject at the same distance is the same size in
// pixels along it (1920 px in both). Outline widths, bokeh, pin tags and glare are authored in
// final-frame pixels, so they carry over between formats unchanged.
//
// Post chain: render (MSAA) -> depth of field -> bloom (practicals only) -> tone map ->
//             grade (mood-driven) -> whip blur (only during whip pans)
import {Node, View2D} from '@motion-canvas/2d';
import {createRef, LogPayload, spawn, ThreadGenerator, tween, useLogger, useTime} from '@motion-canvas/core';
import * as THREE from 'three';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {Style} from './theme';
import {Three} from './three/Three';
import {DofPass, gradePass, whipPass} from './three/post';
import {tick, ticker} from './tick';
import {Timeline, TimelineData, untilTime} from './timeline';
import {CaptionOptions, captions} from './ui/captions';
import {SunGlare} from './ui/glare';
import {World, WorldOptions} from './world/env';
import {FILM, Rig} from './world/rig';
import {TOON} from './world/toon';

export type FormatName = 'short' | 'long';

/** A frame format: size, layout lines and lens film back. Centre-origin px (y down). */
export interface Frame {
  name: FormatName;
  w: number;
  h: number;
  /** Caption line (centre of the caption chunk). */
  captionY: number;
  /** Caption font size (px) and the widest a chunk may be before it scales down to fit. */
  captionSize: number;
  captionMaxWidth: number;
  /** Board / title zone centre, and the board's scale (it is authored for the 1080-wide Short). */
  topY: number;
  boardScale: number;
  /** Keep tags and text inside these bounds. */
  left: number;
  right: number;
  top: number;
  /** Nothing important below this y (platform UI, player controls). */
  bottom: number;
  /** Film-back height in mm for lens(): 36 portrait, 20.25 landscape. */
  film: number;
}

export const FORMATS: Record<FormatName, Frame> = {
  // Shorts: platform UI covers the bottom ~20% (title, channel) and the right ~12% (buttons).
  short: {name: 'short', w: 1080, h: 1920, captionY: 300, captionSize: 96, captionMaxWidth: 940, topY: -640, boardScale: 1, left: -470, right: 380, top: -800, bottom: 560, film: 36},
  // Long-form: title-safe is the inner 90%; the player's progress bar and controls cover the
  // bottom ~10% on hover, so captions sit on the lower third line, above them.
  long: {name: 'long', w: 1920, h: 1080, captionY: 335, captionSize: 76, captionMaxWidth: 1500, topY: -370, boardScale: 0.7, left: -860, right: 860, top: -480, bottom: 430, film: 20.25},
};

/** The Short layout (kept for existing episodes; new code reads `k.frame`). */
export const SAFE = FORMATS.short;

export interface VideoOptions {
  style: Style;
  timeline?: TimelineData;
  world?: WorldOptions;
  /** GL supersampling on top of MSAA (1 = the frame size). */
  quality?: number;
  /** Sun glare overlay strength (0 = off). */
  glare?: number;
}

export interface Video {
  style: Style;
  /** The active format: size, safe lines, caption and board positions. */
  frame: Frame;
  world: World;
  rig: Rig;
  tl: Timeline | null;
  three: Three;
  /** 2D layers, back to front. */
  layers: {fx: Node; ui: Node; captions: Node; top: Node};
  post: {dof: DofPass; bloom: UnrealBloomPass; grade: ShaderPass; whip: ShaderPass};
  /** Focus pull: what the lens focuses on, and how blurred the far background gets (px). */
  focus(target: (() => THREE.Vector3Like) | null, bokeh?: number): void;
  /** Animate the background blur (px), e.g. rack focus or open up for a close-up. */
  bokeh(px: number, duration?: number): ThreadGenerator;
  /** Runs every frame right before rendering, with the time in seconds (traffic, wheels ...). */
  onFrame(fn: (t: number) => void): void;
  /** Full-frame flash (impacts, cuts). */
  flash(color?: string, duration?: number, peak?: number): ThreadGenerator;
  /** Start the background life. Call once at the top of the scene. */
  start(o?: {captions?: Partial<CaptionOptions> | false; drift?: number; autoPunch?: boolean}): void;
}

/** @deprecated use Video / VideoOptions (same thing; kept so older episodes compile). */
export type Short = Video;
export type ShortOptions = VideoOptions;

// Motion Canvas reports render-time exceptions to its own logger (the editor's Console pane),
// which headless renders never see. Mirror errors and warnings to the browser console once,
// so tools/render.mjs relays them.
let logMirror = false;
function mirrorLogs() {
  if (logMirror) return;
  logMirror = true;
  const logger = useLogger();
  if (!('onLogged' in logger)) return;
  logger.onLogged.subscribe((p: LogPayload) => {
    if (p.level === 'error' || p.level === 'warn') console.error(`[motion-canvas] ${p.message}${p.stack ? `\n${p.stack}` : ''}`);
  });
}

/** A vertical 9:16 video (1080x1920). The project's .meta size must be 1080x1920. */
export function setupShort(view: View2D, o: VideoOptions): Video {
  return setupVideo(view, 'short', o);
}

/** A landscape 16:9 video (1920x1080). The project's .meta size must be 1920x1080. */
export function setupLong(view: View2D, o: VideoOptions): Video {
  return setupVideo(view, 'long', o);
}

export function setupVideo(view: View2D, format: FormatName, o: VideoOptions): Video {
  mirrorLogs();
  const frame = FORMATS[format];
  // The project size lives in the project's .meta file, not in code: refuse to draw a 16:9
  // layout into a 9:16 project (or the reverse) instead of rendering a cropped video.
  const size = view.size();
  if (Math.round(size.x) !== frame.w || Math.round(size.y) !== frame.h) {
    throw new Error(`format '${format}' needs a ${frame.w}x${frame.h} project, but this project is ${size.x}x${size.y}: set "size" in the project's .meta file (shared.size)`);
  }
  // The frame clock. Set it now, not only from the ticker thread: spawned threads start one frame
  // late, and `tick` is module state, so frame 0 would otherwise draw traffic, clouds and pins at
  // the previous pass's end time (the editor runs the whole scene once to measure it).
  tick(useTime());
  spawn(ticker());
  // Lens film back for this format, before anything computes a field of view.
  FILM.height = frame.film;
  const world = new World(o.style, o.world);
  const rig = new Rig(world.camera);
  rig.view = {w: frame.w, h: frame.h};
  const tl = o.timeline ? new Timeline(o.timeline) : null;
  let focusFn: (() => THREE.Vector3Like) | null = null;
  let bokehPx = 0;
  const frameFns: ((t: number) => void)[] = [];
  const three = createRef<Three>();
  const fx = createRef<Node>();
  const ui = createRef<Node>();
  const cap = createRef<Node>();
  const top = createRef<Node>();
  const post = {} as Video['post'];

  view.add(
    <>
      <Three
        ref={three}
        width={frame.w}
        height={frame.h}
        scene={world.scene}
        camera={world.camera}
        quality={o.quality ?? 1}
        onBeforeRender={r => {
          const t = tick();
          for (const f of frameFns) f(t);
          world.update(t);
          r.toneMappingExposure = world.exposure;
          const px = r.getSize(new THREE.Vector2());
          // outline widths are authored in final-frame pixels, whatever the supersampling
          TOON.resolution.value.set(frame.w, frame.h);
          if (post.dof) {
            post.dof.uniforms.uFocus.value = focusFn ? rig.distanceTo(focusFn()) : 1e4;
            post.dof.uniforms.uBokeh.value = bokehPx * (px.y / frame.h);
            post.dof.uniforms.uMax.value = Math.max(2, bokehPx * 1.6) * (px.y / frame.h);
            post.dof.uniforms.uNear.value = world.camera.near;
            post.dof.uniforms.uFar.value = world.camera.far;
          }
          if (post.grade) {
            const s = world.sky0;
            const u = post.grade.uniforms;
            u.uSat.value = s.saturation;
            u.uWarm.value = s.warmth;
            u.uVig.value = s.vignette;
            u.uShadowTint.value.set(s.hemiSky);
          }
          if (post.whip) {
            post.whip.enabled = rig.whipAmount > 0.002;
            post.whip.uniforms.uAmount.value = rig.whipAmount;
            post.whip.uniforms.uDir.value.copy(rig.whipDir);
          }
        }}
        passes={({camera, width, height}) => {
          post.dof = new DofPass(camera as THREE.PerspectiveCamera, width, height);
          post.bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.4, 0.5, 2.2);
          return [post.dof, post.bloom];
        }}
        after={() => {
          post.grade = gradePass();
          post.whip = whipPass();
          return [post.grade, post.whip];
        }}
      />
      <SunGlare world={world} rig={rig} strength={o.glare ?? 1} />
      <Node ref={fx} />
      <Node ref={ui} />
      <Node ref={cap} y={frame.captionY} />
      <Node ref={top} />
    </>,
  );

  return {
    style: o.style,
    frame,
    world,
    rig,
    tl,
    three: three(),
    layers: {fx: fx(), ui: ui(), captions: cap(), top: top()},
    post,
    focus(target, bokeh) {
      focusFn = target;
      if (bokeh !== undefined) bokehPx = bokeh;
    },
    *bokeh(px, duration = 0.8) {
      const from = bokehPx;
      yield* tween(duration, v => (bokehPx = from + (px - from) * (v * v * (3 - 2 * v))));
    },
    onFrame(fn) {
      frameFns.push(fn);
    },
    *flash(color = '#ffffff', duration = 0.25, peak = 0.85) {
      yield* tween(duration, v => {
        const u = post.grade?.uniforms;
        if (!u) return;
        u.uFlashColor.value.set(color);
        u.uFlash.value = peak * (1 - v) ** 2;
      });
      if (post.grade) post.grade.uniforms.uFlash.value = 0;
    },
    start(s = {}) {
      // spawned threads start next frame: set frame 0's drift now so there is no step at frame 1
      rig.driftAt(useTime(), s.drift ?? 0.04);
      rig.apply();
      spawn(rig.drift(s.drift ?? 0.04));
      if (tl && s.captions !== false) {
        spawn(captions(cap(), tl.words, {style: o.style, size: frame.captionSize, maxWidth: frame.captionMaxWidth, ...(s.captions ?? {})}));
      }
      if (tl && s.autoPunch) {
        const keys = tl.words.filter(w => w.key);
        spawn(function* (): ThreadGenerator {
          for (const k of keys) {
            yield* untilTime(k.start - 0.03);
            yield* rig.punchIn(0.05, 0.22);
          }
        });
      }
    },
  };
}
