// Skinning helpers for the white-floor Sculta models (models/cycling.mjs -> public/models/*.glb)
// plus kit vehicles/bags reused for team support cars and hotel luggage.
// Every material uses toon() from the kit; unmapped material names show magenta on purpose.
import * as THREE from 'three';
import {model, contactShadow, modelSize} from '@kit/world/models';
import {toon} from '@kit/world/toon';

export const BIKE_WHEEL_R = 0.31;

export interface RoadBike {
  group: THREE.Group;
  wheelF: THREE.Object3D | null;
  wheelR: THREE.Object3D | null;
  saddleMesh: THREE.Mesh | null;
  /** Roll both wheels for travelled distance d (m) along local -Z. */
  roll(distance: number): void;
  /** Spin only the rear wheel (e.g. on a workshop workstand). */
  spinRear(angle: number): void;
}

/**
 * Racing road bike sized for the 1.47 m cast. Faces three.js -Z (travel direction).
 * Wheel centres at y = 0.31, z = -0.52 (front) and +0.52 (rear). Saddle top at y = 0.84, z = +0.26.
 */
export function bikeRoad(
  frameColor: string,
  o: {rimColor?: string; tapeColor?: string; saddleColor?: string; line?: number; shadow?: boolean} = {},
): RoadBike {
  const group = model(
    'bike-road',
    {
      frame: toon(frameColor, {shade: 'crisp', rim: 0.95, highlight: 0.25}),
      metal: toon('#C6CBD4', {shade: 'crisp', rim: 0.85, highlight: 0.4}),
      tape: toon(o.tapeColor ?? '#242630', {shade: 'soft', rim: 0.4}),
      trim: toon('#2B2E3A', {shade: 'crisp', rim: 0.5}),
      saddle: toon(o.saddleColor ?? '#242630', {shade: 'crisp', rim: 0.5, highlight: 0.15}),
      tyre: toon('#1E2026', {shade: 'soft', rim: 0.3}),
      rim: toon(o.rimColor ?? '#2F3442', {shade: 'crisp', rim: 0.8, highlight: 0.2}),
      spoke: toon('#D5DAE3', {shade: 'crisp', rim: 0.6}),
    },
    {line: o.line ?? 2.2, bare: ['spoke']},
  );
  if (o.shadow !== false) group.add(contactShadow(0.42, 1.75, 0.38));
  let wheelF: THREE.Object3D | null = null;
  let wheelR: THREE.Object3D | null = null;
  let saddleMesh: THREE.Mesh | null = null;
  group.traverse(obj => {
    if (obj.name === 'wheel_f') wheelF = obj;
    if (obj.name === 'wheel_r') wheelR = obj;
    if ((obj as THREE.Mesh).isMesh && obj.name === 'saddle') saddleMesh = obj as THREE.Mesh;
  });
  return {
    group,
    wheelF,
    wheelR,
    saddleMesh,
    roll(d: number) {
      const a = -d / BIKE_WHEEL_R;
      if (wheelF) wheelF.rotation.x = a;
      if (wheelR) wheelR.rotation.x = a;
    },
    spinRear(a: number) {
      if (wheelR) wheelR.rotation.x = a;
    },
  };
}

/** Aero cycling helmet (fits the cast's round head; faces +Z like the mascot). */
export function aeroHelmet(shellColor: string, stripeColor = '#FFD23F', line = 2.4) {
  return model(
    'prop-helmet',
    {
      shell: toon(shellColor, {shade: 'crisp', rim: 1.0, highlight: 0.28}),
      liner: toon('#23252E', {shade: 'crisp', rim: 0.3}),
      stripe: toon(stripeColor, {shade: 'crisp', rim: 0.85, highlight: 0.2}),
    },
    {line},
  );
}

/** Ergonomic hotel pillow (0.58 x 0.39 x 0.16 m, resting on y = 0). */
export function hotelPillow(o: {fabric?: string; trim?: string; tag?: string; line?: number} = {}) {
  return model(
    'prop-pillow',
    {
      fabric: toon(o.fabric ?? '#FAF8F3', {shade: 'soft', rim: 0.7}),
      trim: toon(o.trim ?? '#2A4378', {shade: 'crisp', rim: 0.6}),
      tag: toon(o.tag ?? '#FFD23F', {shade: 'crisp', rim: 0.8}),
    },
    {line: o.line ?? 2.4},
  );
}

/** European cabover team workshop truck (faces three.js -Z). */
export function teamTruck(paintColor = '#1E2C4D', stripeColor = '#FFD23F', line = 2.6) {
  const head = toon('#FFF4DE', {shade: 'crisp', highlight: 0.45, rim: 0.3, emissive: '#FFF0D0', emissiveIntensity: 0});
  const tail = toon('#C81E2C', {shade: 'crisp', highlight: 0.35, rim: 0.3, emissive: '#FF1426', emissiveIntensity: 0.15});
  const group = model(
    'veh-truck',
    {
      paint: toon(paintColor, {shade: 'crisp', rim: 0.85, highlight: 0.18}),
      cargo: toon('#F4F5F7', {shade: 'crisp', rim: 0.7, highlight: 0.12}),
      stripe: toon(stripeColor, {shade: 'crisp', rim: 0.8}),
      glass: toon('#243453', {shade: 'crisp', rim: 0.5, highlight: 0.35, streaks: 0.55}),
      trim: toon('#2A2C33', {shade: 'crisp', rim: 0.4}),
      tyre: toon('#1F2127', {shade: 'soft', rim: 0.3}),
      rim: toon('#D6DAE1', {shade: 'crisp', rim: 0.8, highlight: 0.35}),
      head,
      tail,
    },
    {line, bare: ['head', 'tail']},
  );
  const size = modelSize('veh-truck');
  group.add(contactShadow(size.x * 1.18, size.z * 1.06, 0.52));
  const wheels: THREE.Object3D[] = [];
  group.traverse(c => {
    if (c.name.startsWith('wheel_')) wheels.push(c);
  });
  return {
    group,
    setLights(v: number) {
      head.emissiveIntensity = v * 3.0;
      tail.emissiveIntensity = 0.15 + v * 1.4;
    },
    roll(d: number) {
      for (const w of wheels) w.rotation.x = -d / 0.44;
    },
  };
}

/** Skinned luggage from existing airport models for the hotel room (S8). */
export function luggage(kind: 'roller' | 'duffel', color: string) {
  const dark = '#242732';
  const skin: Record<string, THREE.Material> =
    kind === 'roller'
      ? {
          shell: toon(color, {shade: 'crisp', rim: 0.85, highlight: 0.18}),
          trim: toon(dark, {shade: 'crisp', rim: 0.4}),
          handle: toon('#3A3F4E', {shade: 'crisp', rim: 0.6}),
          wheel: toon('#1E2026', {shade: 'soft', rim: 0.3}),
        }
      : {
          fabric: toon(color, {shade: 'soft', rim: 0.7}),
          trim: toon('#343A4A', {shade: 'crisp', rim: 0.5}),
          strap: toon(dark, {shade: 'crisp', rim: 0.4}),
        };
  return model(`bag-${kind}`, skin, {line: 2.2});
}

/** Skinned bottle from existing cabin models (massage gel & alcohol spray bottle). */
export function gelBottle(bodyColor: string, labelColor: string) {
  return model(
    'prop-bottle',
    {
      glass: toon(bodyColor, {shade: 'crisp', rim: 0.8, highlight: 0.3}),
      label: toon(labelColor, {shade: 'crisp', rim: 0.4}),
      cap: toon('#F4F1EA', {shade: 'crisp', rim: 0.5}),
    },
    {line: 2.2},
  );
}
