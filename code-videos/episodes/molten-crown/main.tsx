// Why a Wet Hand Survives Molten Iron (Short, 40 s). GOLDEN HOUR castle courtyard with a story
// cast (no host): a king, his knights, the royal smith, the court, and a farmer with a bucket.
// Every cut, move and pop is keyed to narration beats in timeline.json.
//
//   S1   hook      50 mm push on the iron curtain; the crown glints between the streams
//   S2   rule      50 mm on the king: he decrees, points; punch-in on "king"
//   S3   promise   85 mm low on a bucket carried up the path (no face yet); a drop on "water"
//   S4   knights   24 mm from INSIDE the shrine, through the iron: knights step up, flinch, back off
//   S5   smith     35 mm low: the smith strides up, shocks on "backed", runs on "faster"
//   S6   farmer    24 mm low chase behind the farmer walking into the glow (into the sun)
//   S7a  dip       85 mm: hand into the bucket on "dipped" (splash)
//   S7b  laugh     35 mm: the court laughs
//   S8   reach     50 mm 3/4 behind: he steps up and reaches through; slow motion, sparks, steam
//   S9a  pull      85 mm side: he pulls the crown out through the iron
//   S9b  unhurt    35 mm front: crown raised, the court gasps
//   S10  name      50 mm arc: LEIDENFROST stamp
//   S11a 1500      85 mm on the iron: board flips 1500°C
//   S11b steam     85 mm on his hand: steam; burst on "flashes"; lens dive into the skin
//   S12  cushion   macro cutaway (skin / steam / iron), pins; the cushion thins on "split"
//   S13  pan       85 mm: water drops dance on a hot skillet; golden hour sinks into dusk
//   S14  king      85 mm: the old king smiles
//   S15  loop      50 mm push on the curtain at dusk, the farmer crowned, the court bowing
import {Node, Rect, Txt, makeScene2D} from '@motion-canvas/2d';
import {ThreadGenerator, all, chain, createRef, easeInOutCubic, easeInOutSine, easeOutBack, easeOutCubic, spawn, tween, useRandom, useTime, waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {FONTS, pickStyle} from '@kit/theme';
import {tick} from '@kit/tick';
import {TimelineData, untilTime} from '@kit/timeline';
import {FlipBoard} from '@kit/ui/flip';
import {Pin, stamp} from '@kit/ui/ink';
import {Mascot} from '@kit/world/mascot';
import {TimeWarp} from '@kit/world/molten';
import {toon} from '@kit/world/toon';
import {buildMacro} from './macro';
import {V, buildStage} from './stage';
import timeline from './timeline.json';

const CREAM = '#FFF4DE';
const INK = '#1E1A2B';

let steamMat: THREE.Material | null = null;
const liveSteam = new Set<THREE.Group>();
/** Remove every puff still rising (call at a cut). */
function clearSteam() {
  for (const g of liveSteam) g.removeFromParent();
  liveSteam.clear();
}
/** Rising steam: soft white balls that lift, swell and fade (deterministic). */
function* steam(parent: THREE.Object3D, at: THREE.Vector3Like, n = 5, size = 0.05, duration = 1.0, rise = 0.35): ThreadGenerator {
  const rnd = useRandom();
  const g = new THREE.Group();
  g.position.set(at.x, at.y, at.z);
  parent.add(g);
  liveSteam.add(g);
  const mat = (steamMat ??= toon('#F6F4FF', {shade: 'soft', rim: 0.8, low: 0.75, emissive: '#F6F4FF', emissiveIntensity: 0.6}));
  const balls = Array.from({length: n}, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat);
    g.add(m);
    return {m, dx: (rnd.nextFloat() - 0.5) * 0.12, dz: (rnd.nextFloat() - 0.5) * 0.12, up: rise * (0.6 + rnd.nextFloat() * 0.8), r: size * (0.6 + rnd.nextFloat() * 0.7), d: rnd.nextFloat() * 0.25};
  });
  yield* tween(duration, v => {
    for (const b of balls) {
      const u = THREE.MathUtils.clamp((v - b.d) / (1 - b.d), 0, 1);
      const e = easeOutCubic(u);
      b.m.position.set(b.dx * e * 2, b.up * e, b.dz * e * 2);
      b.m.scale.setScalar(Math.max(0.0001, b.r * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.7 + 0.6 * e)));
    }
  });
  liveSteam.delete(g);
  g.removeFromParent();
}

/** Straight path with the same easing as Mascot.walkTo, so cameras can follow a walk exactly. */
const path = (a: THREE.Vector3, b: THREE.Vector3, t0: number, dur: number) => (t: number) =>
  a.clone().lerp(b, easeInOutCubic(THREE.MathUtils.clamp((t - t0) / dur, 0, 1)));

export default makeScene2D(function* (view) {
  const style = pickStyle('molten-crown', {biome: 'coast', sunAzim: -10, accent: '#8EE8FF'});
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
  const c1 = tl.line('rule').start - 0.12;
  const c2 = tl.line('promise').start - 0.12;
  const c3 = tl.line('knights').start - 0.12;
  const c4 = tl.line('smith').start - 0.12;
  const c5 = tl.line('farmer').start - 0.12;
  const c6 = tl.line('dip').start - 0.12;
  const c6b = W('dip', 'the') - 0.12;
  const c7 = tl.line('reach').start - 0.12;
  const c8 = tl.line('grab').start - 0.1;
  const c8b = W('grab', 'not') - 0.12;
  const c9 = tl.line('name').start - 0.15;
  const c10 = tl.line('mech').start - 0.12;
  const c10b = W('mech', 'the') - 0.12;
  const c11 = tl.line('cushion').start - 0.12;
  const c12 = tl.line('pan').start - 0.12;
  const c13 = tl.line('king').start - 0.12;
  const c14 = tl.line('loop').start - 0.12;
  const end = tl.duration + 0.3;

  // ---------------------------------------------------------------- stage
  // slow motion while the hand goes through the iron and comes back out with the crown
  const tIn = B('reached') + 0.5; // the hand crosses the curtain
  const tOut = B('pulled') + 0.3; // the crown comes out
  const warp = new TimeWarp(
    [
      [0, 1],
      [B('reached') - 0.25, 1],
      [B('reached') + 0.15, 0.22],
      [B('pulled') + 0.1, 0.22],
      [B('pulled') + 0.6, 1],
    ],
    end + 1,
  );
  const st = buildStage(k, {warp});
  const {court} = st;
  const {hero, king, knights, smith, nobles} = st.cast;
  const crown = st.props.crown;
  const curtain = court.shrine.curtain;
  const macro = buildMacro(world.root, V(0, -40, 0));
  const fill = new THREE.PointLight('#FFB27A', 0, 4.5, 0);
  fill.position.set(0.2, 1.7, 3.3);
  world.root.add(fill);
  let lights = 0;
  type PierceMode = 'none' | 'arm' | 'crown';
  let pierceMode: PierceMode = 'none';
  k.onFrame(t => st.update(t, lights));
  k.onFrame(t => {
    macro.update(t);
    if (pierceMode === 'arm') curtain.pierce(st.elbowW(hero, 'R'), st.handW(hero, 'R'), 0.085, 1);
    else if (pierceMode === 'crown') {
      // the hole follows whichever crosses the sheet: the crown's band (wide) or the arm
      const c = crown.getWorldPosition(new THREE.Vector3()).add(V(0, 0.1, 0));
      if (Math.abs(c.z) < 0.32) curtain.pierce(c.clone().add(V(0, 0, 0.2)), c.clone().add(V(0, 0, -0.2)), 0.25, 1);
      else curtain.pierce(st.elbowW(hero, 'R'), st.handW(hero, 'R'), 0.085, 1);
    } else curtain.pierce(null, null);
  });
  // sparks where the hand goes in and where the crown comes out (flow time: they fly in slow motion)
  const hit = (t: number, n: number, p: THREE.Vector3, size = 1) =>
    court.sparks.burst(warp.warp(t), n, {at: () => p, dir: V(0, 0.55, 1), spread: 1.1, speed: [1.2, 3.0], life: [0.5, 1.1], floor: 0.012, size});
  hit(tIn, 46, V(0.08, 0.86, 0.04));
  hit(tOut, 60, V(0.08, 0.95, 0.06), 1.2);

  // ---------------------------------------------------------------- blocking at frame 0
  const faceShrine = (x: number, z: number) => Math.atan2(-x, 0.6 - z);
  const spot = (m: Mascot, x: number, z: number) => m.at(x, z, faceShrine(x, z));
  spot(knights[0], -1.75, 3.7);
  spot(knights[1], -1.05, 4.4);
  spot(smith, 1.9, 5.8);
  hero.at(0.05, 40, Math.PI);
  hero.setPose('carry');
  for (const m of st.cast.all) spawn(m.idle());

  // ---------------------------------------------------------------- 2D layers
  const board = createRef<FlipBoard>();
  k.layers.top.add(<FlipBoard ref={board} style={style} value={'      '} y={frame.topY} label={'molten iron'} opacity={0} scale={frame.boardScale * 0.82} />);
  const leiden = stamp('Leidenfrost', {style, size: 92, rotation: -6, sub: 'effect', color: style.accent});
  k.layers.ui.add(leiden.node);
  leiden.node.y(-560);
  const note = createRef<Txt>();
  k.layers.top.add(
    <Txt ref={note} text={"don't try this at home"} fontFamily={FONTS.hand} fontWeight={700} fontSize={66} fill={CREAM} stroke={INK} lineWidth={12} strokeFirst rotation={-4} y={frame.topY + 10} opacity={0} />,
  );
  const pins = {
    iron: createRef<Pin>(),
    steam: createRef<Pin>(),
    skin: createRef<Pin>(),
  };
  k.layers.ui.add(<Pin ref={pins.iron} rig={rig} at={() => macro.point('iron')} label={'IRON'} sub={'1500°C'} tag={[-235, -700]} />);
  k.layers.ui.add(<Pin ref={pins.steam} rig={rig} at={() => macro.point('steam')} label={'STEAM'} sub={'a cushion'} tag={[255, -500]} />);
  k.layers.ui.add(<Pin ref={pins.skin} rig={rig} at={() => macro.point('skin')} label={'SKIN'} sub={'stays cool'} tag={[-245, 80]} />);
  /** A four-point glint over a world point (the crown catching the light). */
  const glint = (p: () => THREE.Vector3, size = 210) =>
    spawn(function* () {
      const n = createRef<Node>();
      k.layers.fx.add(
        <Node ref={n} scale={0} rotation={-25} position={() => rig.project(p())}>
          <Rect width={size} height={size * 0.1} radius={size} fill={'#FFF8E6'} shadowBlur={40} shadowColor={'#FFC24A'} />
          <Rect width={size * 0.1} height={size} radius={size} fill={'#FFF8E6'} shadowBlur={40} shadowColor={'#FFC24A'} />
          <Rect width={size * 0.5} height={size * 0.06} radius={size} rotation={45} fill={'#FFF8E6'} opacity={0.8} />
          <Rect width={size * 0.06} height={size * 0.5} radius={size} rotation={45} fill={'#FFF8E6'} opacity={0.8} />
        </Node>,
      );
      yield* all(n().rotation(20, 0.42, t => t), chain(n().scale(1, 0.12, easeOutBack), waitFor(0.14), n().scale(0, 0.16)));
      n().remove();
    });

  k.start({drift: 0.03});

  // ================================================================ S1 HOOK
  const crownTop = () => crown.getWorldPosition(new THREE.Vector3()).add(V(0.05, 0.2, 0.05));
  rig.set({pos: V(0.32, 1.02, 4.6), target: V(0, 0.95, -0.32), mm: 50});
  k.focus(() => V(0, 0.95, -0.32), 5);
  at(B('crown') - 0.08, () => {
    glint(crownTop);
    spawn(rig.punchIn(0.05, 0.2, true));
  });
  yield* rig.to({pos: V(0.14, 0.97, 3.0), target: V(0, 0.95, -0.32), mm: 50}, until(c1), t => t);

  // ================================================================ S2 RULE: the king decrees
  {
    clearSteam();
    king.root.updateMatrixWorld(true);
    const kf = king.faceCenter();
    const yaw = court.throne.yaw;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    const side = V(Math.cos(yaw), 0, -Math.sin(yaw));
    const camA = kf.clone().addScaledVector(fwd, 3.2).addScaledVector(side, -0.95).add(V(0, -0.22, 0));
    const camB = kf.clone().addScaledVector(fwd, 2.8).addScaledVector(side, -0.8).add(V(0, -0.2, 0));
    const aim = kf.clone().add(V(0, -0.3, 0));
    rig.set({pos: camA, target: aim, mm: 50});
    k.focus(() => king.faceCenter(), 7);
    spawn(king.say(tl.line('rule').end - B('rule') - 0.1));
    at(B('bare') - 0.15, () => {
      spawn(king.pose('pointL', 0.4, easeOutBack, {arms: true}));
      spawn(king.headTo(0.38, 0.05, 0, 0.35));
    });
    at(B('king') - 0.03, () => {
      spawn(rig.punchIn(0.08, 0.18, true));
      spawn(rig.shake(0.025, 0.25));
    });
    yield* rig.to({pos: camB, target: aim, mm: 50}, until(c2), easeInOutSine);
  }

  // ================================================================ S3 PROMISE: a bucket on the path
  {
    clearSteam();
    king.setPose('sit');
    const a = V(0.05, 0, 17.6);
    const b = V(0.0, 0, 13.6);
    const walk = path(a, b, c2, until(c3) + 0.9);
    hero.at(a.x, a.z, Math.PI);
    hero.setPose('carry');
    spawn(hero.walkTo(b.x, b.z, until(c3) + 0.9, false, {end: null}));
    const bucketAt = () => st.props.bucket.group.getWorldPosition(new THREE.Vector3()).add(V(0, 0.16, 0));
    k.focus(bucketAt, 9);
    at(B('water') - 0.05, () => steam(world.root, bucketAt().add(V(0, 0.04, 0)), 4, 0.025, 0.5, 0.12));
    at(B('water') - 0.02, () => {
      spawn(rig.punchIn(0.04, 0.16, true));
    });
    yield* rig.follow(walk, V(-0.34, 0.34, 1.55), until(c3), {snap: true, lag: 0.25, lookAt: V(-0.22, 0.3, -3)});
  }

  // ================================================================ S4 KNIGHTS: seen from inside the shrine, through the iron
  {
    clearSteam();
    knights[0].at(-0.55, 3.35, Math.PI);
    knights[1].at(0.55, 3.45, Math.PI);
    knights.forEach(m => m.express('determined'));
    rig.set({pos: V(0.12, 1.22, 5.15), target: V(0.0, 1.0, 0.0), mm: 35});
    k.focus(() => knights[1].headTop(), 3);
    at(B('knights') - 0.1, () => {
      spawn(knights[0].walkTo(-0.42, 1.3, 0.95));
      spawn(knights[1].walkTo(0.42, 1.38, 0.95));
    });
    at(B('backed') - 0.05, () => {
      for (const [i, m] of knights.entries()) {
        m.express('shock');
        spawn(
          (function* () {
            yield* m.pose('shield', 0.2, easeOutBack);
            yield* m.walkTo(i ? 0.68 : -0.66, 2.95, 0.6, false, {backward: true, end: null});
          })(),
        );
      }
      spawn(rig.shake(0.02, 0.2));
    });
    yield* rig.to({pos: V(0.12, 1.18, 4.75), target: V(0.0, 1.0, 0.0), mm: 35}, until(c4), easeInOutSine);
  }

  // ================================================================ S5 SMITH: strides up, backs off faster
  {
    clearSteam();
    knights.forEach((m, i) => {
      m.setPose('rest');
      m.express('worried');
      spot(m, i ? -1.05 : -1.75, i ? 4.4 : 3.7);
    });
    smith.at(0.3, 3.9, Math.PI);
    smith.express('determined');
    rig.set({pos: V(0.55, 0.6, 0.3), target: V(0.17, 1.05, 2.0), mm: 24});
    k.focus(() => smith.faceCenter(), 4);
    at(B('smith') - 0.25, () => smith.walkTo(0.15, 2.0, 0.65, false, {end: 'hips'}));
    at(W('smith', 'backed') - 0.04, () => {
      spawn(smith.react('shock', 0.25));
      spawn(smith.pose('shield', 0.2, easeOutBack, {arms: true}));
    });
    at(B('faster') - 0.08, () => smith.walkTo(1.9, 7.2, 0.6, true, {end: null}));
    // the farmer is already on his way, far up the path
    const a6 = V(0.12, 0, 6.6);
    hero.at(0.14, 9.2, Math.PI);
    at(c5 - 1.0, () => hero.walkTo(a6.x, a6.z, 1.0 + 0.02, false, {end: null}));
    yield* rig.to({pos: V(0.52, 0.6, 0.4), target: V(0.17, 1.05, 2.0), mm: 24}, until(c5), easeInOutSine);
  }

  // ================================================================ S6 FARMER: walks into the glow
  {
    clearSteam();
    smith.setPose('rest');
    smith.express('worried');
    spot(smith, 2.0, 5.9);
    const a = V(0.12, 0, 6.6);
    const b = V(0.0, 0, 2.2);
    const dur = c6 - c5 + 0.25;
    hero.at(a.x, a.z, Math.PI);
    hero.express('neutral');
    spawn(hero.walkTo(b.x, b.z, dur, false, {end: null}));
    const walk = path(a, b, c5, dur);
    k.focus(() => hero.headTop(), 3);
    // the court turns to look at the newcomer
    at(B('farmer'), () => {
      for (const [i, m] of nobles.entries()) spawn(m.glance(i % 2 ? 0.6 : -0.6, 0.1, 0.3));
    });
    // camera on the sun side (left), so his long shadow rakes away to the right, not at the lens
    yield* rig.follow(walk, V(-0.62, 0.55, 2.45), until(c6), {snap: true, lag: 0.3, lookAt: V(0.12, 0.7, -6), offsetTo: V(-0.55, 0.55, 2.15)});
  }

  // ================================================================ S7a DIP: hand into the bucket
  {
    clearSteam();
    hero.at(0, 2.2, Math.PI);
    hero.setPose('carry');
    hero.express('determined');
    // the arms are 0.36 m long: he lifts the bucket to his chest and leans in to reach the water
    hero.torso.rotation.x = 0.22;
    st.ik('L', () => st.heroLocal(0.02, 0.78, 0.31));
    const above = () => st.water().add(V(0, 0.17, 0.01));
    const inside = () => st.water().add(V(0, -0.035, 0));
    const lifted = () => st.heroLocal(-0.1, 0.92, 0.24);
    let dip = 0;
    let lift = 0;
    st.ik('R', () => above().lerp(inside(), dip).lerp(lifted(), lift));
    at(B('dipped') - 0.17, () => tween(0.17, v => (dip = easeInOutCubic(v))));
    at(B('dipped'), () => {
      spawn(steam(world.root, st.water().add(V(0, 0.03, 0)), 5, 0.028, 0.5, 0.16));
      st.setWet(1);
    });
    at(B('dipped') + 0.42, () => tween(0.32, v => (lift = easeInOutCubic(v))));
    rig.set({pos: V(0.95, 1.05, 0.85), target: V(0.0, 0.8, 1.95), mm: 35});
    k.focus(() => st.water(), 5);
    yield* rig.to({pos: V(0.88, 1.04, 0.95), target: V(0.0, 0.8, 1.95), mm: 35}, until(c6b), easeInOutSine);
  }

  // ================================================================ S7b LAUGH: the court
  {
    clearSteam();
    rig.set({pos: V(1.05, 1.3, 1.25), target: V(2.75, 0.95, 4.3), mm: 35});
    k.focus(() => V(2.6, 1.1, 3.8), 3);
    const laughers: Mascot[] = [...nobles, smith, ...knights];
    for (const [i, m] of laughers.entries()) {
      at(W('dip', 'the') + i * 0.05, () => {
        spawn(m.pose('belly', 0.28, easeOutBack, {arms: true}));
        spawn(m.laugh(c7 - W('dip', 'the') + 0.2, 0.8 + (i % 3) * 0.2));
      });
    }
    yield* rig.to({pos: V(1.0, 1.28, 1.45), target: V(2.75, 0.95, 4.3), mm: 35}, until(c7), easeInOutSine);
  }

  // ================================================================ S8 REACH: through the iron
  {
    clearSteam();
    for (const m of [...nobles, smith, ...knights]) {
      m.setPose('rest');
      m.express('neutral');
    }
    st.ik('L', null);
    st.ik('R', null);
    hero.torso.rotation.x = 0;
    const a = V(0, 0, 2.2);
    const b = V(0.06, 0, 0.36);
    hero.at(a.x, a.z, Math.PI);
    hero.setPose('carry');
    spawn(hero.walkTo(b.x, b.z, 0.95, false, {end: null}));
    const walk = path(a, b, c7, 0.95);
    at(B('reached') - 0.1, () => hero.pose('reach', 1.05, easeInOutSine));
    pierceMode = 'arm';
    k.focus(() => st.handW(hero, 'R'), 5);
    at(tIn - 0.05, () => {
      spawn(k.flash('#FFD9A0', 0.3, 0.18));
      for (let i = 0; i < 4; i++)
        spawn(
          (function* () {
            yield* waitFor(i * 0.22);
            yield* steam(world.root, st.handW(hero, 'R').add(V(0, 0.02, 0.12)), 4, 0.045, 1.0, 0.4);
          })(),
        );
    });
    at(B('reached') + 0.35, () => note().opacity(1, 0.25));
    yield* rig.follow(walk, V(1.0, 1.22, 1.9), until(c8), {snap: true, lag: 0.3, lookAt: V(-0.1, 0.92, -0.42), offsetTo: V(0.82, 1.12, 1.55)});
  }

  // ================================================================ S9a PULL: the crown comes out through the iron
  {
    clearSteam();
    note().opacity(0);
    pierceMode = 'crown';
    st.setCrown('handR', 1);
    hero.root.updateMatrixWorld(true);
    const h0 = st.handW(hero, 'R');
    // he draws the crown back through the sheet and holds it out to his right as he steps back
    // (anywhere in front of him it would hide behind his head)
    let sweep = 0;
    st.ik('R', () => h0.clone().lerp(st.heroLocal(-0.47, 0.93, 0.16), sweep));
    at(B('pulled') - 0.04, () => tween(0.55, v => (sweep = easeInOutCubic(v))));
    at(B('pulled') + 0.08, () => hero.walkTo(0.06, 0.82, 0.5, false, {backward: true, end: null}));
    rig.set({pos: V(1.25, 0.55, 2.0), target: V(0.4, 0.95, 0.4), mm: 35});
    k.focus(() => crown.getWorldPosition(new THREE.Vector3()), 7);
    at(B('pulled') + 0.48, () => glint(() => crown.getWorldPosition(new THREE.Vector3()).add(V(0.06, 0.2, 0.06)), 190));
    for (let i = 0; i < 3; i++) at(B('pulled') + 0.3 + i * 0.25, () => steam(world.root, crown.getWorldPosition(new THREE.Vector3()).add(V(0, 0.1, 0)), 5, 0.05, 1.0, 0.45));
    yield* rig.to({pos: V(1.2, 0.56, 1.88), target: V(0.4, 0.95, 0.4), mm: 35}, until(c8b), easeInOutSine);
  }

  // ================================================================ S9b UNHURT: crown raised, the court gasps
  {
    clearSteam();
    pierceMode = 'none';
    st.ik('R', null);
    st.setCrown('hands');
    st.holdBucket(false);
    st.props.bucket.group.position.set(-0.6, 0, 1.15);
    st.props.bucket.group.rotation.set(0, 0.4, 0);
    hero.at(0.05, 0.95, 0);
    hero.setPose('hold');
    hero.express('happy');
    rig.set({pos: V(0.42, 1.12, 3.75), target: V(0.05, 0.98, 0.95), mm: 50});
    k.focus(() => hero.faceCenter(), 3);
    at(B('unhurt') - 0.05, () => spawn(rig.punchIn(0.05, 0.18, true)));
    for (const [i, m] of [...nobles, smith, ...knights].entries()) at(B('unhurt') + 0.05 + i * 0.04, () => m.react('shock', 0.18));
    // a little steam off his wet hands, outside the crown and below his face
    for (let i = 0; i < 4; i++) at(c8b + 0.1 + i * 0.32, () => steam(world.root, st.handW(hero, i % 2 ? 'L' : 'R').add(V(i % 2 ? 0.08 : -0.08, 0, 0.06)), 2, 0.032, 0.8, 0.18));
    yield* rig.to({pos: V(0.4, 1.1, 3.55), target: V(0.05, 0.98, 0.95), mm: 50}, until(c9), easeInOutSine);
  }

  // ================================================================ S10 NAME: the Leidenfrost effect
  {
    clearSteam();
    hero.setPose('hold');
    rig.set({pos: V(-1.25, 1.05, 3.35), target: V(0.05, 1.05, 0.95), mm: 50});
    k.focus(() => hero.faceCenter(), 4);
    at(B('named') - 0.08, () => {
      spawn(function* () {
        yield* leiden.slam();
        spawn(rig.shake(0.04, 0.22));
      });
    });
    yield* rig.to({pos: V(-0.6, 1.02, 3.45), target: V(0.05, 1.05, 0.95), mm: 50}, until(c10), easeInOutSine);
  }

  // ================================================================ S11a 1500 °C: the iron itself
  {
    clearSteam();
    leiden.node.opacity(0);
    hero.at(0.05, 1.35, 0);
    board().opacity(1);
    board().scale(frame.boardScale * 0.82);
    spawn(board().scale(frame.boardScale, 0.3, easeOutBack));
    // from the side, clear of the farmer: the upper curtain pouring over the lip
    rig.set({pos: V(-1.25, 1.5, 1.75), target: V(0.12, 1.42, 0), mm: 85});
    k.focus(() => V(0.12, 1.42, 0), 6);
    at(B('num') - 0.02, () => board().flipTo('1500°C', 0.07, 0.05, 6));
    yield* rig.to({pos: V(-1.1, 1.48, 1.6), target: V(0.12, 1.4, 0), mm: 85}, until(c10b), easeInOutSine);
  }

  // ================================================================ S11b STEAM: off his skin, then dive in
  {
    clearSteam();
    // he raises his right palm beside his face and watches it steam; the crown hangs from his left
    board().opacity(0);
    st.setCrown('handL');
    hero.setPose('rest');
    hero.express('happy');
    hero.head.rotation.set(0.16, -0.42, 0);
    const palm = st.heroLocal(-0.36, 0.92, 0.18);
    st.ik('R', () => palm);
    const hand = () => st.handW(hero, 'R');
    st.setWet(0.6);
    rig.set({pos: st.heroLocal(-0.32, 1.12, 1.6), target: st.heroLocal(-0.14, 0.98, 0.15), mm: 35});
    k.focus(() => palm, 6);
    for (let i = 0; i < 6; i++) at(c10b + 0.05 + i * 0.3, () => steam(world.root, hand().add(V(0, 0.05, 0)), 3, 0.03, 0.9, 0.3));
    at(B('flash') - 0.04, () => {
      spawn(steam(world.root, hand().add(V(0, 0.04, 0.02)), 9, 0.045, 1.0, 0.4));
      spawn(rig.punchIn(0.06, 0.15, true));
      st.setWet(0.15);
    });
    const dive = c11 - 0.5;
    yield* rig.to({pos: st.heroLocal(-0.3, 1.1, 1.42), target: st.heroLocal(-0.14, 0.98, 0.15), mm: 35}, until(dive), easeInOutSine);
    yield* rig.dive(palm.clone().add(V(0.0, 0.02, 0.02)), until(c11));
  }

  // ================================================================ S12 CUSHION: the cutaway
  {
    clearSteam();
    board().opacity(0);
    macro.state.steam = 0.12;
    const focus = macro.point('center');
    const shot = macro.shot();
    k.focus(() => focus, 2);
    at(B('cushion') - 0.12, () => tween(0.65, v => (macro.state.steam = 0.12 + 0.88 * easeOutCubic(v))));
    at(c11 + 0.55, () => pins.iron().pop());
    at(B('cushion') + 0.25, () => pins.steam().pop());
    at(W('cushion', 'holds'), () => pins.skin().pop());
    at(B('split') - 0.05, () => {
      spawn(tween(0.9, v => (macro.state.thin = easeInOutSine(v))));
      spawn(rig.punchIn(0.05, 0.2, true));
    });
    yield* rig.emerge(shot, 0.8);
    yield* rig.to(macro.shot(0.3), until(c12), easeInOutSine);
  }

  // ================================================================ S13 PAN: water dances on a hot pan
  {
    clearSteam();
    for (const p of Object.values(pins)) p().hideNow();
    st.startPan(c12 - 0.1);
    const pc = st.panCenter();
    rig.set({pos: pc.clone().add(V(0.42, 0.62, 0.55)), target: pc.clone().add(V(0, -0.07, 0)), mm: 50});
    k.focus(() => pc, 9);
    spawn(function* () {
      yield* waitFor(0.15);
      yield* all(world.toMood('dusk', 2.2), tween(2.2, u => (lights = easeInOutSine(u))));
      lights = 1;
    });
    at(B('dances') - 0.03, () => rig.punchIn(0.05, 0.2, true));
    yield* rig.to({pos: pc.clone().add(V(0.37, 0.56, 0.48)), target: pc.clone().add(V(0, -0.07, 0)), mm: 50}, until(c13), easeInOutSine);
  }

  // ================================================================ S14 KING: he smiles
  {
    clearSteam();
    king.setPose('sit');
    king.express('neutral');
    king.root.updateMatrixWorld(true);
    const kf = king.faceCenter();
    const yaw = court.throne.yaw;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw));
    const side = V(Math.cos(yaw), 0, -Math.sin(yaw));
    rig.set({pos: kf.clone().addScaledVector(fwd, 3.6).addScaledVector(side, -0.6).add(V(0, -0.08, 0)), target: kf.clone().add(V(0, -0.17, 0)), mm: 70});
    k.focus(() => king.faceCenter(), 9);
    at(B('smiled') - 0.05, () => {
      king.express('happy');
      spawn(king.headTo(0, 0.12, 0, 0.35));
    });
    yield* rig.to({pos: kf.clone().addScaledVector(fwd, 3.3).addScaledVector(side, -0.55).add(V(0, -0.08, 0)), target: kf.clone().add(V(0, -0.17, 0)), mm: 70}, until(c14), easeInOutSine);
  }

  // ================================================================ S15 LOOP: dusk, the court bows to the crowned farmer
  {
    clearSteam();
    st.setCrown('head');
    st.ik('R', null);
    hero.at(0.05, 1.3, 0);
    hero.setPose('rest');
    hero.head.rotation.set(0, 0, 0);
    hero.express('happy');
    st.setWet(0);
    // the court lines the path in two rows, turned to him
    const aisle: [Mascot, number, number][] = [
      [knights[0], -0.72, 2.6],
      [knights[1], 0.72, 2.6],
      [nobles[3], -0.8, 3.5],
      [smith, 0.8, 3.5],
      [nobles[4], -0.88, 4.4],
      [nobles[2], 0.88, 4.4],
      [nobles[0], -0.95, 5.3],
      [nobles[1], 0.95, 5.3],
    ];
    for (const [i, [m, x, z]] of aisle.entries()) {
      m.at(x, z, Math.atan2(0.05 - x, 1.3 - z));
      m.setPose('rest');
      m.express('happy');
      at(c14 + 0.05 + i * 0.07, () => m.lean(0.42, 0.55));
    }
    fill.intensity = 0.9;
    rig.set({pos: V(0.0, 1.05, 9.2), target: V(0.03, 1.08, 1.3), mm: 50});
    k.focus(() => hero.faceCenter(), 4);
    at(B('understands') - 0.05, () => {
      spawn(rig.punchIn(0.06, 0.22, true));
      glint(() => crown.getWorldPosition(new THREE.Vector3()).add(V(0.05, 0.16, 0.05)), 150);
    });
    yield* rig.to({pos: V(0.0, 1.02, 6.9), target: V(0.03, 1.1, 1.3), mm: 50}, until(end), t => t);
  }
  void tick;
});
