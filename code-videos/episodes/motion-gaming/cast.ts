// Shared period & contemporary cast for motion-gaming (long-walk craft: faceRes 2048 on leads,
// 1024 on crowd, line 3.1-3.2, NO eye-covering glasses, NO bald-spot 'cap', curved polar moustache,
// warm SKIN[0..5], and helper levelFeet() for crisp walk/jog grounding).
import * as THREE from 'three';
import {outfit, mix} from '@kit/theme';
import {Garment, Mascot, MascotOptions} from '@kit/world/mascot';
import {SKIN, beard, blazer, breton, dress, hair, jumper, skirt, tee} from '@kit/world/cast';
import {toon} from '@kit/world/toon';
import {CYAN} from './models';

const fill = (ctx: CanvasRenderingContext2D, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 512, 256);
};

/** Doctor / physical therapist crisp white lab coat over a teal scrub top & stethoscope badge. */
const labCoat: Garment = (ctx, f) => {
  fill(ctx, '#F7F8FA');
  ctx.fillStyle = f.scarf;
  ctx.beginPath();
  ctx.moveTo(212, 0);
  ctx.lineTo(300, 0);
  ctx.lineTo(278, 256);
  ctx.lineTo(234, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#C8CFD9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(212, 0);
  ctx.lineTo(234, 256);
  ctx.moveTo(300, 0);
  ctx.lineTo(278, 256);
  ctx.stroke();
  // Pocket badge
  ctx.fillStyle = '#3B6EA5';
  ctx.fillRect(318, 86, 42, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(324, 94, 30, 6);
};

/** Cozy buttoned cardigan over a warm blouse (grandma / grandpa). */
const cardigan: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#FAF3E6';
  ctx.fillRect(228, 0, 56, 256);
  ctx.fillStyle = mix(f.hoodie, '#000000', 0.25);
  for (let y = 38; y < 235; y += 44) {
    ctx.beginPath();
    ctx.arc(256, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = f.scarf;
  ctx.fillRect(0, 224, 512, 22);
};

/** Denim overalls over a cheerful plaid-tint flannel shirt (farmer). */
const overalls: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = '#3B5E8C';
  ctx.fillRect(0, 140, 512, 116);
  ctx.fillRect(200, 68, 112, 100);
  ctx.fillRect(206, 0, 24, 82);
  ctx.fillRect(282, 0, 24, 82);
  ctx.fillStyle = '#E8B84B';
  ctx.beginPath();
  ctx.arc(218, 78, 7, 0, Math.PI * 2);
  ctx.arc(294, 78, 7, 0, Math.PI * 2);
  ctx.fill();
};

/** Retro bowling-league collared polo with contrast racing stripe & chest patch. */
const bowlingShirt: Garment = (ctx, f) => {
  fill(ctx, f.hoodie);
  ctx.fillStyle = f.scarf;
  ctx.fillRect(190, 0, 28, 256);
  ctx.fillRect(294, 0, 28, 256);
  ctx.fillStyle = '#FFF8EA';
  ctx.beginPath();
  ctx.moveTo(222, 0);
  ctx.lineTo(290, 0);
  ctx.lineTo(256, 52);
  ctx.closePath();
  ctx.fill();
};

const mk = (o: Partial<MascotOptions> & {outfit: MascotOptions['outfit']}) =>
  new Mascot({scarf: false, faceRes: 2048, line: 3.15, ...o});

const HEAD_Y = 0.27;

/** Authentic long-walk full short hair: neat cropped 'short' ring + crown cap (no flat bob flaps!). */
function fullShort(m: Mascot, color: string) {
  hair(m, color, 'short');
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.318, 40, 14, 0, Math.PI * 2, 0, Math.PI * 0.29),
    toon(color, {shade: 'crisp', rim: 1, side: THREE.DoubleSide}),
  );
  cap.position.y = HEAD_Y;
  cap.scale.set(1.04, 0.97, 1);
  m.head.add(cap);
}

/** Cute anime ponytail (from long-walk's hero): bob cap + tied back tail! */
function ponytail(m: Mascot, color: string, tieCol = '#F2C230') {
  hair(m, color, 'bob');
  const mat = toon(color, {shade: 'crisp', rim: 1});
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.22, 6, 14), mat);
  tail.position.set(0, HEAD_Y + 0.04, -0.32);
  tail.rotation.x = 0.35;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.017, 8, 16), toon(tieCol, {shade: 'crisp'}));
  tie.position.set(0, HEAD_Y + 0.16, -0.28);
  tie.rotation.x = Math.PI / 2 + 0.35;
  m.head.add(tail, tie);
}

export function buildCast() {
  const host = new Mascot({
    outfit: outfit('#273A63', CYAN, '#242938', '#F7F3EA'),
    scarf: true,
    faceRes: 2048,
    line: 3.2,
  });
  host.wind.set(0.55, -0.2);

  const grandma = mk({
    outfit: dress(SKIN[0], '#B96B8C', '#4E3B4B', '#3E2E2B', '#F4C97A'),
    garment: cardigan,
    scale: 0.94,
    extras: m => {
      hair(m, '#E2DFDA', 'bun');
      skirt(m, '#4E3B4B', '#F4C97A', 0.40);
    },
  });

  const grandpa = mk({
    outfit: dress(SKIN[1], '#5E7C64', '#4B443B', '#3A2E25', '#E0B462'),
    garment: cardigan,
    scale: 0.97,
    extras: m => {
      hair(m, '#DCD9D2', 'fringe');
      beard(m, '#DCD9D2', false, true);
    },
  });

  const mom = mk({
    outfit: dress(SKIN[1], '#D96B4F', '#324863', '#422E26', '#F5E4C3'),
    garment: jumper,
    scale: 0.98,
    extras: m => ponytail(m, '#4E3122', '#F2C230'),
  });

  const dad = mk({
    outfit: dress(SKIN[2], '#3B6E8C', '#46413A', '#352A22', '#F0C96B'),
    garment: tee,
    scale: 1.04,
    extras: m => fullShort(m, '#2E221B'),
  });

  const kid = mk({
    outfit: dress(SKIN[1], '#E89B35', '#2E4C73', '#D94B4B', '#FFFFFF'),
    garment: tee,
    scale: 0.78,
    hat: 'beanie',
    hatColor: '#2E86C1',
    extras: m => hair(m, '#3E281B', 'short'),
  });

  const toddler = mk({
    outfit: dress(SKIN[2], '#4EB89D', '#3A4A63', '#F2C230', '#FFE680'),
    garment: jumper,
    scale: 0.62,
    extras: m => fullShort(m, '#3D2618'),
  });

  const gamer = mk({
    outfit: dress(SKIN[3], '#2B2F3D', '#232630', '#D6455A', '#FF6B4A'),
    garment: tee,
    scale: 1.0,
    hat: 'headphones',
    hatColor: '#E84855',
    extras: m => fullShort(m, '#1E1A18'),
  });

  const therapist = mk({
    outfit: dress(SKIN[4], '#FFFFFF', '#2F5D7C', '#F4F5F8', '#3AA69B'),
    garment: labCoat,
    scale: 1.0,
    extras: m => hair(m, '#1E1816', 'bun'),
  });

  const patient = mk({
    outfit: dress(SKIN[2], '#6C8EAD', '#464C59', '#3D424E', '#F4EFE4'),
    garment: jumper,
    scale: 0.96,
    extras: m => fullShort(m, '#9E9B95'),
  });

  const doctor = mk({
    outfit: dress(SKIN[5], '#FFFFFF', '#2E3A4D', '#262B36', '#4682B4'),
    garment: labCoat,
    scale: 1.02,
    extras: m => fullShort(m, '#191616'),
  });

  const farmer = mk({
    outfit: dress(SKIN[3], '#C84B3C', '#3B5E8C', '#4D3320', '#E8B84B'),
    garment: overalls,
    scale: 1.03,
    hat: 'straw',
    hatColor: '#E8C46A',
    hatColor2: '#9E382C',
    extras: m => hair(m, '#3A261A', 'short'),
  });

  const exec0 = mk({
    outfit: dress(SKIN[2], '#1F2636', '#1B202E', '#181B22', '#C93B4B'),
    garment: blazer,
    scale: 1.02,
    extras: m => fullShort(m, '#24201E'),
  });

  const exec1 = mk({
    outfit: dress(SKIN[0], '#2C3345', '#232836', '#181B22', '#3B7EA1'),
    garment: blazer,
    scale: 1.02,
    extras: m => fullShort(m, '#564132'),
  });

  const anchor = mk({
    outfit: dress(SKIN[1], '#24365C', '#1D2B4A', '#181B22', '#E04F5F'),
    garment: blazer,
    scale: 1.0,
    extras: m => hair(m, '#3E2A1E', 'bob'),
  });

  // 8 varied extras (queue, bowling league, launch night, party, campers) — 1024 faceRes for speed
  const crowdSpecs: {skin: string; top: string; trim: string; g: Garment; hat: MascotOptions['hat']; hc?: string; hcol: string; hs: 'short' | 'bob' | 'bun' | 'fringe'}[] = [
    {skin: SKIN[0], top: '#2E7D6B', trim: '#F4D35E', g: bowlingShirt, hat: 'none', hcol: '#DDD9D0', hs: 'fringe'},
    {skin: SKIN[3], top: '#2E7D6B', trim: '#F4D35E', g: bowlingShirt, hat: 'none', hcol: '#E5E2DC', hs: 'bun'},
    {skin: SKIN[4], top: '#2E7D6B', trim: '#F4D35E', g: bowlingShirt, hat: 'none', hcol: '#CFCBC2', hs: 'fringe'},
    {skin: SKIN[1], top: '#4A6FA5', trim: '#FFFFFF', g: breton, hat: 'beret', hc: '#2A3548', hcol: '#3B281E', hs: 'short'},
    {skin: SKIN[5], top: '#D97B38', trim: '#FFF3D6', g: jumper, hat: 'beanie', hc: '#3D5A45', hcol: '#1A1615', hs: 'short'},
    {skin: SKIN[2], top: '#7E5A9B', trim: '#F5E1A4', g: tee, hat: 'none', hcol: '#261D18', hs: 'bob'},
    {skin: SKIN[0], top: '#C84B52', trim: '#F4F1EA', g: jumper, hat: 'beanie', hc: '#2B364E', hcol: '#5B3E28', hs: 'short'},
    {skin: SKIN[4], top: '#4F7A4D', trim: '#E8C55A', g: tee, hat: 'none', hcol: '#1D1816', hs: 'bob'},
  ];
  const crowd = crowdSpecs.map(s =>
    new Mascot({
      scarf: false,
      faceRes: 1024,
      line: 3.05,
      outfit: dress(s.skin, s.top, '#343A4A', '#2B2420', s.trim),
      garment: s.g,
      hat: s.hat,
      hatColor: s.hc,
      extras: m => hair(m, s.hcol, s.hat === 'none' ? s.hs : 'short'),
    }),
  );

  const all: Mascot[] = [
    host, grandma, grandpa, mom, dad, kid, toddler, gamer,
    therapist, patient, doctor, farmer, exec0, exec1, anchor,
    ...crowd,
  ];

  return {
    host, grandma, grandpa, mom, dad, kid, toddler, gamer,
    therapist, patient, doctor, farmer, exec0, exec1, anchor,
    crowd, all,
  };
}

export type Cast = ReturnType<typeof buildCast>;
