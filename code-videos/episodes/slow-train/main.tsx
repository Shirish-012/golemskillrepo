// Britain Spent £6 Billion to Save 40 Minutes (Short, 40 s). GOLDEN HOUR high-speed line through
// wheat country: a stone portal under a wooded hill, an ivory train with a coral stripe, and the
// carriage inside with its riders (no host). Rory Sutherland's point, told through the cast.
// Mood arc: golden outside, night in the tunnel, dusk when it comes out. Every cut, flip, pop
// and mood change is keyed to narration beats in timeline.json.
//
//   S1   hook     24 mm low by the portal: the nose eases out of the dark in slow motion under
//                 the £6bn board; on "forty" a 40 MIN stamp, full speed, and it blasts past
//   S2   promise  50 mm macro in the carriage (golden): the router lights on "Wi-Fi", rings of
//                 signal, the phone beside it wakes on "better"
//   S3   setup    35 mm aerial chasing a train toward the hill; the trip timer runs to 2:56
//   S4   build    24 mm low on an empty bed: the line is laid in a wave to the horizon (sleepers,
//                 rails, masts, wires) while the cost counts up; the camera cranes up
//   S5   result   35 mm ahead of the backlit nose; 2:56 flips to 2:15 on "forty", it surges past
//   S6a  inside   35 mm across the table: daylight, then "Black tunnels" (into the bore, lamps
//                 flicker on)
//   S6b  dead     60 mm point of view: the phone drops to NO SERVICE on "Dead"
//   S6c  staring  50 mm from outside the window: the hero stares at the dark; tunnel lamps sweep
//   S7   rory     24 mm down the aisle: everyone bored; name card; pencil ring on "blind spot"
//   S8a  measure  85 mm on the saloon display (2H 15MIN); board MEASURED 0:00 -> 2:15
//   S8b  feel     85 mm on the hero, who sinks; board FELT FOREVER
//   S9a  fix      35 mm low across the table: the router lights in the dark, rings, his phone pings
//   S9b  cheap    35 mm down the saloon: phones light up rider by rider; £6bn flips to £600,000
//   S10a shorter  24 mm aisle again (S7's framing): everyone busy, MEASURED still 2:15, circled
//   S10b wasted   50 mm: the hero laughing at a film on the laptop; FOREVER flips to USEFUL
//   S11a ten      35 mm: out of the tunnel into dusk on "ten"; £600,000 -> £600,000,000
//   S11b wine     35 mm down the saloon: glasses pop up at every seat; the hero raises a toast
//   S12  slow     50 mm side track at dusk, windows glowing; it slows; 300 -> 30 KM/H
//   S13  loop     24 mm low by the portal at dusk (S1's frame): headlights rise out of the dark,
//                 the £6bn board flips back in on "spend" (last frame = first frame)
import {Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, easeInOutCubic, easeInOutSine, easeOutBack, easeOutCubic, spawn, tween, useThread, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {FONTS, pickStyle} from '@kit/theme';
import {tick} from '@kit/tick';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {drawOn, pencilCircle, stamp} from '@kit/ui/ink';
import {Expression, Mascot} from '@kit/world/mascot';
import {TimeWarp} from '@kit/world/molten';
import {LINE, WHEAT, buildLine, buildTrain} from './line';
import {CAB, ScreenMode, buildCabin} from './cabin';
import {buildWave} from './build';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PZ = LINE.portalZ;
const INK = '#1E1A2B';
const CORAL = '#FF6B5B';
/** The train at line speed (m/s; cartoon-quick, the boards say 300 km/h). */
const RUN = 62;
/** The carriage interiors: slower, so the world in the windows still reads. */
const RIDE = 45;
const smooth = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
const money = (v: number) => '£' + Math.round(v).toLocaleString('en-GB');

export default makeScene2D(function* (view) {
  const style = {...pickStyle('slow-train', {biome: 'wheat', sunAzim: 14, accent: '#7CF0A6'}), biome: WHEAT};
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden'}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const W = (line: string, w: string) => tl.line(line).words.find(x => x.w.toLowerCase().startsWith(w))!.start;
  const until = (t: number) => t - useTime();
  const at = (t: number, fn: () => ThreadGenerator | void) =>
    spawn(function* () {
      yield* untilTime(t);
      const r = fn();
      if (r) yield* r;
    });

  // ---------------------------------------------------------------- cut points (s)
  const c1 = tl.line('promise').start - 0.12;
  const c2 = tl.line('setup').start - 0.12;
  const c3 = tl.line('build').start - 0.12;
  const c4 = tl.line('result').start - 0.12;
  const c5 = tl.line('inside').start - 0.12;
  const c5b = W('inside', 'dead') - 0.12;
  const c5c = W('inside', 'endless') - 0.12;
  const c6 = tl.line('rory').start - 0.12;
  const c7 = tl.line('idea').start - 0.12;
  const c7b = W('idea', 'passengers') - 0.12;
  const c8 = tl.line('fix').start - 0.12;
  const c8b = W('fix', 'the') - 0.1;
  const c9 = tl.line('payoff').start - 0.12;
  const c9b = W('payoff', 'it') - 0.12;
  const c10 = tl.line('joke').start - 0.12;
  const c10b = W('joke', 'hand') - 0.12;
  const c11 = tl.line('slow').start - 0.12;
  const c12 = tl.line('loop').start - 0.12;
  const end = tl.duration + 0.12;

  // ---------------------------------------------------------------- sets
  const line = buildLine(world, style.biome);
  const out = buildTrain(world, {coaches: 6}); // +z on the right-hand track: out of the tunnel
  const away = buildTrain(world, {coaches: 6, dir: -1}); // -z on the left: toward the hill
  const cab = buildCabin(world, style.accent);
  const {hero, riders} = cab;
  const wave = buildWave(432, PZ + 1);
  world.root.add(wave.group);
  /** Moves the shot's train (or the build wave) every frame; set per shot. */
  let drive: ((t: number) => void) | null = null;
  /** The frame's time, for callbacks that run at render (focus pulls). */
  let tNow = 0;
  const sf = new THREE.Vector3();
  k.onFrame(t => {
    tNow = t;
    drive?.(t);
    cab.update(t);
    // the shadow box rides with the carriage (it moves 45 m/s)
    if (cab.group.visible) world.shadowFocus = sf.set(cab.group.position.x, 0, cab.group.position.z);
  });
  /** The hill and the portal shade the approach; inside the carriage they would steal the sun early. */
  const casting = (on: boolean) => {
    for (const r of [line.parts.portal, line.parts.hill]) r.traverse(o => ((o as THREE.Mesh).isMesh ? (o.castShadow = on) : null));
  };
  const outside = (train: 'out' | 'away' | null) => {
    cab.group.visible = false;
    out.group.visible = train === 'out';
    away.group.visible = train === 'away';
    world.shadowFocus = null;
    casting(true);
  };
  const inside = () => {
    cab.group.visible = true;
    out.group.visible = false;
    away.group.visible = false;
    drive = null;
    casting(false);
  };
  const tunnel = () => {
    world.mood('night');
    world.sun.intensity = 0;
  };
  const bored: Expression[] = ['sleepy', 'annoyed', 'sad', 'sleepy', 'worried', 'sleepy', 'annoyed', 'sad'];
  const setPhones = (mode: ScreenMode, t: number) => cab.phones.forEach(p => p.screen.set(mode, t));
  const phoneOf = (m: Mascot) => cab.phones.find(p => p.owner === m);

  // Fast subjects are placed by onFrame at the FRAME time. useTime() in a thread is that thread's
  // precise clock, which snaps to each cut's exact second and so runs up to a frame off the
  // frames: at 45 m/s that is 1.5 m. Cameras that ride with them read the frame clock instead.
  const frameTime = () => useThread().fixed;
  /** A camera riding in the carriage: local position and aim eased from a to b over the shot. */
  function* ride(p0: THREE.Vector3, a0: THREE.Vector3, p1: THREE.Vector3, a1: THREE.Vector3, mm: number, dur: number, ease = easeInOutSine): ThreadGenerator {
    const t0 = frameTime();
    rig.set({pos: cab.w(p0, t0), target: cab.w(a0, t0), mm});
    yield* tween(dur, v => {
      const e = ease(v);
      const now = frameTime();
      rig.pos.copy(cab.w(p0.clone().lerp(p1, e), now));
      rig.target.copy(cab.w(a0.clone().lerp(a1, e), now));
      rig.apply();
    });
  }
  /** A camera for moving subjects: position and aim computed from the time every frame. */
  function* shoot(dur: number, mm: number, f: (t: number, u: number) => {pos: THREE.Vector3; target: THREE.Vector3}): ThreadGenerator {
    const s0 = f(frameTime(), 0);
    rig.set({pos: s0.pos, target: s0.target, mm});
    yield* tween(dur, v => {
      const s = f(frameTime(), v);
      rig.pos.copy(s.pos);
      rig.target.copy(s.target);
      rig.apply();
    });
  }

  // signal rings from the router: billboards that grow and fade (they ride with the carriage)
  const liveFx = new Set<THREE.Object3D>();
  const clearFx = () => {
    for (const o of liveFx) o.removeFromParent();
    liveFx.clear();
  };
  function* signal(local: THREE.Vector3, n = 3, radius = 0.34, duration = 1.0): ThreadGenerator {
    const g = new THREE.Group();
    g.position.copy(local);
    cab.group.add(g);
    liveFx.add(g);
    const rings = Array.from({length: n}, () => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.86, 1, 64),
        new THREE.MeshBasicMaterial({color: new THREE.Color(style.accent).multiplyScalar(1.6), transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false}),
      );
      m.userData.noOutline = true;
      g.add(m);
      return m;
    });
    const gap = 0.2;
    yield* tween(duration, v => {
      g.quaternion.copy(cab.group.quaternion).invert().multiply(rig.camera.quaternion);
      rings.forEach((m, i) => {
        const u = THREE.MathUtils.clamp((v * duration - i * gap) / (duration - (n - 1) * gap), 0, 1);
        m.scale.setScalar(0.02 + easeOutCubic(u) * radius);
        (m.material as THREE.MeshBasicMaterial).opacity = u <= 0 ? 0 : (1 - u) * 0.95;
      });
    });
    g.removeFromParent();
    liveFx.delete(g);
  }

  // ---------------------------------------------------------------- 2D layers
  const cost = createRef<FlipBoard>();
  const clock = createRef<FlipBoard>();
  const word = createRef<FlipBoard>();
  k.layers.top.add(<FlipBoard ref={cost} style={style} value={'£6,000,000,000'} cellWidth={52} cellHeight={74} gap={5} label={'new line cost'} labelColor={CORAL} y={frame.topY} scale={frame.boardScale} />);
  k.layers.top.add(<FlipBoard ref={clock} style={style} value={'0:00'} label={'london - paris'} labelColor={CORAL} y={frame.topY} scale={frame.boardScale} opacity={0} />);
  k.layers.top.add(<FlipBoard ref={word} style={style} value={'FOREVER'} cellWidth={100} cellHeight={140} gap={10} label={'felt'} y={frame.topY} scale={frame.boardScale} opacity={0} />);
  const s40 = stamp('40 min', {style, size: 116, rotation: -7, sub: 'saved', color: CORAL});
  k.layers.ui.add(s40.node);
  s40.node.y(-340);
  const sPct = stamp('0.01%', {style, size: 112, rotation: 6, sub: 'of the cost', color: style.accent});
  k.layers.ui.add(sPct.node);
  sPct.node.y(-330);
  // name card (a paper card, no leader: Rory is quoted, never drawn)
  const card = createRef<Node>();
  k.layers.ui.add(
    <Node ref={card} y={-520} rotation={-2.5} scale={0}>
      <Rect width={700} height={156} radius={20} fill={'#FFFDF8'} stroke={INK} lineWidth={8} shadowColor={'rgba(10,6,20,0.32)'} shadowBlur={26} shadowOffset={[0, 12]} />
      <Rect x={-322} width={14} height={104} radius={7} fill={style.accent} />
      <Txt x={14} y={-20} text={'RORY SUTHERLAND'} fontFamily={FONTS.caption} fontWeight={800} fontSize={62} fill={INK} />
      <Txt x={14} y={40} text={'AD MAN'} fontFamily={FONTS.tape} fontWeight={700} fontSize={30} letterSpacing={7} fill={'#6E6680'} />
    </Node>,
  );
  const marks = new Set<Node>();
  const clearMarks = () => {
    for (const m of marks) m.remove();
    marks.clear();
  };
  const hideUI = () => {
    for (const b of [cost, clock, word]) b().opacity(0);
    s40.node.opacity(0);
    sPct.node.opacity(0);
    card().scale(0);
    clearMarks();
    clearFx();
  };
  /** Count the cost board up (a few big jumps, each a flap run). */
  function* countCost(from: number, to: number, dur: number, steps = 5): ThreadGenerator {
    for (let i = 1; i <= steps; i++) {
      const v = from + (to - from) * Math.pow(i / steps, 1.4);
      const t0 = useTime();
      yield* cost().flipTo(money(Math.round(v / 1e8) * 1e8), 0.045, 0.012, 2);
      const left = dur / steps - (useTime() - t0);
      if (left > 0) yield* waitFor(left);
    }
  }

  k.start({drift: 0.03});

  // ================================================================ S1 HOOK: the nose out of the dark
  // slow motion until "forty", then full speed: it blasts past the camera
  const tForty = B('forty');
  const warp1 = new TimeWarp(
    [
      [0, 0.2],
      [tForty - 0.04, 0.2],
      [tForty + 0.28, 1],
    ],
    end + 1,
  );
  // low between the rails of the other track: the rails lead the eye into the portal
  const S1 = {pos: V(-1.25, 1.02, PZ + 36), target: V(0.6, 4.5, PZ - 2), mm: 24};
  {
    outside('out');
    out.setLights(0.45);
    const nose = (t: number) => PZ - 7 + RUN * warp1.warp(t);
    drive = t => out.place(nose(t));
    drive(0);
    rig.set(S1);
    k.focus(() => V(LINE.tracks[1], 2.2, Math.min(out.nose, PZ + 30)), 3);
    at(tForty - 0.04, () =>
      all(
        s40.slam(),
        (function* () {
          yield* waitFor(0.1);
          yield* rig.shake(0.035, 0.25);
        })(),
      ),
    );
    at(tForty + 0.36, () => rig.shake(0.05, 0.5));
    yield* rig.to({pos: V(-1.22, 1.08, PZ + 32.5), target: V(0.6, 4.3, PZ - 2), mm: 24}, until(c1), t => t);
  }

  // ================================================================ S2 PROMISE: a cheap router
  {
    hideUI();
    inside();
    world.mood('golden');
    cab.setLamps(0);
    cab.drive(330, RIDE, c1, -1);
    hero.root.visible = false;
    const ph = cab.phones[0];
    ph.hold = 'table';
    ph.g.position.set(0.86, CAB.table + 0.008, 0.02);
    ph.g.rotation.set(-Math.PI / 2, 0, -1.25);
    ph.g.updateMatrixWorld(true);
    ph.screen.set('nosignal', c1);
    cab.led = 0;
    k.focus(() => cab.w(V(1.12, 0.56, 0.12)), 8);
    at(B('router') - 0.03, () => {
      cab.led = 1;
      spawn(signal(V(1.12, 0.6, 0.12), 3, 0.2, 1.0));
    });
    at(W('promise', 'router') + 0.05, () => signal(V(1.12, 0.6, 0.12), 2, 0.17, 0.8));
    at(B('better') - 0.02, () => {
      ph.screen.set('chat', B('better'));
      spawn(rig.punchIn(0.06, 0.18, true));
    });
    yield* ride(V(0.4, 0.68, 0.0), V(1.12, 0.5, 0.08), V(0.48, 0.66, 0.03), V(1.12, 0.5, 0.08), 50, until(c2));
  }

  // ================================================================ S3 SETUP: London to Paris, almost three hours
  {
    hideUI();
    hero.root.visible = true;
    cab.phones[0].hold = 'hand';
    cab.led = 0;
    outside('away');
    world.mood('golden');
    const nose = (t: number) => 236 - RUN * (t - c2);
    drive = t => away.place(nose(t));
    drive(c2);
    clock().opacity(1);
    clock().set('0:00');
    k.focus(() => V(LINE.tracks[0], 2, away.nose + 40), 0);
    const steps = ['0:35', '1:10', '1:45', '2:20', '2:45', '2:56'];
    const tRun = W('setup', 'london') + 0.08;
    const each = (B('three') - tRun) / steps.length;
    steps.forEach((s, i) => at(tRun + i * each, () => clock().flipTo(s, 0.04, 0.02, 2)));
    at(B('three') + 0.02, () => rig.punchIn(0.05, 0.2, true));
    yield* shoot(until(c3), 35, (t, u) => {
      const n = nose(t);
      return {pos: V(-15 + 3 * u, 43 - 5 * u, n + 232 - 22 * u), target: V(1, 0, n - 150)};
    });
  }

  // ================================================================ S4 BUILD: a brand new high-speed line
  {
    hideUI();
    outside(null);
    for (const o of [...line.parts.sleepers, ...line.parts.rails, line.parts.catenary]) o.visible = false;
    wave.group.visible = true;
    const near = 432;
    const far = PZ + 1;
    const t0 = B('built') - 0.12;
    const dur = W('build', 'line') + 0.2 - t0;
    drive = t => wave.update(t < t0 ? near + 1 : near - (near - far) * Math.pow(Math.min(1, (t - t0) / dur), 1.65));
    drive(c3);
    cost().opacity(1);
    cost().set('£0');
    at(t0, () => countCost(0, 6e9, dur, 5));
    k.focus(() => V(1.5, 1, 330), 2);
    rig.set({pos: V(5.95, 1.0, 425), target: V(1.0, 1.45, 250), mm: 24});
    yield* rig.to({pos: V(5.8, 2.6, 419), target: V(1.0, 1.25, 250), mm: 24}, until(c4), easeInOutSine);
  }

  // ================================================================ S5 RESULT: forty minutes faster
  {
    hideUI();
    for (const o of [...line.parts.sleepers, ...line.parts.rails, line.parts.catenary]) o.visible = true;
    wave.group.visible = false;
    outside('out');
    out.setLights(0.3);
    const nose = (t: number) => 64 + RUN * (t - c4);
    drive = t => out.place(nose(t));
    drive(c4);
    clock().opacity(1);
    clock().set('2:56');
    // the camera holds 15 m ahead of the nose, then drops back on "forty": the train surges past
    const tA = B('faster') + 0.12;
    const tB = W('result', 'faster') + 0.3;
    // inside the mast line (masts at x 5.75, the body's edge at 3.75): poles pass off to the right
    const camAt = (t: number) => V(4.95, 1.7, nose(t) + 15 - 20 * smooth(t, tA, tB));
    k.focus(() => V(LINE.tracks[1], 2.3, Math.min(out.nose, camAt(tNow).z - 2)), 3);
    at(B('faster') - 0.03, () => {
      spawn(clock().flipTo('2:15', 0.07, 0.05, 6));
      spawn(rig.punchIn(0.05, 0.2));
    });
    at(tA + 0.35, () => rig.shake(0.04, 0.45));
    yield* shoot(until(c5), 35, t => {
      const p = camAt(t);
      return {pos: p, target: p.clone().add(V(-2.4, 0.45, -20))};
    });
  }

  // ================================================================ S6a INSIDE: daylight, then black tunnels
  const tBlack = B('tunnel');
  {
    hideUI();
    spawn(clock().relabel('measured', 0.1));
    inside();
    hero.root.visible = true;
    world.mood('golden');
    cab.setLamps(0);
    // the hero's window crosses the portal on "Black"
    cab.drive(PZ - 0.66, RIDE, tBlack, -1);
    cab.heroTask = 'phone';
    for (const p of cab.phones) p.hold = 'hand';
    setPhones('bars', c5);
    riders.forEach(m => m.express('neutral'));
    hero.express('happy');
    k.focus(() => hero.faceCenter(), 6);
    at(tBlack, () => {
      tunnel();
      hero.express('worried');
      return tween(0.32, v => cab.setLamps(v < 0.2 ? 0.12 : v < 0.45 ? 1 : v < 0.62 ? 0.3 : 1));
    });
    at(tBlack + 0.05, () => rig.shake(0.02, 0.25));
    yield* ride(V(1.0, 1.05, 0.72), V(1.29, 0.88, -0.62), V(1.03, 1.03, 0.58), V(1.29, 0.88, -0.62), 28, until(c5b));
  }

  // ================================================================ S6b DEAD: the phone on the table dies
  {
    tunnel();
    cab.setLamps(1);
    // S2's phone, now in the dark: lying by the router, screen up, top away from the lens
    const ph = cab.phones[0];
    ph.hold = 'table';
    ph.g.position.set(0.9, CAB.table + 0.008, 0.0);
    ph.g.rotation.set(-Math.PI / 2, 0, -1.42);
    ph.g.updateMatrixWorld(true);
    cab.heroTask = 'rest';
    hero.setPose('sit');
    k.focus(() => cab.w(V(0.9, 0.53, 0.0)), 6);
    at(B('phone') - 0.02, () => {
      setPhones('nosignal', B('phone'));
      spawn(rig.punchIn(0.06, 0.16, true));
    });
    yield* ride(V(0.52, 0.86, 0.02), V(0.92, 0.5, 0.0), V(0.58, 0.83, 0.01), V(0.92, 0.5, 0.0), 50, until(c5c));
  }

  // ================================================================ S6c STARING: from outside the window
  const stareFill = new THREE.PointLight('#A9BCFF', 0, 2.6, 1);
  stareFill.position.set(2.15, 1.2, -0.5);
  cab.group.add(stareFill);
  {
    stareFill.intensity = 0.9;
    hero.head.rotation.set(0.04, 0.9, 0.05);
    hero.express('annoyed');
    k.focus(() => hero.faceCenter(), 3);
    at(B('stare'), () => hero.headTo(1.0, 0.1, 0.12, 1.0));
    yield* ride(V(2.9, 1.04, -0.3), V(1.3, 0.94, -0.6), V(2.8, 1.02, -0.38), V(1.3, 0.94, -0.6), 35, until(c6));
  }

  // ================================================================ S7 RORY: the blind spot
  {
    stareFill.intensity = 0;
    hero.head.rotation.set(0, 0, 0);
    riders.forEach((m, i) => m.express(bored[i]));
    k.focus(() => hero.faceCenter(), 2);
    at(B('rory') - 0.05, () => card().scale(1, 0.35, easeOutBack));
    at(B('blind') - 0.05, () => {
      // ring the bored faces in the middle of the saloon
      const pts = [riders[4], hero, riders[1]].map(m => rig.project(m.faceCenter()));
      const xs = pts.map(p => p[0]);
      const ys = pts.map(p => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const ring = pencilCircle(cx, cy, Math.max(...xs) - Math.min(...xs) + 280, Math.max(...ys) - Math.min(...ys) + 230, {color: style.accent, width: 11, seed: 7});
      k.layers.ui.add(ring);
      marks.add(ring);
      return drawOn(ring, 0.5);
    });
    yield* ride(V(0.05, 1.45, 7.2), V(0.12, 0.88, -3), V(0.05, 1.42, 6.35), V(0.12, 0.88, -3), 24, until(c7));
  }

  // ================================================================ S8a MEASURE: the display
  {
    hideUI();
    clock().opacity(1);
    clock().set('0:00');
    k.focus(() => cab.w(V(0, 1.86, -7.98)), 4);
    at(B('measure') - 0.04, () => clock().flipTo('2:15', 0.06, 0.04, 6));
    yield* ride(V(0.08, 1.38, -2.3), V(0, 1.52, -7.98), V(0.08, 1.4, -2.75), V(0, 1.52, -7.98), 70, until(c7b));
  }

  // ================================================================ S8b FEEL: the hero sinks
  {
    hideUI();
    word().opacity(1);
    word().set('       ');
    hero.express('annoyed');
    k.focus(() => hero.faceCenter(), 7);
    at(B('feel') - 0.06, () => {
      spawn(word().flipTo('FOREVER', 0.06, 0.035, 6));
      hero.express('sad');
      spawn(hero.headTo(-0.08, 0.32, 0.16, 0.55));
    });
    yield* ride(V(1.2, 1.36, 1.62), V(1.29, 0.86, -0.62), V(1.2, 1.33, 1.45), V(1.29, 0.86, -0.62), 50, until(c8));
  }

  // ================================================================ S9a FIX: the router lights in the dark
  {
    hideUI();
    hero.head.rotation.set(0, 0, 0);
    hero.express('annoyed');
    cab.phones[0].hold = 'hand';
    cab.heroTask = 'phone';
    cab.led = 0;
    k.focus(() => cab.w(V(1.12, 0.6, 0.12)), 6);
    at(B('wifi') - 0.03, () => {
      cab.led = 1;
      spawn(signal(V(1.12, 0.6, 0.12), 3, 0.26, 1.1));
    });
    at(B('wifi') + 0.24, () => {
      cab.phones[0].screen.set('chat', B('wifi') + 0.24);
      hero.express('shock');
      spawn(hero.headTo(0, -0.12, 0, 0.2));
    });
    at(B('wifi') + 0.5, () => hero.express('happy'));
    yield* ride(V(0.25, 1.02, 0.8), V(1.15, 0.72, -0.28), V(0.3, 1.0, 0.66), V(1.15, 0.72, -0.28), 28, until(c8b));
  }

  // ================================================================ S9b CHEAP: phones light up; a hundredth of one percent
  {
    hideUI();
    hero.head.rotation.set(0, 0, 0);
    cost().opacity(1);
    cost().set('£6,000,000,000');
    k.focus(() => hero.faceCenter(), 2);
    const order = [4, 6, 5, 1, 2, 3, 7];
    order.forEach((r, i) =>
      at(c8b + 0.1 + i * 0.12, () => {
        const p = phoneOf(riders[r]);
        p?.screen.set(r % 2 ? 'video' : 'chat', useTime());
        riders[r].express(r % 3 === 1 ? 'smug' : 'happy');
      }),
    );
    at(B('hundredth') - 0.04, () => all(cost().flipTo('£600,000', 0.06, 0.02, 6), cost().relabel('wi-fi for all', 0.3)));
    at(W('fix', 'percent') - 0.06, () => sPct.slam());
    yield* ride(V(-0.3, 1.2, 5.5), V(0.25, 0.86, -2), V(-0.26, 1.17, 5.05), V(0.25, 0.86, -2), 35, until(c9));
  }

  // ================================================================ S10a SHORTER: same trip, same time
  {
    hideUI();
    clock().opacity(1);
    clock().set('2:15');
    k.focus(() => hero.faceCenter(), 2);
    at(B('shorter') - 0.06, () => {
      const ring = pencilCircle(0, frame.topY - 8, 610, 300, {color: CORAL, width: 12, seed: 4});
      k.layers.top.add(ring);
      marks.add(ring);
      return drawOn(ring, 0.45);
    });
    yield* ride(V(0.05, 1.45, 7.2), V(0.12, 0.88, -3), V(0.05, 1.43, 6.6), V(0.12, 0.88, -3), 24, until(c9b));
  }

  // ================================================================ S10b WASTED: the trip stops feeling wasted
  {
    hideUI();
    word().opacity(1);
    word().set('FOREVER');
    cab.laptop.visible = true;
    cab.laptopScreen.set('video', c9b - 3);
    cab.heroTask = 'laptop';
    cab.phones[0].hold = 'none';
    hero.express('happy');
    k.focus(() => hero.faceCenter(), 7);
    at(W('payoff', 'stops') - 0.05, () => word().flipTo(' USEFUL', 0.06, 0.035, 6));
    at(B('wasted') - 0.1, () => hero.laugh(1.2, 0.7));
    yield* ride(V(1.16, 1.32, 1.55), V(1.28, 0.84, -0.6), V(1.16, 1.3, 1.4), V(1.28, 0.84, -0.6), 40, until(c10));
  }

  // ================================================================ S11a TEN: out of the tunnel into dusk
  const tTen = B('ten');
  {
    hideUI();
    spawn(word().relabel('speed', 0.1));
    // turned round on the other track, heading out: the hero's window clears the portal on "ten"
    cab.drive(PZ + 0.66, RIDE, tTen, 1);
    tunnel();
    cab.setLamps(1);
    cost().opacity(1);
    cost().set('£600,000');
    k.focus(() => hero.faceCenter(), 4);
    at(tTen - 0.02, () => {
      world.mood('dusk');
      cab.setLamps(0.55);
      for (const [i, m] of riders.entries()) if (i !== 0) spawn(m.glance(0.5, 0.05, 0.25));
      spawn(all(cost().flipTo('£600,000,000', 0.06, 0.02, 6), cost().relabel('ten percent', 0.3)));
    });
    yield* ride(V(0.22, 1.16, 1.45), V(1.45, 1.0, -0.7), V(0.28, 1.12, 1.2), V(1.45, 1.0, -0.7), 35, until(c10b));
  }

  // ================================================================ S11b WINE: free vintage wine
  {
    hideUI();
    // the ten percent stays up: it is what pays for the wine
    cost().opacity(1);
    cab.laptop.visible = false;
    cab.laptopScreen.set('off');
    cab.heroTask = 'glass';
    cab.toast = 0;
    k.focus(() => hero.faceCenter(), 2);
    const tFree = W('joke', 'free');
    cab.glasses.forEach((g, i) => at(tFree + i * 0.07, () => tween(0.32, v => g.scale.setScalar(Math.max(0.0001, easeOutBack(v))))));
    at(W('joke', 'vintage'), () => tween(0.36, v => cab.bottle.scale.setScalar(Math.max(0.0001, easeOutBack(v)))));
    // (the "wine" beat sits on "vintage"; the toast goes up on the word "wine")
    const tWine = W('joke', 'wine');
    at(tWine - 0.12, () => tween(0.5, v => (cab.toast = easeInOutCubic(v))));
    at(tWine, () => {
      for (const [i, m] of riders.entries()) {
        if (i === 0) continue;
        const p = phoneOf(m);
        if (p) p.hold = 'none';
        m.express('happy');
        spawn(m.pose('cheer', 0.3, easeOutBack, {arms: true}));
      }
      hero.express('happy');
      spawn(hero.headTo(-0.12, -0.12, 0, 0.3));
    });
    at(tWine + 0.08, () => hero.laugh(0.8, 0.5));
    yield* ride(V(0.55, 1.42, 1.8), V(1.2, 0.78, -0.7), V(0.58, 1.39, 1.6), V(1.2, 0.78, -0.7), 26, until(c11));
  }

  // ================================================================ S12 SLOW: they'd ask the train to slow down
  {
    hideUI();
    outside('out');
    world.mood('dusk');
    out.setLights(1);
    word().opacity(1);
    word().set('300KM/H');
    const tSlow = B('slow');
    const warp = new TimeWarp(
      [
        [c11, 1],
        [tSlow - 0.55, 1],
        [tSlow + 0.35, 0.14],
      ],
      end + 1,
    );
    const nose = (t: number) => 360 + RUN * (warp.warp(t) - warp.warp(c11));
    drive = t => out.place(nose(t));
    drive(c11);
    const steps = ['240KM/H', '150KM/H', ' 70KM/H', ' 30KM/H'];
    steps.forEach((s, i) => at(tSlow - 0.48 + i * 0.16, () => word().flipTo(s, 0.035, 0.012, 2)));
    k.focus(() => V(LINE.tracks[1], 2, out.nose - 10), 2);
    yield* shoot(until(c12), 35, (t, u) => {
      const n = nose(t);
      return {pos: V(11.5 - u, 8.6 - 1.2 * u, n + 22 - 3 * u), target: V(1.0, 1.1, n - 36)};
    });
  }

  // ================================================================ S13 LOOP: back to the portal, the bill comes back
  {
    hideUI();
    spawn(cost().relabel('new line cost', 0.1));
    outside('out');
    world.mood('dusk');
    out.setLights(1);
    // the nose arrives where frame 0 has it, easing down to the hook's slow-motion pace
    // (speed 30 m/s far out, 12.4 m/s at the last frame)
    const nose = (t: number) => {
      const d = Math.max(0, end - t);
      return PZ - 7 - 12.4 * d - (18 * d * d) / (d + 0.9);
    };
    drive = t => out.place(nose(t));
    drive(c12);
    k.focus(() => V(LINE.tracks[1], 2.2, out.nose), 3);
    at(B('spend') - 0.06, () => {
      cost().set('              ');
      cost().opacity(1);
      return cost().flipTo('£6,000,000,000', 0.05, 0.02, 4);
    });
    rig.set({pos: V(-1.3, 0.98, PZ + 41), target: S1.target, mm: 24});
    yield* rig.to(S1, until(end), easeOutCubic);
  }
  void tick;
});
