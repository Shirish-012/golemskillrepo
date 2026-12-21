// GOLDEN HOUR — theme + per-episode variation.
//
// The brand stays fixed: full-screen 3D landscapes under big painted skies, anime cel shading
// with ink outlines, the round-headed mascot with the flowing scarf, bold outlined captions
// with an accent key word, split-flap counters, chalk annotations.
// What varies per episode (pickStyle(slug)): biome (meadow, wheat, autumn, coast, snow),
// time-of-day script, sun direction, the mascot's outfit colours and the caption accent.
// Same seed -> same look, so an episode re-renders identically.

export interface Biome {
  name: string;
  /** Terrain base + painted patches. */
  ground: string;
  ground2: string;
  /** Grass blade colours: root, middle, tip. */
  grass: [string, string, string];
  /** Blade height range (m). */
  grassHeight: [number, number];
  /** Tree foliage: shadow, mid, light. */
  foliage: [string, string, string];
  trunk: string;
  rock: string;
  /** Distant hills before haze. */
  hills: string;
  road: string;
  roadLine: string;
  /** Flowers / accents scattered in the grass. */
  flowers: string[];
}

export const BIOMES: Record<string, Biome> = {
  meadow: {
    name: 'meadow',
    ground: '#6FAE4B', ground2: '#5C9A3F',
    grass: ['#2F6B2A', '#5FA544', '#B9E07A'], grassHeight: [0.35, 0.75],
    foliage: ['#2E5E3A', '#4E8F45', '#8BC560'], trunk: '#6B4A36', rock: '#9C9A93',
    hills: '#5E8F6A', road: '#7A7E8C', roadLine: '#F4F1E6', flowers: ['#FFFFFF', '#FFD93D', '#F7A1C4'],
  },
  wheat: {
    name: 'wheat',
    ground: '#C9A65A', ground2: '#B8924A',
    grass: ['#8A6A2C', '#D6AE55', '#F6DE97'], grassHeight: [0.6, 1.1],
    foliage: ['#4C5E33', '#77894A', '#B2B86A'], trunk: '#6E4E37', rock: '#A79C8A',
    hills: '#8C8A62', road: '#85817C', roadLine: '#F6F0DF', flowers: ['#F2E9D0', '#E9B44C'],
  },
  autumn: {
    name: 'autumn',
    ground: '#8FA14E', ground2: '#7E8E43',
    grass: ['#4C5F2A', '#93A553', '#D9C46A'], grassHeight: [0.3, 0.65],
    foliage: ['#9A3D25', '#D9692E', '#F5B04A'], trunk: '#5E4031', rock: '#9A938A',
    hills: '#8A7A5A', road: '#7E7A84', roadLine: '#F4F0E4', flowers: ['#F5B04A', '#FFFFFF'],
  },
  coast: {
    name: 'coast',
    ground: '#86B464', ground2: '#D9C9A0',
    grass: ['#3B7442', '#78B061', '#CBE79A'], grassHeight: [0.3, 0.6],
    foliage: ['#2F5E4C', '#4D8C6A', '#8CC492'], trunk: '#7A5A44', rock: '#A8A49C',
    hills: '#6E9A8C', road: '#7B8190', roadLine: '#F4F1E6', flowers: ['#FFFFFF', '#9CC9F5'],
  },
  snow: {
    name: 'snow',
    ground: '#EEF2F7', ground2: '#DCE4EE',
    grass: ['#8FA3B8', '#C9D6E3', '#F4F8FC'], grassHeight: [0.12, 0.3],
    foliage: ['#2E4C52', '#46707A', '#8FB1B8'], trunk: '#5A4638', rock: '#8E97A3',
    hills: '#B8C6D8', road: '#8A8F9C', roadLine: '#F6F6F2', flowers: ['#FFFFFF'],
  },
};

export type MoodName = 'day' | 'golden' | 'dusk' | 'night' | 'overcast' | 'fog' | 'dawn';

/** Sky + light preset (the colour script is a sequence of these). */
export interface Sky {
  zenith: string;
  horizon: string;
  /** Fog / far-haze colour: the ground melts into this at the horizon. */
  haze: string;
  sun: string;
  /** Sun elevation (deg) and strength. */
  sunElev: number;
  sunIntensity: number;
  /** Size of the visible sun disc (rad) and glow amount around it. */
  sunSize: number;
  sunGlow: number;
  /** Ambient: sky and ground bounce colours (anime shadows take this tint). */
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  cloudLit: string;
  cloudShade: string;
  rim: string;
  rimStrength: number;
  stars: number;
  fogNear: number;
  fogFar: number;
  exposure: number;
  /** Post grade: saturation, warmth (-1..1), vignette. */
  saturation: number;
  warmth: number;
  vignette: number;
  /** Outline ink for this light. */
  ink: string;
  /** Cloud card opacity (0..1, default 1): fog and overcast moods thin the cumulus out. */
  clouds?: number;
}

export const SKIES: Record<MoodName, Sky> = {
  day: {
    zenith: '#2C6CD1', horizon: '#A8D8F4', haze: '#C3E1EF',
    sun: '#FFF2DA', sunElev: 50, sunIntensity: 2.6, sunSize: 0.035, sunGlow: 0.6,
    hemiSky: '#97BEEC', hemiGround: '#62804A', hemiIntensity: 1.9,
    cloudLit: '#FFFFFF', cloudShade: '#A7B8DA', rim: '#FFF7E6', rimStrength: 0.45, stars: 0,
    fogNear: 70, fogFar: 950, exposure: 1.0, saturation: 1.1, warmth: 0.02, vignette: 0.22, ink: '#1E1A2B',
  },
  golden: {
    zenith: '#3B5FA8', horizon: '#F8C48A', haze: '#EFC7A0',
    sun: '#FFBE78', sunElev: 11, sunIntensity: 2.7, sunSize: 0.045, sunGlow: 1.0,
    hemiSky: '#A9A6CF', hemiGround: '#7A6648', hemiIntensity: 1.7,
    cloudLit: '#FFE0B6', cloudShade: '#9A8DBA', rim: '#FFD597', rimStrength: 0.85, stars: 0,
    fogNear: 60, fogFar: 800, exposure: 1.0, saturation: 1.12, warmth: 0.12, vignette: 0.28, ink: '#2A1C2C',
  },
  dusk: {
    zenith: '#272A66', horizon: '#F2907A', haze: '#C98C98',
    sun: '#FF946E', sunElev: 2.5, sunIntensity: 1.5, sunSize: 0.05, sunGlow: 1.2,
    hemiSky: '#6E62AC', hemiGround: '#3E3552', hemiIntensity: 1.35,
    cloudLit: '#FFB59C', cloudShade: '#655A8E', rim: '#FFA582', rimStrength: 0.8, stars: 0.25,
    fogNear: 50, fogFar: 700, exposure: 1.06, saturation: 1.12, warmth: 0.06, vignette: 0.32, ink: '#211830',
  },
  night: {
    zenith: '#060A22', horizon: '#1F2C5A', haze: '#1A2449',
    sun: '#A9BCFF', sunElev: 38, sunIntensity: 0.75, sunSize: 0.022, sunGlow: 0.35,
    hemiSky: '#34418C', hemiGround: '#151A32', hemiIntensity: 0.95,
    cloudLit: '#4B5B98', cloudShade: '#1E2551', rim: '#93ACFF', rimStrength: 0.6, stars: 1,
    fogNear: 40, fogFar: 520, exposure: 1.12, saturation: 1.05, warmth: -0.1, vignette: 0.38, ink: '#0E0B1A',
  },
  overcast: {
    zenith: '#5D6779', horizon: '#AAB2BE', haze: '#A0A8B4',
    sun: '#E9EDF3', sunElev: 42, sunIntensity: 0.9, sunSize: 0.0, sunGlow: 0.0,
    hemiSky: '#B9C3D2', hemiGround: '#4F5A4A', hemiIntensity: 2.1,
    cloudLit: '#D8DDE5', cloudShade: '#6C7484', rim: '#E9EDF3', rimStrength: 0.15, stars: 0,
    fogNear: 40, fogFar: 600, exposure: 1.0, saturation: 0.95, warmth: -0.04, vignette: 0.25, ink: '#22232B',
  },
  // moonlit river fog: near and far melt into a luminous lavender haze, dark shapes read as
  // silhouettes, lamps become soft halos (straw-boats)
  fog: {
    zenith: '#3E4878', horizon: '#8A93C2', haze: '#7E88B8',
    sun: '#C4D0FF', sunElev: 32, sunIntensity: 0.55, sunSize: 0.03, sunGlow: 1.4,
    hemiSky: '#5D69AA', hemiGround: '#252A46', hemiIntensity: 1.15,
    cloudLit: '#828CBA', cloudShade: '#6E77A6', rim: '#B5C4FF', rimStrength: 0.55, stars: 0,
    fogNear: 3, fogFar: 105, exposure: 1.08, saturation: 1.0, warmth: -0.08, vignette: 0.36, ink: '#121024', clouds: 0.2,
  },
  // sunrise: a peach horizon, the sun just clear of it, violet shadows (straw-boats)
  dawn: {
    zenith: '#48599E', horizon: '#FFB58C', haze: '#F0B9A6',
    sun: '#FFC27E', sunElev: 5, sunIntensity: 2.4, sunSize: 0.05, sunGlow: 1.25,
    hemiSky: '#B3A3CC', hemiGround: '#6E5A5A', hemiIntensity: 1.6,
    cloudLit: '#FFD6B2', cloudShade: '#9387B8', rim: '#FFC995', rimStrength: 0.9, stars: 0,
    fogNear: 30, fogFar: 420, exposure: 1.03, saturation: 1.12, warmth: 0.1, vignette: 0.28, ink: '#2A1C2C',
  },
};

/** The mascot's outfit. Head colour, eyes and the scarf shape are the brand; colours vary. */
export interface Outfit {
  head: string;
  cheek: string;
  hoodie: string;
  hoodieDark: string;
  scarf: string;
  pants: string;
  shoes: string;
  ink: string;
}

const HOODIES = ['#3E7BE0', '#2BA58F', '#7A5CD6', '#F08A2E', '#E2475B', '#2F3A56', '#F2C230'];
const SCARVES = ['#F2542D', '#FFD23F', '#F25C9A', '#2EC4B6', '#FFFFFF'];
const ACCENTS = ['#FFD23F', '#FF8A3D', '#5CE1E6', '#B6F36A', '#FF6FAE'];

export interface Style {
  seed: number;
  biome: Biome;
  hero: Outfit;
  /** Caption key-word colour. */
  accent: string;
  /** Sun azimuth (deg, 0 = from +z toward the camera side, 90 = from +x). */
  sunAzim: number;
  /** Default lens blur 0..1. */
  lens: number;
  grain: number;
}

export const FONTS = {
  caption: 'Bricolage Grotesque',
  display: 'Bricolage Grotesque',
  tape: 'Barlow Condensed',
  mono: 'JetBrains Mono',
  hand: 'Caveat',
} as const;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mix two hex colours (t=0 -> a, t=1 -> b). */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, sh: number) => (p >> sh) & 255;
  const c = (sh: number) => Math.round(ch(pa, sh) + (ch(pb, sh) - ch(pa, sh)) * t);
  return `#${((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')}`;
}

export function luma(hex: string): number {
  const p = parseInt(hex.slice(1), 16);
  const f = (v: number) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f((p >> 16) & 255) + 0.7152 * f((p >> 8) & 255) + 0.0722 * f(p & 255);
}

/** A mascot outfit from colours (head and ink are the brand constants). */
export function outfit(hoodie: string, scarf: string, pants = '#2E3448', shoes = '#F4F1EA'): Outfit {
  return {
    head: '#FCEBD9',
    cheek: '#F7A3A3',
    hoodie,
    hoodieDark: mix(hoodie, '#1a1030', 0.28),
    scarf,
    pants,
    shoes,
    ink: '#1E1A2B',
  };
}

/**
 * Pick an episode style. Pass the episode slug so the look is stable across renders.
 * `overrides` pins anything (e.g. {biome: 'wheat', hoodie: '#3E7BE0'}).
 */
export function pickStyle(
  seed: number | string,
  overrides: Partial<{biome: string; hoodie: string; scarf: string; accent: string; sunAzim: number; lens: number}> = {},
): Style {
  const s = typeof seed === 'string' ? hashSeed(seed) : seed >>> 0;
  const r = rng(s);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
  const biomeName = overrides.biome ?? pick(['meadow', 'meadow', 'wheat', 'autumn', 'coast']);
  const hoodie = overrides.hoodie ?? pick(HOODIES);
  const scarf = overrides.scarf ?? pick(SCARVES);
  return {
    seed: s,
    biome: BIOMES[biomeName] ?? BIOMES.meadow,
    hero: outfit(hoodie, scarf),
    accent: overrides.accent ?? pick(ACCENTS),
    sunAzim: overrides.sunAzim ?? -40 + r() * 80,
    lens: overrides.lens ?? 0.5,
    grain: 0.05,
  };
}
