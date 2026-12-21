// The molten-crown stage: courtyard set, story cast, props and the per-frame glue (held props
// follow hands, the curtain opens around the hero's arm, water drips, steam). Shared by the
// episode (main.tsx) and its look-dev bench (lookdev.tsx), so the bench tests the real thing.
import * as THREE from 'three';
import {Video} from '@kit/video';
import {courtier, farmer, king, knight, smith} from '@kit/world/cast';
import {courtyardSet} from '@kit/world/court';
import {Mascot} from '@kit/world/mascot';
import {bucket, crown, skillet} from '@kit/world/models';
import {TimeWarp} from '@kit/world/molten';
import {toon} from '@kit/world/toon';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where the crown is: on its pedestal, in the hero's right hand, in both hands, on his head. */
export type CrownMode = 'pedestal' | 'handR' | 'handL' | 'hands' | 'head';

const BUCKET_SCALE = 0.78;

export function buildStage(k: Video, o: {warp?: TimeWarp} = {}) {
  const {world, style} = k;
  const court = courtyardSet(world, style.biome, {seed: 5});
  const root = world.root;

  // ---------------------------------------------------------------- cast
  const theKing = king();
  const knights = [knight(0), knight(1)];
  const theSmith = smith();
  const hero = farmer();
  const nobles = [0, 1, 2, 3, 4, 5].map(i => courtier(i));
  const all: Mascot[] = [theKing, ...knights, theSmith, hero, ...nobles];
  all.forEach(m => root.add(m.root));

  // the king on his throne (the dais faces the space in front of the shrine)
  const th = court.throne;
  const seatAt = V(0, 0.32, -0.12).applyMatrix4(th.group.matrixWorld);
  theKing.at(seatAt.x, seatAt.z, th.yaw, seatAt.y);
  theKing.setPose('sit');

  // the court watches from round the plaza (the middle lane stays open for the walk-ups)
  const NOBLE_SPOTS: [number, number][] = [
    [2.5, 2.5],
    [3.5, 3.5],
    [2.1, 4.5],
    [-2.3, 4.4],
    [-1.6, 5.5],
    [3.9, 5.2],
  ];
  const faceShrine = (x: number, z: number) => Math.atan2(0 - x, 0.6 - z);
  nobles.forEach((m, i) => {
    const [x, z] = NOBLE_SPOTS[i];
    m.at(x, z, faceShrine(x, z));
  });
  knights[0].at(-0.62, 3.1, Math.PI);
  knights[1].at(0.62, 3.2, Math.PI);
  theSmith.at(0.35, 4.6, Math.PI);
  hero.at(0, 13, Math.PI);

  // ---------------------------------------------------------------- props
  const theCrown = crown();
  root.add(theCrown);
  const pail = bucket();
  pail.group.scale.setScalar(BUCKET_SCALE);
  root.add(pail.group);
  const handleTop = pail.size.y * BUCKET_SCALE;
  // the skillet on the brazier at the plaza entrance (right), on a little iron grate; that
  // brazier's flame burns low so it licks round the pan instead of through it
  const panBz = court.braziers[3];
  const PAN = V(panBz.fire.x, 1.14, panBz.fire.z);
  const pan = skillet();
  pan.position.copy(PAN);
  pan.rotation.y = -0.6;
  root.add(pan);
  // a low flame: it licks the underside of the pan instead of rising through it
  panBz.flame.group.scale.set(0.62, 0.1, 0.62);
  const grate = new THREE.Group();
  for (const dz of [-0.08, 0, 0.08]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 0.02), toon('#2E2F35', {shade: 'crisp'}));
    bar.position.set(PAN.x, PAN.y - 0.012, PAN.z + dz);
    grate.add(bar);
  }
  root.add(grate);
  // water drops dancing on the hot pan (start set by the shot; deterministic Lissajous paths)
  const PD = 9;
  const panDrops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.015, 16, 12),
    toon('#9CE6FF', {shade: 'crisp', highlight: 0.9, rim: 0.8, emissive: '#5FC8F0', emissiveIntensity: 0.45}),
    PD,
  );
  panDrops.userData.noOutline = true;
  panDrops.frustumCulled = false;
  root.add(panDrops);
  const WISPS = 10;
  const wisps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), toon('#F6F4FF', {shade: 'soft', rim: 0.8, low: 0.75, emissive: '#F6F4FF', emissiveIntensity: 0.6}), WISPS);
  wisps.userData.noOutline = true;
  wisps.frustumCulled = false;
  root.add(wisps);
  let panStart = 1e9;
  const surface = PAN.y + 0.014;

  /** Hand IK for the hero: a world target (a function, so it can follow a prop) and a weight. */
  type IK = {target: () => THREE.Vector3; weight: number};
  const ik: {L: IK | null; R: IK | null} = {L: null, R: null};
  let crownMode: CrownMode = 'pedestal';
  /** 0..1 blend from the pedestal to the right hand while the hand closes on the crown. */
  let grab = 0;
  let bucketHeld = true;
  const tmp = new THREE.Vector3();
  const handW = (m: Mascot, s: 'L' | 'R') => m.hands[s].getWorldPosition(new THREE.Vector3());
  const elbowW = (m: Mascot, s: 'L' | 'R') => m.j[s === 'L' ? 'elL' : 'elR'].getWorldPosition(new THREE.Vector3());

  // ---------------------------------------------------------------- water on the hero's hand
  /** How wet the right hand is (0 dry .. 1 dripping): drops fall while it is wet. */
  let wet = 0;
  const DROPS = 9;
  const dropMat = toon('#A6E9FF', {shade: 'crisp', highlight: 0.9, rim: 0.8, emissive: '#5FC8F0', emissiveIntensity: 0.35});
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 12, 8), dropMat, DROPS);
  drops.userData.noOutline = true;
  drops.frustumCulled = false;
  root.add(drops);
  const m4 = new THREE.Matrix4();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const hash = (i: number, j: number) => {
    const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // ---------------------------------------------------------------- per frame
  let flow = 0;
  const update = (t: number, lights: number) => {
    flow = o.warp ? o.warp.warp(t) : t;
    for (const m of all) m.root.updateMatrixWorld(true);
    // IK after the poses of this frame: left hand first (it carries the bucket), then the bucket,
    // then the right hand (whose target may be the water in that bucket)
    if (ik.L && ik.L.weight > 0) hero.reachTo('L', ik.L.target(), ik.L.weight);

    // bucket: hangs upright from the left hand while carried
    if (bucketHeld) {
      const h = handW(hero, 'L');
      pail.group.position.set(h.x, h.y - handleTop + 0.03, h.z);
      pail.group.rotation.set(0, hero.root.rotation.y + Math.PI / 2, 0);
      pail.group.updateMatrixWorld(true);
    }
    if (ik.R && ik.R.weight > 0) hero.reachTo('R', ik.R.target(), ik.R.weight);
    hero.root.updateMatrixWorld(true);
    pail.water.emissiveIntensity = 0.0;

    // crown
    if (crownMode === 'pedestal' || crownMode === 'handR') {
      const ped = court.shrine.pedestalTop;
      if (crownMode === 'pedestal' || grab <= 0) {
        theCrown.position.copy(ped);
        theCrown.rotation.set(0, 0, 0);
      } else {
        const h = handW(hero, 'R');
        // the hand grips the front of the band: the crown hangs just behind the hand
        const fwd = V(Math.sin(hero.root.rotation.y), 0, Math.cos(hero.root.rotation.y));
        tmp.copy(h).addScaledVector(fwd, 0.16).add(V(0, -0.02, 0));
        theCrown.position.lerpVectors(ped, tmp, grab);
        theCrown.rotation.set(0, hero.root.rotation.y, -0.12 * grab);
      }
    } else if (crownMode === 'handL') {
      // the left hand grips the band's left side; the crown sits toward his middle
      const h = handW(hero, 'L');
      const yaw = hero.root.rotation.y;
      theCrown.position.copy(h).addScaledVector(V(-Math.cos(yaw), 0, Math.sin(yaw)), 0.15).add(V(0, -0.07, 0));
      theCrown.rotation.set(0, yaw, 0.06);
    } else if (crownMode === 'hands') {
      const a = handW(hero, 'L');
      const b = handW(hero, 'R');
      theCrown.position.copy(a.add(b).multiplyScalar(0.5)).add(V(0, -0.1, 0));
      theCrown.rotation.set(0, hero.root.rotation.y, 0);
    }

    // drops from the wet hand (each slot re-launches on its own cycle)
    const hand = handW(hero, 'R');
    for (let i = 0; i < DROPS; i++) {
      const period = 0.6 + hash(i, 1) * 0.5;
      const off = hash(i, 2) * period;
      const age = (t + off) % period;
      const cycle = Math.floor((t + off) / period);
      const live = wet * 0.75 > hash(i, cycle + 3) * 0.95 + 0.05;
      if (!live) {
        drops.setMatrixAt(i, hide);
        continue;
      }
      // from anywhere round the underside of the hand (radius ~0.06)
      const ang = hash(i, cycle + 5) * Math.PI * 2;
      const rad = 0.025 + 0.03 * hash(i, cycle + 7);
      const ox = Math.cos(ang) * rad;
      const oz = Math.sin(ang) * rad;
      const y = hand.y - 0.045 - 4.9 * age * age;
      if (y < 0.01) {
        drops.setMatrixAt(i, hide);
        continue;
      }
      const stretch = 1 + Math.min(1.6, 9.8 * age * 0.3);
      m4.compose(V(hand.x + ox, y, hand.z + oz), new THREE.Quaternion(), V(0.85, stretch, 0.85));
      drops.setMatrixAt(i, m4);
    }
    drops.instanceMatrix.needsUpdate = true;

    // drops on the pan: fall in one by one, then skitter and hop (Leidenfrost again)
    const dropAt = (i: number, tt: number) => {
      const a = 2.1 + hash(i, 11) * 2.4;
      const b = 1.7 + hash(i, 12) * 2.6;
      const R = 0.1;
      return V(PAN.x + R * Math.sin(a * tt + hash(i, 13) * 6) * 0.8, 0, PAN.z + R * Math.sin(b * tt + hash(i, 14) * 6) * 0.8);
    };
    for (let i = 0; i < PD; i++) {
      const t0 = panStart + 0.12 + i * 0.16;
      const age = t - t0;
      if (age < -0.3) {
        panDrops.setMatrixAt(i, hide);
        continue;
      }
      const p = dropAt(i, Math.max(0, age));
      if (age < 0) {
        // falling in
        p.y = surface + 0.012 + 4.9 * age * age;
        m4.compose(p, new THREE.Quaternion(), V(0.85, 1.25, 0.85));
      } else {
        const hop = Math.abs(Math.sin(age * (9 + hash(i, 15) * 5) + hash(i, 16) * 3));
        p.y = surface + 0.012 + hop * 0.014;
        const sq = 0.78 + 0.2 * hop;
        m4.compose(p, new THREE.Quaternion(), V(1.12 - 0.1 * hop, sq, 1.12 - 0.1 * hop));
      }
      panDrops.setMatrixAt(i, m4);
    }
    panDrops.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < WISPS; i++) {
      const period = 0.7 + hash(i, 21) * 0.4;
      const u = (t + hash(i, 22) * period) % period;
      const cyc = Math.floor((t + hash(i, 22) * period) / period);
      const src = Math.floor(hash(i, cyc + 23) * PD);
      const born = t - u;
      if (born < panStart + 0.3 + src * 0.16) {
        wisps.setMatrixAt(i, hide);
        continue;
      }
      const p = dropAt(src, born - (panStart + 0.12 + src * 0.16));
      const k2 = u / period;
      p.y = surface + 0.03 + k2 * 0.16;
      p.x += Math.sin(t * 3 + i) * 0.01 * k2;
      const r = 0.018 * Math.sin(Math.PI * Math.min(1, k2 * 1.2)) + 0.002;
      m4.compose(p, new THREE.Quaternion(), V(r, r, r));
      wisps.setMatrixAt(i, m4);
    }
    wisps.instanceMatrix.needsUpdate = true;

    for (const m of all) m.update(t);
    court.update(t, flow, lights);
  };

  return {
    court,
    cast: {king: theKing, knights, smith: theSmith, hero, nobles, all},
    props: {crown: theCrown, bucket: pail, skillet: pan},
    update,
    flow: () => flow,
    handW,
    elbowW,
    setCrown(mode: CrownMode, grabAmount = 1) {
      if (mode === 'head' && crownMode !== 'head') {
        hero.hat.visible = false;
        hero.head.add(theCrown);
        theCrown.position.set(0, 0.445, 0);
        theCrown.rotation.set(-0.06, 0, 0.04);
      } else if (mode !== 'head' && crownMode === 'head') {
        hero.hat.visible = true;
        root.add(theCrown);
      }
      crownMode = mode;
      grab = grabAmount;
    },
    setGrab(v: number) {
      grab = v;
    },
    setWet(v: number) {
      wet = v;
    },
    holdBucket(v: boolean) {
      bucketHeld = v;
    },
    /**
     * Hand IK for the hero: `target` returns a world point each frame (null clears it). Returns
     * the IK record, whose `weight` can be tweened (0 = pose only, 1 = hand on the target).
     */
    ik(side: 'L' | 'R', target: (() => THREE.Vector3) | null, weight = 1) {
      ik[side] = target ? {target, weight} : null;
      return ik[side];
    },
    /** A point in the hero's own frame (x left, y up, z forward), in world space. */
    heroLocal(x: number, y: number, z: number) {
      hero.root.updateMatrixWorld(true);
      return hero.root.localToWorld(V(x, y, z));
    },
    /** The water surface centre of the bucket (world). */
    water() {
      pail.group.updateMatrixWorld(true);
      return pail.group.localToWorld(V(0, 0.235, 0));
    },
    /** Drops start falling onto the pan at this time (s). */
    startPan(t: number) {
      panStart = t;
    },
    /** The pan's cooking surface centre (world). */
    panCenter: () => V(PAN.x, surface, PAN.z),
  };
}

export type Stage = ReturnType<typeof buildStage>;
