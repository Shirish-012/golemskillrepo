// Unified episode context shared by all 8 act directors (acts/hook.ts .. acts/outro.ts).
// Guarantees synchronous offstage cleanup on every cut (zero 1-frame UI/character hangovers!).
import {ThreadGenerator, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {MoodName, Style} from '@kit/theme';
import {Timeline} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin} from '@kit/ui/ink';
import {Video} from '@kit/video';
import {Shot} from '@kit/world/rig';
import {Mascot} from '@kit/world/mascot';
import {BeatCard} from './cards';
import {Cast} from './cast';
import {StoryOverlay} from './ui';
import {LivingSet} from './sets/living';
import {PublicSets} from './sets/public';
import {RetailSets} from './sets/retail';
import {StageSets} from './sets/stage';
import {OceanSet} from './sets/ocean';
import {ChartsSet} from './sets/charts';

export type SetKey =
  | 'living'
  | 'lounge'
  | 'rehab'
  | 'waitrm'
  | 'park'
  | 'porch'
  | 'storeExt'
  | 'storeInt'
  | 'thrift'
  | 'garage'
  | 'alley'
  | 'keynote'
  | 'news'
  | 'boardrm'
  | 'studio'
  | 'vrArena'
  | 'ocean'
  | 'charts';

export interface HandheldProps {
  hostRemote: ReturnType<typeof import('./models').wiimote>;
  grandmaRemote: ReturnType<typeof import('./models').wiimote>;
  dadRemote: ReturnType<typeof import('./models').wiimote>;
  kidRemote: ReturnType<typeof import('./models').wiimote>;
  momRemote: ReturnType<typeof import('./models').wiimote>;
  execRemote: ReturnType<typeof import('./models').wiimote>;
  grandpaPad: ReturnType<typeof import('./models').gamepadCtrl>;
  grandpaTablet: THREE.Object3D;
  momPhone: THREE.Object3D;
  hostPhone: THREE.Object3D;
  gamerPad: ReturnType<typeof import('./models').gamepadCtrl>;
  patientRemote: ReturnType<typeof import('./models').wiimote>;
  docRemote: ReturnType<typeof import('./models').wiimote>;
  farmerRemote: ReturnType<typeof import('./models').wiimote>;
  toddlerSwitch: ReturnType<typeof import('./models').switchConsole>;
  shopperBox: THREE.Object3D;
  trophyBox: THREE.Object3D;
  all: THREE.Object3D[];
}

export interface EpisodeCtx {
  k: Video;
  tl: Timeline;
  style: Style;
  cast: Cast;
  props: HandheldProps;
  living: LivingSet;
  pub: PublicSets;
  retail: RetailSets;
  stage: StageSets;
  ocean: OceanSet;
  charts: ChartsSet;
  board: () => FlipBoard;
  card: () => BeatCard;
  overlay: () => StoryOverlay;
  pinL: () => Pin;
  pinR: () => Pin;
  fillLight: THREE.DirectionalLight;
  lampLight: THREE.PointLight;
  stageLight: THREE.PointLight;
  /** Optional per-frame callback for the active shot (cleared automatically on every cut!). */
  setAnim: (fn: ((t: number, dt: number) => void) | null) => void;
  /** Show a single set cleanly, hide all characters & UI synchronously, set mood/sun/lights. */
  cut: (
    set: SetKey,
    o?: {
      mood?: MoodName;
      sunAzim?: number;
      fill?: number;
      fillOff?: [number, number, number];
      lamp?: number;
      lampPos?: [number, number, number];
      stage?: number;
      stagePos?: [number, number, number];
      stageCol?: string;
    },
  ) => void;
  /** Position & show a character cleanly with pose & expression. */
  showChar: (
    m: Mascot,
    x: number,
    z: number,
    yaw: number,
    pose: Parameters<Mascot['setPose']>[0],
    expr: Parameters<Mascot['express']>[0],
    y?: number,
  ) => void;
  /** Wait until beat/time (optionally gliding camera smoothly to `toShot` for the whole duration!). */
  wait: (until: string | number, offset?: number) => ThreadGenerator;
  glide: (until: string | number, toShot: Shot, offset?: number) => ThreadGenerator;
  /** Helper to show the signature FlipBoard with centered value & label. */
  showBoard: (val: string, label: string, x?: number, y?: number) => void;
  /** Dynamic anchor refs read by pinL / pinR. */
  pinLAt: THREE.Vector3;
  pinRAt: THREE.Vector3;
  /** Current absolute time. */
  now: () => number;
  /** Set a deterministic shot clock anchor & run anim right away at dt = 0 (no frame-0 pop!). */
  runAnim: (fn: (t: number, dt: number) => void) => void;
}

export function* safeWait(tl: Timeline, at: string | number, offset = 0): ThreadGenerator {
  const target = (typeof at === 'number' ? at : tl.t(at)) + offset;
  const dt = target - useTime();
  if (dt > 0.001) yield* waitFor(dt);
}
