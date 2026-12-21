// Look-dev bench for molten-crown (not part of the episode): one held setup per look question.
// Render: node tools/render.mjs courtlab --clean --expect <6 x setups - 1>
import {makeScene2D} from '@motion-canvas/2d';
import {waitFor} from '@motion-canvas/core';
import * as THREE from 'three';
import {setupShort} from '@kit/video';
import {pickStyle} from '@kit/theme';
import {Mascot} from '@kit/world/mascot';
import {V, buildStage} from './stage';

export default makeScene2D(function* (view) {
  const style = pickStyle('molten-crown', {biome: 'coast', sunAzim: -10, accent: '#8EE8FF'});
  const k = setupShort(view, {style, world: {mood: 'golden'}});
  const {world, rig} = k;
  const st = buildStage(k);
  const {hero, king, knights, smith, nobles} = st.cast;
  let pierce = false;
  k.onFrame(t => st.update(t, 0));
  k.onFrame(() => {
    const c = st.court.shrine.curtain;
    if (pierce) c.pierce(st.elbowW(hero, 'R'), st.handW(hero, 'R'), 0.085, 1);
    else c.pierce(null, null);
  });
  k.start({captions: false, drift: 0});
  const hold = (frames = 6) => waitFor(frames / 30);
  const shot = (pos: THREE.Vector3Like, target: THREE.Vector3Like, mm: number, focus?: () => THREE.Vector3Like, bokeh = 4) => {
    rig.set({pos, target, mm});
    k.focus(focus ?? (() => target), bokeh);
  };
  const park = (m: Mascot, x: number, z: number, yaw = Math.PI) => m.at(x, z, yaw);
  // story-ish blocking for the wide shots: knights and smith off to the sides
  park(knights[0], -2.1, 3.6, 2.6);
  park(knights[1], -1.4, 4.3, 2.9);
  park(smith, 1.9, 6.2, -2.8);
  park(hero, 0.6, 14);

  // 1. hook: the iron curtain with the crown behind it
  shot(V(0.35, 1.0, 4.0), V(0, 0.95, -0.3), 50);
  yield* hold();
  // 2. the king, wide from the plaza side (throne left, shrine right)
  shot(V(-1.2, 1.7, 7.6), V(-2.4, 1.0, 1.8), 35, () => king.faceCenter(), 2);
  yield* hold();

  // 3. lineups (costumes): principals, then the court
  const principals: Mascot[] = [king, knights[0], knights[1], smith, hero];
  const saved = [...principals, ...nobles].map(m => ({p: m.root.position.clone(), r: m.root.rotation.y}));
  king.setPose('rest');
  principals.forEach((m, i) => m.at(-1.8 + i * 0.9, 7, 0));
  nobles.forEach((m, i) => m.at(-2.0 + i * 0.8, 3.0, 0));
  shot(V(0, 1.0, 15), V(0, 0.75, 7), 35, () => V(0, 0.8, 7), 1);
  yield* hold();
  shot(V(0, 1.0, 11), V(0, 0.75, 3), 35, () => V(0, 0.8, 3), 1);
  yield* hold();
  // 4. faces at 85 mm (front, a little to the side)
  for (const m of [king, hero, smith, knights[0], nobles[0], nobles[1]]) {
    m.root.updateMatrixWorld(true);
    const f = m.faceCenter();
    shot(V(f.x + 0.35, f.y + 0.05, f.z + 2.3), V(f.x, f.y - 0.06, f.z), 85, () => m.faceCenter(), 8);
    yield* hold();
  }
  [...principals, ...nobles].forEach((m, i) => m.at(saved[i].p.x, saved[i].p.z, saved[i].r, saved[i].p.y));
  king.setPose('sit');

  // 5. the hero walks in toward the shrine, low 24 mm behind him, into the sun
  park(hero, 0.15, 5.6);
  shot(V(0.9, 0.55, 9.0), V(0, 1.25, 0), 24, () => V(0.15, 0.8, 5.6), 3);
  yield* hold();

  // 6. dipping his hand in the bucket, 50 mm side view
  park(hero, 0, 1.6);
  hero.setPose('dip');
  st.setWet(1);
  shot(V(2.9, 0.85, 2.6), V(0, 0.6, 1.5), 50, () => V(0, 0.6, 1.6), 6);
  yield* hold();

  // 7. reaching through the iron: 3/4 behind, front, and a close-up on the hand
  park(hero, 0.05, 0.32);
  hero.setPose('reach');
  pierce = true;
  shot(V(1.9, 1.05, 2.3), V(0, 0.85, 0), 50, () => st.handW(hero, 'R'), 5);
  yield* hold();
  shot(V(0.5, 0.95, 2.8), V(0, 0.85, 0), 50, () => st.handW(hero, 'R'), 5);
  yield* hold();
  const hw = st.handW(hero, 'R');
  shot(V(hw.x + 0.9, hw.y + 0.15, hw.z + 1.3), hw, 85, () => st.handW(hero, 'R'), 8);
  yield* hold();

  // 8. dusk: the hook and a wide over the court
  pierce = false;
  park(hero, 0.6, 14);
  hero.setPose('rest');
  world.mood('dusk');
  shot(V(0.35, 1.0, 4.0), V(0, 0.95, -0.3), 50);
  yield* hold();
  shot(V(3.6, 2.2, 9.5), V(-0.3, 0.9, 0.5), 35, () => V(0, 1, 1), 2);
  yield* hold();
});
