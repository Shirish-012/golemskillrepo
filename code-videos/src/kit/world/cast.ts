// Story cast for Shorts: the long-form host's rig (mascot.ts) in its own costumes. Same art
// style (round head, printed anime face, noodle limbs, ink outlines), different people: skin
// tones, hair, beards, robes, armour, aprons and props. Never the host's look (cream head +
// hoodie + scarf), so a Short never reads as a mascot episode.
//
//   king()       crimson robe, ermine collar, white beard and fringe
//   knight(i)    steel kettle helmet with a plume, armour under a crimson tabard, sword
//   smith()      bandana, beard, charcoal shirt, leather apron, hammer
//   farmer()     straw hat, plain tunic with a rope belt (the hero: his blue is nobody else's)
//   courtier(i)  nobles in bright dresses and doublets (berets, circlets, bobs and buns)
import * as THREE from 'three';
import {Outfit, mix} from '../theme';
import {Garment, Mascot, MascotOptions} from './mascot';
import {canvasTexture, outline, shadows, toon} from './toon';

const INK = '#1E1A2B';

export const SKIN = ['#FCE3CF', '#F2D0B4', '#E9BE98', '#C98E66', '#A86F4C', '#7E4E33'];

/** An outfit from a skin tone and clothes (cheeks follow the skin so they stay subtle). */
export function dress(skin: string, top: string, legs: string, shoes = '#5A3A2A', trim?: string): Outfit {
  return {
    head: skin,
    cheek: mix(skin, '#E2545E', 0.38),
    hoodie: top,
    hoodieDark: trim ?? mix(top, '#1a1030', 0.3),
    scarf: trim ?? '#F2C230',
    pants: legs,
    shoes,
    ink: INK,
  };
}

// ------------------------------------------------------------------ crest
/** The kingdom's crest (a crown) drawn centred at (x, y), `s` px wide. */
export function crest(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color = '#F2C230') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-42, 26);
  ctx.lineTo(-48, -22);
  ctx.lineTo(-24, 0);
  ctx.lineTo(0, -34);
  ctx.lineTo(24, 0);
  ctx.lineTo(48, -22);
  ctx.lineTo(42, 26);
  ctx.closePath();
  ctx.fill();
  for (const [cx, cy] of [[-48, -26], [0, -39], [48, -26]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(-44, 30, 88, 10);
  ctx.restore();
}

// ------------------------------------------------------------------ garments (512 x 256, chest centre at x 256)
const fill = (ctx: CanvasRenderingContext2D, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 256);
};

/** Plain tunic: V-neck, rope belt, darker hem. */
export const tunic: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = f.hoodieDark;
  ctx.beginPath();
  ctx.moveTo(226, 0);
  ctx.lineTo(286, 0);
  ctx.lineTo(256, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.18);
  ctx.fillRect(0, 238, 512, 18);
  ctx.fillStyle = '#C9A46A';
  ctx.fillRect(0, 200, 512, 16);
  ctx.strokeStyle = '#8C6B3E';
  ctx.lineWidth = 3;
  for (let x = 0; x < 512; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 200);
    ctx.lineTo(x + 10, 216);
    ctx.stroke();
  }
  ctx.fillStyle = '#C9A46A';
  ctx.beginPath();
  ctx.ellipse(276, 208, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();
};

/** Plate armour under a crimson tabard with the crest. */
export const armour: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.32);
  ctx.lineWidth = 4;
  for (const y of [70, 130, 190]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.fillStyle = f.scarf;
  ctx.fillRect(196, 0, 120, 256);
  ctx.fillStyle = '#F2C230';
  ctx.fillRect(196, 0, 8, 256);
  ctx.fillRect(308, 0, 8, 256);
  crest(ctx, 256, 118, 74);
  ctx.fillStyle = '#4A2E22';
  ctx.fillRect(0, 214, 512, 18);
  ctx.fillStyle = '#E0B13A';
  ctx.fillRect(244, 211, 24, 24);
};

/** A smith's charcoal shirt under a leather apron bib with straps. */
export const smithShirt: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath();
  ctx.moveTo(206, 56);
  ctx.lineTo(306, 56);
  ctx.lineTo(318, 256);
  ctx.lineTo(194, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5E3B1C';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#6B4424';
  for (const [x0, x1] of [[214, 150], [298, 362]]) {
    ctx.beginPath();
    ctx.moveTo(x0, 60);
    ctx.lineTo(x1, 0);
    ctx.stroke();
  }
  ctx.fillStyle = '#6B4424';
  ctx.fillRect(228, 130, 56, 40);
};

/** The king's crimson robe: a gold placket down the front and a gold hem. */
export const robe: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#F2C230';
  ctx.fillRect(246, 0, 20, 256);
  ctx.fillRect(0, 232, 512, 14);
  ctx.fillStyle = '#FFF4DC';
  for (let y = 30; y < 230; y += 46) {
    ctx.beginPath();
    ctx.arc(256, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** A noble's dress bodice: cream neckline, laces, sash. */
export const bodice: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#FFF1DE';
  ctx.beginPath();
  ctx.ellipse(256, 0, 74, 34, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = f.scarf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const y = 52 + i * 20;
    ctx.lineTo(i % 2 ? 266 : 246, y);
  }
  ctx.stroke();
  ctx.fillStyle = f.scarf;
  ctx.fillRect(0, 196, 512, 22);
};

/** A noble's doublet: a row of gold buttons and a diagonal sash. */
export const doublet: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.moveTo(300, 0);
  ctx.lineTo(340, 0);
  ctx.lineTo(214, 256);
  ctx.lineTo(174, 256);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#F2C230';
  for (let y = 26; y < 230; y += 34) {
    ctx.beginPath();
    ctx.arc(256, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.25);
  ctx.fillRect(0, 236, 512, 20);
};

// ------------------------------------------------------------------ costume pieces (3D)
// Head coordinates: the head sphere's centre is at (0, 0.27, 0) of m.head, radius ~0.3, face +z.
const HEAD_Y = 0.27;

/** Hair: 'fringe' (a ring round the back, bald on top), 'short', 'bob', 'bun'. */
export function hair(m: Mascot, color: string, style: 'fringe' | 'short' | 'bob' | 'bun') {
  const mat = toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide});
  const face = style === 'bob' || style === 'bun' ? 0.88 : 1.0; // half-width of the face opening (rad)
  const add = (g: THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.y = HEAD_Y;
    mesh.scale.set(1.04, 0.97, 1);
    m.head.add(mesh);
    return mesh;
  };
  if (style === 'fringe' || style === 'short') {
    const top = style === 'fringe' ? 0.34 : 0.2;
    add(new THREE.SphereGeometry(0.312, 40, 10, Math.PI / 2 + face, Math.PI * 2 - face * 2, Math.PI * top, Math.PI * (0.62 - top)));
    return;
  }
  add(new THREE.SphereGeometry(0.318, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.29));
  add(new THREE.SphereGeometry(0.318, 40, 14, Math.PI / 2 + face, Math.PI * 2 - face * 2, Math.PI * 0.25, Math.PI * 0.45));
  if (style === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), toon(color, {shade: 'crisp', rim: 1}));
    bun.position.set(0, HEAD_Y + 0.26, -0.17);
    m.head.add(bun);
  }
}

/**
 * A beard: a shell over the jaw just under the mouth (the face texture puts the mouth at polar
 * angle ~112 deg, so the shell starts at 119 deg and the smile stays visible), an optional long
 * point that drapes over the collar, and a two-lobed moustache between nose line and mouth.
 */
export function beard(m: Mascot, color: string, long = false, moustache = true) {
  const mat = toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide});
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.318, 36, 12, Math.PI / 2 - 1.25, 2.5, Math.PI * 0.662, Math.PI * 0.29), mat);
  shell.position.y = HEAD_Y;
  shell.scale.set(1.05, 0.98, 1.03);
  m.head.add(shell);
  const solid = toon(color, {shade: 'crisp', rim: 1});
  if (long) {
    const point = new THREE.Mesh(new THREE.SphereGeometry(0.13, 28, 18), solid);
    point.scale.set(0.82, 1.1, 0.55);
    point.position.set(0, HEAD_Y - 0.27, 0.19);
    point.rotation.x = -0.18;
    m.head.add(point);
  }
  if (moustache) {
    for (const s of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 10), solid);
      lobe.scale.set(1.75, 0.62, 0.7);
      // on the face surface between the eyes (95 deg) and the mouth (112 deg)
      const th = (106 * Math.PI) / 180;
      const ph = s * 0.17;
      lobe.position.set(Math.sin(ph) * Math.sin(th) * 0.305 * 1.04, HEAD_Y + Math.cos(th) * 0.305 * 0.97, Math.cos(ph) * Math.sin(th) * 0.305);
      lobe.rotation.set(0, s * 0.17, -s * 0.32);
      m.head.add(lobe);
    }
  }
}

/** A floor-length skirt from the waist (ladies, long robes). */
export function skirt(m: Mascot, color: string, trim = '#F2C230', length = 0.43) {
  const pts = [[0.2, 0.03], [0.235, -0.12], [0.3, -length + 0.03], [0.32, -length]].map(([r, y]) => new THREE.Vector2(r, y));
  const s = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), toon(color, {shade: 'crisp', rim: 0.9, side: THREE.DoubleSide}));
  m.hips.add(s);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.016, 8, 40), toon(trim, {shade: 'crisp', highlight: 0.3}));
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -length + 0.02;
  m.hips.add(hem);
}

/** A leather apron panel from the waist to the knees. */
export function apron(m: Mascot, color = '#8B5A2B') {
  const g = new THREE.CylinderGeometry(0.215, 0.25, 0.36, 16, 1, true, -0.95, 1.9);
  const p = new THREE.Mesh(g, toon(color, {shade: 'crisp', rim: 0.8, side: THREE.DoubleSide}));
  p.position.y = -0.15;
  m.hips.add(p);
}

/** The king's ermine collar (white fur, black tail spots). */
export function ermine(m: Mascot) {
  const {tex} = canvasTexture(256, 64, ctx => {
    ctx.fillStyle = '#FBF7EF';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1E1A2B';
    for (let x = 8; x < 256; x += 32) {
      ctx.beginPath();
      ctx.ellipse(x, 20 + ((x / 32) % 2) * 22, 3.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const c = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.075, 14, 40), toon('#ffffff', {shade: 'crisp', map: tex, rim: 0.9}));
  c.rotation.x = Math.PI / 2;
  c.scale.set(1.06, 1, 0.82);
  c.position.y = 0.41;
  m.torso.add(c);
}

/** A sheathed sword hanging at the left hip. */
export function sword(m: Mascot) {
  const g = new THREE.Group();
  const sheath = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.42, 4, 10), toon('#4A2E22', {shade: 'crisp', rim: 0.8}));
  sheath.position.y = -0.24;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.035), toon('#E0B13A', {shade: 'crisp', highlight: 0.4}));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 10), toon('#3A2A20', {shade: 'crisp'}));
  grip.position.y = 0.06;
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), toon('#E0B13A', {shade: 'crisp', highlight: 0.4}));
  pommel.position.y = 0.12;
  g.add(sheath, guard, grip, pommel);
  g.position.set(0.21, 0.02, 0.05);
  g.rotation.set(0.35, 0, -0.32);
  m.hips.add(g);
}

/** A smith's hammer, held in the right hand (head down by the leg). */
export function hammer(m: Mascot) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.46, 10), toon('#8C6B3E', {shade: 'crisp', rim: 0.8}));
  handle.position.y = -0.18;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.075), toon('#4B4E57', {shade: 'crisp', highlight: 0.3, rim: 0.9}));
  head.position.y = -0.4;
  g.add(handle, head);
  m.hands.R.add(g);
}

// ------------------------------------------------------------------ the cast
const base = (o: Partial<MascotOptions> & {outfit: Outfit}): MascotOptions => ({scarf: false, faceRes: 1024, line: 3, ...o});

export function king(o: {faceRes?: number} = {}) {
  return new Mascot(
    base({
      outfit: dress('#F2D0B4', '#B3263A', '#9C2033', '#E0B13A', '#F2C230'),
      garment: robe,
      faceRes: o.faceRes ?? 2048,
      extras: m => {
        hair(m, '#F4F1EA', 'fringe');
        beard(m, '#F4F1EA', true);
        ermine(m);
      },
    }),
  );
}

export function knight(i = 0) {
  const skin = [SKIN[1], SKIN[3]][i % 2];
  return new Mascot(
    base({
      outfit: dress(skin, '#AEB6C2', '#8E97A4', '#5B6170', '#B3263A'),
      garment: armour,
      hat: 'kettle',
      hatColor: '#B9C1CC',
      hatColor2: ['#B3263A', '#F2C230'][i % 2],
      extras: m => sword(m),
    }),
  );
}

export function smith() {
  return new Mascot(
    base({
      outfit: dress(SKIN[2], '#4A4A55', '#3A3A44', '#3A2A20'),
      garment: smithShirt,
      hat: 'bandana',
      hatColor: '#C8372D',
      scale: 1.08,
      extras: m => {
        beard(m, '#5A3A26', false);
        apron(m);
        hammer(m);
      },
    }),
  );
}

/** The hero. `faceRes` 2048 for close-ups. */
export function farmer() {
  return new Mascot(
    base({
      outfit: dress(SKIN[3], '#2E86D1', '#6B5A48', '#5A3A2A', '#1F5E96'),
      garment: tunic,
      hat: 'straw',
      hatColor: '#E9C46A',
      hatColor2: '#1F5E96',
      faceRes: 2048,
      extras: m => hair(m, '#3A2A20', 'short'),
    }),
  );
}

const NOBLES: {skin: string; top: string; trim: string; lady: boolean; hat: MascotOptions['hat']; hair?: string; style?: 'bob' | 'bun'}[] = [
  {skin: SKIN[0], top: '#7A5CD6', trim: '#F2C230', lady: true, hat: 'circlet', hair: '#C2763A', style: 'bun'},
  {skin: SKIN[4], top: '#F08A2E', trim: '#6B2E5E', lady: false, hat: 'beret'},
  {skin: SKIN[2], top: '#2BA58F', trim: '#F7E7C4', lady: true, hat: 'none', hair: '#2E2420', style: 'bob'},
  {skin: SKIN[5], top: '#E85A9A', trim: '#F2C230', lady: false, hat: 'beret'},
  {skin: SKIN[1], top: '#E0B13A', trim: '#8E3B6E', lady: true, hat: 'circlet', hair: '#5A3A26', style: 'bob'},
  {skin: SKIN[3], top: '#8E3B6E', trim: '#F2C230', lady: false, hat: 'beret'},
];

export function courtier(i: number) {
  const n = NOBLES[i % NOBLES.length];
  return new Mascot(
    base({
      outfit: dress(n.skin, n.top, n.lady ? n.top : mix(n.top, '#1a1030', 0.45), '#4A3428', n.trim),
      garment: n.lady ? bodice : doublet,
      hat: n.hat,
      hatColor: n.hat === 'circlet' ? '#E8B83A' : mix(n.top, '#1a1030', 0.4),
      hatColor2: n.hat === 'circlet' ? '#D63A5A' : n.trim,
      extras: m => {
        if (n.hair) hair(m, n.hair, n.style ?? 'bob');
        else hair(m, ['#2E2420', '#5A3A26', '#1F1A1A'][i % 3], 'short');
        if (n.lady) skirt(m, n.top, n.trim);
      },
    }),
  );
}

// ------------------------------------------------------------------ modern passengers (slow-train)
/** Suit jacket over a white shirt and a tie (the tie takes the trim colour). */
export const blazer: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#F7F4EE';
  ctx.beginPath();
  ctx.moveTo(214, 0);
  ctx.lineTo(298, 0);
  ctx.lineTo(256, 122);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.moveTo(247, 6);
  ctx.lineTo(265, 6);
  ctx.lineTo(270, 96);
  ctx.lineTo(256, 116);
  ctx.lineTo(242, 96);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix(f.hoodie, '#000000', 0.35);
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(256 + s * 44, 0);
    ctx.lineTo(256 + s * 6, 128);
    ctx.lineTo(256 + s * 6, 256);
    ctx.stroke();
  }
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.4);
  for (const y of [150, 196]) {
    ctx.beginPath();
    ctx.arc(268, y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** Crew-neck jumper with a chest band and a ribbed hem. */
export const jumper: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.2);
  ctx.beginPath();
  ctx.ellipse(256, 0, 58, 24, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = f.scarf;
  ctx.fillRect(0, 104, 512, 26);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.16);
  ctx.fillRect(0, 230, 512, 26);
};

/** Breton stripes: cream with navy bands. */
export const breton: Garment = (ctx, f) => {
  fill(ctx, '#F7F2E6');
  ctx.fillStyle = f.hoodie;
  for (let y = 28; y < 256; y += 30) ctx.fillRect(0, y, 512, 13);
  ctx.fillStyle = mix('#F7F2E6', '#000000', 0.12);
  ctx.beginPath();
  ctx.ellipse(256, 0, 56, 22, 0, 0, Math.PI);
  ctx.fill();
};

/** T-shirt: crew neck and a round chest badge in the trim colour. */
export const tee: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.22);
  ctx.beginPath();
  ctx.ellipse(256, 0, 54, 22, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.arc(256, 112, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = f.hoodie;
  ctx.beginPath();
  ctx.arc(256, 112, 16, 0, Math.PI * 2);
  ctx.fill();
};

const RIDERS: {skin: string; top: string; legs: string; trim: string; garment: Garment; hat: MascotOptions['hat']; hatColor?: string; hair: string; style: 'short' | 'bob' | 'bun' | 'fringe'; lady?: boolean}[] = [
  // 0: the commuter (navy suit, red tie): the hero of the carriage
  {skin: SKIN[2], top: '#2F3F6B', legs: '#30364A', trim: '#D6455A', garment: blazer, hat: 'none', hair: '#2E2420', style: 'short'},
  {skin: SKIN[4], top: '#E0B13A', legs: '#3E5C8A', trim: '#2BA58F', garment: jumper, hat: 'headphones', hatColor: '#2B2F45', hair: '#1F1A1A', style: 'bob', lady: true},
  {skin: SKIN[0], top: '#9C7BD0', legs: '#6B5A7E', trim: '#F2E3C6', garment: jumper, hat: 'none', hair: '#D9D6D0', style: 'bun', lady: true},
  {skin: SKIN[5], top: '#2BA58F', legs: '#3A3F4D', trim: '#F2C230', garment: tee, hat: 'beanie', hatColor: '#E2475B', hair: '#1F1A1A', style: 'short'},
  {skin: SKIN[1], top: '#8E3B6E', legs: '#3A3F4D', trim: '#F7F4EE', garment: blazer, hat: 'none', hair: '#5A3A26', style: 'bob', lady: true},
  {skin: SKIN[3], top: '#F08A2E', legs: '#3E5C8A', trim: '#FFF4DC', garment: tee, hat: 'cap', hatColor: '#2E86D1', hair: '#3A2A20', style: 'short'},
  {skin: SKIN[2], top: '#27345C', legs: '#4A4F5E', trim: '#27345C', garment: breton, hat: 'beret', hatColor: '#2B2F45', hair: '#2E2420', style: 'short'},
  {skin: SKIN[4], top: '#5A8F4E', legs: '#3A3F4D', trim: '#F2C230', garment: jumper, hat: 'none', hair: '#2E2420', style: 'bun', lady: true},
];

/** Modern train passengers (0 is the suited commuter). Seat them with setPose('sit'). */
export function rider(i: number, o: {faceRes?: number} = {}) {
  const n = RIDERS[i % RIDERS.length];
  return new Mascot(
    base({
      outfit: dress(n.skin, n.top, n.legs, '#3A2E2A', n.trim),
      garment: n.garment,
      hat: n.hat,
      hatColor: n.hatColor,
      faceRes: o.faceRes ?? 1024,
      extras: m => {
        if (n.hat !== 'beanie' && n.hat !== 'cap' && n.hat !== 'beret') hair(m, n.hair, n.style);
        else hair(m, n.hair, 'short');
      },
    }),
  );
}

/** Ink-outline and shadow a prop group the same way characters are drawn. */
export function inked<T extends THREE.Object3D>(o: T, px = 2.6): T {
  return outline(shadows(o), px);
}
