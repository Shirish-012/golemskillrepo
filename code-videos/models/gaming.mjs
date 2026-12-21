// Hero 3D models for motion-gaming (long-form 16:9) -> Sculta-Pipe scripts.
// Z-up, metres. GLB export maps Sculta (x, y, z) -> three.js (x, z, -y);
// fronts facing the camera face Sculta -Y (three.js +Z).
//
//   prop-wiimote        sleek white motion remote (D-pad, A/1/2, IR nose, 4 LEDs, wrist strap loop)
//   prop-console-wii    slim angled white motion console on silver stand with glowing disc slot
//   prop-console-ps3    chunky curved piano-black monolith with silver trim
//   prop-console-360    sculpted concave matte-white tower with glowing power ring
//   prop-gamecube       compact indigo cube with top lid & rear carry handle
//   prop-gamepad        bulky dual-stick 15-button gamepad (for S21)
//   prop-balance-board  slim white fitness balance board with foot pads & front LED
//   prop-kinect         horizontal glossy black motorized depth-camera bar on pedestal
//   prop-move-wand      sculpted black motion wand with glowing frosted top orb
//   prop-wiiu-pad       chunky glossy tablet controller with recessed wide screen & sticks
//   prop-switch         sleek dark hybrid tablet with distinct left/right detachable rails (joyl/joyr)
//   prop-vr-ctrl        modern ergonomic white VR controller with angled tracking halo ring
//   prop-tv-flat        widescreen 16:9 flat-panel HDTV on pedestal stand
//   prop-shark          stylized fierce cel-shaded ocean shark (for S18 Red vs Blue Ocean)
const f3 = v => (Math.abs(v) < 5e-4 ? 0 : +v.toFixed(4));
const P2 = p => `[${p.map(([a, b]) => `(${f3(a)},${f3(b)})`).join(',')}]`;

function se(w, h, e = 2.4, cy = 0, cx = 0, n = 36) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push([cx + (w / 2) * Math.sign(c) * Math.abs(c) ** (2 / e), cy + (h / 2) * Math.sign(s) * Math.abs(s) ** (2 / e)]);
  }
  return pts;
}

// ------------------------------------------------------------------ 1. MOTION REMOTE (WIIMOTE)
export function wiimoteScript() {
  return `# motion remote (models/gaming.mjs)
body = box(0.088, 0.068, 0.35, at=(0, 0, 0.175)) | bevel(all, 0.012, segs=3) | mat("body", color=(0.96,0.97,0.99)) | smooth(40)
ir = box(0.072, 0.052, 0.018, at=(0, 0, 0.348)) | bevel(all, 0.005, segs=2) | mat("ir", color=(0.08,0.09,0.12)) | smooth(30)
dpad = union([box(0.048, 0.016, 0.016, at=(0, -0.035, 0.285)), box(0.016, 0.016, 0.048, at=(0, -0.035, 0.285))]) | mat("button", color=(0.82,0.85,0.90)) | smooth(30)
btnA = cyl(0.021, 0.016, segs=24, axis=y, at=(0, -0.036, 0.228)) | mat("accent", color=(0.76,0.90,0.98)) | smooth(40)
btnRow = union([cyl(0.009, 0.012, segs=16, axis=y, at=(-0.024, -0.035, 0.185)), cyl(0.009, 0.012, segs=16, axis=y, at=(0.024, -0.035, 0.185)), cyl(0.013, 0.012, segs=18, axis=y, at=(0, -0.035, 0.092)), cyl(0.013, 0.012, segs=18, axis=y, at=(0, -0.035, 0.056)), box(0.028, 0.024, 0.048, at=(0, 0.034, 0.238)) | bevel(all, 0.006, segs=2)]) | mat("button", color=(0.82,0.85,0.90)) | smooth(30)
home = cyl(0.0085, 0.014, segs=16, axis=y, at=(0, -0.036, 0.185)) | mat("led", color=(0.32,0.88,0.95)) | smooth(30)
leds = union([box(0.009, 0.008, 0.009, at=(-0.024, -0.035, 0.024)), box(0.009, 0.008, 0.009, at=(-0.008, -0.035, 0.024)), box(0.009, 0.008, 0.009, at=(0.008, -0.035, 0.024)), box(0.009, 0.008, 0.009, at=(0.024, -0.035, 0.024))]) | mat("led", color=(0.32,0.88,0.95))
`;
}

// ------------------------------------------------------------------ 2. SLIM WHITE MOTION CONSOLE (WII)
export function consoleWiiScript() {
  return `# slim white vertical console on tilted stand (models/gaming.mjs)
stand = union([box(0.16, 0.24, 0.024, at=(0.01, 0, 0.012)) | bevel(all, 0.006, segs=2), box(0.11, 0.20, 0.048, at=(0, 0, 0.036)) | bevel(all, 0.008, segs=2)]) | mat("stand", color=(0.76,0.79,0.84)) | smooth(35)
body = box(0.074, 0.265, 0.34, at=(0, 0, 0.195), rot=(0, -9, 0)) | bevel(all, 0.008, segs=2) | mat("body", color=(0.97,0.97,0.99)) | smooth(35)
led = box(0.008, 0.012, 0.19, at=(0.014, -0.132, 0.22), rot=(0, -9, 0)) | mat("led", color=(0.28,0.86,0.98))
trim = union([cyl(0.009, 0.012, segs=16, axis=y, at=(-0.014, -0.131, 0.315)), cyl(0.007, 0.012, segs=16, axis=y, at=(-0.010, -0.131, 0.288)), cyl(0.009, 0.012, segs=16, axis=y, at=(0.006, -0.131, 0.105))]) | mat("trim", color=(0.62,0.66,0.74))
`;
}

// ------------------------------------------------------------------ 3. CHUNKY CURVED BLACK CONSOLE (PS3)
export function consolePs3Script() {
  const secs = [
    [0.0, se(0.175, 0.36, 3.4, 0, 0, 32)],
    [0.12, se(0.188, 0.37, 3.0, 0, 0.008, 32)],
    [0.36, se(0.188, 0.37, 3.0, 0, 0.008, 32)],
    [0.48, se(0.155, 0.34, 3.4, 0, -0.005, 32)],
  ];
  return `# chunky curved black monolith console (models/gaming.mjs)
body = loft([${secs.map(([z, p]) => `(${f3(z)}, ${P2(p)})`).join(', ')}]) | mat("body", color=(0.12,0.13,0.17), metallic=0.3) | smooth(45)
trim = box(0.016, 0.34, 0.44, at=(-0.088, 0, 0.24)) | bevel(all, 0.004, segs=2) | mat("trim", color=(0.78,0.80,0.85)) | smooth(35)
vent = box(0.06, 0.014, 0.32, at=(-0.035, -0.182, 0.24)) | mat("vent", color=(0.20,0.22,0.28))
led = box(0.008, 0.012, 0.022, at=(0.028, -0.184, 0.09)) | mat("led", color=(0.26,0.90,0.45))
`;
}

// ------------------------------------------------------------------ 4. CONCAVE WHITE TOWER CONSOLE (360)
export function console360Script() {
  const secs = [
    [0.0, se(0.145, 0.35, 3.6, 0, 0, 32)],
    [0.11, se(0.126, 0.34, 3.2, 0, 0, 32)],
    [0.33, se(0.126, 0.34, 3.2, 0, 0, 32)],
    [0.44, se(0.145, 0.35, 3.6, 0, 0, 32)],
  ];
  return `# sculpted concave white tower console (models/gaming.mjs)
body = loft([${secs.map(([z, p]) => `(${f3(z)}, ${P2(p)})`).join(', ')}]) | mat("body", color=(0.93,0.93,0.95)) | smooth(42)
vent = union([box(0.135, 0.33, 0.028, at=(0, 0, 0.445)) | bevel(all, 0.006, segs=2), box(0.135, 0.33, 0.022, at=(0, 0, 0.011))]) | mat("vent", color=(0.45,0.48,0.54)) | smooth(30)
trim = box(0.042, 0.014, 0.21, at=(0, -0.172, 0.27)) | bevel(all, 0.004, segs=2) | mat("trim", color=(0.78,0.81,0.86))
ring = torus(0.024, 0.0055, segs=28, rings=10) | rot(90, 0, 0) | move(0, -0.173, 0.095) | mat("ring", color=(0.35,0.92,0.32))
`;
}

// ------------------------------------------------------------------ 5. COMPACT INDIGO CUBE (GAMECUBE)
export function gamecubeScript() {
  return `# compact indigo cube console with rear carry handle (models/gaming.mjs)
body = box(0.24, 0.24, 0.20, at=(0, 0, 0.10)) | bevel(all, 0.012, segs=2) | mat("body", color=(0.34,0.30,0.68)) | smooth(35)
lid = cyl(0.088, 0.012, segs=36, at=(0, -0.008, 0.202)) | bevel(sharp, 0.003) | mat("lid", color=(0.24,0.21,0.52)) | smooth(40)
trim = box(0.22, 0.016, 0.11, at=(0, -0.120, 0.068)) | bevel(all, 0.004, segs=2) | mat("trim", color=(0.82,0.83,0.86))
button = union([cyl(0.016, 0.014, segs=20, at=(-0.072, -0.072, 0.204)), cyl(0.016, 0.014, segs=20, at=(0.072, -0.072, 0.204)), cyl(0.010, 0.012, segs=16, at=(-0.072, 0.042, 0.204))]) | mat("button", color=(0.76,0.78,0.84))
handle = union([box(0.022, 0.055, 0.022, at=(-0.072, 0.145, 0.145)), box(0.022, 0.055, 0.022, at=(0.072, 0.145, 0.145)), box(0.168, 0.024, 0.024, at=(0, 0.168, 0.145)) | bevel(all, 0.005, segs=2)]) | mat("body", color=(0.34,0.30,0.68)) | smooth(30)
`;
}

// ------------------------------------------------------------------ 6. DUAL-STICK 15-BUTTON GAMEPAD
export function gamepadScript() {
  return `# bulky dual-stick gamepad facing -Y (models/gaming.mjs)
body = union([box(0.22, 0.072, 0.135, at=(0, 0, 0.06)) | bevel(all, 0.022, segs=3), cyl(0.074, 0.076, segs=28, axis=y, at=(-0.105, 0, 0.048)), cyl(0.074, 0.076, segs=28, axis=y, at=(0.105, 0, 0.048)), cyl(0.044, 0.155, segs=22, at=(-0.125, 0.008, -0.042), rot=(12, 0, -24)), cyl(0.044, 0.155, segs=22, at=(0.125, 0.008, -0.042), rot=(12, 0, 24))]) | mat("body", color=(0.24,0.27,0.34)) | smooth(42)
stick = union([cyl(0.024, 0.032, segs=20, axis=y, at=(-0.052, -0.048, 0.015)), cyl(0.024, 0.032, segs=20, axis=y, at=(0.052, -0.048, 0.015))]) | mat("stick", color=(0.12,0.13,0.17)) | smooth(35)
dpad = union([box(0.056, 0.016, 0.018, at=(-0.108, -0.040, 0.062)), box(0.018, 0.016, 0.056, at=(-0.108, -0.040, 0.062))]) | mat("dpad", color=(0.12,0.13,0.17))
button = union([cyl(0.014, 0.018, segs=18, axis=y, at=(0.108, -0.041, 0.088)), cyl(0.014, 0.018, segs=18, axis=y, at=(0.108, -0.041, 0.036)), cyl(0.014, 0.018, segs=18, axis=y, at=(0.082, -0.041, 0.062)), cyl(0.014, 0.018, segs=18, axis=y, at=(0.134, -0.041, 0.062)), box(0.018, 0.012, 0.010, at=(-0.022, -0.038, 0.066)), box(0.018, 0.012, 0.010, at=(0.022, -0.038, 0.066))]) | mat("button", color=(0.92,0.32,0.36))
`;
}

// ------------------------------------------------------------------ 7. FITNESS BALANCE BOARD
export function balanceBoardScript() {
  return `# slim white fitness balance board resting on z=0 (models/gaming.mjs)
body = box(0.84, 0.50, 0.062, at=(0, 0, 0.048)) | bevel(all, 0.018, segs=3) | mat("body", color=(0.96,0.97,0.99)) | smooth(40)
pad = union([box(0.32, 0.36, 0.008, at=(-0.21, 0, 0.080)) | bevel(all, 0.003, segs=2), box(0.32, 0.36, 0.008, at=(0.21, 0, 0.080)) | bevel(all, 0.003, segs=2)]) | mat("pad", color=(0.86,0.89,0.93))
foot = union([cyl(0.048, 0.024, segs=18, at=(-0.32, -0.17, 0.012)), cyl(0.048, 0.024, segs=18, at=(0.32, -0.17, 0.012)), cyl(0.048, 0.024, segs=18, at=(-0.32, 0.17, 0.012)), cyl(0.048, 0.024, segs=18, at=(0.32, 0.17, 0.012))]) | mat("foot", color=(0.36,0.40,0.46))
led = box(0.065, 0.012, 0.016, at=(0, -0.251, 0.048)) | mat("led", color=(0.30,0.88,0.98))
`;
}

// ------------------------------------------------------------------ 8. DEPTH CAMERA BAR (KINECT)
export function kinectScript() {
  return `# glossy black horizontal depth camera bar resting on z=0 (models/gaming.mjs)
body = union([box(0.18, 0.12, 0.022, at=(0, 0, 0.011)) | bevel(all, 0.006, segs=2), cyl(0.028, 0.072, segs=20, at=(0, 0.012, 0.052)), box(0.54, 0.095, 0.086, at=(0, 0, 0.118)) | bevel(all, 0.018, segs=3)]) | mat("body", color=(0.12,0.13,0.17)) | smooth(40)
trim = box(0.52, 0.012, 0.062, at=(0, -0.046, 0.118)) | bevel(all, 0.004, segs=2) | mat("trim", color=(0.20,0.23,0.29))
lens = union([cyl(0.022, 0.014, segs=22, axis=y, at=(-0.155, -0.048, 0.118)), cyl(0.020, 0.014, segs=22, axis=y, at=(0.0, -0.048, 0.118)), cyl(0.020, 0.014, segs=22, axis=y, at=(0.095, -0.048, 0.118))]) | mat("lens", color=(0.06,0.08,0.14))
led = cyl(0.008, 0.014, segs=14, axis=y, at=(-0.085, -0.048, 0.118)) | mat("led", color=(0.30,0.94,0.40))
`;
}

// ------------------------------------------------------------------ 9. GLOWING ORB WAND (PS MOVE)
export function moveWandScript() {
  const prof = [[0, 0], [0.024, 0], [0.032, 0.03], [0.027, 0.14], [0.034, 0.24], [0.031, 0.30], [0, 0.30]];
  return `# black motion wand with glowing orb on top (models/gaming.mjs)
body = revolve(${P2(prof)}, segs=32) | mat("body", color=(0.14,0.15,0.20)) | smooth(45)
button = cyl(0.014, 0.016, segs=18, axis=y, at=(0, -0.031, 0.235)) | mat("button", color=(0.45,0.48,0.56))
orb = sphere(0.058, segs=28, rings=18, at=(0, 0, 0.345)) | mat("orb", color=(1.0,0.32,0.72)) | smooth(50)
`;
}

// ------------------------------------------------------------------ 10. TABLET CONTROLLER (WII U PAD)
export function wiiuPadScript() {
  return `# chunky glossy white tablet controller facing -Y (models/gaming.mjs)
body = box(0.50, 0.064, 0.275, at=(0, 0, 0.138)) | bevel(all, 0.024, segs=3) | mat("body", color=(0.96,0.97,0.99)) | smooth(42)
bezel = box(0.31, 0.012, 0.195, at=(0, -0.031, 0.138)) | bevel(all, 0.004, segs=2) | mat("bezel", color=(0.16,0.18,0.23))
screen = box(0.285, 0.008, 0.168, at=(0, -0.035, 0.138)) | mat("screen", color=(0.35,0.78,0.96))
button = union([cyl(0.020, 0.024, segs=20, axis=y, at=(-0.198, -0.036, 0.188)), cyl(0.020, 0.024, segs=20, axis=y, at=(0.198, -0.036, 0.188)), box(0.042, 0.014, 0.014, at=(-0.198, -0.034, 0.125)), box(0.014, 0.014, 0.042, at=(-0.198, -0.034, 0.125)), cyl(0.010, 0.014, segs=16, axis=y, at=(0.198, -0.034, 0.145)), cyl(0.010, 0.014, segs=16, axis=y, at=(0.198, -0.034, 0.105)), cyl(0.010, 0.014, segs=16, axis=y, at=(0.178, -0.034, 0.125)), cyl(0.010, 0.014, segs=16, axis=y, at=(0.218, -0.034, 0.125))]) | mat("button", color=(0.82,0.85,0.90))
`;
}

// ------------------------------------------------------------------ 11. HYBRID HANDHELD (SWITCH)
export function switchScript() {
  return `# hybrid handheld tablet with distinct left/right rails (models/gaming.mjs)
body = box(0.35, 0.032, 0.21, at=(0, 0, 0.105)) | bevel(all, 0.008, segs=2) | mat("body", color=(0.14,0.16,0.20)) | smooth(35)
screen = box(0.31, 0.008, 0.178, at=(0, -0.016, 0.105)) | mat("screen", color=(0.24,0.72,0.92))
joyl = box(0.072, 0.034, 0.21, at=(-0.212, 0, 0.105)) | bevel(all, 0.016, segs=3) | mat("joyl", color=(0.18,0.78,0.96)) | smooth(40)
joyr = box(0.072, 0.034, 0.21, at=(0.212, 0, 0.105)) | bevel(all, 0.016, segs=3) | mat("joyr", color=(0.98,0.36,0.34)) | smooth(40)
button = union([cyl(0.016, 0.020, segs=18, axis=y, at=(-0.212, -0.020, 0.145)), cyl(0.016, 0.020, segs=18, axis=y, at=(0.212, -0.020, 0.072)), cyl(0.010, 0.014, segs=14, axis=y, at=(0.212, -0.018, 0.148)), cyl(0.010, 0.014, segs=14, axis=y, at=(-0.212, -0.018, 0.072))]) | mat("button", color=(0.14,0.16,0.20))
`;
}

// ------------------------------------------------------------------ 12. MODERN VR CONTROLLER
export function vrCtrlScript() {
  return `# ergonomic white VR motion controller with tracking halo ring (models/gaming.mjs)
body = union([cyl(0.030, 0.175, segs=24, at=(0, 0.015, 0.088), rot=(18, 0, 0)), torus(0.082, 0.013, segs=36, rings=12) | rot(36, 0, 0) | move(0, -0.028, 0.185)]) | mat("body", color=(0.95,0.96,0.98)) | smooth(45)
face = cyl(0.044, 0.024, segs=24, at=(0, -0.015, 0.165), rot=(22, 0, 0)) | mat("face", color=(0.14,0.16,0.21)) | smooth(35)
button = union([cyl(0.013, 0.020, segs=16, at=(-0.014, -0.018, 0.180), rot=(22, 0, 0)), cyl(0.008, 0.014, segs=14, at=(0.015, -0.012, 0.178), rot=(22, 0, 0)), cyl(0.008, 0.014, segs=14, at=(0.010, -0.028, 0.182), rot=(22, 0, 0))]) | mat("button", color=(0.28,0.32,0.40))
led = cyl(0.005, 0.012, segs=12, at=(0, 0.006, 0.176), rot=(22, 0, 0)) | mat("led", color=(0.35,0.88,0.98))
`;
}

// ------------------------------------------------------------------ 13. WIDESCREEN FLAT-PANEL TV
export function tvFlatScript() {
  return `# widescreen 16:9 flat-panel HDTV resting on z=0, facing -Y (models/gaming.mjs)
stand = union([box(0.86, 0.36, 0.028, at=(0, 0, 0.014)) | bevel(all, 0.008, segs=2), box(0.24, 0.09, 0.22, at=(0, 0.02, 0.12)) | bevel(all, 0.012, segs=2)]) | mat("stand", color=(0.22,0.25,0.31)) | smooth(35)
bezel = box(2.26, 0.11, 1.34, at=(0, 0, 0.88)) | bevel(all, 0.022, segs=2) | mat("bezel", color=(0.14,0.16,0.21)) | smooth(35)
screen = box(2.10, 0.014, 1.18, at=(0, -0.056, 0.89)) | mat("screen", color=(0.18,0.28,0.42))
led = box(0.032, 0.012, 0.012, at=(0.95, -0.057, 0.245)) | mat("led", color=(0.30,0.88,0.98))
`;
}

// ------------------------------------------------------------------ 14. STYLIZED OCEAN SHARK
export function sharkScript() {
  // Torpedo body lofted along Z then rotated so nose faces -Y (three.js +Z)!
  const secs = [
    [-1.45, se(0.04, 0.08, 2.0, 0, 0, 20)],
    [-0.95, se(0.24, 0.34, 2.0, 0, 0, 24)],
    [-0.20, se(0.62, 0.72, 2.0, 0, 0, 28)],
    [0.55, se(0.68, 0.74, 2.0, 0.02, 0, 28)],
    [1.15, se(0.42, 0.44, 2.2, 0.06, 0, 24)],
    [1.55, se(0.06, 0.10, 2.2, 0.08, 0, 20)],
  ];
  return `# stylized fierce cel-shaded ocean shark swimming toward -Y (models/gaming.mjs)
_torso = loft([${secs.map(([z, p]) => `(${f3(z)}, ${P2(p)})`).join(', ')}]) | rot(90, 0, 0)
_dorsal = box(0.09, 0.62, 0.68, at=(0, 0.05, 0.56), rot=(-28, 0, 0)) | bevel(all, 0.02, segs=2)
_pecL = box(0.78, 0.36, 0.08, at=(-0.48, -0.32, -0.14), rot=(0, -14, -22)) | bevel(all, 0.018, segs=2)
_pecR = box(0.78, 0.36, 0.08, at=(0.48, -0.32, -0.14), rot=(0, 14, 22)) | bevel(all, 0.018, segs=2)
_tailTop = box(0.08, 0.42, 0.88, at=(0, 1.48, 0.32), rot=(-32, 0, 0)) | bevel(all, 0.018, segs=2)
_tailBot = box(0.08, 0.34, 0.56, at=(0, 1.45, -0.22), rot=(28, 0, 0)) | bevel(all, 0.018, segs=2)
body = union([_torso, _dorsal, _pecL, _pecR, _tailTop, _tailBot]) | move(0, 0, 0.35) | mat("body", color=(0.30,0.36,0.46)) | smooth(45)
eye = union([sphere(0.048, segs=14, rings=10, at=(-0.22, -1.08, 0.44)), sphere(0.048, segs=14, rings=10, at=(0.22, -1.08, 0.44))]) | mat("eye", color=(0.08,0.08,0.12))
`;
}

export const GAMING = {
  'prop-wiimote': wiimoteScript,
  'prop-console-wii': consoleWiiScript,
  'prop-console-ps3': consolePs3Script,
  'prop-console-360': console360Script,
  'prop-gamecube': gamecubeScript,
  'prop-gamepad': gamepadScript,
  'prop-balance-board': balanceBoardScript,
  'prop-kinect': kinectScript,
  'prop-move-wand': moveWandScript,
  'prop-wiiu-pad': wiiuPadScript,
  'prop-switch': switchScript,
  'prop-vr-ctrl': vrCtrlScript,
  'prop-tv-flat': tvFlatScript,
  'prop-shark': sharkScript,
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const k = process.argv[2] ?? 'prop-wiimote';
  process.stdout.write((GAMING[k] ?? wiimoteScript)());
}
