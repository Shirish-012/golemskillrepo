// Look-dev bench for long-walk (not part of the episode): one held setup per look question.
// Render: node tools/render.mjs airlab --clean --expect <setups x 6 - 1>
import {makeScene2D} from '@motion-canvas/2d';
import {waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {MoodName, pickStyle} from '@kit/theme';
import {model} from '@kit/world/models';
import {toon} from '@kit/world/toon';
import {AIR, AIRFIELD, ROUTES, buildAirport, carSouth, route} from './airport';
import {runFrom} from './carousel';
import {Fidget, TRAVELLER_COUNT, bag, fidget, gait, handler, hero, manager, traveller} from './cast';
import {RouteLine} from './diagram';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ACCENT = '#FFD23F';

export default makeScene2D(function* (view) {
  const style = {...pickStyle('long-walk', {accent: ACCENT, sunAzim: AIR.sunAzim}), biome: AIRFIELD};
  const k = setupShort(view, {style, world: {mood: 'golden', shadowSize: 60}});
  const {world, rig} = k;
  const ap = buildAirport(world, ACCENT);
  console.log('routes', JSON.stringify(ROUTES()));

  // cast
  const {m: h, tail} = hero();
  const boss = manager();
  const crew = [0, 1, 2].map(i => handler(i));
  const people = Array.from({length: TRAVELLER_COUNT}, (_, i) => traveller(i));
  for (const c of [h, boss, ...crew, ...people.map(p => p.m)]) world.root.add(c.root);
  for (const p of people) if (p.roller) world.root.add(p.roller);

  // bags on carousel 4 (running) and the hero's yellow case
  const c4 = ap.carousels[3];
  c4.dist = runFrom(0, 0.45);
  c4.beacon = () => true;
  const colors = ['#3F6E8C', '#C8553D', '#2C3040', '#6A8F4E', '#8E3B6E', '#E0B13A', '#5B6577', '#2E6FA8', '#B85042', '#4A4F5E'];
  const kinds = ['case', 'duffel', 'softcase', 'case', 'roller', 'duffel', 'case', 'softcase', 'case', 'duffel'] as const;
  kinds.forEach((kind, i) => {
    const b = bag(kind, colors[i]);
    const lying = kind === 'case' || kind === 'softcase';
    c4.addBag(b, 2 + i * 2.6, {lane: (i % 3) * 0.08 - 0.08, yaw: (i % 2 ? 0.25 : -0.2), lie: lying ? Math.PI / 2 : 0, lift: lying ? 0.135 : 0});
  });
  const heroCase = bag('case', ACCENT, 2.4);
  c4.addBag(heroCase, 29.0, {lie: Math.PI / 2, lift: 0.135, yaw: 0.1});
  let story = 31;
  k.onFrame(t => ap.update(story + t * 0));

  // the tug and a cart in the make-up area
  const tug = model('veh-tug', {
    paint: toon('#F2C230', {shade: 'crisp', rim: 0.8}), seat: toon('#2C3040', {shade: 'crisp'}), trim: toon('#3D4252', {shade: 'crisp'}),
    lamp: toon('#FFF4D6', {shade: 'crisp', emissive: '#FFE7B0', emissiveIntensity: 0.6}), tyre: toon('#22232A', {shade: 'soft'}), rim: toon('#B9C0CC', {shade: 'crisp'}),
  }, {line: 2.2});
  const cart = model('veh-cart', {bed: toon('#5B6577', {shade: 'crisp', rim: 0.6}), frame: toon('#3D4252', {shade: 'crisp'}), canopy: toon('#2E6FA8', {shade: 'crisp', rim: 0.7}), tyre: toon('#22232A', {shade: 'soft'})}, {line: 2.2});
  world.root.add(tug, cart);
  tug.position.set(12, 0, AIR.hall.z0 - 9);
  tug.rotation.y = Math.PI / 2;
  cart.position.set(16.5, 0, AIR.hall.z0 - 9.2);
  cart.rotation.y = Math.PI / 2;

  k.start({captions: false, drift: 0});
  const hold = (frames = 6) => waitFor(frames / 30);
  const shot = (pos: THREE.Vector3Like, target: THREE.Vector3Like, mm: number, bokeh = 4) => {
    rig.set({pos, target, mm});
    k.focus(() => target, bokeh);
  };
  const mood = (m: MoodName) => {
    world.sunAzim = AIR.sunAzim;
    world.mood(m);
  };
  const hideAll = () => {
    for (const c of [h, boss, ...crew, ...people.map(p => p.m)]) c.root.visible = false;
    for (const p of people) if (p.roller) p.roller.visible = false;
  };
  const walker = (m: typeof h, x: number, z: number, yaw: number, d: number) => {
    m.root.visible = true;
    m.at(x, z, yaw);
    gait(m, d);
  };

  // 1. hook: down the pier, low, people walking toward the lens through the light bars
  mood('golden');
  hideAll();
  walker(h, -20, 1.2, Math.PI / 2, 3.1);
  tail.rotation.x = 0.15;
  h.express('determined');
  people.slice(0, 6).forEach((p, i) => {
    walker(p.m, -24 - i * 2.6, -2.5 + (i % 3) * 2.2, Math.PI / 2, 1.1 * i + 0.4);
    if (p.roller) {
      p.roller.visible = true;
      p.roller.position.set(-24 - i * 2.6 - 0.55, 0, -2.5 + (i % 3) * 2.2 - 0.3);
      p.roller.rotation.set(-0.6, -Math.PI / 2, 0, 'YXZ');
    }
  });
  shot(V(-13, 0.75, 0.8), V(-40, 1.6, 0.2), 24, 3);
  yield* hold();

  // 2. the office: the manager at the desk, backlit by the window
  hideAll();
  const O = ap.office;
  boss.root.visible = true;
  boss.at(O.deskX, O.deskZ - 0.95, 0, AIR.office.floor);
  boss.setPose('sit');
  boss.express('worried');
  O.deskLight.intensity = 3;
  shot(V(O.deskX - 0.4, AIR.office.floor + 1.25, O.deskZ + 2.5), V(O.deskX - 0.1, AIR.office.floor + 0.85, O.deskZ - 0.6), 35, 5);
  yield* hold();

  // 3. exterior: the terminal from the north-east, backlit planes, the long pier
  hideAll();
  shot(V(70, 34, -70), V(-30, 0, -10), 35, 0);
  yield* hold();

  // 4. the hall: a waiting crowd at carousel 1, the clock above
  const c1 = ap.carousels[0];
  const kinds2: Fidget[] = ['watch', 'cross', 'tap', 'hips', 'phone', 'cross', 'watch', 'shift', 'tap', 'cross', 'hips', 'watch', 'phone', 'shift'];
  people.forEach((p, i) => {
    const s = 7.2 + i * 1.32;
    const off = 0.95 + (i % 2) * 0.75;
    const {p: q, out} = c1.point(s);
    const at = q.clone().addScaledVector(out, off);
    p.m.root.visible = true;
    p.m.at(at.x, at.z, Math.atan2(-out.x, -out.z));
    fidget(p.m, 2 + i * 0.7, kinds2[i], i * 1.3);
    p.m.express(i % 3 === 0 ? 'annoyed' : i % 3 === 1 ? 'sleepy' : 'neutral');
  });
  h.root.visible = true;
  const hs = c1.point(15.5);
  h.at(hs.p.x + hs.out.x * 1.3, hs.p.z + hs.out.z * 1.3, Math.atan2(-hs.out.x, -hs.out.z));
  fidget(h, 3, 'cross');
  h.express('annoyed');
  ap.setClock(17 * 60 + 52.3);
  shot(V(19.5, 1.45, -1.2), V(14.6, 2.0, -11.5), 24, 3);
  yield* hold();

  // 5. carousel 4 running: bags riding, the hero's yellow case arriving
  hideAll();
  story = 33;
  shot(V(c4.cx + 3.2, 1.2, carSouth() + 3.0), V(c4.cx + 1.2, 0.45, carSouth() - 2.2), 35, 4);
  yield* hold();

  // 6. the make-up area: handlers loading bags onto the feed belt (from the apron side)
  hideAll();
  crew.forEach((c, i) => {
    c.root.visible = true;
    c.at(13 + i * 1.6, AIR.hall.z0 - 7.2 - (i % 2) * 0.8, Math.PI * 0.75 - i * 0.4);
    c.setPose(i === 1 ? 'carry' : 'hold');
    c.express('determined');
  });
  shot(V(20, 1.5, AIR.hall.z0 - 16), V(14, 1.2, AIR.hall.z0 - 6), 35, 3);
  yield* hold();

  // 7. the diagram: roofs off, the two routes drawn, high and steep
  hideAll();
  mood('day');
  for (const r of ap.roof) r.visible = false;
  const near = new RouteLine(route(1, 0), {width: 2.2, color: '#7CF0A6'});
  const far = new RouteLine(route(8, 3), {width: 2.2, color: ACCENT});
  world.root.add(near.group, far.group);
  near.draw(1);
  far.draw(1);
  shot(V(40, 210, 4), V(-40, 0, 0), 35, 0);
  yield* hold();
  near.group.visible = false;
  far.group.visible = false;
  for (const r of ap.roof) r.visible = true;

  // 8. the cast in a row on the hall floor (50 mm), facing the camera (south)
  mood('golden');
  const row = [h, boss, crew[0], ...people.slice(0, 5).map(p => p.m)];
  row.forEach((c, i) => {
    c.root.visible = true;
    c.at(24 + i * 1.05, 4, 0);
    c.setPose('rest');
    c.express('happy');
  });
  boss.setPose('rest');
  shot(V(27.7, 1.1, 10.5), V(27.7, 0.95, 4), 50, 2);
  yield* hold();

  // 9. the wall map: the manager reaching for the marker
  hideAll();
  boss.root.visible = true;
  boss.setPose('rest');
  const mark = O.mapAt(AIR.gateX[0], -AIR.pier.hw - 4);
  boss.at(AIR.office.x0 + 0.75, mark.z + 0.35, -Math.PI / 2, AIR.office.floor);
  boss.express('determined');
  boss.reachTo('R', mark.clone().add(V(0.08, 0, 0)));
  shot(V(AIR.office.x0 + 3.4, AIR.office.floor + 1.5, mark.z + 1.6), V(AIR.office.x0 + 0.2, AIR.office.floor + 1.55, mark.z - 0.2), 35, 4);
  yield* hold();
});
