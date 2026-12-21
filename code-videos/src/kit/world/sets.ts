// Reusable sets. A set builds the static world for a story family; episodes add their own
// traffic, characters and overlays on top. Deterministic: the same seed gives the same set.
import {Biome} from '../theme';
import {World} from './env';
import {Highway, bush, gantry, highway, house, lampPost, place, rock, tree} from './props';
import {prng} from './toon';

export interface HighwaySet {
  hw: Highway;
  /** Lane centre x, left to right. */
  L: number[];
  sign: ReturnType<typeof gantry>;
}

/**
 * Golden-hour highway: N lanes running toward -z, verges of grass, scattered trees, bushes
 * and rocks, a lamp-post line on the right, a lane gantry and a few farmhouses on the hills.
 */
export function highwaySet(world: World, b: Biome, o: {lanes?: number; seed?: number; gantryZ?: number; length?: number} = {}): HighwaySet {
  const lanes = o.lanes ?? 3;
  const hw = highway(b, {lanes, z0: 160, length: o.length ?? 2400});
  world.root.add(hw.group);
  world.grass?.mask(0, ...hw.mask);
  const L = Array.from({length: lanes}, (_, i) => hw.laneX(i));
  const sign = gantry(hw.width + 2, L.map((x, i) => ({text: `LANE ${i + 1}`, arrow: true, x, width: 3.1})));
  world.root.add(place(sign.group, 0, o.gantryZ ?? -95));
  const r = prng(o.seed ?? 41);
  for (let z = 90; z > -620; z -= 12 + r() * 14) {
    for (const s of [-1, 1]) {
      const x = s * (hw.width / 2 + 6 + r() * 34);
      const kind = r() < 0.2 ? 'tall' : 'broad';
      world.root.add(place(tree(b, 5.5 + r() * 4, Math.floor(r() * 1e6), kind), x, z + r() * 6, r() * 6));
      if (r() < 0.45) world.root.add(place(bush(b, 0.7 + r() * 0.6, Math.floor(r() * 1e6)), s * (hw.width / 2 + 2.6 + r() * 3), z + r() * 8));
      if (r() < 0.15) world.root.add(place(rock(b, 0.4 + r() * 0.5, Math.floor(r() * 1e6)), s * (hw.width / 2 + 3 + r() * 8), z + r() * 8));
    }
  }
  for (let z = 40; z > -700; z -= 46) world.root.add(place(lampPost(9, false), hw.width / 2 + 1.6, z, Math.PI));
  world.root.add(place(house(6, 3.4, 5, '#F3EBDD', '#C4553F'), -58, -190, 0.4));
  world.root.add(place(house(5, 3, 4.5, '#EFE6D6', '#3E6FB8'), -74, -230, -0.2));
  world.root.add(place(house(5.5, 3.2, 5, '#F6EFE3', '#5A8F4E'), 66, -260, 0.9));
  return {hw, L, sign};
}
