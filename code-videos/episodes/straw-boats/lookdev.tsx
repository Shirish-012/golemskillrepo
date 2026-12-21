// Look-dev bench for straw-boats (not part of the episode): one held setup per look question.
// Render: node tools/render.mjs boatlab --clean --expect <7 setups x 6 - 1>
import {makeScene2D} from '@motion-canvas/2d';
import {waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {MoodName, pickStyle} from '@kit/theme';
import {RIVER, buildRiver} from './river';
import {FLEET, buildFleet} from './boats';
import {CAMP, buildCamp} from './camp';
import {BANK, buildBank} from './bank';
import {archer, caoCao, drawPose, fanUp, luSu, sailor, wineCup, zhouYu, zhuge} from './cast';
import {CABIN, buildCabin, robeSeated} from './cabin';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export default makeScene2D(function* (view) {
  const style = {...pickStyle('straw-boats', {accent: '#FF8A4C', sunAzim: 90}), biome: RIVER};
  const k = setupShort(view, {style, world: {mood: 'fog'}});
  const {world, rig} = k;
  const river = buildRiver(world);
  const fleet = buildFleet(world);
  const camp = buildCamp(world);
  const bank = buildBank(world);
  const glow = new THREE.DirectionalLight('#FFA860', 0);
  glow.position.set(0, 30, -120);
  glow.target.position.set(0, 0, -20);
  world.scene.add(glow, glow.target);

  const {m: zl} = zhuge();
  const zy = zhouYu();
  const cc = caoCao();
  const ls = luSu();
  const crew = [0, 1, 2].map(i => sailor(i));
  const arch = [0, 1].map(i => archer(i));
  for (const c of [zl, zy, cc, ls, ...crew, ...arch.map(a => a.m)]) world.root.add(c.root);
  let story = 27.5;
  fleet.clock = () => story;
  k.onFrame(t => {
    river.update(t);
    fleet.update(t);
    camp.update(t, world.camera);
    bank.willowUpdate(t);
    for (const b of bank.banners) b.update(t);
  });
  k.start({captions: false, drift: 0});
  const hold = (frames = 6) => waitFor(frames / 30);
  const shot = (pos: THREE.Vector3Like, target: THREE.Vector3Like, mm: number, bokeh = 4) => {
    rig.set({pos, target, mm});
    k.focus(() => target, bokeh);
  };
  const mood = (m: MoodName, az: number, fogDensity: number, fire: number, glowI: number) => {
    world.sunAzim = az;
    world.mood(m);
    river.fog.density = fogDensity;
    camp.fire = fire;
    glow.intensity = glowI;
  };

  // 1. hook: the hero boat's north side under fire, low over the water from the camp side
  mood('fog', 200, 1, 1, 0.9);
  story = 27.5;
  zl.root.visible = false;
  shot(V(-3, 0.95, -31), V(1.5, 0.75, -21), 24, 3);
  yield* hold();
  // 2. aerial: the line gliding west through the fog
  story = 19.5;
  shot(V(34, 24, 12), V(-6, 0, -22), 35, 0);
  yield* hold();
  // 3. the camp through the fog, seen from the line
  story = 27.5;
  shot(V(2, 1.3, -32), V(6, 5, -95), 35, 2);
  yield* hold();
  // 4. dawn: into the sunrise, the fleet bristling
  mood('dawn', 90, 0.25, 0.35, 0);
  story = 104;
  shot(V(-24, 0.7, -16), V(6, 1.6, -21), 24, 3);
  yield* hold();
  // 5. the pavilion, golden: over Zhuge Liang's shoulder to Zhou Yu
  mood('golden', -40, 0, 0, 0);
  fleet.window = [-1, -1];
  const P = BANK.pav;
  zl.root.visible = true;
  zl.at(P.x - 0.3, P.z + 0.55, Math.PI, BANK.dais);
  fanUp(zl);
  zy.at(P.x + 0.05, P.z - 1.45, 0, BANK.dais);
  zy.express('smug');
  zy.setPose('pointL');
  shot(V(P.x + 0.9, 1.6, P.z + 2.9), V(P.x - 0.05, 1.3, P.z - 1.2), 35, 5);
  yield* hold();
  // 6. the cast in a row in front of the pavilion (50 mm), facing the camera (south)
  const row = [zl, zy, ls, cc, crew[0], crew[1], arch[0].m];
  row.forEach((c, i) => {
    c.at(P.x - 3 + i * 1.0, P.z - 3.2, 0, 0);
    c.express('happy');
  });
  zl.setPose('rest');
  fanUp(zl);
  drawPose(arch[0].m);
  shot(V(P.x, 1.1, P.z + 4.5), V(P.x, 0.95, P.z - 3.2), 50, 2);
  yield* hold();
  // 6b/6c. close: Zhuge Liang, then Zhou Yu, front three-quarter (50 mm)
  shot(V(P.x - 2.75, 1.3, P.z - 1.25), V(P.x - 3, 1.12, P.z - 3.2), 50, 3);
  yield* hold();
  shot(V(P.x - 1.75, 1.45, P.z - 0.9), V(P.x - 2, 1.35, P.z - 3.2), 50, 3);
  yield* hold();
  // 7. Cao Cao on the command tower at night, torches either side
  mood('fog', 200, 0.6, 1, 0);
  for (const L of camp.lights) L.intensity = 9;
  cc.at(CAMP.towerX, camp.deck.z + 0.6, 0, camp.deck.y);
  cc.express('worried');
  shot(V(CAMP.towerX + 1.2, camp.deck.y + 1.5, camp.deck.z + 7), V(CAMP.towerX, camp.deck.y + 1.1, camp.deck.z + 0.6), 50, 6);
  yield* hold();
  // 8. the cabin: Zhuge Liang seated with a cup, Lu Su cowering, the lamp, tips through the roof
  for (const L of camp.lights) L.intensity = 0;
  mood('fog', 200, 1, 1, 0.9);
  story = 28.7;
  fleet.window = [8, 12];
  const hero = fleet.boats[FLEET.hero].inner;
  const cabin = buildCabin();
  hero.add(cabin.group);
  k.onFrame(t => cabin.update(t));
  hero.add(zl.root, ls.root);
  zl.at(CABIN.seatZhuge.x, CABIN.seatZhuge.z, 0, CABIN.seatZhuge.y);
  zl.setPose('sit');
  robeSeated(zl);
  fanUp(zl, 0.8);
  zl.express('smug');
  const cup = wineCup();
  zl.hands.L.add(cup);
  ls.at(CABIN.seatGuest.x, CABIN.seatGuest.z, 0.5, CABIN.seatGuest.y);
  ls.setPose('sit');
  robeSeated(ls);
  ls.express('worried');
  const camL = V(0.55, 1.55, 2.75);
  const tgtL = V(-0.15, 1.45, 0.25);
  const M = fleet.matrix(FLEET.hero, story);
  shot(camL.clone().applyMatrix4(M), tgtL.clone().applyMatrix4(M), 35, 4);
  yield* hold();
});
