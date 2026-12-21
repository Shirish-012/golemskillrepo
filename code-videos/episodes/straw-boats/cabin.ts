// Inside the hero boat's canopy: a low lacquer table with a wine jar and cups, an oil lamp with a
// live flame and a warm point light, and two floor cushions. Boat-local coordinates (bow -z,
// starboard +x, deck y = BOAT.deck): add `group` to the hero boat's `inner` so it rides the hull.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {flame} from '@kit/world/court';
import {Mascot} from '@kit/world/mascot';
import {outline, shadows, toon} from '@kit/world/toon';
import {BOAT} from './boats';
import {glowTexture} from './river';
import {wineCup} from './cast';

export const CABIN = {
  table: new THREE.Vector3(-0.12, BOAT.deck, 0.92),
  tableH: 0.3,
  lamp: new THREE.Vector3(0.18, BOAT.deck + 0.3, 0.82),
  /** Seats (floor cushions): the strategist faces the stern (+z), his guest beside him. */
  seatZhuge: new THREE.Vector3(-0.12, BOAT.deck, 0.32),
  seatGuest: new THREE.Vector3(-0.72, BOAT.deck, -0.45),
};

export interface Cabin {
  group: THREE.Group;
  light: THREE.PointLight;
  update(t: number): void;
}

const lathe = (pts: number[][], segs = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export function buildCabin(): Cabin {
  const g = new THREE.Group();
  const C = CABIN;
  const lacquer = toon('#4A2420', {shade: 'crisp', rim: 0.8, highlight: 0.25});
  // table
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.045, 0.46, 3, 0.015), lacquer);
  top.position.set(C.table.x, C.table.y + C.tableH - 0.022, C.table.z);
  g.add(top);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, C.tableH - 0.045, 0.4), toon('#3A1C1A', {shade: 'crisp', rim: 0.6}));
    leg.position.set(C.table.x + sx * 0.36, C.table.y + (C.tableH - 0.045) / 2, C.table.z);
    g.add(leg);
  }
  const ty = C.table.y + C.tableH;
  // wine jar: celadon, a round belly, a short neck and a red cloth stopper
  const jar = new THREE.Mesh(lathe([[0, 0], [0.06, 0], [0.095, 0.06], [0.1, 0.12], [0.07, 0.2], [0.035, 0.235], [0.04, 0.27], [0, 0.27]]), toon('#7FB2A0', {shade: 'crisp', rim: 0.9, highlight: 0.35}));
  jar.position.set(C.table.x - 0.27, ty, C.table.z - 0.04);
  const stop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), toon('#B8322A', {shade: 'crisp', rim: 0.8}));
  stop.position.set(jar.position.x, ty + 0.285, jar.position.z);
  stop.scale.y = 0.7;
  g.add(jar, stop);
  const cup = wineCup();
  cup.position.set(C.table.x + 0.02, ty, C.table.z + 0.1);
  g.add(cup);
  // the oil lamp: a bronze dish on a short stem, a flame, a warm glow and a light
  const bronze = toon('#B0803A', {shade: 'crisp', rim: 1, highlight: 0.4});
  const lampBody = new THREE.Mesh(lathe([[0, 0], [0.07, 0], [0.07, 0.015], [0.02, 0.03], [0.016, 0.13], [0.06, 0.15], [0.075, 0.18], [0.0, 0.17]]), bronze);
  lampBody.position.set(C.lamp.x, ty, C.lamp.z);
  g.add(lampBody);
  const fl = flame(0.09, 4.2);
  fl.group.position.set(C.lamp.x, ty + 0.17, C.lamp.z);
  g.add(fl.group);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTexture(), color: '#FFB25E', blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.55}));
  halo.position.set(C.lamp.x, ty + 0.22, C.lamp.z);
  halo.scale.setScalar(0.5);
  halo.raycast = () => {};
  g.add(halo);
  const light = new THREE.PointLight('#FFB060', 2.6, 4.5, 1.3);
  light.position.set(C.lamp.x, ty + 0.3, C.lamp.z);
  g.add(light);
  // cushions
  for (const p of [C.seatZhuge, C.seatGuest]) {
    const cu = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.12, 0.5, 3, 0.05), toon('#8E3A2E', {shade: 'soft', rim: 0.7}));
    cu.position.set(p.x, p.y + 0.06, p.z);
    g.add(cu);
  }
  // a reed mat on the deck under it all
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.012, 2.6), toon('#C7A86A', {shade: 'soft', rim: 0.3}));
  mat.position.set(-0.1, BOAT.deck + 0.006, 0.3);
  g.add(mat);
  outline(g, 2.2);
  shadows(g, true, true);
  fl.group.traverse(o => ((o as THREE.Mesh).castShadow = false));
  return {
    group: g,
    light,
    update(t) {
      fl.update(t, 1);
      const k = 1 + 0.07 * Math.sin(t * 13.1) + 0.05 * Math.sin(t * 7.3 + 1.1);
      light.intensity = 2.6 * k;
      halo.scale.setScalar(0.5 * k);
    },
  };
}

/** Seated in a robe: the sit pose, with the skirt widened and shortened so it pools on the floor
 *  round the folded legs (call after setPose('sit')). Pass false to restore a standing skirt. */
export function robeSeated(m: Mascot, on = true) {
  for (const c of m.hips.children) {
    const mesh = c as THREE.Mesh;
    if (!mesh.isMesh) continue;
    const geo = mesh.geometry;
    if (geo instanceof THREE.LatheGeometry) mesh.scale.set(on ? 1.34 : 1, on ? 0.66 : 1, on ? 1.34 : 1);
    else if (geo instanceof THREE.TorusGeometry) {
      mesh.userData.y0 ??= mesh.position.y;
      mesh.position.y = mesh.userData.y0 * (on ? 0.66 : 1);
      mesh.scale.set(on ? 1.34 : 1, on ? 1.34 : 1, 1);
    }
  }
}
