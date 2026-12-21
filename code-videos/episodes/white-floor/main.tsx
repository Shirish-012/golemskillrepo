// Why a Losing Team Painted Their Truck Floor White (Short, 54 s). GOLDEN HOUR in cycling:
// a sunlit mobile team workshop truck, European race roads, a cobbled artisan bike shop, a 2003
// performance lab, a sunny hotel room, a tiled wash station, a 3D compounding chart plinth, a
// banked honey-pine velodrome, and the Champs-Elysees sinking from golden hour into dusk.
// Mood arc: golden (hook) -> overcast (slump & refusal) -> day (2003 & tweaks) -> golden (hotel,
// dust, 2008 velodrome) -> golden into dusk (2012 Paris finish & moral) -> golden (loop).
// Every cut, flip, meter cell, reaction mark, stamp, and mood crossfade keys to timeline.json.
//
//   S1   hook      24 mm inside the open rear of the team truck at golden hour: mechanic rolls
//                  bright white paint across the dark floor, gleaming road bike on the workstand,
//                  autumn paddock & moving support car outside; TRUCK FLOOR -> WHITE on "white"
//   S2   hook2     28 mm front 3/4 under the sunlit FINISH gantry: British cyclist sprints home
//                  with arms flung skyward, cheering fans & falling confetti
//   S3   slump     32 mm overcast high chase: rival peloton rockets ahead while lone British rider
//                  grinds far behind; BRITAIN pin + sweat drop; PRO CYCLING -> BEHIND
//   S4   refuse    26 mm overcast outside VELO ATELIER: red pro bike gleams in display window;
//                  artisan crosses arms and refuses the team rep; NO SALE stamp slams on "refused"
//   S5   coach     45 mm sunlit 2003 performance lab: Coach Dave Brailsford steps in with clipboard;
//                  NEW COACH -> 2003; idea bulb pops on "idea"
//   S6   idea      32 mm wider lab view of the MARGINAL GAINS +1% bicycle diagram wall: five LED
//                  nodes light up; board flips +1% and 6-icon GainsMeter slides in under the board
//   S7   gear      32 mm workshop stand close-up: mechanic fits lighter saddle (+1%), grabs massage
//                  gel (+1%), wipes spinning rear tire with alcohol cloth (sparkles, +1%); cells 1-3
//   S8   sleep     26 mm golden-hour hotel room: rider tests Sculta ergonomic pillow (sparkles, cell
//                  4) while teammate carries a labelled pillow out through the lit ROOM 204 hallway
//   S9   hands     26 mm tiled team wash station: surgeon teaches handwashing at double basin, soap
//                  bubbles rise & sparkles pop (cell 5); HAND HYGIENE poster visible on wall
//   S10  dust      45 mm golden macro on the gleaming pure-white truck floor beside a racked bike:
//                  cell 6 fills on "white floor"; DUST pin + pencil circle on "dust"; broom sweeps
//   S11  stack     32 mm 3/4 aerial over sculptural 3D compounding plinth (day -> golden): flat grey
//                  bars 1996-2002 rocket into a golden compounding curve on "stacked up"; all 6 pulse
//   S12  olympics  24 mm low dynamic tracking inside the sunlit 32-deg banked wooden velodrome:
//                  three British pursuit riders whip past packed stands; 2008 -> 7 OF 10 TRACK GOLDS
//   S13  tour      28 mm front lead down the Champs-Elysees (golden -> dusk): yellow-jersey winner
//                  crosses under PARIS 2012 gantry with Triumphal Arch behind & blooming streetlamps;
//                  2012 -> 1ST WIN
//   S14  moral     45 mm dusk telephoto tracking along the glowing boulevard: yellow leader coasts
//                  past fans with team support car & roof-racked bikes trailing behind
//   S15  loop      24 mm exact visual rhyme of S1 (last frame = story time -1/30 s): "Which is why..."
import {Line, Node, makeScene2D} from '@motion-canvas/2d';
import {
  ThreadGenerator,
  all,
  createRef,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  linear,
  spawn,
  tween,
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
import {Expression, Mascot} from '@kit/world/mascot';
import {
  bikeMaker,
  clipboard,
  coach,
  floorBroom,
  gait,
  gbCyclist,
  mechanic,
  paintRoller,
  riderOffBike,
  rivalCyclist,
  spectator,
  surgeon,
  yellowLeader,
} from './cast';
import {GainsMeter} from './meter';
import {hotelPillow} from './models';
import {REGIONS, RegionName, buildSets} from './sets';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ACCENT = '#FFD23F';
const GOOD = '#7CF0A6';
const CORAL = '#E84855';

/** Centre a string inside the 8-cell FlipBoard. */
const ctr = (s: string) => {
  const n = Math.max(0, 8 - s.length);
  return ' '.repeat(Math.floor(n / 2)) + s + ' '.repeat(n - Math.floor(n / 2));
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

export default makeScene2D(function* (view) {
  const style = pickStyle('white-floor', {biome: 'autumn', accent: ACCENT, sunAzim: -18});
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden', shadowSize: 48}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const L = (id: string) => tl.line(id);
  const W = (line: string, w: string) => L(line).words.find(x => x.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w))!.start;
  const until = (t: number) => Math.max(0.001, t - useTime());
  const at = (t: number, fn: () => ThreadGenerator | void) =>
    spawn(function* () {
      yield* untilTime(t);
      const r = fn();
      if (r) yield* r;
    });

  // ---------------------------------------------------------------- cut points (s)
  const c1 = L('hook2').start - 0.1;
  const c2 = L('slump').start - 0.12;
  const c3 = L('refuse').start - 0.12;
  const c4 = L('coach').start - 0.12;
  const c5 = L('idea').start - 0.12;
  const c6 = L('gear').start - 0.12;
  const c7 = L('sleep').start - 0.12;
  const c8 = L('hands').start - 0.12;
  const c9 = L('dust').start - 0.12;
  const c10 = L('stack').start - 0.12;
  const c11 = L('olympics').start - 0.12;
  const c12 = L('tour').start - 0.12;
  const c13 = L('moral').start - 0.12;
  const c14 = L('loop').start - 0.12;
  const end = tl.duration + 0.18;
  /** Last rendered frame's time: loop shot lands at story time -1/30 s here so frame 0 flows seamlessly. */
  const last = Math.floor(end * 30 - 1e-6) / 30;

  // ---------------------------------------------------------------- sets & lighting
  const sets = buildSets(world, ACCENT);
  // Warm motivated interior/dusk key fill (off by default, raised per shot in interiors/dusk)
  const fillLight = new THREE.DirectionalLight('#FFE4BE', 0);
  fillLight.position.set(2, 10, 8);
  fillLight.target.position.set(0, 1, 0);
  world.root.add(fillLight, fillLight.target);

  // ---------------------------------------------------------------- cast & hand props
  const mech = mechanic();
  const boss = coach();
  const maker = bikeMaker();
  const doc = surgeon();
  const offRiders = [riderOffBike(0), riderOffBike(1), riderOffBike(2)];
  const fans = Array.from({length: 18}, (_, i) => spectator(i));
  const mascots: Mascot[] = [mech, boss, maker, doc, ...offRiders, ...fans];
  for (const m of mascots) world.root.add(m.root);

  const gbHero = gbCyclist('07', '#F2D0B4', '#3A2620', true);
  const gb2 = gbCyclist('04', '#E9BE98', '#6B4A2C', false);
  const gb3 = gbCyclist('09', '#FCE3CF', '#221C1A', false);
  const leader = yellowLeader();
  const rivals = [0, 1, 2, 3, 4].map(i => rivalCyclist(i));
  const cyclists = [gbHero, gb2, gb3, leader, ...rivals];
  for (const c of cyclists) world.root.add(c.group);

  const roller = paintRoller();
  const broom = floorBroom();
  const boardClip = clipboard();
  const carryPillow = hotelPillow({fabric: '#FAF9F5', trim: '#1E2C4D', tag: ACCENT, line: 2.3});
  world.root.add(roller.group, broom, boardClip, carryPillow);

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
  const shadowBox = (size: number, focus: THREE.Vector3 | null) => {
    const sc = world.sun.shadow.camera;
    sc.left = sc.bottom = -size / 2;
    sc.right = sc.top = size / 2;
    sc.updateProjectionMatrix();
    world.shadowFocus = focus;
  };
  const setFill = (intensity: number, pos: THREE.Vector3, target: THREE.Vector3, color = '#FFE4BE') => {
    fillLight.intensity = intensity;
    fillLight.color.set(color);
    fillLight.position.copy(pos);
    fillLight.target.position.copy(target);
    fillLight.target.updateMatrixWorld();
  };
  const mood = (m: MoodName, az = -18) => {
    world.sunAzim = az;
    world.mood(m);
  };
  const offstage = (region: RegionName) => {
    acts.length = 0;
    sets.only(region);
    lights = 0;
    fillLight.intensity = 0;
    world.sky.drift = 0.25;
    shadowBox(48, REGIONS[region].clone());
    for (const m of mascots) {
      m.root.visible = false;
      m.root.scale.setScalar(1);
      m.setPose('rest');
      m.head.rotation.set(0, 0, 0);
      m.torso.rotation.set(0, 0, 0);
      m.body.position.set(0, 0, 0);
    }
    for (const c of cyclists) c.group.visible = false;
    roller.group.visible = false;
    broom.visible = false;
    boardClip.visible = false;
    carryPillow.visible = false;
    sets.truck.standBike.group.visible = true;
    sets.truck.standBike.group.position.set(0.68, sets.truck.floorY + 0.42, -1.15);
    if (sets.truck.standBike.saddleMesh) sets.truck.standBike.saddleMesh.visible = true;
    sets.truck.spareSaddle.visible = false;
    sets.truck.gelBottle.visible = true;
    sets.truck.gelBottle.position.set(0.92, sets.truck.floorY + 0.81, 0.22);
    sets.truck.cloth.visible = false;
    sets.truck.dust.visible = false;
    sets.truck.dustBike.group.visible = false;
    sets.road.confetti.group.visible = false;
    sets.road.supportCar.group.visible = false;
    sets.paris.confetti.group.visible = false;
    sets.paris.supportCar.group.visible = false;
    sets.paris.setDusk(0);
    sets.hotel.heroPillow.visible = true;
    sets.hotel.heroPillow.position.set(-0.78, 0.51, -2.55);
    sets.hotel.heroPillow.rotation.set(0, 0, 0);
  };

  // ---------------------------------------------------------------- 2D UI layers
  const meter = createRef<GainsMeter>();
  const meterY = frame.topY + 182;
  const meterTucked = frame.topY + 96;
  k.layers.top.add(<GainsMeter ref={meter} y={meterY} opacity={0} />);
  const meterShow = (model: (t: number) => ReturnType<typeof GainsMeter.count>, intro = false) => {
    meter().model = model;
    meter().opacity(intro ? 0 : 1);
    meter().y(intro ? meterTucked : meterY);
    if (intro) spawn(all(meter().opacity(1, 0.16), meter().y(meterY, 0.34, easeOutCubic)));
  };

  const board = createRef<FlipBoard>();
  k.layers.top.add(
    <FlipBoard
      ref={board}
      style={style}
      value={ctr('GREY')}
      cells={8}
      cellWidth={80}
      cellHeight={112}
      gap={8}
      label={'2012 tour de france'}
      labelColor={style.accent}
      y={frame.topY}
      scale={frame.boardScale}
    />,
  );
  const boardShow = (label: string, value: string) => {
    board().opacity(1);
    board().set(value);
    board().setLabel(label);
  };

  const pinGB = createRef<Pin>();
  const pinDust = createRef<Pin>();
  const pinPts = {gb: () => V(0, 0, 0), dust: () => V(0.02, sets.truck.floorY + 0.04, -0.45)};
  k.layers.ui.add(<Pin ref={pinGB} rig={rig} at={() => pinPts.gb()} label={'BRITAIN'} sub={'far behind'} tag={[-260, -290]} fontSize={74} />);
  k.layers.ui.add(<Pin ref={pinDust} rig={rig} at={() => pinPts.dust()} label={'DUST'} sub={'spot & sweep'} tag={[295, -245]} fontSize={74} />);
  const pins = [pinGB, pinDust];

  // Single rubber stamp for the whole Short (S4 refusal — sits cleanly above VELO ATELIER sign)
  const sNoSale = stamp('no sale', {style, size: 120, rotation: -7, sub: 'bike maker refused', color: CORAL});
  k.layers.ui.add(sNoSale.node);
  sNoSale.node.y(-650);
  sNoSale.node.opacity(0);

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
    sNoSale.node.opacity(0);
    ring().removeChildren();
    marks().removeChildren();
  };

  // Place cheering spectators along a line (shared by finish line, velodrome, Champs-Elysees)
  const placeCrowd = (spots: [number, number, number, number][], cheerAmp = 0.6) => {
    spots.forEach(([x, y, z, yaw], i) => {
      if (i >= fans.length) return;
      const f = fans[i];
      f.root.visible = true;
      f.at(x, z, yaw, y);
      f.express(i % 2 === 0 ? 'happy' : 'wink');
      act(s => {
        const w = Math.sin(s * 6.5 + i * 1.4);
        f.body.position.y = Math.max(0, w) * 0.06 * cheerAmp;
        f.j.shL.rotation.set(0, 0, (1.8 + 0.55 * w) * cheerAmp);
        f.j.shR.rotation.set(0, 0, -(1.8 - 0.55 * w) * cheerAmp);
      });
    });
  };

  // ================================================================ S1 HOOK (& S15 LOOP): WHITE PAINT IN TEAM TRUCK
  const cam1 = (s: number) => {
    const u = clamp01(s / Math.max(0.01, c1));
    return {pos: V(-0.46 + u * 0.08, 1.58 - u * 0.04, 2.08 - u * 0.16), target: V(0.06, 1.24, -1.25)};
  };
  const stageTruckHook = (offset: number) => {
    offstage('truck');
    off = offset;
    mood('golden', -16);
    world.sky.drift = 0; // exact loop continuity on sky clouds
    setFill(0.85, V(0.5, 2.8, 2.5), V(0, 1.1, -1.0), '#FFF0D6');
    const fy = sets.truck.floorY;
    mech.root.visible = true;
    mech.express('determined');
    roller.group.visible = true;
    act(s => {
      // Smooth paint stroke advancing from rear (-1.75) toward midground (+0.45) while mechanic
      // stays cleanly planted on the left in midground (never backing into the lens!)
      const u = clamp01((s + 0.12) / 1.95);
      const rollZ = -1.65 + u * 1.95;
      sets.truck.setPaint(rollZ + 0.15);
      const sway = Math.sin(s * 5.2) * 0.14;
      const mx = -0.36 + sway * 0.14;
      const mz = -0.62 + u * 0.32;
      mech.at(mx, mz, Math.PI * 0.92 + sway * 0.1, fy);
      mech.setPose('rest');
      mech.torso.rotation.x = 0.22;
      // roller drum rests right on the fresh white paint boundary with pole angled into both hands!
      roller.group.position.set(mx + 0.14, fy + 0.16, mz - 0.38);
      roller.group.rotation.set(-0.42, 0.12, -0.06);
      roller.drum.rotation.x = rollZ * 16;
      roller.group.updateMatrixWorld(true);
      const pR = V(0, 0.56, 0).applyMatrix4(roller.group.matrixWorld);
      const pL = V(0, 0.78, 0).applyMatrix4(roller.group.matrixWorld);
      mech.reachTo('R', pR);
      mech.reachTo('L', pL);
      sets.truck.standBike.spinRear(s * 1.4);
    });
    boardShow('truck floor', ctr('GREY'));
    k.focus(() => V(-0.1, fy + 0.85, -0.7), 3);
  };
  {
    stageTruckHook(0);
    camAt(cam1, 24);
    at(B('white') - 0.18, () => all(board().flipTo(ctr('WHITE'), 0.032, 0.01, 3), rig.punchIn(0.05, 0.22, true)));
  }
  k.start({drift: 0});
  yield* waitFor(until(c1));

  // ================================================================ S2 HOOK2: GOLDEN SPRINT FINISH
  {
    offstage('road');
    hideUI();
    off = 0;
    mood('golden', -14);
    sets.road.confetti.group.visible = true;
    const zFin = REGIONS.road.z; // -200
    // Cheering spectators lining both barriers behind the finish
    const spots: [number, number, number, number][] = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const zz = zFin - 12 + Math.floor(i / 2) * 3.4;
      spots.push([side * 5.25, 0, zz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    placeCrowd(spots, 0.85);
    gbHero.m.express('happy');
    rivals[0].m.express('determined');
    rivals[1].m.express('annoyed');
    act(s => {
      const dt = s - c1;
      // Hero sprints toward +Z under the FINISH gantry at z = -200, arms flying up on "rewrote"
      const zH = zFin - 8.5 + dt * 5.6;
      const cheer = smooth((s - (B('rewrote') - 0.15)) / 0.35);
      gbHero.ride(0.0, zH, Math.PI, dt * 5.6, {cheer});
      rivals[0].ride(-1.5, zH - 4.2, Math.PI, dt * 5.2);
      rivals[1].ride(1.6, zH - 6.8, Math.PI, dt * 5.0);
    });
    markAt(B('rewrote') + 0.05, 'spark', () => gbHero.m.headTop(), {offset: [64, -36], size: 74});
    k.focus(() => gbHero.group.position.clone().add(V(0, 1.0, 0)), 4);
    camAt(s => {
      const dt = s - c1;
      return {pos: V(-1.25, 1.55, zFin + 9.5 + dt * 1.4), target: V(0.0, 1.75, zFin - 0.5 + dt * 1.2)};
    }, 28);
    yield* waitFor(until(c2));
  }

  // ================================================================ S3 SLUMP: OVERCAST CHASE FAR BEHIND
  {
    offstage('road');
    hideUI();
    off = 0;
    mood('overcast', -18);
    const z0 = REGIONS.road.z + 64; // -136
    // Roadside cycling fans cheering behind the dry-stone wall on the slump road
    placeCrowd(
      [
        [-6.6, 0, z0 - 8, Math.PI / 2],
        [-6.6, 0, z0 - 15, Math.PI / 2],
        [6.6, 0, z0 - 12, -Math.PI / 2],
        [6.6, 0, z0 - 22, -Math.PI / 2],
      ],
      0.55,
    );
    gbHero.m.express('worried');
    sets.road.supportCar.group.visible = true;
    act(s => {
      const dt = s - c2;
      const zGB = z0 - dt * 5.2;
      gbHero.ride(0.45, zGB, 0, dt * 5.2, {pedalRate: 4.2});
      // rival peloton pulls away far ahead down -Z
      const zPel = z0 - 15.0 - dt * 7.0;
      rivals.forEach((rv, i) => {
        const ox = [-1.4, -0.35, 0.75, -0.9, 0.3][i];
        const oz = [0, -1.8, -1.2, -3.5, -4.1][i];
        rv.m.express('determined');
        rv.ride(ox, zPel + oz, 0, dt * 7.0 + i * 2);
      });
      // support car trails further back on the left lane
      sets.road.supportCar.group.position.set(-1.9, 0, zGB + 12.5);
      sets.road.supportCar.group.rotation.y = 0;
      sets.road.supportCar.roll(dt * 5.2);
    });
    pinPts.gb = () => gbHero.m.headTop();
    boardShow('pro cycling', ctr('LAGGING'));
    at(B('lagged') - 0.04, () => all(pinGB().pop(), board().flipTo(ctr('BEHIND'), 0.04, 0.012, 3)));
    markAt(B('lagged') + 0.18, 'sweat', () => gbHero.m.headTop(), {offset: [64, -18], size: 58});
    k.focus(() => gbHero.group.position.clone().add(V(0, 1.0, 0)), 4);
    camAt(s => {
      const dt = s - c2;
      const zGB = z0 - dt * 5.2;
      return {pos: V(1.65, 1.75, zGB + 5.4), target: V(-0.1, 1.05, zGB - 6.0)};
    }, 32);
    yield* waitFor(until(c3));
  }

  // ================================================================ S4 REFUSE: BIKE MAKER REFUSES OUTSIDE VELO ATELIER
  {
    offstage('shop');
    hideUI();
    off = 0;
    mood('overcast', -16);
    const sx = REGIONS.shop.x;
    setFill(0.65, V(sx - 2, 5, 4), V(sx, 1.2, -4.5), '#FFF4E6');
    maker.root.visible = true;
    maker.at(sx + 1.32, -4.15, -0.45, 0.14);
    maker.express('annoyed');
    boss.root.visible = true;
    boss.at(sx + 0.3, -2.95, 2.35, 0.14);
    boss.express('worried');
    boardClip.visible = true;
    act(s => {
      const ref = smooth((s - (B('refused') - 0.2)) / 0.35);
      // bike maker puts hands on hips and shakes head firmly NO
      maker.setPose(ref > 0.3 ? 'hips' : 'stop');
      maker.head.rotation.y = ref * Math.sin((s - B('refused')) * 11) * 0.28 * Math.exp(-Math.max(0, s - B('refused')) * 0.6);
      maker.express(ref > 0.2 ? 'angry' : 'annoyed');
      // team rep lowers his clipboard in dismay
      boss.setPose('rest');
      boss.torso.rotation.x = 0.08 + ref * 0.14;
      boss.head.rotation.x = ref * 0.22;
      boss.express(ref > 0.25 ? 'sad' : 'worried');
      const cp = V(sx + 0.56, 0.78 - ref * 0.14, -3.12);
      boardClip.position.copy(cp);
      boardClip.rotation.set(0.35 + ref * 0.4, 2.35, 0);
      boss.reachTo('R', cp);
    });
    at(B('refused') - 0.03, () => {
      sNoSale.node.opacity(1);
      return all(sNoSale.slam(), rig.shake(0.07, 0.28));
    });
    markAt(B('refused') + 0.06, 'anger', () => maker.headTop(), {offset: [52, -16], size: 58});
    markAt(B('refused') + 0.35, 'sweat', () => boss.headTop(), {offset: [-54, -10], size: 54});
    k.focus(() => V(sx + 0.8, 1.15, -3.6), 4);
    rig.set({pos: V(sx - 0.35, 1.42, 3.15), target: V(sx - 0.05, 1.32, -4.4), mm: 24, roll: 0});
    yield* rig.to({pos: V(sx - 0.28, 1.4, 2.65), target: V(sx - 0.05, 1.3, -4.4)}, until(c4), linear);
  }

  // ================================================================ S5 COACH: 2003 DAVE BRAILSFORD ARRIVES
  {
    offstage('lab');
    hideUI();
    off = 0;
    mood('day', -22);
    const lx = REGIONS.lab.x;
    setFill(1.0, V(lx - 3, 4.5, 4), V(lx, 1.2, -3.0), '#FFF6E8');
    sets.lab.setNodes(0, 0);
    boss.root.visible = true;
    boss.express('determined');
    boardClip.visible = true;
    act(s => {
      const dt = s - c4;
      const walk = smooth(dt / 1.1);
      const zB = -1.6 - walk * 0.95;
      boss.at(lx - 0.55, zB, 0.25 - walk * 0.1, 0.02);
      gait(boss, dt * 1.1 * (1 - walk), 1 - walk, {armR: false});
      if (walk > 0.85) {
        const idx = smooth((s - (B('oneidea') - 0.2)) / 0.3);
        boss.setPose(idx > 0.2 ? 'present' : 'rest');
        boss.express(idx > 0.2 ? 'smug' : 'determined');
      }
      const cp = V(lx - 0.84, 0.72, zB + 0.26);
      boardClip.position.copy(cp);
      boardClip.rotation.set(-0.2, 0.35, 0.15);
      boss.reachTo('L', cp);
    });
    boardShow('new coach', ctr(''));
    at(B('y2003') - 0.04, () => board().flipTo(ctr('2003'), 0.045, 0.012, 3));
    markAt(B('oneidea') - 0.05, 'bulb', () => boss.headTop(), {offset: [18, -76], size: 84});
    k.focus(() => boss.faceCenter(), 5);
    rig.set({pos: V(lx + 0.35, 1.22, 1.75), target: V(lx - 0.45, 1.28, -2.85), mm: 45, roll: 0});
    yield* rig.to({pos: V(lx + 0.25, 1.2, 1.15), target: V(lx - 0.45, 1.26, -2.85)}, until(c5), linear);
  }

  // ================================================================ S6 IDEA: MARGINAL GAINS +1% WALL & METER INTRO
  {
    offstage('lab');
    hideUI();
    off = 0;
    mood('day', -22);
    const lx = REGIONS.lab.x;
    setFill(1.05, V(lx - 2, 4.5, 4.5), V(lx, 1.4, -4.0), '#FFF7EA');
    boss.root.visible = true;
    boss.at(lx - 1.45, -2.85, 0.78, 0.02);
    boss.express('happy');
    act(s => {
      const lit = Math.min(5, Math.max(0, Math.floor((s - (B('onepct') - 0.1)) * 3.8) + 1));
      sets.lab.setNodes(s < B('onepct') - 0.1 ? 0 : lit, s);
      boss.setPose('present');
      boss.head.rotation.y = -0.25 + 0.12 * Math.sin(s * 2.2);
    });
    boardShow('marginal gains', ctr('2003'));
    at(B('onepct') - 0.04, () => all(board().flipTo(ctr('+1%'), 0.04, 0.012, 3), rig.punchIn(0.05, 0.22)));
    at(B('marginal') - 0.04, () => meterShow(() => GainsMeter.count(0), true));
    k.focus(() => V(lx, 1.55, -4.15), 2);
    rig.set({pos: V(lx - 0.4, 1.52, 3.55), target: V(lx - 0.45, 1.65, -4.15), mm: 32, roll: 0});
    yield* rig.to({pos: V(lx - 0.35, 1.5, 3.0), target: V(lx - 0.38, 1.62, -4.15)}, until(c6), linear);
  }

  // ================================================================ S7 GEAR: LIGHTER SEATS, MASSAGE GEL, ALCOHOL ON TIRES
  {
    offstage('truck');
    hideUI();
    off = 0;
    mood('day', -16);
    const fy = sets.truck.floorY;
    sets.truck.setPaint(2.38); // crisp white workshop floor!
    setFill(1.0, V(-1.2, 2.8, 2.2), V(0.4, 1.4, -1.1), '#FFF8EC');
    mech.root.visible = true;
    mech.at(0.24, -0.82, 1.35, fy);
    mech.express('determined');
    if (sets.truck.standBike.saddleMesh) sets.truck.standBike.saddleMesh.visible = false;
    sets.truck.spareSaddle.visible = true;
    sets.truck.cloth.visible = true;

    const tSeat = B('seats');
    const tGel = B('gel');
    const tTire = B('tires');
    act(s => {
      mech.setPose('rest');
      // 1) Lighter saddle drops squarely onto the bare seatpost on "seats"
      const uSeat = smooth((s - (tSeat - 0.25)) / 0.42);
      sets.truck.spareSaddle.position.set(0.74, fy + 1.54 - uSeat * 0.30, -0.88);
      sets.truck.spareSaddle.rotation.y = 0.22;
      // 2) Massage gel bottle rises slightly in focus on "gel"
      const uGel = smooth((s - (tGel - 0.2)) / 0.35) * (1 - smooth((s - (tTire - 0.25)) / 0.25));
      sets.truck.gelBottle.position.set(0.92 - uGel * 0.34, fy + 0.81 + uGel * 0.38, 0.22 - uGel * 0.82);
      // 3) Cloth held directly in mechanic's gloved hand wiping the spinning rear tyre on "tires"
      const uTire = smooth((s - (tTire - 0.2)) / 0.32);
      const wipe = Math.sin((s - tTire) * 14) * 0.045 * uTire;
      sets.truck.cloth.visible = uTire > 0.05;
      sets.truck.cloth.position.set(0.54, fy + 1.02 + wipe, -0.66);
      sets.truck.standBike.spinRear(s * (uTire > 0.1 ? 8.5 : 1.5));
      // Mechanic's right hand tracks whichever tweak is active!
      const target =
        s < tGel - 0.2
          ? sets.truck.spareSaddle.position.clone()
          : s < tTire - 0.2
            ? sets.truck.gelBottle.position.clone().add(V(0, 0.12, 0))
            : sets.truck.cloth.position.clone();
      mech.reachTo('R', target);
      mech.express(uTire > 0.2 ? 'happy' : 'determined');
    });

    boardShow('marginal gains', ctr('+1%'));
    meterShow(s => {
      const f1 = smooth((s - (tSeat - 0.05)) / 0.28);
      const f2 = smooth((s - (tGel - 0.05)) / 0.28);
      const f3 = smooth((s - (tTire - 0.05)) / 0.28);
      const pulseAt = (t0: number) => (s < t0 ? 0 : Math.exp(-(s - t0) * 4.5));
      const hit = s >= tTire - 0.05 ? 2 : s >= tGel - 0.05 ? 1 : 0;
      const p = Math.max(pulseAt(tSeat - 0.05), pulseAt(tGel - 0.05), pulseAt(tTire - 0.05));
      return GainsMeter.count(f1 + f2 + f3, {hit, pulse: p});
    });
    markAt(tSeat - 0.02, 'plus', () => V(0.62, fy + 1.38, -0.89), {text: '+1%', offset: [0, -34], size: 68, color: ACCENT});
    markAt(tGel - 0.02, 'plus', () => V(0.47, fy + 1.32, -0.73), {text: '+1%', offset: [0, -34], size: 68, color: ACCENT});
    markAt(tTire - 0.02, 'spark', () => V(0.62, fy + 1.08, -0.58), {offset: [18, -28], size: 72});
    k.focus(() => V(0.45, fy + 0.95, -0.95), 4);
    rig.set({pos: V(-0.62, 1.88, 1.85), target: V(0.32, 1.62, -1.1), mm: 32, roll: 0});
    yield* rig.to({pos: V(-0.48, 1.82, 1.48), target: V(0.38, 1.56, -1.05)}, until(c7), linear);
  }

  // ================================================================ S8 SLEEP: BEST PILLOW CARRIED TO EVERY HOTEL
  {
    offstage('hotel');
    hideUI();
    off = 0;
    mood('golden', -24);
    const hx = REGIONS.hotel.x;
    setFill(0.95, V(hx - 2.8, 2.8, 2.2), V(hx - 0.4, 1.0, -2.1), '#FFEAD0');
    const rTester = offRiders[0];
    const rCarrier = offRiders[1];
    rTester.root.visible = true;
    rTester.at(hx - 1.05, -1.95, 0.35, 0.25); // seated happily on edge of hotel bed!
    rTester.setPose('sit');
    rCarrier.root.visible = true;
    carryPillow.visible = true;
    const tPil = B('pillow');
    act(s => {
      const dt = s - c7;
      // Tester hugs / fluffs the hero ergonomic pillow and smiles
      const u = smooth((s - (tPil - 0.2)) / 0.35);
      sets.hotel.heroPillow.position.set(-0.85 - u * 0.14, 0.56 + u * 0.14, -2.3 + u * 0.32);
      sets.hotel.heroPillow.rotation.set(0.2 * u, 0.35, 0);
      rTester.express(u > 0.3 ? 'happy' : 'neutral');
      rTester.head.rotation.z = 0.14 * Math.sin(s * 2.2) * u;
      rTester.reachTo('L', V(hx - 0.85 - u * 0.14, 0.64 + u * 0.14, -2.25 + u * 0.32));
      rTester.reachTo('R', V(hx - 1.05, 0.64 + u * 0.14, -2.25 + u * 0.32));
      // Teammate walks briskly from beside luggage out through the lit ROOM 204 doorway carrying his own pillow!
      const wz = -1.65 - dt * 0.72;
      rCarrier.at(hx + 1.45, wz, Math.PI - 0.15, 0.02);
      gait(rCarrier, dt * 0.72, 1, {armL: false, armR: false});
      rCarrier.setPose('hold');
      rCarrier.express('determined');
      carryPillow.position.set(hx + 1.4, 0.74 + Math.abs(Math.sin(dt * 4)) * 0.03, wz - 0.28);
      carryPillow.rotation.set(0.35, Math.PI - 0.15, 0);
    });
    boardShow('marginal gains', ctr('+1%'));
    meterShow(s => {
      const f4 = smooth((s - (tPil - 0.05)) / 0.3);
      const p = s < tPil - 0.05 ? 0 : Math.exp(-(s - (tPil - 0.05)) * 4.2);
      return GainsMeter.count(3 + f4, {hit: 3, pulse: p});
    });
    markAt(tPil - 0.02, 'spark', () => rTester.headTop(), {offset: [78, -22], size: 68});
    markAt(tPil + 0.35, 'zzz', () => rTester.headTop(), {offset: [-52, -26], size: 52});
    k.focus(() => V(hx - 0.8, 1.05, -2.1), 4);
    rig.set({pos: V(hx + 0.55, 1.52, 2.95), target: V(hx - 0.05, 1.38, -2.35), mm: 26, roll: 0});
    yield* rig.to({pos: V(hx + 0.25, 1.48, 2.5), target: V(hx - 0.05, 1.34, -2.35)}, until(c8), linear);
  }

  // ================================================================ S9 HANDS: SURGEON TEACHES HANDWASHING
  {
    offstage('wash');
    hideUI();
    off = 0;
    mood('day', -16);
    const wx = REGIONS.wash.x;
    setFill(1.1, V(wx + 0.5, 3.2, 2.8), V(wx, 1.0, -2.4), '#F7FBFF');
    doc.root.visible = true;
    doc.at(wx - 0.92, -1.96, 0.68, 0.02);
    doc.express('happy');
    const rA = offRiders[0];
    const rB = offRiders[1];
    rA.root.visible = true;
    rA.at(wx + 0.56, -1.96, -0.68, 0.02);
    rA.express('determined');
    rB.root.visible = true;
    rB.at(wx + 1.24, -1.72, -0.78, 0.02);
    rB.express('happy');
    const tSurg = B('surgeon');
    act(s => {
      sets.wash.setBubbles(tSurg - 0.15, s);
      // Surgeon rubs both hands briskly over the left basin; rider mirrors beside right basin
      const rub = Math.sin(s * 12) * 0.04;
      doc.setPose('rest');
      doc.head.rotation.y = 0.12 + Math.sin(s * 2.4) * 0.1;
      doc.reachTo('L', V(wx - 0.72 + rub, 0.82, -2.25));
      doc.reachTo('R', V(wx - 0.64 - rub, 0.82, -2.25));
      rA.setPose('rest');
      rA.head.rotation.y = -0.15;
      rA.reachTo('L', V(wx + 0.38 + rub, 0.82, -2.25));
      rA.reachTo('R', V(wx + 0.46 - rub, 0.82, -2.25));
      rB.setPose('think');
      rB.head.rotation.y = -0.25;
    });
    boardShow('marginal gains', ctr('+1%'));
    meterShow(s => {
      const f5 = smooth((s - (tSurg - 0.05)) / 0.3);
      const p = s < tSurg - 0.05 ? 0 : Math.exp(-(s - (tSurg - 0.05)) * 4.2);
      return GainsMeter.count(4 + f5, {hit: 4, pulse: p});
    });
    markAt(tSurg + 0.08, 'spark', () => V(wx - 0.25, 1.42, -2.35), {offset: [0, -18], size: 68});
    markAt(tSurg + 0.45, 'plus', () => rA.headTop(), {text: '+1%', offset: [32, -26], size: 64, color: GOOD});
    k.focus(() => V(wx, 1.1, -2.1), 4);
    rig.set({pos: V(wx + 0.25, 1.52, 3.1), target: V(wx + 0.18, 1.4, -2.55), mm: 26, roll: 0});
    yield* rig.to({pos: V(wx + 0.18, 1.48, 2.6), target: V(wx + 0.18, 1.36, -2.55)}, until(c9), linear);
  }

  // ================================================================ S10 DUST: MACRO WHITE TRUCK FLOOR & BROOM SWEEP
  {
    offstage('truck');
    hideUI();
    off = 0;
    mood('golden', -16);
    const fy = sets.truck.floorY;
    sets.truck.setPaint(2.38); // pure gleaming white floor
    setFill(0.95, V(0.6, 2.8, 2.2), V(0, 0.8, -0.5), '#FFF4DE');
    sets.truck.standBike.group.visible = false;
    sets.truck.dust.visible = true;
    sets.truck.dustBike.group.visible = true;
    broom.visible = true;

    const tFloor = B('floor');
    const tDust = B('dust');
    const tSweep = tDust + 0.65;
    act(s => {
      const sw = smooth((s - tSweep) / 0.55);
      // Broom sweeps from right (+0.95) across the dust speck at x = 0.02 off left (-0.95)
      const bx = 0.95 - sw * 1.9;
      broom.position.set(bx, fy + 0.02, -0.45);
      broom.rotation.set(0.28, 0.15, -0.35);
      // Dust specks whisk away cleanly once broom reaches x = 0.08!
      const swept = smooth((s - (tSweep + 0.22)) / 0.28);
      sets.truck.dust.position.set(0.02 - swept * 1.1, fy + 0.014, -0.45);
      sets.truck.dust.scale.setScalar(Math.max(0.001, 1 - swept));
    });
    boardShow('truck floor', ctr('WHITE'));
    meterShow(s => {
      const f6 = smooth((s - (tFloor - 0.05)) / 0.3);
      const p = s < tFloor - 0.05 ? 0 : Math.exp(-(s - (tFloor - 0.05)) * 4.2);
      return GainsMeter.count(5 + f6, {hit: 5, pulse: p});
    });
    at(tDust - 0.03, () => {
      const [px, py] = rig.project(pinPts.dust());
      const circ = pencilCircle(px, py, 210, 140, {color: ACCENT, width: 10, seed: 19});
      ring().add(circ);
      return all(pinDust().pop(), circ.end(1, 0.4, easeInOutCubic));
    });
    at(tSweep + 0.18, () => pinDust().hide(0.2));
    markAt(tSweep + 0.34, 'spark', () => V(0.02, fy + 0.08, -0.45), {offset: [0, -24], size: 78});
    k.focus(() => V(0.02, fy + 0.04, -0.45), 6);
    rig.set({pos: V(0.38, 1.42, 1.38), target: V(-0.08, 0.62, -0.55), mm: 45, roll: 0});
    yield* rig.to({pos: V(0.3, 1.34, 1.14), target: V(-0.08, 0.62, -0.55)}, until(c10), linear);
  }

  // ================================================================ S11 STACK: 3D COMPOUNDING CURVE PLINTH (DAY -> GOLDEN)
  {
    offstage('chart');
    hideUI();
    off = 0;
    mood('day', -20);
    const cx = REGIONS.chart.x;
    const tTog = W('stack', 'together');
    const tStk = B('stacked');
    spawn(function* () {
      yield* untilTime(tTog - 0.1);
      yield* world.toMood('golden', Math.max(0.6, c11 - tTog));
    });
    act(s => {
      const u = easeOutCubic(clamp01((s - (tTog - 0.08)) / Math.max(0.5, tStk - tTog + 0.25)));
      sets.chart.setCurve(u, s);
    });
    boardShow('compound effect', ctr('+1%'));
    // Start flip on "Together" so STACKED locks cleanly before the end of the shot!
    at(tTog - 0.04, () => all(board().flipTo(ctr('STACKED'), 0.032, 0.01, 3), rig.punchIn(0.05, 0.24)));
    meterShow(s => {
      const p = s < tTog ? 0 : Math.exp(-(s - tTog) * 1.8) * (0.65 + 0.35 * Math.sin((s - tTog) * 10));
      return GainsMeter.count(6, {hit: -1, pulse: p, color: s >= tTog ? GOOD : ACCENT});
    });
    markAt(tStk - 0.12, 'spark', () => sets.chart.barsTop(), {offset: [-12, -32], size: 84});
    k.focus(() => V(cx, 1.8, 0), 2);
    // Aim lower (target.y 1.05 -> 1.15) so the entire year bar sits cleanly above the 65% caption band!
    rig.set({pos: V(cx + 2.4, 3.6, 12.6), target: V(cx, 1.05, 0.0), mm: 32, roll: 0});
    yield* rig.to({pos: V(cx + 1.4, 3.9, 11.5), target: V(cx + 0.15, 1.15, 0.0)}, until(c11), easeInOutCubic);
  }

  // ================================================================ S12 OLYMPICS: 2008 BANKED WOODEN VELODROME (7 OF 10)
  {
    offstage('velo');
    hideUI();
    off = 0;
    mood('golden', -28);
    const vx = REGIONS.velo.x;
    setFill(0.85, V(vx + 8, 14, 4), V(vx + 17, 2.0, -8), '#FFE5B8');
    // Cheering spectators packed tightly across all visible tiers of the wooden velodrome stands
    const vSpots: [number, number, number, number][] = [];
    const rStand = 15.5 + 6.2 * Math.cos((32 * Math.PI) / 180) + 1.75;
    const yStand = 6.2 * Math.sin((32 * Math.PI) / 180) + 1.42;
    for (let i = 0; i < 18; i++) {
      const th = -1.02 + i * 0.072;
      const tier = i % 3;
      const rr = rStand + tier * 1.42;
      const yy = yStand + tier * 0.92;
      vSpots.push([vx + Math.cos(th) * rr, yy, Math.sin(th) * rr, -th - Math.PI / 2]);
    }
    placeCrowd(vSpots, 0.78);

    const train = [gbHero, gb2, gb3];
    train.forEach(r => r.m.express('determined'));
    const leadPos = (s: number) => {
      const dt = s - c11;
      const th = 0.02 - dt * 0.25;
      return sets.velo.trackPoint(th, 0.36);
    };
    act(s => {
      const dt = s - c11;
      const th0 = 0.02 - dt * 0.25;
      train.forEach((r, i) => {
        const q = sets.velo.trackPoint(th0 + i * 0.115, 0.36 + (i === 2 ? 0.03 : 0));
        r.ride(q.pos.x, q.pos.z, q.yaw, dt * 8.5 + i * 2, {y: q.pos.y, bank: q.bank, pedalRate: 4.5});
      });
    });
    boardShow('2008 olympics', ctr(''));
    at(B('y2008') - 0.04, () => board().flipTo(ctr('2008'), 0.04, 0.012, 3));
    at(B('seven') - 0.04, () => {
      board().setLabel('track golds');
      return all(board().flipTo(ctr('7 OF 10'), 0.042, 0.012, 4), rig.punchIn(0.06, 0.24, true));
    });
    markAt(B('seven') + 0.04, 'spark', () => gbHero.m.headTop(), {offset: [56, -34], size: 80});
    k.focus(() => gbHero.group.position.clone().add(V(0, 1.0, 0)), 3);
    camAt(s => {
      const q = leadPos(s);
      // Pull slightly back & left so all 3 British pursuit riders fly cleanly together in frame!
      const camPos = q.pos.clone().add(V(-6.8, 1.35, 6.2));
      const look = q.pos.clone().add(V(0.2, 1.0, -0.6));
      return {pos: camPos, target: look};
    }, 24);
    yield* waitFor(until(c12));
  }

  // ================================================================ S13 TOUR: 2012 CHAMPS-ELYSEES (GOLDEN -> DUSK)
  {
    offstage('paris');
    hideUI();
    off = 0;
    mood('golden', -14);
    const px = REGIONS.paris.x;
    sets.paris.confetti.group.visible = true;
    sets.paris.supportCar.group.visible = true;
    // Smooth golden -> dusk colour script + Parisian streetlamps warming + warm front fill on winner!
    setFill(0.25, V(px - 2, 5.5, -8), V(px, 1.2, -20), '#FFD9A8');
    const fadeDur = Math.max(1.2, c13 - c12 - 0.25);
    spawn(all(world.toMood('dusk', fadeDur), tween(fadeDur, u => {
      const kDusk = easeInOutCubic(u);
      lights = kDusk;
      sets.paris.setDusk(kDusk);
      fillLight.intensity = 0.25 + kDusk * 1.15;
    })));
    // Cheering Parisian spectators behind both barriers
    const pSpots: [number, number, number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const zz = -38 + Math.floor(i / 2) * 4.4;
      pSpots.push([px + side * 8.6, 0.16, zz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    placeCrowd(pSpots, 0.9);
    leader.m.express('happy');
    act(s => {
      const dt = s - c12;
      // Yellow-jersey winner rolls triumphantly under the PARIS 2012 gantry toward +Z!
      const zL = -26.5 + dt * 3.8;
      const cheer = smooth((s - (B('tour') - 0.35)) / 0.4);
      leader.ride(px, zL, Math.PI, dt * 3.8, {cheer});
      // Trailing rivals + team support car with spare bikes behind
      rivals[0].ride(px - 2.3, zL - 6.5, Math.PI, dt * 3.5);
      rivals[1].ride(px + 2.4, zL - 8.2, Math.PI, dt * 3.4);
      sets.paris.supportCar.group.position.set(px - 2.8, 0, zL - 14.5);
      sets.paris.supportCar.group.rotation.y = Math.PI;
      sets.paris.supportCar.roll(dt * 3.6);
    });
    boardShow('tour de france', ctr(''));
    at(B('y2012') - 0.04, () => board().flipTo(ctr('2012'), 0.04, 0.012, 3));
    at(B('tour') - 0.04, () => all(board().flipTo(ctr('1ST WIN'), 0.042, 0.012, 4), rig.punchIn(0.06, 0.22)));
    markAt(B('tour') + 0.05, 'spark', () => leader.m.headTop(), {offset: [64, -40], size: 82});
    k.focus(() => leader.group.position.clone().add(V(0, 1.0, 0)), 4);
    camAt(s => {
      const dt = s - c12;
      const zL = -26.5 + dt * 3.8;
      return {pos: V(px - 1.25, 1.75, zL + 9.4), target: V(px, 2.15, zL - 6.8)};
    }, 28);
    yield* waitFor(until(c13));
  }

  // ================================================================ S14 MORAL: DUSK ALONG GLOWING CHAMPS-ELYSEES
  {
    offstage('paris');
    hideUI();
    off = 0;
    mood('dusk', -14);
    lights = 1;
    sets.paris.setDusk(1);
    const px = REGIONS.paris.x;
    setFill(0.95, V(px + 3, 5, 4), V(px, 1.0, -8), '#FFD8A8');
    sets.paris.supportCar.group.visible = true;
    const pSpots: [number, number, number, number][] = [];
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const zz = -28 + Math.floor(i / 2) * 5.2;
      pSpots.push([px + side * 8.6, 0.16, zz, side < 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    placeCrowd(pSpots, 0.45);
    leader.m.express('happy');
    act(s => {
      const dt = s - c13;
      const zL = -16.0 + dt * 2.6;
      leader.ride(px, zL, Math.PI, dt * 2.6, {cheer: 0, pedalRate: 2.6});
      leader.m.head.rotation.y = Math.sin(dt * 1.4) * 0.16;
      sets.paris.supportCar.group.position.set(px - 2.3, 0, zL - 8.2);
      sets.paris.supportCar.group.rotation.y = Math.PI;
      sets.paris.supportCar.roll(dt * 2.6);
    });
    markAt(B('hundred') - 0.02, 'spark', () => leader.m.headTop(), {offset: [56, -26], size: 74});
    k.focus(() => leader.group.position.clone().add(V(0, 1.0, 0)), 7);
    camAt(s => {
      const dt = s - c13;
      const zL = -16.0 + dt * 2.6;
      return {pos: V(px + 2.4, 1.38, zL + 7.2), target: V(px - 0.15, 1.08, zL - 1.3)};
    }, 45);
    yield* waitFor(until(c14));
  }

  // ================================================================ S15 LOOP: BACK TO S1 TRUCK BAY (SEAMLESS LOOP)
  {
    hideUI();
    // Final frame lands at story time -1/30 s so looping straight into frame 0 has zero hitch!
    stageTruckHook(-last - 1 / 30);
    camAt(cam1, 24);
    yield* waitFor(until(end));
  }
});
