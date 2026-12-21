// Hero models built in Sculta (models/*.mjs -> `npm run models` -> public/models/*.glb).
// Each glTF material NAME is a contract: the kit swaps it for a cel-shaded material here, so
// models stay pure geometry and the look stays in one place. Load once in project.ts:
//   await loadModels(['car-hatch', 'car-sedan', 'car-suv']);
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {canvasTexture, outline, shadows, toon} from './toon';

const LIB = new Map<string, {scene: THREE.Group; size: THREE.Vector3}>();

export async function loadModels(names: string[], base = '/models/') {
  const loader = new GLTFLoader();
  await Promise.all(
    names
      .filter(n => !LIB.has(n))
      .map(async n => {
        const g = await loader.loadAsync(`${base}${n}.glb`);
        const size = new THREE.Box3().setFromObject(g.scene).getSize(new THREE.Vector3());
        LIB.set(n, {scene: g.scene, size});
      }),
  );
}

export function modelSize(name: string) {
  return need(name).size.clone();
}

function need(name: string) {
  const m = LIB.get(name);
  if (!m) throw new Error(`Model "${name}" is not loaded: add it to loadModels([...]) in project.ts (and run npm run models).`);
  return m;
}

/**
 * Clone a model and skin it. `skin` maps glTF material names to kit materials; an unmapped
 * name renders magenta so it can't slip through review. `bare` names get no ink outline.
 */
export function model(name: string, skin: Record<string, THREE.Material>, o: {line?: number; bare?: string[]} = {}) {
  const g = need(name).scene.clone(true);
  const magenta = toon('#ff00ff');
  g.traverse(obj => {
    const m = obj as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.Material;
    m.material = skin[src.name] ?? magenta;
    if (o.bare?.includes(src.name)) m.userData.noOutline = true;
  });
  outline(g, o.line ?? 2.6);
  shadows(g, true, true);
  return g;
}

/** Soft dark ellipse under a vehicle/prop: grounds it even where the sun shadow is thin. */
export function contactShadow(w: number, l: number, strength = 0.55) {
  const {tex} = canvasTexture(128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.7})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, toneMapped: false}),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  m.renderOrder = 1;
  m.userData.noOutline = true;
  return m;
}

// ------------------------------------------------------------------ cars
export type CarKind = 'hatch' | 'sedan' | 'suv';
export const CAR_KINDS: CarKind[] = ['hatch', 'sedan', 'suv'];

export const CAR_PAINTS = ['#E2475B', '#3E7BE0', '#F2C230', '#F4F1EA', '#2BA58F', '#7A5CD6', '#F08A2E', '#5B6577', '#22283A', '#9CD3E8'];

export interface Car {
  group: THREE.Group;
  kind: CarKind;
  /** Bounding size (x width, y height, z length). */
  size: THREE.Vector3;
  wheelR: number;
  /** 0 = off, 1 = full brake (tail lights flare and bloom). */
  setBrake(v: number): void;
  /** 0 = off (day), 1 = on (dusk/night: lights bloom). */
  setLights(v: number): void;
  /** Spin the wheels for a travelled distance (call with the car's odometer). */
  roll(distance: number): void;
}

export function car(kind: CarKind, paint: string, o: {line?: number} = {}): Car {
  const name = `car-${kind}`;
  // Lamps are cel-shaded lenses (cream / ruby glass by day) whose emission ramps up for
  // dusk, night and braking; past the bloom threshold they flare.
  const head = toon('#FFF4DE', {shade: 'crisp', highlight: 0.45, rim: 0.3, emissive: '#FFF0D0', emissiveIntensity: 0});
  const tail = toon('#C81E2C', {shade: 'crisp', highlight: 0.35, rim: 0.3, emissive: '#FF1426', emissiveIntensity: 0.15});
  const group = model(
    name,
    {
      paint: toon(paint, {shade: 'crisp', rim: 0.9, highlight: 0.22}),
      glass: toon('#243453', {shade: 'crisp', rim: 0.5, highlight: 0.35, streaks: 0.55}),
      trim: toon('#2A2C33', {shade: 'crisp', rim: 0.4}),
      plate: toon('#F1EFE6', {shade: 'crisp', rim: 0.2}),
      tyre: toon('#1F2127', {shade: 'soft', rim: 0.3}),
      rim: toon('#D6DAE1', {shade: 'crisp', rim: 0.8, highlight: 0.4}),
      head,
      tail,
    },
    {line: o.line, bare: ['head', 'tail', 'plate']},
  );
  const size = modelSize(name);
  group.add(contactShadow(size.x * 1.25, size.z * 1.1));
  const wheels: THREE.Object3D[] = [];
  group.traverse(c => {
    if (c.name.startsWith('wheel_')) wheels.push(c);
  });
  const wheelR = wheels.length ? new THREE.Box3().setFromObject(wheels[0]).getSize(new THREE.Vector3()).y / 2 : 0.37;
  let lights = 0;
  let brake = 0;
  const refresh = () => {
    head.emissiveIntensity = lights * 3.4;
    // daytime braking stays a saturated red under the bloom threshold; at night it flares
    tail.emissiveIntensity = 0.15 + lights * 1.1 + brake * (1.7 + lights * 1.2);
  };
  refresh();
  return {
    group,
    kind,
    size,
    wheelR,
    setBrake(v) {
      brake = v;
      refresh();
    },
    setLights(v) {
      lights = v;
      refresh();
    },
    roll(distance) {
      for (const w of wheels) w.rotation.x = -distance / wheelR;
    },
  };
}

// ------------------------------------------------------------------ story props
// Built by models/props.mjs (npm run models). Load: loadModels(['prop-crown', ...]).
const GOLD = () => toon('#F0B53C', {shade: 'crisp', rim: 1.1, highlight: 0.42});

/** The crown (0.47 m across, sized for the cast's heads). Base centre at the origin. */
export function crown(o: {line?: number} = {}) {
  return model(
    'prop-crown',
    {
      gold: GOLD(),
      gem_red: toon('#E0283F', {shade: 'crisp', highlight: 0.55, rim: 0.7}),
      gem_blue: toon('#3A6FE8', {shade: 'crisp', highlight: 0.55, rim: 0.7}),
      velvet: toon('#A81F3A', {shade: 'crisp', rim: 0.6}),
    },
    {line: o.line ?? 2.4},
  );
}

/**
 * A wooden bucket of water (base at the origin, bail handle up along x). `water` is the
 * surface material, exposed so a scene can tint it (glow of nearby fire) or ripple it.
 */
export function bucket(o: {line?: number} = {}) {
  const water = toon('#5CC6EC', {shade: 'crisp', highlight: 0.6, rim: 0.5, emissive: '#FF8A3D', emissiveIntensity: 0});
  const group = model(
    'prop-bucket',
    {
      wood: toon('#B07A45', {shade: 'crisp', rim: 0.8}),
      wood_dark: toon('#8E5E33', {shade: 'crisp', rim: 0.8}),
      iron: toon('#3A3B42', {shade: 'crisp', highlight: 0.3, rim: 0.7}),
      water,
    },
    {line: o.line ?? 2.4, bare: ['water', 'wood_dark']},
  );
  return {group, water, size: modelSize('prop-bucket')};
}

/** The throne (faces +z like the cast; seat top at 0.27 m). */
export function throne(o: {line?: number} = {}) {
  return model(
    'prop-throne',
    {
      frame: toon('#7B3A2A', {shade: 'crisp', rim: 0.8, highlight: 0.15}),
      gold: GOLD(),
      velvet: toon('#B3263A', {shade: 'crisp', rim: 0.6}),
    },
    {line: o.line ?? 2.6},
  );
}

/** A 30 cm iron skillet; the handle points along +x; cooking surface at y 0.014. */
export function skillet(o: {line?: number} = {}) {
  return model('prop-skillet', {iron: toon('#34353C', {shade: 'crisp', rim: 0.9, highlight: 0.3})}, {line: o.line ?? 2.4});
}
