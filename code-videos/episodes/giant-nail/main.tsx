// The Factory That Made One Giant Useless Nail (Short, 48.5 s). Goodhart's Law (1975) told
// through the classic Soviet-era folk joke, in GOLDEN HOUR style: a sunlit red-brick nail factory
// courtyard, a grey overcast Ministry of Production office, a bustling industrial stamping &
// forging hall, a warm sunlit carpentry workshop, an architectural 1975 comparison plinth, and a
// lush green meadow sinking from golden hour into luminous dusk.
//
// Mood arc: golden (hook) -> overcast (office quota & bonus) -> day (needle presses & carpentry)
//   -> overcast (rule switch to weight) -> day (manager math) -> warm forge glow (giant spike)
//   -> day (scale maxed) -> golden (comparison plinth & Goodhart's Law 1975, rusted meadow)
//   -> dusk (carpenter walks past) -> golden (seamless loop into frame 0).
//
// Every cut, flip, meter bar, reaction mark, rubber stamp, and mood crossfade keys to timeline.json.
//
//   S1   hook/hook2   22 mm sunlit factory courtyard (golden): 4 workers roll the gleaming 5.2 m
//                     Sculta giant nail out of open steel gates on a wheeled timber dolly while
//                     2 ministry officials applaud; tall tree & parked sedan give scale; QUOTA -> 1 NAIL
//   S2   joke         28 mm overcast Ministry of Production office: senior official & deputy review
//                     quota plan across the walnut desk while manager listens; tall window with trees
//   S3   quota        38 mm closer angle on desk: official lifts & slams Sculta rubber hand stamp
//                     onto the order on "ten thousand"; single TARGET 10,000 stamp + impact shake
//   S4   bonus        42 mm reverse medium-close on manager: official slides a gold-sealed BONUS
//                     envelope across the desk; manager snatches it smugly with golden sparkles
//   S5   needles      24 mm industrial factory hall (day): two Sculta nail presses pump furiously,
//                     raining silver needle-thin nails into overflowing crates; QuotaMeter slides in
//                     (TARGET -> checkmark, USEFUL stays 0)
//   S6   bend         36 mm warm sunlit CARPENTRY SHOP: carpenter swings Sculta claw hammer onto a
//                     pine board on "board", then holds up the flimsy needle bent into a U on "hand"
//   S7   switch       32 mm overcast office: officials inspect bent nail ("perfect"), turn annoyed,
//                     swap order & brass calibration weight on "weight"; board flips WEIGHT
//   S8a  math         40 mm factory chalkboard: manager strokes chin before "10,000 TINY -> 1 GIANT";
//                     lightbulb (bulb mark) pops on "math" with a smug grin
//   S8b  forge        24 mm glowing brick forge bay: overhead yellow crane hoists the freshly forged
//                     5.2 m giant nail amid rising cel sparks as furnace embers blaze
//   S9   scale        28 mm factory scale bay: crane drops the giant nail onto the Sculta dial floor
//                     scale on "spike" (impact shake); punch into dial on "maxed" as needle pins red
//   S10  useless      30 mm sunlit architectural comparison plinth: COUNT 10,000 tiny pin heap vs
//                     WEIGHT 1 GIANT smashing a brass balance beam; pencil circle & USEFUL: 0 pin
//   S11  law          36 mm sunlit monument stele: smooth sweep framing GOODHART'S LAW • 1975 brass
//                     plaque; FlipBoard flips 1975 -> GOODHART as music crossfades to calm-drift
//   S12  quote        26 mm golden-hour meadow: colossal 5.2 m giant nail lies abandoned & rusting
//                     diagonally in glowing backlit grass, fence & distant factory skyline behind
//   S13  moral        40 mm golden -> dusk meadow tracking shot: warm lane lamps bloom on as the
//                     carpenter walks past carrying his toolbox & Sculta hammer, shaking his head
//   S14  loop         22 mm exact visual rhyme of S1 (final frame = story time -1/30 s)
import {Node, makeScene2D} from '@motion-canvas/2d';
import {
  ThreadGenerator,
  all,
  createRef,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  spawn,
  useTime,
  waitFor,
} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {MoodName, pickStyle} from '@kit/theme';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin, pencilCircle, stamp} from '@kit/ui/ink';
import {Mark, MarkKind} from '@kit/ui/marks';
import {Mascot} from '@kit/world/mascot';
import {
  bendableNail,
  bonusEnvelope,
  carpenter,
  clapPose,
  gait,
  manager,
  official,
  pushStride,
  quotaClipboard,
  worker,
} from './cast';
import {QuotaMeter, QuotaState} from './meter';
import {carpenterToolbox, clawHammer} from './models';
import {FACTORY_BIOME, REGIONS, RegionName, buildSets} from './sets';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ACCENT = '#FF8A3D';
const GOOD = '#7CF0A6';
const CORAL = '#E84855';
const GOLD = '#FFD25A';

/** Centre a string inside the 8-cell FlipBoard (max 8 chars). */
const ctr = (s: string) => {
  const n = Math.max(0, 8 - s.length);
  return ' '.repeat(Math.floor(n / 2)) + s + ' '.repeat(n - Math.floor(n / 2));
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};
const pulse = (t: number, t0: number, decay = 3.2) => (t < t0 ? 0 : Math.exp(-(t - t0) * decay));

export default makeScene2D(function* (view) {
  const style = {...pickStyle('giant-nail', {accent: ACCENT, sunAzim: -114}), biome: FACTORY_BIOME};
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden', shadowSize: 52}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const L = (id: string) => tl.line(id);
  const until = (t: number) => Math.max(0.001, t - useTime());
  const at = (t: number, fn: () => ThreadGenerator | void) =>
    spawn(function* () {
      yield* untilTime(t);
      const r = fn();
      if (r) yield* r;
    });

  // ---------------------------------------------------------------- cut points (s)
  const c1 = L('joke').start - 0.12; // 3.17  -> S2 office
  const c2 = L('quota').start - 0.12; // 6.76 -> S3 office stamp close-up
  const c3 = L('bonus').start - 0.10; // 9.88 -> S4 office bonus reverse
  const c4 = L('needles').start - 0.12; // 12.55 -> S5 factory needle presses
  const c5 = L('bend').start - 0.12; // 16.77 -> S6 carpentry shop
  const c6 = L('switch').start - 0.12; // 20.64 -> S7 office switch to weight
  const c7 = L('math').start - 0.12; // 24.12 -> S8a factory chalkboard math
  const c8 = B('giant') - 0.65; // 26.62 -> S8b factory glowing forge crane
  const c9 = L('scale').start - 0.12; // 28.85 -> S9 factory scale slam
  const c10 = L('useless').start - 0.12; // 33.04 -> S10 plinth comparison
  const c11 = L('law').start - 0.12; // 35.81 -> S11 plinth Goodhart's Law 1975
  const c12 = L('quote').start - 0.12; // 39.88 -> S12 golden meadow rusting nail
  const c13 = L('moral').start - 0.12; // 43.11 -> S13 golden -> dusk meadow walk
  const c14 = L('loop').start - 0.12; // 46.81 -> S14 loop courtyard
  const end = tl.duration + 0.18; // 48.49
  /** Final rendered frame's time: loop lands at story time -1/30 s here so frame 0 flows cleanly. */
  const last = Math.floor(end * 30 - 1e-6) / 30;

  // ---------------------------------------------------------------- sets & lighting
  const sets = buildSets(world, ACCENT);
  // Motivated directional key fill (off by default, configured per interior/dusk shot)
  const fillLight = new THREE.DirectionalLight('#FFE4BE', 0);
  world.root.add(fillLight, fillLight.target);

  // ---------------------------------------------------------------- cast & hand props
  const off0 = official(0); // senior grey-haired chief official
  const off1 = official(1); // deputy official
  const boss = manager(); // sharp olive-suited factory manager
  const workers = [worker(0), worker(1), worker(2), worker(3)];
  const carp = carpenter(); // neighborhood carpenter
  const mascots: Mascot[] = [off0, off1, boss, ...workers, carp];
  for (const m of mascots) world.root.add(m.root);

  // Attached Sculta claw hammer & wooden carry toolbox on carpenter (toggled cleanly per shot!)
  const hammerProp = clawHammer(2.1);
  hammerProp.position.set(0, -0.02, 0.04);
  hammerProp.rotation.set(Math.PI * 0.42, 0, 0);
  carp.hands.R.add(hammerProp);

  const toolboxProp = carpenterToolbox();
  toolboxProp.position.set(0, -0.26, 0.02);
  toolboxProp.rotation.set(0, Math.PI / 2, 0);
  carp.hands.L.add(toolboxProp);

  // Free world-space hand props
  const envelope = bonusEnvelope();
  const clip = quotaClipboard();
  const bendNail = bendableNail();
  world.root.add(envelope, clip, bendNail.group);

  // ---------------------------------------------------------------- per-frame story clock
  let off = 0;
  let lights = 0;
  const acts: ((s: number, t: number) => void)[] = [];
  const act = (fn: (s: number, t: number) => void) => {
    acts.push(fn);
    fn(useTime() + off, useTime());
  };
  k.onFrame(t => {
    const s = t + off;
    sets.update(s, lights);
    for (const a of acts) a(s, t);
  });

  const camAt = (f: (s: number) => {pos: THREE.Vector3; target: THREE.Vector3}, mm?: number) => {
    const c0 = f(useTime() + off);
    rig.set({pos: c0.pos, target: c0.target, ...(mm ? {mm} : {}), roll: 0});
    act(s => {
      const c = f(s);
      rig.pos.copy(c.pos);
      rig.target.copy(c.target);
      rig.apply();
    });
  };

  const setFill = (intensity: number, pos: THREE.Vector3, target: THREE.Vector3, color = '#FFE4BE') => {
    fillLight.intensity = intensity;
    fillLight.color.set(color);
    fillLight.position.copy(pos);
    fillLight.target.position.copy(target);
    fillLight.target.updateMatrixWorld();
  };

  const shadowBox = (size: number, focus: THREE.Vector3) => {
    const sc = world.sun.shadow.camera;
    sc.left = sc.bottom = -size / 2;
    sc.right = sc.top = size / 2;
    sc.updateProjectionMatrix();
    world.shadowFocus = focus;
  };

  const mood = (m: MoodName, az = -20) => {
    world.sunAzim = az;
    world.mood(m);
  };

  /** Reset EVERY character, prop, light, and set synchronously on every cut! */
  const offstage = (region: RegionName) => {
    acts.length = 0;
    sets.only(region);
    lights = 0;
    fillLight.intensity = 0;
    world.sky.drift = 0.22;
    world.camera.near = 0.2;
    world.camera.updateProjectionMatrix();
    shadowBox(48, V(REGIONS[region], 0, 0));

    for (const m of mascots) {
      m.root.visible = false;
      m.root.scale.setScalar(1);
      m.setPose('rest');
      m.express('neutral');
      m.head.rotation.set(0, 0, 0);
      m.torso.rotation.set(0, 0, 0);
      m.body.position.set(0, 0, 0);
    }
    hammerProp.visible = false;
    toolboxProp.visible = false;
    envelope.visible = false;
    clip.visible = false;
    bendNail.group.visible = false;

    // Reset region-specific interactive props
    sets.officeStamp.position.set(0.46, 0.59, 0.14);
    sets.officeStamp.rotation.set(0, 0, 0);
    sets.officeWeight.visible = false;
    sets.officeBentNail.visible = false;
    sets.officeChair.visible = true;
    sets.officeDeskLight.intensity = 0;
    sets.setOfficePaper('blank');
    sets.setPressActive(false);
    sets.setForgeGlow(0.15);
    sets.factoryScale.setNeedle(0);
    sets.factoryScale.setOverload(0);
    sets.factoryGiantNail.position.set(0, 0.29, 0.08);
    sets.factoryGiantNail.rotation.set(0, 0, 0);
    sets.factoryChains.position.set(0, 0, 0);
    sets.factoryChains.visible = false;
    sets.setPlinthTilt(1);
  };

  // ---------------------------------------------------------------- 2D UI layers
  const meter = createRef<QuotaMeter>();
  const meterY = frame.topY + 182;
  const meterTucked = frame.topY + 96;
  k.layers.top.add(<QuotaMeter ref={meter} y={meterY} opacity={0} />);
  const meterShow = (model: (t: number) => QuotaState, intro = false) => {
    meter().model = model;
    meter().opacity(intro ? 0 : 1);
    meter().y(intro ? meterTucked : meterY);
    if (intro) spawn(all(meter().opacity(1, 0.18), meter().y(meterY, 0.34, easeOutCubic)));
  };

  const board = createRef<FlipBoard>();
  k.layers.top.add(
    <FlipBoard
      ref={board}
      style={style}
      value={ctr('QUOTA')}
      cells={8}
      cellWidth={80}
      cellHeight={112}
      gap={8}
      label={'nail factory'}
      labelColor={ACCENT}
      y={frame.topY}
      scale={frame.boardScale}
    />,
  );
  const boardShow = (label: string, value: string) => {
    board().opacity(1);
    board().set(value);
    board().setLabel(label);
  };

  const pinNeedles = createRef<Pin>();
  const pinBent = createRef<Pin>();
  const pinUseful = createRef<Pin>();
  k.layers.ui.add(
    <Pin
      ref={pinNeedles}
      rig={rig}
      at={() => V(REGIONS.factory - 5.4, 0.78, -0.35)}
      label={'10,000'}
      sub={'thin as needles'}
      tag={[255, -245]}
      fontSize={70}
      accent={ACCENT}
    />,
  );
  k.layers.ui.add(
    <Pin
      ref={pinBent}
      rig={rig}
      at={() => bendNail.group.position.clone().add(V(0.06, 0.22, 0))}
      label={'BENT!'}
      sub={'too flimsy'}
      tag={[265, -345]}
      fontSize={68}
      accent={CORAL}
    />,
  );
  k.layers.ui.add(
    <Pin
      ref={pinUseful}
      rig={rig}
      at={() => V(REGIONS.plinth + 1.35, 1.48, -0.4)}
      label={'0 USEFUL'}
      sub={'both targets hit'}
      tag={[-185, -305]}
      fontSize={70}
      accent={CORAL}
    />,
  );
  const pins = [pinNeedles, pinBent, pinUseful];

  // Single rubber stamp for the whole Short (S3 — centered in the grey gap between FlipBoard & official's head!)
  const sQuota = stamp('10,000', {style, size: 88, rotation: -5, sub: 'monthly target', color: CORAL});
  k.layers.ui.add(sQuota.node);
  sQuota.node.y(-408);
  sQuota.node.opacity(0);

  const ring = createRef<Node>();
  k.layers.ui.add(<Node ref={ring} />);
  const marks = createRef<Node>();
  k.layers.ui.add(<Node ref={marks} />);
  const mark = (kind: MarkKind, atPt: () => THREE.Vector3, o: {offset?: [number, number]; size?: number; text?: string; color?: string} = {}) => {
    const m = (<Mark rig={rig} at={atPt} kind={kind} offset={o.offset} size={o.size} text={o.text} color={o.color} />) as Mark;
    marks().add(m);
    return m;
  };
  const markAt = (t: number, kind: MarkKind, atPt: () => THREE.Vector3, o: Parameters<typeof mark>[2] = {}) => {
    const m = mark(kind, atPt, o);
    spawn(function* () {
      yield* untilTime(t);
      yield* m.pop();
    });
    return m;
  };

  const hideUI = () => {
    board().opacity(0);
    meter().opacity(0);
    for (const p of pins) p().hideNow();
    sQuota.node.opacity(0);
    ring().removeChildren();
    marks().removeChildren();
  };

  // ================================================================ S1 HOOK (& S14 LOOP): COURTYARD
  // Continuous function of s (including s < 0!) so S14's final frame (s = -1/30) flows smoothly into s = 0.
  const camCourtyard = (s: number) => ({
    pos: V(-1.25 - s * 0.20, 2.38 + s * 0.14, 9.5 + s * 0.52),
    target: V(-0.10, 1.32 + s * 0.10, -1.65),
  });
  const stageCourtyard = (offset: number) => {
    offstage('courtyard');
    off = offset;
    // Raking 3/4 golden-hour side sun: crisp warm sunlit side + rich lavender diagonal cel shadows!
    mood('golden', -114);
    world.sky.drift = 0; // exact cloud alignment across loop seam
    setFill(0.32, V(-8, 7, 8), V(0, 1.1, -2), '#FFE0B5');

    workers.forEach(w => {
      w.root.visible = true;
      w.express('determined');
    });
    off0.root.visible = true;
    off0.express('happy');
    off1.root.visible = true;
    off1.express('wink');

    act(s => {
      const dollyZ = -1.25 + s * 0.52;
      sets.setDollyZ(dollyZ);
      // 4 workers behind dolly bracing gloved hands against the push bar
      const xs = [-1.45, -0.48, 0.48, 1.45];
      workers.forEach((w, i) => {
        w.at(xs[i], dollyZ - 1.12, 0, 0.08);
        pushStride(w, dollyZ, i * 0.31);
        w.root.updateMatrixWorld(true);
        w.reachTo('L', V(xs[i] + 0.18, 0.82, dollyZ - 0.78));
        w.reachTo('R', V(xs[i] - 0.18, 0.82, dollyZ - 0.78));
      });
      // Two ministry officials applauding proudly on the right side of the yard (cleanly separated!)
      off0.at(2.28, 1.72, -0.68, 0.08);
      clapPose(off0, s, 0);
      off1.at(3.18, 1.48, -0.92, 0.08);
      clapPose(off1, s, 0.35);
    });
    boardShow('nail factory', ctr('QUOTA'));
    k.focus(() => V(0, 1.0, sets.courtyardDolly.position.z), 4.5);
  };
  {
    stageCourtyard(0);
    camAt(camCourtyard, 20);
    at(B('one') - 0.10, () => all(board().flipTo(ctr('1 NAIL'), 0.036, 0.01, 3), rig.punchIn(0.05, 0.22)));
    at(B('tree') - 0.02, () => rig.shake(0.06, 0.24));
    markAt(B('one') + 0.04, 'spark', () => V(-1.4, 1.55, sets.courtyardDolly.position.z), {offset: [-10, -24], size: 78});
    markAt(B('tree') + 0.04, 'sweat', () => workers[1].headTop(), {offset: [48, -12], size: 54});
  }
  k.start({drift: 0});
  yield* waitFor(until(c1));

  // ================================================================ S2 JOKE: OVERCAST MINISTRY OFFICE
  {
    offstage('office');
    hideUI();
    off = 0;
    const ox = REGIONS.office;
    // Warm golden afternoon office styled on long-walk (creamy walls, amber lamp glow, lavender shadow side!)
    mood('golden', -114);
    sets.officeDeskLight.intensity = 2.8;
    setFill(0.85, V(ox - 4.2, 2.8, 2.6), V(ox, 1.0, -0.4), '#FFD8A6');
    shadowBox(22, V(ox, 0, -0.5));

    off0.root.visible = true;
    off0.at(ox, -0.46, 0, 0.14);
    off0.setPose('sit');
    off0.express('neutral');

    off1.root.visible = true;
    off1.at(ox - 1.15, -1.05, 0.38, 0.02);
    off1.setPose('hips');
    off1.express('neutral');

    boss.root.visible = true;
    boss.at(ox + 0.68, 0.92, Math.PI * 0.88, 0.02);
    boss.setPose('rest');
    boss.express('neutral');

    act(s => {
      const dt = s - c1;
      off0.head.rotation.y = Math.sin(dt * 1.4) * 0.14;
      off1.head.rotation.y = -0.12 + Math.sin(dt * 1.1) * 0.08;
      // On "more nails", senior official points authoritatively toward the rising chart / manager
      const more = smooth((s - (B('more') - 0.2)) / 0.3);
      off0.torso.rotation.x = 0.08 + more * 0.12;
      if (more > 0.25) {
        off0.setPose('sit');
        off0.j.shR.rotation.set(-1.35 * more, 0, -0.15);
        off0.j.elR.rotation.set(-0.25, 0, 0);
        off0.express('determined');
      }
      boss.head.rotation.x = 0.08 * Math.sin(dt * 2.8);
    });
    // Keep FlipBoard hidden on the establishing office shot so MINISTRY OF PRODUCTION & clock breathe cleanly!
    k.focus(() => off0.faceCenter(), 4);
    rig.set({pos: V(ox - 0.72, 1.38, 4.05), target: V(ox + 0.0, 1.02, -0.55), mm: 26, roll: 0});
    yield* rig.to({pos: V(ox - 0.36, 1.32, 3.55), target: V(ox + 0.0, 1.00, -0.45)}, until(c2), easeInOutCubic);
  }

  // ================================================================ S3 QUOTA: OFFICIAL SLAMS 10,000 STAMP
  {
    offstage('office');
    hideUI();
    off = 0;
    const ox = REGIONS.office;
    mood('golden', -114);
    sets.officeDeskLight.intensity = 3.0;
    setFill(0.9, V(ox - 3.8, 2.5, 2.4), V(ox, 0.9, -0.2), '#FFD8A6');
    shadowBox(16, V(ox, 0, -0.2));

    off0.root.visible = true;
    off0.at(ox + 0.04, -0.44, 0.06, 0.14);
    off0.setPose('sit');
    off0.express('determined');
    const tStamp = B('tenk');

    act(s => {
      // Lift stamp cleanly from ink pad (0.46, 0.59, 0.14) -> raise above order -> SLAM at tStamp!
      const lift = smooth((s - (tStamp - 0.58)) / 0.28);
      const drop = easeOutCubic(clamp01((s - (tStamp - 0.14)) / 0.14));
      const sx = 0.44 + (-0.02 - 0.44) * lift;
      const sz = 0.12 + (-0.06 - 0.12) * lift;
      const sy = 0.59 + lift * 0.26 - drop * 0.25;
      sets.officeStamp.position.set(sx, sy, sz);
      sets.setOfficePaper(s >= tStamp ? 'stamped' : 'blank');

      off0.setPose('sit');
      off0.torso.rotation.x = 0.12 + drop * 0.12;
      off0.head.rotation.x = 0.04;
      off0.root.updateMatrixWorld(true);
      off0.reachTo('R', V(ox + sx, sy + 0.21, sz));
    });
    boardShow('monthly target', ctr('QUOTA'));
    at(tStamp - 0.18, () => board().flipTo(ctr('10,000'), 0.032, 0.008, 3));
    at(tStamp - 0.02, () => {
      sQuota.node.opacity(1);
      return all(sQuota.slam(), rig.shake(0.08, 0.28));
    });
    k.focus(() => off0.faceCenter(), 4);
    rig.set({pos: V(ox + 0.42, 1.26, 2.95), target: V(ox + 0.04, 0.90, -0.22), mm: 34, roll: 0});
    yield* rig.to({pos: V(ox + 0.30, 1.22, 2.68), target: V(ox + 0.04, 0.88, -0.20)}, until(c3), easeInOutCubic);
  }

  // ================================================================ S4 BONUS: SMUG MANAGER GRABS ENVELOPE
  {
    offstage('office');
    hideUI();
    off = 0;
    const ox = REGIONS.office;
    mood('golden', -114);
    sets.officeDeskLight.intensity = 2.8;
    setFill(0.95, V(ox + 3.4, 2.4, -1.8), V(ox, 0.98, 0.8), '#FFDBAE');
    shadowBox(16, V(ox, 0, 0.4));
    sets.officeChair.visible = false; // clear foreground chair back for clean reverse close-up on manager!
    sets.setOfficePaper('stamped');

    boss.root.visible = true;
    boss.at(ox + 0.05, 0.86, Math.PI, 0.02);
    boss.express('happy');
    envelope.visible = true;
    const tBonus = B('bonus_hit');

    act(s => {
      // Envelope slides smoothly across desk toward manager, who grabs & lifts it proudly on bonus_hit!
      const slide = smooth((s - (c3 + 0.45)) / 0.85);
      const grab = smooth((s - (tBonus - 0.24)) / 0.28);
      const ex = ox - 0.12 + slide * 0.22;
      const ey = 0.60 + grab * 0.28;
      const ez = 0.05 + slide * 0.36 + grab * 0.14;
      envelope.position.set(ex, ey, ez);
      envelope.rotation.set(grab * 1.15, 0.15, grab * -0.12);

      boss.setPose('rest');
      boss.torso.rotation.x = 0.12 * (1 - grab);
      boss.express(grab > 0.3 ? 'smug' : 'happy');
      boss.head.rotation.y = Math.sin((s - c3) * 2.2) * 0.08;
      boss.root.updateMatrixWorld(true);
      boss.reachTo('R', V(ex - 0.06, ey, ez + 0.02), Math.max(0.2, slide));
    });
    boardShow('hit the number', ctr('10,000'));
    at(tBonus - 0.26, () => {
      board().setLabel('manager reward');
      return board().flipTo(ctr('BONUS!'), 0.028, 0.008, 3);
    });
    at(tBonus - 0.04, () => rig.punchIn(0.05, 0.22));
    markAt(tBonus + 0.02, 'spark', () => boss.headTop(), {offset: [-58, -22], size: 78, color: GOLD});
    k.focus(() => boss.faceCenter(), 4);
    rig.set({pos: V(ox - 0.38, 1.28, -2.55), target: V(ox + 0.05, 1.00, 0.72), mm: 36, roll: 0});
    yield* rig.to({pos: V(ox - 0.24, 1.24, -2.25), target: V(ox + 0.05, 1.02, 0.72)}, until(c4), easeInOutCubic);
  }

  // ================================================================ S5 NEEDLES: PRESSES RAINING THIN PINS
  {
    offstage('factory');
    hideUI();
    off = 0;
    const fx = REGIONS.factory;
    mood('golden', -108);
    setFill(0.75, V(fx - 9.0, 4.8, 3.8), V(fx - 5.4, 1.0, -1.2), '#FFE0B5');
    shadowBox(26, V(fx - 5.4, 0, -1.2));
    sets.setPressActive(true);

    // Two factory workers tending the roaring needle presses + smug manager checking clipboard!
    workers[0].root.visible = true;
    workers[0].at(fx - 7.8, -1.1, 1.15, 0.02);
    workers[0].setPose('hips');
    workers[0].express('worried');

    boss.root.visible = true;
    boss.at(fx - 3.05, 0.32, -0.62, 0.02);
    boss.express('smug');
    clip.visible = true;
    const tThou = B('thousands');
    const tThin = B('thin');

    act(s => {
      const dt = s - c4;
      workers[0].head.rotation.y = Math.sin(dt * 3.2) * 0.18;
      boss.setPose('rest');
      boss.body.position.y = Math.abs(Math.sin(dt * 4.5)) * 0.015;
      const cp = V(fx - 3.32, 0.84, 0.14);
      clip.position.copy(cp);
      clip.rotation.set(0.32, -0.62, 0.08);
      boss.root.updateMatrixWorld(true);
      boss.reachTo('R', cp);
    });
    boardShow('count rule', ctr('0'));
    at(tThou - 0.10, () => board().flipTo(ctr('10,000'), 0.032, 0.008, 4));
    meterShow(
      s => ({
        target: easeOutCubic(clamp01((s - (c4 + 0.5)) / Math.max(0.4, tThou - c4))),
        rule: 'COUNT',
        targetPulse: pulse(s, tThou),
        usefulPulse: pulse(s, tThin, 2.2),
      }),
      true,
    );
    at(tThin - 0.04, () => pinNeedles().pop(0.34));
    markAt(tThou + 0.04, 'spark', () => boss.headTop(), {offset: [52, -26], size: 70, color: GOOD});
    k.focus(() => V(fx - 5.2, 0.95, -0.8), 4.0);
    rig.set({pos: V(fx - 4.4, 2.15, 6.25), target: V(fx - 5.05, 0.95, -0.9), mm: 22, roll: 0});
    yield* rig.to({pos: V(fx - 4.75, 1.95, 5.45), target: V(fx - 5.10, 0.92, -0.85)}, until(c5), easeInOutCubic);
  }

  // ================================================================ S6 BEND: CARPENTER BENDS NEEDLE NAIL
  {
    offstage('shop');
    hideUI();
    off = 0;
    const sx = REGIONS.shop;
    mood('golden', -110);
    setFill(1.05, V(sx - 3.8, 2.5, 2.4), V(sx, 1.0, -0.5), '#FFE0B5');
    shadowBox(18, V(sx, 0, -0.5));

    carp.root.visible = true;
    carp.at(sx - 0.08, -0.74, 0.04, 0.08);
    hammerProp.visible = true;
    bendNail.group.visible = true;
    const tBoard = B('board');
    const tHand = B('hand');

    act(s => {
      // Phase 1: carpenter raises Sculta claw hammer and taps flimsy nail on pine board at tBoard
      const swing = smooth((s - (tBoard - 0.35)) / 0.22) - easeOutCubic(clamp01((s - (tBoard - 0.08)) / 0.10));
      const hit = smooth((s - (tBoard - 0.02)) / 0.14);
      // Phase 2: nail curls visibly into a limp U-bend, and carpenter lifts it out to his left (screen right!)
      // against the bright warm cream wall so the bent silhouette reads effortlessly!
      const bendAmt = clamp01(hit * 0.45 + smooth((s - (tHand - 0.65)) / 0.45) * 0.55);
      const liftUp = smooth((s - (tHand - 0.72)) / 0.38);
      bendNail.setBend(bendAmt);
      bendNail.group.position.set(
        sets.shopBoardPos.x + liftUp * 0.20,
        sets.shopBoardPos.y + liftUp * 0.18,
        sets.shopBoardPos.z - liftUp * 0.08,
      );
      bendNail.group.rotation.set(0, liftUp * 0.15, liftUp * -0.12);

      carp.setPose('rest');
      carp.torso.rotation.x = 0.08 * (1 - liftUp);
      carp.head.rotation.x = 0.06 * (1 - liftUp);
      carp.head.rotation.y = liftUp * 0.16;
      carp.express(liftUp > 0.35 ? 'shock' : hit > 0.3 ? 'annoyed' : 'determined');
      // Right arm holds Sculta claw hammer clearly out in side silhouette & swings onto nail head
      carp.j.shR.rotation.set(-1.18 - swing * 1.15 + liftUp * 0.28, 0, -0.45);
      carp.j.elR.rotation.set(-0.42 - swing * 0.38, 0, 0);
      // Left hand grips the bottom of the bent needle nail cleanly as he holds it up!
      carp.root.updateMatrixWorld(true);
      carp.reachTo('L', bendNail.group.position.clone().add(V(0, 0.05, -0.02)));
    });
    at(tBoard - 0.02, () => rig.shake(0.035, 0.16));
    boardShow('count rule', ctr('10,000'));
    at(tHand - 0.24, () => {
      board().setLabel('usable nails');
      return board().flipTo(ctr('0 USEFUL'), 0.028, 0.008, 3);
    });
    at(tHand - 0.18, () => {
      const [bx, by] = rig.project(bendNail.group.position.clone().add(V(0.06, 0.16, 0)));
      const c = pencilCircle(bx, by, 150, 170, {color: CORAL, width: 9, seed: 12});
      ring().add(c);
      return all(c.end(1, 0.32, easeInOutCubic), pinBent().pop(0.28));
    });
    meterShow(s => ({
      target: 1,
      rule: 'COUNT',
      usefulPulse: Math.max(pulse(s, tBoard, 2.5), pulse(s, tHand, 1.8)),
    }));
    markAt(tHand - 0.16, 'sweat', () => carp.headTop(), {offset: [-58, -10], size: 64});
    k.focus(() => carp.faceCenter(), 4);
    rig.set({pos: V(sx + 0.22, 1.26, 2.75), target: V(sx + 0.02, 0.96, -0.45), mm: 32, roll: 0});
    yield* rig.to({pos: V(sx + 0.14, 1.22, 2.42), target: V(sx + 0.06, 0.98, -0.45)}, until(c6), easeInOutCubic);
  }

  // ================================================================ S7 SWITCH: CHANGE RULE TO WEIGHT
  {
    offstage('office');
    hideUI();
    off = 0;
    const ox = REGIONS.office;
    // Brief overcast shift for the bureaucratic rule-change beat — warm amber desk lamp keeps faces rich & crisp!
    mood('overcast', -114);
    sets.officeDeskLight.intensity = 3.2;
    setFill(0.95, V(ox - 3.8, 2.6, 2.4), V(ox, 0.92, -0.3), '#FFE0B8');
    shadowBox(18, V(ox, 0, -0.3));
    sets.officeBentNail.visible = true;
    sets.setOfficePaper('stamped');

    off0.root.visible = true;
    off0.at(ox, -0.46, 0, 0.14);
    off0.setPose('sit');
    off1.root.visible = true;
    off1.at(ox + 0.98, -0.95, -0.45, 0.02);
    const tPerf = B('perfect');
    const tWt = B('weight');

    act(s => {
      const wt = smooth((s - (tWt - 0.18)) / 0.18);
      sets.officeWeight.visible = s >= tWt - 0.25;
      sets.officeWeight.position.set(-0.30, 0.576 + (1 - easeOutBack(wt)) * 0.28, -0.04);
      sets.setOfficePaper(s >= tWt ? 'weight' : 'stamped');

      off0.setPose('sit');
      off0.express(s >= tWt - 0.2 ? 'angry' : s >= tPerf ? 'annoyed' : 'neutral');
      off0.torso.rotation.x = 0.18 + wt * 0.12;
      off1.setPose(s >= tWt - 0.2 ? 'hips' : 'think');
      off1.express('annoyed');
      off0.root.updateMatrixWorld(true);
      if (s >= tWt - 0.25) off0.reachTo('R', V(ox - 0.30, 0.79, -0.04));
    });
    boardShow('count rule', ctr('10,000'));
    at(tWt - 0.24, () => {
      board().setLabel('new rule');
      return board().flipTo(ctr('WEIGHT'), 0.028, 0.008, 3);
    });
    at(tWt - 0.04, () => rig.shake(0.06, 0.22));
    meterShow(s => ({
      target: s < tWt ? 1 : 0,
      rule: s < tWt ? 'COUNT' : 'WEIGHT',
      targetPulse: pulse(s, tPerf, 2.6),
    }));
    markAt(tWt - 0.15, 'anger', () => off0.headTop(), {offset: [54, -14], size: 58});
    k.focus(() => off0.faceCenter(), 4);
    rig.set({pos: V(ox - 0.36, 1.32, 3.05), target: V(ox + 0.15, 0.86, -0.25), mm: 32, roll: 0});
    yield* rig.to({pos: V(ox - 0.22, 1.28, 2.75), target: V(ox + 0.10, 0.84, -0.22)}, until(c7), easeInOutCubic);
  }

  // ================================================================ S8a MATH: MANAGER LIGHTBULB AT CHALKBOARD
  {
    offstage('factory');
    hideUI();
    off = 0;
    const fx = REGIONS.factory;
    mood('golden', -108);
    setFill(0.85, V(fx - 3.2, 3.4, 2.2), V(fx + 0.3, 1.2, -3.2), '#FFE0B5');
    shadowBox(18, V(fx + 0.3, 0, -3.2));

    boss.root.visible = true;
    boss.at(fx - 0.82, -2.55, 0.32, 0.02);
    const tMath = B('do_math');

    act(s => {
      const aha = smooth((s - (tMath - 0.12)) / 0.22);
      boss.setPose(aha > 0.3 ? 'point' : 'think');
      boss.express(aha > 0.2 ? 'smug' : 'neutral');
      boss.head.rotation.y = aha * 0.22;
      boss.body.position.y = Math.sin(aha * Math.PI) * 0.04;
    });
    boardShow('new rule', ctr('WEIGHT'));
    at(B('do_math') + 0.06, () => board().flipTo(ctr('1 GIANT'), 0.028, 0.008, 3));
    meterShow(() => ({target: 0.15, rule: 'WEIGHT'}));
    markAt(tMath - 0.04, 'bulb', () => boss.headTop(), {offset: [48, -32], size: 84});
    k.focus(() => boss.faceCenter(), 4);
    rig.set({pos: V(fx - 0.05, 1.34, 2.05), target: V(fx + 0.18, 1.18, -3.35), mm: 30, roll: 0});
    yield* rig.to({pos: V(fx + 0.08, 1.30, 1.65), target: V(fx + 0.20, 1.20, -3.35)}, until(c8), easeInOutCubic);
  }

  // ================================================================ S8b FORGE: GLOWING CRANE HOISTS GIANT NAIL
  {
    offstage('factory');
    hideUI();
    off = 0;
    const fx = REGIONS.factory;
    // Dusk mood inside the forge hall so the blazing orange furnace & rising sparks glow against lavender shadows!
    mood('dusk', -105);
    setFill(0.95, V(fx + 1.5, 4.2, 4.8), V(fx + 6.2, 1.5, -1.0), '#FFC894');
    shadowBox(26, V(fx + 6.2, 0, -1.0));
    sets.setForgeGlow(1.0);
    sets.factoryChains.visible = true;

    workers[0].root.visible = true;
    workers[0].at(fx + 3.45, -1.6, 0.95, 0.02);
    workers[0].setPose('shield');
    workers[0].express('shock');

    workers[1].root.visible = true;
    workers[1].at(fx + 8.85, -1.4, -1.05, 0.02);
    workers[1].setPose('point');
    workers[1].express('determined');

    act(s => {
      const u = smooth((s - c8) / Math.max(0.2, c9 - c8));
      // Crane hoists the colossal 5.2 m steel nail proudly high above the scale dial against the glowing forge!
      const hy = 2.65 - u * 0.45 + Math.sin(s * 2.8) * 0.05;
      sets.factoryGiantNail.position.set(0, hy, 0.08);
      sets.factoryGiantNail.rotation.z = Math.sin(s * 2.1) * 0.03;
      sets.factoryChains.position.set(0, hy - 0.30, 0);
    });
    // Hide FlipBoard during the forge reveal so the crane, giant nail & blazing furnace breathe cleanly!
    at(B('giant') - 0.02, () => rig.shake(0.07, 0.24));
    k.focus(() => V(fx + 6.2, 1.85, 0.4), 4.0);
    rig.set({pos: V(fx + 5.2, 1.95, 8.8), target: V(fx + 6.2, 1.75, -0.4), mm: 21, roll: 0});
    yield* rig.to({pos: V(fx + 5.6, 1.78, 7.8), target: V(fx + 6.2, 1.65, -0.6)}, until(c9), easeInOutCubic);
  }

  // ================================================================ S9 SCALE: GIANT NAIL PINS SCALE PAST MAX!
  {
    offstage('factory');
    hideUI();
    off = 0;
    const fx = REGIONS.factory;
    mood('dusk', -105);
    setFill(1.05, V(fx + 1.2, 4.5, 5.2), V(fx + 6.2, 1.5, 0.0), '#FFD8AA');
    shadowBox(24, V(fx + 6.2, 0, 0.2));
    sets.setForgeGlow(0.45);
    sets.factoryChains.visible = true;

    boss.root.visible = true;
    boss.at(fx + 8.35, -0.75, -0.85, 0.02);
    boss.express('smug');
    boss.setPose('cheer');

    const tSpike = B('spike');
    const tMax = B('maxed');

    act(s => {
      // Lower smoothly from y = 1.85 down onto the bolted steel V-block cradle (y = 0.30 -> shank bottom 0.63!)
      const drop = easeOutCubic(clamp01((s - (tSpike - 0.85)) / 0.85));
      const ny = 1.85 - drop * (1.85 - 0.30);
      sets.factoryGiantNail.position.set(0, ny, 0.08);
      sets.factoryChains.position.set(0, ny - 0.30, 0);
      sets.factoryChains.visible = s < tSpike + 0.45;

      // Needle rockets from 0 -> 1.12 (pinned violently into the crimson overload zone!) with spring jitter
      const slam = clamp01((s - (tSpike - 0.04)) / 0.55);
      const jitter = s >= tSpike + 0.35 ? Math.sin(s * 42) * 0.045 * Math.exp(-(s - (tSpike + 0.35)) * 1.4) : 0;
      sets.factoryScale.setNeedle(easeOutBack(slam) * 1.09 + jitter);
      sets.factoryScale.setOverload(s >= tSpike + 0.25 ? 0.6 + 0.4 * Math.sin(s * 18) : 0);
    });
    at(tSpike - 0.02, () => rig.shake(0.11, 0.36));
    boardShow('scale weight', ctr('1 GIANT'));
    at(tMax - 0.04, () =>
      all(
        board().flipTo(ctr('MAXED!'), 0.03, 0.008, 3),
        rig.punchIn(0.45, 0.26, true),
        rig.shake(0.06, 0.24),
      ),
    );
    meterShow(s => ({
      target: easeOutCubic(clamp01((s - (tSpike - 0.1)) / 0.55)),
      rule: 'WEIGHT',
      targetPulse: pulse(s, tMax, 2.2),
      usefulPulse: pulse(s, tMax + 0.15, 2.0),
    }));
    markAt(tMax + 0.04, 'spark', () => V(fx + 6.2, 2.55, -0.3), {offset: [48, -28], size: 84, color: CORAL});
    k.focus(() => V(fx + 6.2, 1.55, 0.0), 3.8);
    rig.set({pos: V(fx + 6.15, 2.25, 9.2), target: V(fx + 6.2, 1.12, -0.1), mm: 20, roll: 0});
    yield* rig.to({pos: V(fx + 6.2, 2.15, 8.2), target: V(fx + 6.2, 1.52, -0.25)}, until(c10), easeInOutCubic);
  }

  // ================================================================ S10 USELESS: PLINTH COMPARISON
  {
    offstage('plinth');
    hideUI();
    off = 0;
    const px = REGIONS.plinth;
    // Raking 3/4 golden-hour side light + diagonal framing so the rear stele clears cleanly behind 0 USEFUL!
    mood('golden', -118);
    setFill(0.32, V(px - 6, 7, 8), V(px, 1.1, -0.5), '#FFE0B5');
    shadowBox(30, V(px, 0, -1.5));

    const tHit = B('hit');
    const tNot = B('notone');
    act(s => {
      const tilt = easeOutBack(clamp01((s - c10) / 0.55));
      sets.setPlinthTilt(tilt);
    });
    boardShow('targets hit', ctr('BOTH OK'));
    at(tNot - 0.06, () => {
      board().setLabel('useful nails');
      return all(
        board().flipTo(ctr('0 USEFUL'), 0.036, 0.01, 4),
        pinUseful().pop(0.32),
      );
    });
    // Hand-drawn crimson pencil circle around the 0 USEFUL comparison readout!
    at(tNot + 0.08, () => {
      const [sx, sy] = rig.project(V(px - 1.35, 1.18, -0.4));
      const c = pencilCircle(sx, sy, 290, 175, {color: CORAL, width: 10, seed: 9});
      ring().add(c);
      return c.end(1, 0.42, easeInOutCubic);
    });
    meterShow(s => ({
      target: 1,
      rule: 'ALL HIT',
      targetPulse: pulse(s, tHit, 2.6),
      usefulPulse: pulse(s, tNot, 1.6),
    }));
    k.focus(() => V(px, 1.15, -0.5), 4.0);
    rig.set({pos: V(px + 3.2, 2.85, 5.4), target: V(px - 0.05, 0.92, -0.45), mm: 26, roll: 0});
    yield* rig.to({pos: V(px + 2.5, 2.65, 4.9), target: V(px - 0.05, 0.95, -0.45)}, until(c11), easeInOutCubic);
  }

  // ================================================================ S11 LAW: GOODHART'S LAW 1975 STELE
  {
    offstage('plinth');
    hideUI();
    off = 0;
    const px = REGIONS.plinth;
    mood('golden', -118);
    setFill(0.35, V(px - 6, 7, 6), V(px, 2.2, -5.8), '#FFE0B5');
    shadowBox(30, V(px, 0, -4.5));
    const tGood = B('goodhart');

    boardShow('the principle', ctr('1975'));
    at(tGood - 0.22, () => {
      board().setLabel('named in 1975');
      return board().flipTo(ctr('GOODHART'), 0.03, 0.008, 3);
    });
    at(tGood - 0.04, () => rig.punchIn(0.05, 0.28, true));
    markAt(tGood + 0.02, 'spark', () => V(px, 3.55, -5.85), {offset: [110, -24], size: 84, color: GOLD});
    k.focus(() => V(px, 2.05, -5.85), 3.6);
    rig.set({pos: V(px - 0.75, 2.32, 2.15), target: V(px, 1.78, -5.9), mm: 32, roll: 0});
    yield* rig.to({pos: V(px + 0.10, 2.22, 1.15), target: V(px, 1.84, -5.9)}, until(c12), easeInOutCubic);
  }

  // ================================================================ S12 QUOTE: GOLDEN MEADOW RUSTING NAIL
  {
    offstage('meadow');
    hideUI();
    off = 0;
    const mx = REGIONS.meadow;
    mood('golden', -20);
    setFill(0.45, V(mx - 6, 6, 8), V(mx, 0.8, -0.8), '#FFE0B0');
    shadowBox(44, V(mx, 0, -1.0));

    const tTgt = B('target');
    const tMea = B('measure');
    boardShow('goodhart law', ctr('MEASURE'));
    at(tTgt - 0.06, () => {
      board().setLabel('becomes a');
      return board().flipTo(ctr('TARGET'), 0.036, 0.01, 3);
    });
    at(tMea - 0.06, () => {
      board().setLabel('stops being a good');
      return board().flipTo(ctr('MEASURE'), 0.036, 0.01, 3);
    });
    k.focus(() => V(mx + 0.2, 0.65, -0.9), 4.5);
    rig.set({pos: V(mx - 2.4, 2.28, 7.6), target: V(mx + 0.15, 0.65, -0.9), mm: 22, roll: 0});
    yield* rig.to({pos: V(mx + 1.4, 2.14, 7.8), target: V(mx + 0.05, 0.68, -0.9)}, until(c13), linear);
  }

  // ================================================================ S13 MORAL: DUSK MEADOW CARPENTER WALK
  {
    offstage('meadow');
    hideUI(); // Let the painted golden -> dusk anime finale breathe with zero top-UI clutter!
    off = 0;
    const mx = REGIONS.meadow;
    mood('golden', -14);
    shadowBox(44, V(mx, 0, 0));

    // Smooth crossfade from golden hour into luminous violet-peach dusk while streetlamps bloom ON!
    spawn(function* () {
      yield* world.toMood('dusk', Math.max(1.2, c14 - c13 - 0.3));
    });

    carp.root.visible = true;
    hammerProp.visible = true;
    toolboxProp.visible = true;
    carp.express('sad');

    act(s => {
      const dt = s - c13;
      const u = clamp01(dt / Math.max(0.2, c14 - c13));
      lights = smooth(u * 1.15);
      setFill(0.85 + lights * 0.65, V(mx + 2, 4.5, 7), V(mx, 0.9, 1.5), '#FFD8AA');

      // Carpenter walks slowly right-to-left along footpath past the towering rusted giant nail
      const cx = mx + 2.8 - dt * 1.25;
      carp.at(cx, 2.55, -Math.PI / 2, 0.025);
      gait(carp, dt * 1.25, 0.9, {armL: false});
      carp.j.shL.rotation.set(0.05, 0, 0.26); // carrying wooden toolbox steadily at left side
      // Glances back toward viewer/path & shakes head sadly
      carp.head.rotation.y = 0.42 + Math.sin(dt * 3.8) * 0.14;
      carp.head.rotation.x = -0.04;
    });
    k.focus(() => carp.faceCenter(), 4.2);
    camAt(s => {
      const dt = s - c13;
      const cx = mx + 2.8 - dt * 1.25;
      return {
        pos: V(cx - 1.0, 2.08, 10.6),
        target: V(cx - 0.15, 0.86, 0.2),
      };
    }, 30);
    yield* waitFor(until(c14));
  }

  // ================================================================ S14 LOOP: SEAMLESS BACK TO S1 COURTYARD
  {
    hideUI();
    // Final frame lands at story time -1/30 s so looping straight into frame 0 has zero hitch!
    stageCourtyard(-last - 1 / 30);
    camAt(camCourtyard, 20);
    yield* waitFor(until(end));
  }
});
