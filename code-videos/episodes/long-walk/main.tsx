// The Airport That Made You Walk 6x Farther (On Purpose) (Short, 43 s). GOLDEN HOUR in an
// airport: a glass pier full of low sun, a baggage hall with four carousels, the duty manager's
// office up on the mezzanine. Passengers complained about waiting for bags; more handlers cut the
// wait to eight minutes and the complaints kept coming; timing the trip showed 88% of it was
// standing still; so arrivals were parked at far gates and bags sent to the farthest carousel.
// Mood arc: golden through the problem -> dusk once the fix is in -> golden again at the loop.
// Every cut, flip, pop and mood change is keyed to narration beats in timeline.json.
// Set dressing (shops, posters, office props, apron kit, landside) is in dressing.ts. Under the
// board, a trip meter (meter.tsx) counts the eight minutes as walking (green) or standing
// (orange) in S8-S10, S13 and S14a. Reaction marks (ui/marks.tsx) pop on beats over faces.
//
//   S1   hook       24 mm low in the pier, backing away from the hero as she walks east through
//                   bars of sun, past cafe sitters; WALK TO YOUR BAGS 1 MIN -> 6 MIN on "six"
//   S2   vanish     50 mm on the manager's in-tray: the pile of complaint forms whooshes away on
//                   "vanished" (two sheets stay), the manager blurred behind (desk lamp cheated out)
//   S3a  houston    24 mm at the pier glass, head-on: an airliner rolls up to gate 1, a marshaller
//                   waves it in with lit wands; ARRIVALS HOUSTON
//   S3b  complain   35 mm from carousel 1's island, tracking past cross faces across the empty
//                   belt, anger marks on "complaining"; complaint forms flutter up out of frame
//   S4   hire       24 mm under the make-up canopy: bags ride the feed belt, more handlers pop in
//                   on "hired" / "handlers", each with a +1
//   S5   eight      35 mm at carousel 1's chute: bags slide down; AVERAGE WAIT 8 MIN, a tick on
//                   "target"
//   S6   kept       35 mm across the desk: forms keep landing in the tray; facepalm and a sweat
//                   drop on "kept"
//   S7a  timed      70 mm: the stopwatch in the manager's hands clicks on "timed"
//   S7b  trip       35 mm in the pier: the hero steps out of gate 1's lit jet-bridge link;
//                   WALKING 0:00
//   S8   walk1      top-down map (roofs off): the route gate 1 -> carousel 1 draws; 1:00 on "one";
//                   the meter slides out and its first cell fills green
//   S9   stand7     40 mm from the island: bored faces over the empty belt, the hall clock above
//                   them sweeps 7 minutes; STANDING 0:00 -> 7:00 on "seven", seven orange cells;
//                   a car passes behind the crowd
//   S10  pct        high angle on the crowd: 88% SPENT STANDING STILL; a pencil ring and the
//                   orange cells pulse on "still"
//   S11  strange    35 mm at the office wall map: the manager's pointer drags the marker from
//                   gate 1 to gate 8; an idea bulb on "strange"
//   S12a far        aerial over the far end at sunset: an airliner rolls into gate 8;
//                   ARRIVALS GATE 1 -> GATE 8 on "far"
//   S12b farthest   the overhead map (roofs off), turned round so the hall is on top: pan up the
//                   row of carousels to carousel 4, an amber ring and a pin pop on "farthest"
//   S13  six        no visible cut: the map pulls up to the whole airport (hall under the board,
//                   the pier running down to gate 8, all above the bottom safe line) as the long
//                   route draws from gate 8 (fog pushed out at 400 m); WALKING 1:00 -> 6:00, the
//                   meter turns six cells green
//   S14a no         35 mm at carousel 4: the hero walks up just as her yellow case comes round
//                   and takes it without stopping (a sparkle); the board: still 8 MIN, meter 6 + 2
//   S14b zero       the office at dusk: coffee steam, the last forms float off; NEAR ZERO stamp
//                   on "zero"
//   S15  moral      35 mm tracking, three-quarter front, along the glass: the hero rolls her
//                   case out under a pink sky, taxis and a passing car outside
//   S16  loop       back to S1 (last frame = first frame): "Which is why..."
import {Line, Node, makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, createRef, easeInOutCubic, easeInOutSine, easeOutBack, easeOutCubic, linear, spawn, tween, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {pickStyle} from '@kit/theme';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin, pencilCircle, stamp} from '@kit/ui/ink';
import {Mark, MarkKind} from '@kit/ui/marks';
import {Expression, Mascot} from '@kit/world/mascot';
import {model} from '@kit/world/models';
import {glow, toon} from '@kit/world/toon';
import {AIR, AIRFIELD, buildAirport, carSouth, route} from './airport';
import {runFrom} from './carousel';
import {Fidget, TRAVELLER_COUNT, along, bag, fidget, gait, handler, hero, manager, pullRoller, stopwatch, traveller} from './cast';
import {RouteLine} from './diagram';
import {dressAirport} from './dressing';
import {Cell, TripMeter} from './meter';
import {Forms, Pose} from './papers';
import timeline from './timeline.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ACCENT = '#FFD23F';
const GOOD = '#7CF0A6';
/** Centre a word on the 8-cell board. */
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
  const style = {...pickStyle('long-walk', {accent: ACCENT, sunAzim: AIR.sunAzim}), biome: AIRFIELD};
  const k = setupShort(view, {style, timeline: timeline as TimelineData, world: {mood: 'golden', shadowSize: 60}});
  const {world, rig, frame} = k;
  const tl = k.tl!;
  const B = (beat: string) => tl.t(beat);
  const L = (id: string) => tl.line(id);
  const W = (line: string, w: string) => L(line).words.find(x => x.w.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(w))!.start;
  const until = (t: number) => t - useTime();
  const at = (t: number, fn: () => ThreadGenerator | void) =>
    spawn(function* () {
      yield* untilTime(t);
      const r = fn();
      if (r) yield* r;
    });

  // ---------------------------------------------------------------- cut points (s)
  const c1 = L('vanish').start - 0.12;
  const c2 = L('houston').start - 0.12;
  const c2b = B('complaining') - 0.12;
  const c3 = L('hire').start - 0.12;
  const c4 = L('eight').start - 0.12;
  const c5 = L('kept').start - 0.12;
  const c6 = L('timed').start - 0.12;
  const c6b = B('trip') - 0.12;
  const c7 = L('walk1').start - 0.12;
  const c8 = L('stand7').start - 0.12;
  const c9 = L('pct').start - 0.12;
  const c10 = L('strange').start - 0.12;
  const c11 = L('far').start - 0.12;
  const c11b = W('far', 'and') - 0.12;
  const c12 = L('six').start - 0.12;
  const c13 = L('zero').start - 0.12;
  const c13b = W('zero', 'but') - 0.12;
  const c14 = L('moral').start - 0.12;
  const c15 = L('loop').start - 0.12;
  const end = tl.duration + 0.12;
  /** The last rendered frame's time: the loop shot lands on S1's first frame here. */
  const last = Math.floor(end * 30 - 1e-6) / 30;

  // ---------------------------------------------------------------- the set
  const ap = buildAirport(world, ACCENT);
  const dr = dressAirport(world, ap, ACCENT);
  const O = ap.office;
  const OF = AIR.office.floor;
  const [car1, , , car4] = ap.carousels;
  const forms = new Forms(48);
  world.root.add(forms.group);
  const sw = stopwatch(ACCENT);
  world.root.add(sw.group);
  const nearRoute = route(1, 0);
  const farRoute = route(8, 3);
  const nearLine = new RouteLine(nearRoute, {width: 2.0, color: GOOD});
  const farLine = new RouteLine(farRoute, {width: 2.4, color: ACCENT});
  world.root.add(nearLine.group, farLine.group);
  const tug = model('veh-tug', {
    paint: toon('#F2C230', {shade: 'crisp', rim: 0.8}), seat: toon('#2C3040', {shade: 'crisp'}), trim: toon('#3D4252', {shade: 'crisp'}),
    lamp: toon('#FFF4D6', {shade: 'crisp', emissive: '#FFE7B0', emissiveIntensity: 0.6}), tyre: toon('#22232A', {shade: 'soft'}), rim: toon('#B9C0CC', {shade: 'crisp'}),
  }, {line: 2.2});
  const cartSkin = {bed: toon('#5B6577', {shade: 'crisp', rim: 0.6}), frame: toon('#3D4252', {shade: 'crisp'}), canopy: toon('#2E6FA8', {shade: 'crisp', rim: 0.7}), tyre: toon('#22232A', {shade: 'soft'})};
  const carts = [model('veh-cart', cartSkin, {line: 2.2}), model('veh-cart', cartSkin, {line: 2.2})];
  world.root.add(tug, ...carts);
  /** The hall's overhead lights (dusk shots in the hall): warm light from above, no shadows. */
  const hallFill = new THREE.DirectionalLight('#FFD9AE', 0);
  hallFill.position.set(36, 30, 6);
  hallFill.target.position.set(33, 0, -2);
  world.root.add(hallFill, hallFill.target);
  /** Bags riding feed belt 1 up to the chute (S4). */
  const feedBags = ['#C8553D', '#3F6E8C', '#6A8F4E', '#8E3B6E'].map(c => bag('duffel', c));
  world.root.add(...feedBags);
  /** An amber ring round carousel 4 on the overhead map (S12b-S13). */
  const halo = (() => {
    const stadium = (r: number, hl: number) => {
      const sh = new THREE.Shape();
      sh.absarc(0, hl, r, 0, Math.PI, false);
      sh.absarc(0, -hl, r, Math.PI, Math.PI * 2, false);
      sh.closePath();
      return sh;
    };
    const outer = stadium(4.5, 3.5);
    outer.holes.push(stadium(3.7, 3.5) as unknown as THREE.Path);
    const geo = new THREE.ShapeGeometry(outer, 24);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: '#FFA43A', transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}));
    mesh.renderOrder = 3;
    mesh.userData.noOutline = true;
    return mesh;
  })();
  world.root.add(halo);
  /** The manager's telescopic pointer (S11): a thin rod from his hand to the tip. */
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 1, 8), toon('#3A3346', {shade: 'crisp', rim: 0.6}));
  stick.userData.noOutline = true;
  world.root.add(stick);
  /** The marshaller's two lit wands (S3a): a grip and a glowing orange tube. */
  const wands = [0, 1].map(() => {
    const g = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 10), glow('#FF9A4A', 1.5));
    tube.position.y = 0.25;
    tube.userData.noOutline = true;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), toon('#2C3040', {shade: 'crisp'}));
    g.add(tube, grip);
    g.visible = false;
    world.root.add(g);
    return g;
  });

  // ---------------------------------------------------------------- cast
  const {m: hr, tail} = hero();
  const boss = manager();
  const crew = [0, 1, 2, 3, 4, 5].map(i => handler(i));
  const folk = Array.from({length: TRAVELLER_COUNT}, (_, i) => traveller(i));
  const everyone: Mascot[] = [hr, boss, ...crew, ...folk.map(f => f.m)];
  for (const c of everyone) world.root.add(c.root);
  for (const f of folk) if (f.roller) world.root.add(f.roller);
  /** The hero's checked case: one rides the carousel, the other rolls beside her. */
  const heroCaseBelt = bag('case', ACCENT, 2.4);
  const heroCase = bag('case', ACCENT, 2.4);
  world.root.add(heroCase);
  const BAGS = ['#3F6E8C', '#C8553D', '#2C3040', '#6A8F4E', '#8E3B6E', '#E0B13A', '#5B6577', '#2E6FA8', '#B85042', '#4A4F5E', '#7A5CD6', '#2BA58F'];
  const KINDS = ['case', 'duffel', 'softcase', 'case', 'duffel', 'softcase', 'case', 'duffel', 'case', 'softcase', 'duffel', 'case'] as const;
  const beltBags = KINDS.map((kind, i) => bag(kind, BAGS[i]));
  /** Lay a bag on a carousel (lying cases sit on their backs). */
  const load = (c: typeof car1, i: number, drop: number, lane = 0) => {
    const kind = KINDS[i % KINDS.length];
    const lying = kind !== 'duffel';
    return c.addBag(beltBags[i], drop, {lane, yaw: ((i * 37) % 7) * 0.09 - 0.27, lie: lying ? Math.PI / 2 : 0, lift: lying ? (kind === 'case' ? 0.135 : 0.12) : 0});
  };

  // ---------------------------------------------------------------- per-frame actors (story time)
  /** Story time = video time + off (set per shot; the loop shot replays S1 at a negative offset). */
  let off = 0;
  const acts: ((s: number, t: number) => void)[] = [];
  const act = (fn: (s: number, t: number) => void) => {
    acts.push(fn);
    fn(useTime() + off, useTime());
  };
  k.onFrame(t => {
    const s = t + off;
    ap.update(s);
    dr.update(s);
    forms.update(s);
    for (const a of acts) a(s, t);
  });
  /** Camera driven as a pure function of story time (keeps a held punch-in). */
  const camAt = (f: (s: number) => {pos: THREE.Vector3; target: THREE.Vector3}, mm?: number) => {
    if (mm) rig.set({mm, roll: 0});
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
  const nearPlane = (n: number) => {
    world.camera.near = n;
    world.camera.updateProjectionMatrix();
  };
  const mood = (m: 'golden' | 'dusk' | 'day') => {
    world.sunAzim = AIR.sunAzim;
    world.mood(m);
    dr.dusk(m === 'dusk');
  };
  const roofs = (on: boolean) => {
    for (const r of ap.roof) r.visible = on;
  };
  /** Walk along a floor path: distance from story time, heading from the path. */
  const walker = (m: Mascot, path: THREE.Vector3[], t0: number, v: number, o: {d0?: number; stop?: number; roller?: THREE.Object3D | null; pony?: boolean} = {}) =>
    act(s => {
      const raw = (o.d0 ?? 0) + (s - t0) * v;
      const d = o.stop !== undefined ? Math.min(raw, o.stop) : raw;
      const {p, dir} = along(path, d);
      const yaw = Math.atan2(dir.x, dir.z);
      m.root.visible = true;
      m.at(p.x, p.z, yaw);
      const amp = o.stop !== undefined ? clamp01((o.stop - raw) / 0.5 + 0.0001) : 1;
      gait(m, d, amp, {armR: !o.roller});
      if (o.roller) pullRoller(m, o.roller, yaw);
      if (o.pony) tail.rotation.set(0.12 + Math.sin((d / 0.74) * Math.PI * 4) * 0.08 * amp, 0, Math.sin((d / 0.74) * Math.PI * 2) * 0.1 * amp);
    });
  /** A straight walk along x (S1's pier). */
  const strollX = (m: Mascot, x0: number, z: number, v: number, roller?: THREE.Object3D | null) => {
    const dirx = Math.sign(v);
    walker(m, [V(x0, 0, z), V(x0 + dirx * 400, 0, z)], 0, Math.abs(v), {roller: roller ?? null, pony: m === hr});
  };
  const offstage = () => {
    acts.length = 0;
    for (const c of everyone) {
      c.root.visible = false;
      c.root.scale.setScalar(1);
      c.setPose('rest');
      c.head.rotation.set(0, 0, 0);
      c.torso.rotation.set(0, 0, 0);
      c.body.position.set(0, 0, 0);
    }
    for (const f of folk) if (f.roller) f.roller.visible = false;
    tail.rotation.set(0.12, 0, 0);
    heroCase.visible = false;
    for (const s of forms.sheets) s.clear();
    for (const c of ap.carousels) {
      c.clearBags();
      c.dist = () => 0;
      c.beacon = () => false;
    }
    sw.group.visible = false;
    nearLine.group.visible = false;
    farLine.group.visible = false;
    nearLine.widen(1);
    farLine.widen(1);
    tug.visible = false;
    for (const c of carts) c.visible = false;
    for (const b of feedBags) b.visible = false;
    stick.visible = false;
    halo.visible = false;
    hallFill.intensity = 0;
    hallFill.position.set(36, 30, 6);
    hallFill.target.position.set(33, 0, -2);
    O.deskLight.intensity = 0;
    roofs(true);
    nearPlane(0.2);
    shadowBox(60, null);
    world.sky.drift = 0.25;
    ap.planes.forEach((p, i) => {
      p.visible = true;
      p.position.set(ap.gates[i].stand.x, 0, ap.gates[i].stand.z);
      p.rotation.set(0, ap.gates[i].stand.yaw, 0);
    });
    for (const kit of dr.kits) kit.cones.visible = true;
    for (const w of wands) w.visible = false;
    dr.lamp.visible = true;
  };
  /** Stand someone at a spot round a carousel (arc length s, `out` metres off the belt line), facing it. */
  const ringSpot = (c: typeof car1, s: number, out: number) => {
    const q = c.point(s);
    const p = q.p.clone().addScaledVector(q.out, out);
    return {x: p.x, z: p.z, yaw: Math.atan2(-q.out.x, -q.out.z)};
  };
  const FIDGETS: Fidget[] = ['watch', 'cross', 'tap', 'hips', 'phone', 'cross', 'watch', 'shift', 'tap', 'cross', 'hips', 'watch', 'phone', 'shift'];
  /** The waiting crowd round carousel 1's south end (the hero joins it in S9-S10). */
  const crowd1 = (o: {hero?: boolean; faces?: Expression[]; still?: boolean} = {}) => {
    const faces = o.faces ?? ['annoyed', 'sleepy', 'neutral'];
    folk.forEach((f, i) => {
      if (i >= 13) return;
      const sp = ringSpot(car1, 6.4 + i * 1.12, 0.95 + (i % 2) * 0.72);
      f.m.root.visible = true;
      f.m.at(sp.x, sp.z, sp.yaw + ((i * 13) % 5) * 0.06 - 0.12);
      f.m.express(faces[i % faces.length]);
      const kind = FIDGETS[i % FIDGETS.length];
      act(s => fidget(f.m, s * (o.still ? 0.35 : 1), kind, i * 1.37));
    });
    if (o.hero) {
      const sp = ringSpot(car1, 14.6, 1.05);
      hr.root.visible = true;
      hr.at(sp.x, sp.z, sp.yaw);
      hr.express('annoyed');
      act(s => fidget(hr, s * (o.still ? 0.35 : 1), 'cross', 0.4));
    }
  };

  // ---------------------------------------------------------------- 2D layers
  const meter = createRef<TripMeter>();
  /** The meter's resting place, just under the board (and tucked behind it for its intro). */
  const meterY = frame.topY + 181;
  const meterTucked = frame.topY + 100;
  k.layers.top.add(<TripMeter ref={meter} y={meterY} opacity={0} />);
  const meterShow = (model: (t: number) => Cell[], intro = false) => {
    meter().model = model;
    meter().opacity(intro ? 0 : 1);
    meter().y(intro ? meterTucked : meterY);
    if (intro) spawn(all(meter().opacity(1, 0.15), meter().y(meterY, 0.32, easeOutCubic)));
  };
  const board = createRef<FlipBoard>();
  k.layers.top.add(
    <FlipBoard ref={board} style={style} value={ctr('1 MIN')} cells={8} cellWidth={80} cellHeight={112} gap={8} label={'spent standing still'} labelColor={style.accent} y={frame.topY} scale={frame.boardScale} />,
  );
  const boardShow = (label: string, value: string) => {
    board().opacity(1);
    board().set(value);
    board().setLabel(label);
  };
  const pinA = createRef<Pin>();
  const pinB = createRef<Pin>();
  const pinPts = {a: () => V(0, 0, 0), b: () => V(0, 0, 0)};
  k.layers.ui.add(<Pin ref={pinA} rig={rig} at={() => pinPts.a()} label={'GATE 1'} tag={[-250, -330]} />);
  k.layers.ui.add(<Pin ref={pinB} rig={rig} at={() => pinPts.b()} label={'CAROUSEL 1'} tag={[230, 120]} />);
  const pinFar = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinFar} rig={rig} at={() => V(car4.cx, 0.5, car4.cz)} label={'CAROUSEL 4'} sub={'the farthest'} tag={[-250, -250]} />);
  const pinG8 = createRef<Pin>();
  const pinC4 = createRef<Pin>();
  k.layers.ui.add(<Pin ref={pinG8} rig={rig} at={() => farRoute[0]} label={'GATE 8'} sub={'far end'} tag={[-360, 500]} fontSize={72} />);
  k.layers.ui.add(<Pin ref={pinC4} rig={rig} at={() => farRoute[farRoute.length - 1]} label={'CAROUSEL 4'} tag={[300, -318]} fontSize={72} />);
  const pins = [pinA, pinB, pinFar, pinG8, pinC4];
  const sZero = stamp('near zero', {style, size: 128, rotation: -7, sub: 'complaints', color: ACCENT});
  k.layers.ui.add(sZero.node);
  sZero.node.y(-470);
  sZero.node.opacity(0);
  // a tick beside the board on "target"
  const tick = createRef<Line>();
  k.layers.ui.add(<Line ref={tick} points={[[150, -455], [184, -417], [266, -517]]} stroke={GOOD} lineWidth={20} lineCap={'round'} lineJoin={'round'} end={0} />);
  // the ring round the standing crowd (S10), placed when the shot starts
  const ring = createRef<Node>();
  k.layers.ui.add(<Node ref={ring} />);
  // manga marks (anger, sweat, zzz, sparkles, the idea bulb, +1, steam), cleared at every cut
  const marks = createRef<Node>();
  k.layers.ui.add(<Node ref={marks} />);
  const mark = (kind: MarkKind, at: () => THREE.Vector3, o: {offset?: [number, number]; size?: number; text?: string; color?: string} = {}) => {
    const m = (<Mark rig={rig} at={at} kind={kind} offset={o.offset} size={o.size} text={o.text} color={o.color} />) as Mark;
    marks().add(m);
    return m;
  };
  /** Pop a mark at story time t. */
  const markAt = (t: number, kind: MarkKind, at: () => THREE.Vector3, o: Parameters<typeof mark>[2] = {}) => {
    const m = mark(kind, at, o);
    spawn(function* () {
      yield* untilTime(t);
      yield* m.pop();
    });
    return m;
  };
  let ringLine: Line | null = null;
  const hideUI = (keep: typeof pins = []) => {
    board().opacity(0);
    for (const p of pins) if (!keep.includes(p)) p().hideNow();
    sZero.node.opacity(0);
    tick().end(0);
    ring().removeChildren();
    ringLine = null;
    marks().removeChildren();
    meter().opacity(0);
  };
  /** Up to n of the candidates whose heads are on screen above the caption, nearest the centre first. */
  const onScreen = (cands: {m: Mascot; ok: boolean}[], n: number) =>
    cands
      .filter(c => c.ok && c.m.root.visible)
      .map(c => {
        const [x, y] = rig.project(c.m.headTop());
        return {m: c.m, x, y};
      })
      .filter(c => Math.abs(c.x) < 400 && c.y > -620 && c.y < 200)
      .sort((a, b) => Math.abs(a.x) - Math.abs(b.x))
      .slice(0, n)
      .map(c => c.m);
  /** Board count-up: flip through `steps` evenly between t0 and t1. */
  const steps = (values: string[], t0: number, t1: number) =>
    values.forEach((v, i) => at(t0 + ((t1 - t0) * i) / Math.max(1, values.length - 1), () => board().flipTo(v, 0.035, 0.008, 2)));

  // ================================================================ S1 HOOK (and S16 LOOP): the pier
  const heroX1 = (s: number) => -23.5 + 1.0 * s;
  // the camera backs away a little slower than she walks, so she gains on the lens
  const cam1 = (s: number) => ({pos: V(heroX1(s) + 3.9 - 0.22 * s, 1.25, 1.1), target: V(heroX1(s) - 18, -1.92, 0.55)});
  const stagePier = (offset: number) => {
    offstage();
    off = offset;
    mood('golden');
    world.sky.drift = 0;
    hr.express('determined');
    strollX(hr, -23.5, 0.8, 1.0);
    const walkers: [number, number, number, number][] = [
      // traveller, x at s = 0, z, speed (+ east toward the lens, - west toward the gates)
      [0, -28.6, -1.6, 1.04],
      [2, -31.5, 2.7, 1.1],
      [5, -35.0, -0.4, 1.12],
      [6, -39.5, 2.0, 0.98],
      [8, -26.5, -3.7, 0.95],
      [7, -16.5, -3.1, -0.96],
      [9, -13.0, 4.6, -1.02],
    ];
    for (const [i, x0, z, v] of walkers) {
      const f = folk[i];
      f.m.express(['neutral', 'happy', 'sleepy'][i % 3] as Expression);
      strollX(f.m, x0, z, v, f.roller);
    }
    // a pair chatting at a cafe table, and someone alone with a coffee
    ([[3, 0, 'happy'], [11, 1, 'neutral'], [13, 5, 'sleepy']] as const).forEach(([i, seat, face]) => {
      const f = folk[i];
      const c = dr.cafeSeats[seat];
      f.m.root.visible = true;
      f.m.at(c.x, c.z, c.yaw);
      f.m.setPose('sit');
      f.m.express(face);
      act(s => (f.m.head.rotation.y = 0.2 * Math.sin(s * 0.9 + i)));
    });
    k.focus(() => hr.faceCenter(), 4);
    boardShow('walk to your bags', ctr('1 MIN'));
  };
  {
    stagePier(0);
    camAt(cam1, 24);
    at(B('six') - 0.04, () => all(board().flipTo(ctr('6 MIN'), 0.045, 0.012, 3), rig.punchIn(0.07, 0.24, true)));
  }
  k.start({drift: 0});
  yield* waitFor(until(c1));

  // ================================================================ S2 VANISH: the in-tray empties
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    boss.root.visible = true;
    boss.at(O.deskX, O.deskZ - 0.95, 0, OF);
    boss.setPose('sit');
    boss.express('worried');
    O.deskLight.intensity = 2.2;
    const base = O.tray.getWorldPosition(new THREE.Vector3()).add(V(0, 0.022, 0));
    const N = 40;
    for (let i = 0; i < N; i++) {
      const sh = forms.sheets[i];
      sh.rest = forms.pile(base, i, 0.1);
      if (i < 2) continue;
      // top sheet first: a fast flurry up and over the manager's shoulder
      const r = ((i * 7919) % 100) / 100;
      sh.fly({t0: B('vanished') - 0.06 + (N - 1 - i) * 0.011, dur: 0.75, to: null, ease: 'out', lift: 0.25, spin: 0.4 + r * 0.8, sway: 0.08, away: V(0.5 + r * 1.2, 1.5 + r * 1.3, -0.6 - r * 0.9)});
    }
    at(B('vanished') + 0.1, () => {
      boss.express('shock');
      return boss.hop(0.08, 0.3);
    });
    at(B('vanished') + 0.5, () => boss.express('happy'));
    // the desk lamp would sit right on the manager's shoulder in this close-up
    dr.lamp.visible = false;
    k.focus(() => base, 22);
    const p0 = V(O.deskX - 1.45, O.deskTop + 0.36, O.deskZ + 1.15);
    const t0 = V(O.deskX - 0.66, O.deskTop + 0.14, O.deskZ + 0.02);
    rig.set({pos: p0, target: t0, mm: 50, roll: 0});
    yield* rig.to({pos: V(O.deskX - 1.36, O.deskTop + 0.33, O.deskZ + 1.02), target: t0}, until(c2), linear);
  }

  // ================================================================ S3a HOUSTON: an airliner rolls up to gate 1
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    shadowBox(90, V(-18, 0, -26));
    const g1 = ap.gates[0];
    const p1 = ap.planes[0];
    dr.kits[0].cones.visible = false;
    // a marshaller off the nose waves the airliner in with lit wands
    const ms = crew[0];
    const mp = V(-19.2, 0, -18.4);
    const myaw = 2.5;
    const fwd = V(Math.sin(myaw), 0, Math.cos(myaw));
    const side = V(-Math.cos(myaw), 0, Math.sin(myaw));
    ms.root.visible = true;
    ms.at(mp.x, mp.z, myaw);
    ms.express('determined');
    for (const w of wands) w.visible = true;
    const hand = new THREE.Vector3();
    act(s => {
      const u = 0.5 + 0.5 * Math.sin(s * Math.PI * 2 * 1.4);
      ms.setPose('rest');
      (['R', 'L'] as const).forEach((h, i) => {
        const k = h === 'R' ? 1 : -1;
        const hi = mp.clone().addScaledVector(side, 0.36 * k).add(V(0, 1.5, 0));
        const lo = mp.clone().addScaledVector(side, 0.17 * k).addScaledVector(fwd, 0.14).add(V(0, 1.24, 0));
        ms.reachTo(h, hi.lerp(lo, u));
        ms.root.updateMatrixWorld(true);
        ms.hands[h].getWorldPosition(hand);
        const dir = hand.clone().sub(mp.clone().addScaledVector(side, 0.1 * k).add(V(0, 0.95, 0))).normalize();
        wands[i].position.copy(hand);
        wands[i].quaternion.setFromUnitVectors(V(0, 1, 0), dir);
      });
    });
    act(s => {
      const u = Math.max(0, 7.7 - s);
      p1.position.set(g1.stand.x, 0, g1.stand.z - u * u * 0.72);
    });
    boardShow('arrivals', ctr(''));
    at(B('houston') - 0.04, () => board().flipTo(ctr('HOUSTON'), 0.04, 0.012, 3));
    k.focus(() => p1.position.clone().add(V(0, 2.5, 14)), 2);
    // from inside the pier, right at the glass between two mullions: the airliner rolls in head-on
    rig.set({pos: V(-17.0, 1.35, -10.6), target: V(-16.6, 2.6, -28), mm: 24, roll: 0});
    yield* rig.to({pos: V(-17.0, 1.35, -10.95), target: V(-16.6, 2.6, -28)}, until(c2b), linear);
  }

  // ================================================================ S3b COMPLAINING: cross faces across the empty belt
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    crowd1({faces: ['annoyed', 'angry', 'annoyed', 'worried', 'angry']});
    // complaint forms flutter up from the people along the belt and out of frame
    [0, 1, 2, 3, 4].forEach((who, i) => {
      const sh = forms.sheets[i];
      const start = folk[who].m.root.position.clone().add(V(-0.25, 0.85, 0));
      sh.fly({t0: B('complaining') - 0.15 + i * 0.2, dur: 1.7, from: {p: start, yaw: i}, to: null, ease: 'float', lift: 0.4, sway: 0.3, spin: 0.7, away: V(-1.6, 3.6, -0.4), hide: true});
    });
    k.focus(() => V(18.5, 1.0, rig.pos.z + 1.0), 4);
    rig.set({pos: V(13.4, 1.2, -18.6), target: V(19.0, 0.61, -17.6), mm: 35, roll: 0});
    onScreen(folk.slice(0, 13).map((f, i) => ({m: f.m, ok: i % 5 === 1 || i % 5 === 4})), 2).forEach((m, j) =>
      markAt(B('complaining') + 0.05 + j * 0.38, 'anger', () => m.headTop(), {offset: [62, 6], size: 60}),
    );
    yield* rig.to({pos: V(13.4, 1.2, -15.8), target: V(19.0, 0.61, -14.8)}, until(c3), linear);
  }

  // ================================================================ S4 HIRE: more handlers pop in
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    const z0 = AIR.hall.z0;
    tug.visible = true;
    tug.position.set(3.2, 0, z0 - 11.6);
    tug.rotation.set(0, Math.PI / 2, 0);
    carts.forEach((c, i) => {
      c.visible = true;
      c.position.set(8.6 - i * 3.0, 0, z0 - 11.6);
      c.rotation.set(0, Math.PI / 2, 0);
    });
    // bags riding feed belt 1 up to the chute opening
    const fb = ap.feedBelts[0];
    feedBags.forEach((b, i) => {
      b.visible = true;
      act(s => {
        const u = (s * 0.06 + i / feedBags.length) % 1;
        b.position.copy(fb.low).lerp(fb.top, u).add(V(0, 0.1, 0));
        b.rotation.set(-Math.atan2(fb.top.y - fb.low.y, fb.top.z - fb.low.z), 0.3 * (i % 2) - 0.15, 0);
      });
    });
    // handlers round the low end of feed belt 1; the new ones pop in on the beats
    const spots: [number, number, number][] = [
      [12.9, z0 - 8.8, Math.PI / 2],
      [14.2, z0 - 10.5, 0.3],
      [13.0, z0 - 7.8, Math.PI / 2 - 0.2],
      [12.9, z0 - 9.9, Math.PI / 2 + 0.3],
      [11.3, z0 - 8.9, Math.PI / 2],
      [11.9, z0 - 11.2, 1.0],
    ];
    const popAt = [0, 0, B('hired') - 0.03, B('hired') + 0.12, B('handlers') - 0.03, B('handlers') + 0.12];
    crew.forEach((c, i) => {
      const [x, z, yaw] = spots[i];
      c.root.visible = true;
      c.at(x, z, yaw);
      c.setPose(i % 2 ? 'hold' : 'carry');
      c.express(i < 2 ? 'determined' : 'happy');
      const tp = popAt[i];
      act(s => {
        const u = tp ? clamp01((s - tp) / 0.32) : 1;
        c.root.visible = u > 0;
        c.root.scale.setScalar(u > 0 ? easeOutBack(u) : 0.001);
        c.torso.rotation.x = 0.12 + Math.sin(s * 3.1 + i) * 0.08;
      });
    });
    crew.forEach((c, i) => {
      if (popAt[i]) markAt(popAt[i] + 0.1, 'plus', () => c.headTop(), {offset: [0, -40], size: 74});
    });
    k.focus(() => V(13.2, 1, z0 - 9.2), 3);
    rig.set({pos: V(19.0, 1.3, z0 - 7.2), target: V(13.8, 0.45, z0 - 9.0), mm: 24, roll: 0});
    yield* rig.to({pos: V(18.6, 1.3, z0 - 7.4), target: V(13.8, 0.45, z0 - 9.0)}, until(c4), linear);
  }

  // ================================================================ S5 EIGHT: bags down the chute, eight minutes
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    crowd1({faces: ['neutral', 'sleepy', 'neutral']});
    car1.dist = runFrom(c4 - 0.2, 0.45);
    car1.beacon = s => s < c4 + 1.6;
    for (let i = 0; i < 7; i++) load(car1, i, c4 + 0.35 + i * 0.42, ((i * 5) % 3) * 0.07 - 0.07);
    boardShow('average wait', ctr(''));
    at(B('eight') - 0.04, () => board().flipTo(ctr('8 MIN'), 0.04, 0.012, 3));
    at(B('target') - 0.02, () => tick().end(1, 0.3, easeOutCubic));
    k.focus(() => V(car1.cx, 0.8, -23.0), 4);
    rig.set({pos: V(11.0, 1.15, -19.2), target: V(14.4, 0.95, -24.0), mm: 35, roll: 0});
    yield* rig.to({pos: V(11.2, 1.15, -19.6), target: V(14.4, 0.95, -24.0)}, until(c5), linear);
  }

  // ================================================================ S6 KEPT: forms keep landing; facepalm
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    boss.root.visible = true;
    boss.at(O.deskX, O.deskZ - 0.95, 0, OF);
    boss.setPose('sit');
    boss.express('worried');
    O.deskLight.intensity = 2.2;
    const base = O.tray.getWorldPosition(new THREE.Vector3()).add(V(0, 0.022, 0));
    for (let i = 0; i < 20; i++) {
      const sh = forms.sheets[i];
      if (i < 3) {
        sh.rest = forms.pile(base, i, 0.1);
        continue;
      }
      const r = ((i * 4271) % 100) / 100;
      const from: Pose = {p: base.clone().add(V(-0.3 + r * 0.9, 1.3 + r * 0.4, 0.4 + r * 0.5)), yaw: r * 4};
      sh.fly({t0: c5 + 0.02 + (i - 3) * 0.095, dur: 0.55, from, to: forms.pile(base, i, 0.1), ease: 'in', lift: 0.08, spin: 0.3, sway: 0.1});
    }
    at(B('kept') - 0.15, () => all(boss.pose('facepalm', 0.25), boss.lean(0.12, 0.3)));
    at(B('kept') - 0.1, () => boss.express('sad'));
    markAt(B('kept') - 0.02, 'sweat', () => boss.faceCenter(), {offset: [118, -96], size: 56});
    k.focus(() => boss.faceCenter(), 5);
    rig.set({pos: V(O.deskX - 0.75, OF + 1.25, O.deskZ + 2.3), target: V(O.deskX - 0.42, OF + 0.8, O.deskZ - 0.35), mm: 35, roll: 0});
    yield* rig.to({pos: V(O.deskX - 0.72, OF + 1.22, O.deskZ + 2.0), target: V(O.deskX - 0.42, OF + 0.82, O.deskZ - 0.35)}, until(c6), linear);
  }

  // ================================================================ S7a TIMED: the stopwatch clicks
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    boss.root.visible = true;
    boss.at(O.deskX, O.deskZ - 0.95, 0, OF);
    boss.setPose('sit');
    boss.express('determined');
    const held = V(O.deskX - 0.05, OF + 0.86, O.deskZ - 0.6);
    sw.group.visible = true;
    sw.group.position.copy(held);
    sw.group.rotation.set(-0.15, 0, 0);
    sw.group.scale.setScalar(1.5);
    act(s => {
      boss.reachTo('R', held.clone().add(V(-0.07, -0.1, 0.0)));
      boss.reachTo('L', held.clone().add(V(0.09, -0.1, -0.02)));
      const press = clamp01(1 - Math.abs(s - B('timed')) / 0.09);
      sw.crown.position.y = 0.09 - press * 0.012;
      sw.hand.rotation.z = -Math.max(0, s - B('timed')) * Math.PI * 1.6;
    });
    k.focus(() => held, 9);
    rig.set({pos: held.clone().add(V(-0.12, 0.12, 1.25)), target: held.clone().add(V(0, -0.07, 0)), mm: 70, roll: 0});
    yield* rig.to({pos: held.clone().add(V(-0.11, 0.11, 1.1)), target: held.clone().add(V(0, -0.065, 0))}, until(c6b), linear);
  }

  // ================================================================ S7b TRIP: the hero steps out of gate 1
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    hr.express('neutral');
    // her walk starts back inside the jet bridge, so she steps through the doorway on the cut
    const d0 = nearRoute[0];
    const into = d0.clone().sub(nearRoute[1]).setY(0).normalize();
    const path = [d0.clone().addScaledVector(into, 1.6), ...nearRoute];
    walker(hr, path, c6b - 0.9, 1.0, {pony: true});
    boardShow('walking', ctr('0:00'));
    k.focus(() => hr.faceCenter(), 4);
    rig.set({pos: V(d0.x - 1.9, 1.05, d0.z + 4.2), target: V(d0.x - 0.1, 0.6, d0.z - 0.4), mm: 35, roll: 0});
    yield* rig.to({pos: V(d0.x - 1.85, 1.05, d0.z + 4.0), target: V(d0.x - 0.05, 0.6, d0.z - 0.3)}, until(c7), linear);
  }

  // ================================================================ S8 WALK1: the short route on the map
  const mapCam = (h: number, cx: number, cz: number) => ({pos: V(cx + h * 0.14, h, cz), target: V(cx, 0, cz)});
  // The same map turned round (screen top = east, right = south). The whole far route only fits
  // between the board and the bottom safe line this way up with the caption crossing the pier,
  // not the hall where the short route is.
  const mapCamF = (h: number, cx: number, cz: number) => ({pos: V(cx - h * 0.14, h, cz), target: V(cx, 0, cz)});
  {
    offstage();
    hideUI();
    off = 0;
    mood('day');
    roofs(false);
    nearPlane(4);
    shadowBox(120, V(-4, 0, -4));
    nearLine.group.visible = true;
    const t0 = c7 + 0.08;
    const t1 = B('one');
    act(s => nearLine.draw(smooth((s - t0) / (t1 - t0)), s));
    boardShow('walking', ctr('0:00'));
    steps(['0:10', '0:20', '0:30', '0:40', '0:50', '1:00'].map(ctr), t0 + 0.2, t1);
    meterShow(s => TripMeter.minutes(smooth((s - t0) / (t1 - t0)), 0), true);
    pinPts.a = () => nearRoute[0];
    pinPts.b = () => nearRoute[nearRoute.length - 1];
    at(t0, () => pinA().pop());
    at(t1 - 0.05, () => pinB().pop());
    k.focus(null, 0);
    const a = mapCam(66, 1, -5);
    const b = mapCam(60, 1, -5);
    rig.set({...a, mm: 35, roll: 0});
    yield* rig.to(b, until(c8), easeInOutSine);
  }

  // ================================================================ S9 STAND7: seven minutes at the belt
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    crowd1({hero: true, faces: ['sleepy', 'annoyed', 'neutral', 'sleepy', 'worried']});
    const t0 = c8 + 0.15;
    const t1 = B('seven');
    act(s => ap.setClock(17 * 60 + 52 + 7 * smooth((s - t0) / (t1 - t0))));
    boardShow('standing', ctr('0:00'));
    meterShow(s => TripMeter.minutes(1, 7 * smooth((s - t0) / (t1 - t0))));
    steps(['1:00', '2:00', '3:00', '4:00', '5:00', '6:00', '7:00'].map(ctr), t0 + 0.3, t1);
    k.focus(() => hr.faceCenter(), 4);
    rig.set({pos: V(15.6, 1.5, -22.6), target: V(16.6, 1.0, -9.6), mm: 40, roll: 0});
    onScreen(folk.slice(0, 13).map((f, i) => ({m: f.m, ok: i % 5 === 0 || i % 5 === 3})), 1).forEach(m =>
      markAt(c8 + 0.45, 'zzz', () => m.headTop(), {offset: [48, -6], size: 50}),
    );
    markAt(B('seven') - 0.25, 'anger', () => hr.headTop(), {offset: [58, 8], size: 52});
    yield* rig.to({pos: V(15.65, 1.5, -22.0), target: V(16.6, 1.0, -9.6)}, until(c9), linear);
  }

  // ================================================================ S10 PCT: 88% standing still
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    crowd1({hero: true, still: true, faces: ['sleepy', 'annoyed', 'neutral', 'sleepy', 'worried']});
    ap.setClock(17 * 60 + 59);
    boardShow('spent standing still', ctr(''));
    at(B('eighty') + 0.02, () => board().flipTo(ctr('88%'), 0.045, 0.012, 3));
    meterShow(s => {
      const cells = TripMeter.minutes(1, 7);
      const tp = B('still') - 0.06;
      const p = s < tp ? 0 : Math.exp(-(s - tp) * 2.6) * clamp01((s - tp) / 0.06);
      return cells.map((c, i) => (i ? {...c, pulse: p * (0.6 + 0.4 * Math.sin((s - tp) * 9 - i * 0.6))} : c));
    });
    at(B('still') - 0.06, () => {
      const [x, y] = rig.project(V(car1.cx, 0.7, carSouth() + 0.4));
      ringLine = pencilCircle(x, y + 10, 760, 380, {color: ACCENT, width: 11, seed: 7});
      ring().add(ringLine);
      return ringLine.end(1, 0.45, easeInOutCubic);
    });
    k.focus(() => V(car1.cx, 0.8, carSouth() + 0.5), 2);
    rig.set({pos: V(17.8, 8.4, -1.4), target: V(14.4, 0.4, -11.6), mm: 28, roll: 0});
    yield* rig.to({pos: V(17.6, 9.0, -1.0), target: V(14.4, 0.4, -11.6)}, until(c10), linear);
  }

  // ================================================================ S11 STRANGE: the pointer drags the marker to gate 8
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    const mc = O.mapCentre;
    const from = O.gateOnMap(1);
    const to = O.gateOnMap(8);
    const t0 = c10 + 0.35;
    const t1 = B('strange') - 0.02;
    const mk = (s: number) => {
      const u = easeInOutCubic(clamp01((s - t0) / (t1 - t0)));
      return from.clone().lerp(to, u).add(V(0.012 * Math.sin(u * Math.PI), 0.05 * Math.sin(u * Math.PI), 0));
    };
    // he stands just north of the map, turned three-quarters to us, pointer in his right hand
    const yaw = Math.PI / 4;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    const right = V(-Math.cos(yaw), 0, Math.sin(yaw));
    const foot = V(AIR.office.x0 + 0.62, OF, mc.z - 0.85);
    boss.root.visible = true;
    boss.express('determined');
    boss.at(foot.x, foot.z, yaw, OF);
    stick.visible = true;
    const hand = new THREE.Vector3();
    act(s => {
      const tip = mk(s);
      O.marker.position.copy(tip);
      boss.setPose('rest');
      const comfy = foot.clone().add(V(0, 0.8, 0)).addScaledVector(right, 0.2).addScaledVector(fwd, 0.14);
      boss.reachTo('R', comfy.clone().addScaledVector(tip.clone().sub(comfy).normalize(), 0.14));
      boss.head.rotation.set(0.08, -0.35, 0);
      boss.root.updateMatrixWorld(true);
      boss.hands.R.getWorldPosition(hand);
      const tipOut = tip.clone().add(V(0.05, 0, 0));
      const d = tipOut.clone().sub(hand);
      stick.position.copy(hand).addScaledVector(d, 0.5);
      stick.scale.set(1, d.length(), 1);
      stick.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    });
    at(t1 + 0.04, () => boss.express('smug'));
    markAt(t1 - 0.12, 'bulb', () => boss.headTop(), {offset: [-30, -78], size: 88});
    k.focus(() => O.marker.position, 4);
    rig.set({pos: V(AIR.office.x0 + 3.6, OF + 1.25, mc.z - 0.5), target: V(AIR.office.x0, OF + 1.3, mc.z - 0.55), mm: 35, roll: 0});
    yield* rig.to({pos: V(AIR.office.x0 + 3.4, OF + 1.27, mc.z - 0.5), target: V(AIR.office.x0, OF + 1.32, mc.z - 0.55)}, until(c11), linear);
    O.marker.position.copy(from);
  }

  // ================================================================ S12a FAR: an airliner rolls into gate 8 at sunset
  {
    offstage();
    hideUI();
    off = 0;
    mood('golden');
    spawn(world.toMood('dusk', until(c11b) - 0.1));
    const g8 = ap.gates[7];
    const p8 = ap.planes[7];
    shadowBox(140, V(-130, 0, 30));
    act(s => {
      const u = Math.max(0, c11b + 0.9 - s);
      p8.position.set(g8.stand.x, 0, g8.stand.z + u * u * 0.95);
    });
    boardShow('arrivals', ctr('GATE 1'));
    at(B('far') - 0.04, () => board().flipTo(ctr('GATE 8'), 0.045, 0.012, 3));
    k.focus(() => p8.position, 1);
    nearPlane(1);
    rig.set({pos: V(-84, 42, 86), target: V(-137, 0, 39), mm: 35, roll: 0});
    yield* rig.to({pos: V(-88, 40, 82), target: V(-137, 0, 39)}, until(c11b), linear);
  }

  // ================================================================ S12b FARTHEST: on the map, carousel 4 lights up
  const ringPulse = (s: number) => {
    const u = clamp01((s - (B('farthest') - 0.05)) / 0.35);
    halo.visible = u > 0;
    const k2 = (u > 0 ? easeOutBack(u) : 0.001) * (1 + 0.035 * Math.sin(s * 8));
    halo.scale.set(k2, 1, k2);
  };
  const c4Shot = mapCamF(46, 53, -19.6);
  {
    offstage();
    hideUI();
    off = 0;
    mood('day');
    roofs(false);
    nearPlane(4);
    shadowBox(130, V(34, 0, -8));
    nearLine.group.visible = true;
    act(s => nearLine.draw(1, s));
    halo.position.set(car4.cx, 0.62, car4.cz);
    act(ringPulse);
    car4.dist = runFrom(B('farthest'), 0.45);
    car4.beacon = s => s > B('farthest') - 0.05;
    for (let i = 0; i < 4; i++) load(car4, i, B('farthest') + 0.25 + i * 0.4);
    at(B('farthest') - 0.02, () => pinFar().pop());
    k.focus(null, 0);
    rig.set({...mapCamF(50, 21, -19.6), mm: 35, roll: 0});
    yield* rig.to(c4Shot, until(B('farthest') - 0.1), easeInOutCubic);
    yield* waitFor(until(c12));
  }

  // ================================================================ S13 SIX: the long route on the map
  {
    offstage();
    hideUI([pinFar]);
    off = 0;
    mood('day');
    // 400 m up, the day haze would grey the whole map: push it out for this shot (the next
    // shot's mood() puts it back)
    const fog = world.scene.fog as THREE.Fog;
    fog.near = 900;
    fog.far = 3200;
    roofs(false);
    nearPlane(4);
    shadowBox(260, V(-40, 0, 0));
    nearLine.group.visible = true;
    nearLine.draw(1, 0);
    farLine.group.visible = true;
    // S13 ends 400 m up: the routes widen with the pull-up so they still read (~15 px)
    act(() => {
      const kw = 1 + 0.55 * smooth((rig.pos.y - 60) / 300);
      nearLine.widen(kw);
      farLine.widen(kw);
    });
    halo.position.set(car4.cx, 0.62, car4.cz);
    act(ringPulse);
    car4.dist = runFrom(B('farthest'), 0.45);
    car4.beacon = () => true;
    for (let i = 0; i < 4; i++) load(car4, i, B('farthest') + 0.25 + i * 0.4);
    act(s => nearPlane(Math.max(4, rig.pos.y / 30)));
    at(c12 + 0.15, () => pinFar().hide());
    const t0 = c12 + 0.05;
    const t1 = B('six2') + 0.1;
    act(s => {
      farLine.draw(smooth((s - t0) / (t1 - t0)), s);
      nearLine.draw(1, s);
    });
    boardShow('walking', ctr('1:00'));
    steps(['2:00', '3:00', '4:00', '5:00', '6:00'].map(ctr), t0 + 0.15, B('six2'));
    meterShow(s => {
      const w = 1 + 5 * smooth((s - (t0 + 0.15)) / (B('six2') - t0 - 0.15));
      return TripMeter.minutes(w, 8 - w);
    });
    // gate 8 is off-screen until the pull-up has nearly settled
    at(c12 + 0.75, () => pinG8().pop());
    at(t1, () => pinC4().pop());
    k.focus(null, 0);
    // the whole airport between the meter and the bottom safe line (cx -27 puts the hall just
    // under the meter and the gate 8 door at 78%)
    const b = mapCamF(400, -27, -7);
    rig.set({...c4Shot, mm: 35, roll: 0});
    yield* rig.to(b, 1.0, easeInOutCubic);
    yield* waitFor(until(c13));
  }

  // ================================================================ S14a NO: the hero meets her case at carousel 4
  {
    offstage();
    hideUI();
    off = 0;
    mood('dusk');
    hallFill.intensity = 1.5;
    car4.dist = runFrom(10, 0.45);
    car4.beacon = () => true;
    const grab = B('no') + 0.32;
    // her case lands early enough to be on the north-east bend when she gets there
    const bagS = 2.3;
    const caseBelt = car4.addBag(heroCaseBelt, grab - bagS / 0.45, {lie: Math.PI / 2, lift: 0.135, yaw: 0.1});
    caseBelt.gone = grab;
    for (let i = 0; i < 6; i++) load(car4, i + 4, 10.5 + i * 2.1, ((i * 5) % 3) * 0.07 - 0.07);
    // where she stands to take it, and her walk in from the south
    const meet = car4.point(bagS);
    const stand = meet.p.clone().addScaledVector(meet.out, 0.95).setY(0);
    const inPath = [V(car4.cx + 6.5, 0, -12.2), V(car4.cx + 4.4, 0, -17.2), stand];
    const tArrive = grab - 0.12;
    const vIn = 1.0;
    const len = inPath[0].distanceTo(inPath[1]) + inPath[1].distanceTo(inPath[2]);
    const outPath = [stand, stand.clone().add(V(1.6, 0, 2.4)), V(car4.cx + 6.8, 0, -6)];
    hr.express('determined');
    act(s => {
      hr.root.visible = true;
      if (s < grab + 0.15) {
        const d = Math.min(len, (s - (tArrive - len / vIn)) * vIn);
        const {p, dir} = along(inPath, d);
        const yaw = Math.atan2(dir.x, dir.z);
        hr.at(p.x, p.z, s < tArrive ? yaw : yaw + (Math.atan2(-meet.out.x, -meet.out.z) - yaw) * smooth((s - tArrive) / 0.15));
        gait(hr, d, clamp01((tArrive - s) / 0.25 + 0.15));
        tail.rotation.set(0.12 + Math.sin(d * 8.5) * 0.06, 0, 0);
        if (s > grab - 0.3) {
          const q = car4.bagPos(caseBelt, Math.min(s, grab - 0.001));
          if (q) hr.reachTo('R', q.p.clone().add(V(0, 0.28, 0)), smooth((s - (grab - 0.3)) / 0.25));
        }
        heroCase.visible = s >= grab;
        if (s >= grab) {
          // lifted off the belt and stood upright beside her
          const q = car4.bagPos(caseBelt, grab - 0.001)!;
          const u = smooth((s - grab) / 0.15);
          heroCase.position.copy(q.p).lerp(stand.clone().addScaledVector(meet.out, -0.42).setY(0), u);
          heroCase.rotation.set(0, 0, 0);
          heroCase.rotateY(q.yaw);
          heroCase.rotateX(-q.lie * (1 - u));
        }
        hr.express(s > grab - 0.1 ? 'happy' : 'determined');
      } else {
        const d = (s - (grab + 0.15)) * 1.0;
        const {p, dir} = along(outPath, d);
        const yaw = Math.atan2(dir.x, dir.z);
        hr.at(p.x, p.z, yaw);
        gait(hr, d, clamp01(d / 0.3), {armR: false});
        const side = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(-0.4);
        heroCase.visible = true;
        heroCase.position.copy(p).add(side).add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.1));
        heroCase.rotation.set(0, yaw, 0);
        hr.reachTo('R', heroCase.position.clone().add(V(0, 0.7, 0)));
        tail.rotation.set(0.12 + Math.sin(d * 8.5) * 0.08, 0, 0);
      }
    });
    boardShow('average wait', ctr('8 MIN'));
    board().opacity(0);
    meterShow(() => TripMeter.minutes(6, 2));
    meter().opacity(0);
    at(B('no') - 0.06, () => all(board().opacity(1, 0.12), meter().opacity(1, 0.12)));
    markAt(grab - 0.02, 'spark', () => heroCase.position.clone().add(V(0, 0.55, 0)), {size: 70});
    k.focus(() => hr.faceCenter(), 4);
    rig.set({pos: V(car4.cx + 7.1, 1.25, -20.6), target: V(car4.cx + 2.4, 0.35, -22.6), mm: 35, roll: 0});
    yield* rig.to({pos: V(car4.cx + 6.9, 1.25, -20.7), target: V(car4.cx + 2.4, 0.35, -22.6)}, until(c13b), linear);
  }

  // ================================================================ S14b ZERO: the office at dusk
  {
    offstage();
    hideUI();
    off = 0;
    mood('dusk');
    boss.root.visible = true;
    boss.at(O.deskX, O.deskZ - 0.95, 0, OF);
    boss.setPose('sit');
    boss.express('happy');
    O.deskLight.intensity = 3.2;
    const base = O.tray.getWorldPosition(new THREE.Vector3()).add(V(0, 0.022, 0));
    for (let i = 0; i < 2; i++) {
      const sh = forms.sheets[i];
      sh.rest = forms.pile(base, i, 0.1);
      sh.fly({t0: W('zero', 'complaints') + i * 0.3, dur: 1.4, to: null, ease: 'float', lift: 0.5, spin: 0.5, sway: 0.2, away: V(0.8 + i * 0.4, 1.4, -1.2)});
    }
    // leaning back with the coffee
    const mugAt = O.mug.getWorldPosition(new THREE.Vector3());
    O.mug.visible = true;
    markAt(c13b + 0.03, 'steam', () => O.mug.getWorldPosition(new THREE.Vector3()).add(V(0, 0.13, 0)), {size: 76});
    act(s => {
      boss.torso.rotation.x = -0.12;
      const sip = smooth((s - (c13b + 0.2)) / 0.5);
      const cup = mugAt.clone().lerp(boss.faceCenter().add(V(0.05, -0.22, 0.2)), sip);
      O.mug.position.copy(O.group.worldToLocal(cup.clone()));
      boss.reachTo('L', cup.clone().add(V(0.06, 0.05, 0)));
    });
    at(B('zero') - 0.03, () => {
      sZero.node.opacity(1);
      return all(sZero.slam(), rig.shake(0.03, 0.2));
    });
    k.focus(() => boss.faceCenter(), 5);
    rig.set({pos: V(O.deskX - 0.4, OF + 1.28, O.deskZ + 2.5), target: V(O.deskX - 0.15, OF + 0.86, O.deskZ - 0.55), mm: 35, roll: 0});
    yield* rig.to({pos: V(O.deskX - 0.36, OF + 1.24, O.deskZ + 2.0), target: V(O.deskX - 0.15, OF + 0.88, O.deskZ - 0.55)}, until(c14), linear);
    O.mug.position.copy(mugAt);
  }

  // ================================================================ S15 MORAL: rolling her case out along the glass
  {
    offstage();
    hideUI();
    off = 0;
    mood('dusk');
    // the hall lights as a key from above her front (she walks west, toward the camera's side)
    hallFill.intensity = 1.5;
    hallFill.position.set(26, 24, 12);
    hallFill.target.position.set(36, 0, 19);
    const path = [V(37.6, 0, 18.4), V(22.0, 0, 19.9)];
    const t0 = c14 - 0.3;
    const pos = (s: number) => along(path, (s - t0) * 1.0);
    hr.express('happy');
    act(s => {
      const d = (s - t0) * 1.0;
      const {p, dir} = pos(s);
      const yaw = Math.atan2(dir.x, dir.z);
      hr.root.visible = true;
      hr.at(p.x, p.z, yaw);
      gait(hr, d, 1, {armR: false});
      const side = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(-0.42);
      heroCase.visible = true;
      heroCase.position.copy(p).add(side).add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(-0.12));
      heroCase.rotation.set(0, yaw, 0);
      hr.reachTo('R', heroCase.position.clone().add(V(0, 0.7, 0)));
      tail.rotation.set(0.12 + Math.sin(d * 8.5) * 0.08, 0, Math.sin(d * 4.2) * 0.08);
    });
    // other travellers heading out too, nearer the glass
    walker(folk[1].m, [V(39.0, 0, 21.4), V(20, 0, 22.0)], t0 - 1.2, 1.08, {roller: folk[1].roller});
    walker(folk[12].m, [V(43.0, 0, 21.0), V(20, 0, 21.8)], t0 - 1.0, 1.0);
    k.focus(() => hr.faceCenter(), 5);
    camAt(s => {
      const {p} = pos(s);
      return {pos: V(p.x - 3.5, 1.25, p.z - 3.3), target: V(p.x - 0.35, 0.5, p.z + 0.1)};
    }, 35);
    yield* waitFor(until(c15));
  }

  // ================================================================ S16 LOOP: back to the pier, the first frame
  {
    hideUI();
    // the last frame is story time -1/30: a looping player runs straight on into frame 0
    stagePier(-last - 1 / 30);
    camAt(cam1, 24);
    yield* waitFor(until(end));
  }
});
