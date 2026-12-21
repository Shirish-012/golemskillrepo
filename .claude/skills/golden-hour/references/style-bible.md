# Style bible: GOLDEN HOUR

## The look in one paragraph

A real-feeling 3D place (highway, meadow, town, coast) rendered like a painted anime film.
Big skies with cel-shaded cumulus. Grass whose tips glow when the sun is behind it. Every
solid object cel-shaded in two or three flat bands with an ink outline. Shadows are a soft
lavender, never black. Light tells time: each episode sits at a time of day and moves through
it, and golden hour sinking into dusk is the house arc. Explainer graphics are physical: lane
flows painted on the road, signs on gantries, a split-flap board that clacks, ink pins, rubber
stamps.

## What we take from the references, and what is ours

| | Reference Short (3D world channel) | Reference long-form (anime channel) | GOLDEN HOUR (ours) |
|---|---|---|---|
| World | sunlit 3D world: lush grass, trees, roads, real sky | 2D painted backgrounds | 3D world, cel shading, painted-style sky |
| Light | daylight | golden hour and dusk palettes, cinematic | a mood arc per episode (`toMood`); golden into dusk is the signature |
| Characters | simple round-head mascot | simple cel characters | Shorts: no mascot, objects act. Long-form: our own round-head host |
| Captions | big white words, black outline, 1-2 words, lower middle | none or minimal | Bricolage Grotesque 800, white, ink outline plus hard shadow, one accent key word |
| Graphics | few | manga-style impact frames | in-world overlays, split-flap board, ink pins, rubber stamps, pencil marks |
| Story | paradox hook, absurd escalation, named concept, callback | second person, present tense, hard numbers | both: paradox hook, "you" narration, one named idea, loop ending |

Never reproduce either channel's characters, shots, layouts or text treatments. Same genre,
our own details.

## Colour

Moods live in `SKIES` (`src/kit/theme.ts`). They are a colour script, not a filter:

| Mood | Sun | Sky fill (hemi) | Clouds lit / shade | Use |
|---|---|---|---|---|
| golden | `#FFBE78`, 11 deg, 2.7 | `#A9A6CF` x1.7 | `#FFE0B6` / `#9A8DBA` | default; warmth, hooks |
| dusk | `#FF946E`, 2.5 deg, 1.5 | `#6E62AC` x1.35 | `#FFB59C` / `#655A8E` | reflection, payoffs; lamps on |
| day | `#FFF2DA`, 50 deg, 2.6 | `#97BEEC` x1.9 | white / `#A7B8DA` | neutral explaining |
| night | `#A9BCFF`, 38 deg, 0.75 | `#34418C` x0.95 | `#4B5B98` / `#1E2551` | mystery, stars |
| overcast | `#E9EDF3`, 0.9 | `#B9C3D2` x2.1 | `#D8DDE5` / `#6C7484` | low points, setbacks |
| fog | `#C4D0FF`, 32 deg, 0.55 | `#5D69AA` x1.15 | `#828CBA` / `#6E77A6`, `clouds: 0.2` | night mist, concealment |
| dawn | `#FFC27E`, 5 deg, 2.4 | `#B3A3CC` x1.6 | `#FFD6B2` / `#9387B8` | the turn after a night; relief |

- A mood may set `clouds` (cloud-card opacity, default 1): fog uses 0.2 so crisp cumulus never
  shows through a whiteout. `toMood` lerps the union of both moods' keys (a missing key is 1).

- **Shadow rule:** shadow is about 40-50% of lit brightness, tinted by the sky fill (lavender
  in golden, violet at dusk). If shadows look navy or black, the fill is too weak or a tone
  curve with a toe crept back in. Fix the light; never lift shadows in the grade.
- **Biomes** (`BIOMES`): meadow, wheat, autumn, coast, snow. Each sets ground, grass gradient,
  hills, road and flowers. Roads are light, cool mid-greys (`#7A7E8C`) that warm under the sun.
- **Accent:** one per episode (`#FFD23F`, `#FF8A3D`, `#5CE1E6`, `#B6F36A`, `#FF6FAE`) for
  key words, the hero's lane flow and pins. Never two accents in one frame.
- **Hero colour:** the subject has a paint no other object uses (the traffic filters it out).

## Materials and shading (`world/toon.ts`)

- `toon(color, {shade: 'crisp' | 'soft', rim, highlight, emissive, streaks, ...})` only.
  Crisp for man-made objects (cars, signs), soft for organic shapes (foliage, tyres, rocks).
- Rim light comes from the sun direction (`TOON.rimDir`): backlit edges glow, which is what
  makes into-the-sun shots work.
- Glass uses `streaks` (two diagonal glare bands), never reflections.
- Ink outlines are inverted hulls on smoothed normals, authored in final-frame pixels (1080x1920).
  The ink colour follows the mood (`SKIES[m].ink`). Grass, sky, overlays: `userData.noOutline`.
- Lamps are cel lenses whose emission ramps: headlights `lights * 3.4`; tail lights
  `0.15 + lights * 1.1 + brake * (1.7 + lights * 1.2)`. Daytime braking stays saturated red
  under the bloom threshold, and only night lamps bloom.

## Sky (`world/sky.ts`)

- Gradient dome (zenith, horizon, haze) with sun disc and glow; `SunGlare` adds the anamorphic
  streak and ghosts on screen, occluded by terrain.
- Cumulus are cel cards with crisp masks: lit band, crown highlight, scalloped underside,
  silhouette. Clouds near a low sun switch to backlit: a dusky body plus a hot lining only on
  the edge that faces the sun (all round only when the sun sits right behind the cloud).
  Under a low sun, cloud undersides catch a warm under-glow.
- Kinds: tower, bank, wisp (long thin sunset streaks). 18 clouds, elevation 5-30 deg.

## Ground and grass

- Grass is instanced blades, cel-shaded with normals forced up. The tips glow (translucency)
  when the camera looks toward the sun. Mask it off roads (`grass.mask`).
- Three depth layers in every wide shot: foreground (grass, kerbs, passing cars), midground
  (the subject and its road), background (hills, trees, gantry, sky).

## Post (`three/post.ts`, `video.tsx`)

- Cel tone curve: linear to 0.7, smooth roll-off above, hue kept. Flat colours stay flat.
- DOF: gather bokeh in px. Wide shots 3-5, telephoto 9-12, diagrams 0.
- Bloom threshold 2.2 (HDR): only emissives (lamps, the sun) bloom.
- Grade from the mood: saturation, warmth, gentle S-curve, shadow tint, oval vignette. Plus a
  whip blur during whip pans, and `flash()` for impacts.
- Master grain 3 (`tools/master.mjs`) dithers sky gradients.

## Typography

- Captions: Bricolage Grotesque 800, 96 px in Shorts and 76 px in 16:9 (`k.frame.captionSize`),
  white fill, ink `#17121F` stroke (20% of size), hard drop shadow. Key words in the accent at 1.14x, tilted -2.5 deg, popping 1.3 to 1.
- Boards, stamps, tags: Barlow Condensed (900 / 800 / 600). Handwritten notes: Caveat.

## Per-episode variation (so no two episodes look alike)

1. `pickStyle('<slug>', {biome, accent, sunAzim})`: biome, accent and sun azimuth.
2. A mood arc chosen for the story (golden to dusk, day to overcast, dusk to night...).
3. A different set or set dressing (`highwaySet` seed, other sets as they are built).
4. A lens plan built from the story beats, not copied (see camera-and-lighting.md).
5. A different explainer device where it fits (lane flows, flip counts, stamps, pencil
   marks, signs). The flip board is the recurring signature; use it at the reveal.
