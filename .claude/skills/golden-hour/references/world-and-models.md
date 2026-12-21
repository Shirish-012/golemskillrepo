# World, traffic, overlays and models

## Sets (`src/kit/world/sets.ts`)

A set builds the static world for a story family, deterministically from a seed.
`highwaySet(world, biome, {lanes, seed, gantryZ, length})` gives `{hw, L, sign}`: a highway
toward -z, grass verges, trees, bushes and rocks, a lamp line, a lane gantry and farmhouses.
New story families get new sets here (town street, harbour, school yard...), built from
`props.ts` and Sculta models, with three depth layers (foreground, mid, background).

Props (`props.ts`): `place`, `rbox`, `tree(b, h, seed, 'broad'|'tall'|'pine')`, `bush`, `rock`,
`fence`, `house`, `lampPost(h, on)`, `highway(b, {lanes, laneWidth, length, z0, shoulder})`,
`gantry(span, boards, {height})` (with `write(i, text, sub)`), `roadSign`.

## Story sets and casts (molten-crown)

- `court.ts` `courtyardSet(world, biome, {seed})`: a flagstone plaza with a shrine (an opening
  1.62 m wide, recessed 0.25 m behind its pilasters: side views of anything at the curtain are
  blocked by the pilasters), a pedestal, a throne dais, braziers with cel flames, banners, a
  crenellated wall and a distant castle. Grass is cleared under it with `grass.clearCircle`.
- `molten.ts`: `MoltenCurtain` (streams that break up toward the bottom; `pierce(a, b)` opens a
  ragged hole where a segment crosses it), `MoltenPool`, `Sparks` (deterministic bursts and
  streams), `TimeWarp` (slow motion for effects only: characters keep real time).
- `cast.ts`: `dress()`, garments (`tunic`, `armour`, `smithShirt`, `robe`, `bodice`,
  `doublet`), `hair`, `beard`, props in hand, and ready characters (`king`, `knight(i)`,
  `smith`, `farmer`, `courtier(i)`).
- Cutaway diagrams: a finite block with ink edges floating in a plum dome, filmed 3/4 from
  above (molten-crown `macro.ts`). A full-frame cross-section with no visible edges reads as a
  landscape (sky, hills, sea), never as a diagram.

## A river, a fleet and a historical cast (straw-boats)

- `river.ts`: `buildRiver(world)` (water with graze-scaled ripple bands, banks at `SHORE`, the
  `RIVER` biome) and `FogBanks` (camera-facing fog cards with `density`, `center`, `half` and
  `keep` fades: no card within 8 m of the boat line, near the camp wall, or at the water line).
- `boats.ts`: `buildFleet(world)`: 20 Sculta straw boats (`models/boat.mjs`: `boat-straw`,
  `prop-strawman`, `prop-arrow`) that glide in, take hits per side, list under the load and swing
  round; `fleet.w(i, local, s)` converts boat-local points to world points at story time s;
  `hitAfter(i, side, s)` returns the next hit, for pushing in on an arrow as it lands.
- `camp.ts`: a water stockade (palisade with merlons, a walkway, towers, torches with cloned
  materials, instanced archers, moored warships, tents). `bank.ts`: a pavilion with a pledge
  scroll that takes a seal, a willow, a pier. `cabin.ts`: a boat cabin (lamp, wine, table).
- `cast.ts`: period cast on the kit mascot (hanfu that closes right over left, shown as a "y";
  lamellar armour; caps, helmets, plumes; restrained facial hair: a fine moustache and one tidy
  chin strand for the strategist, never long drooping side strands).
- Story time vs video time: `story(t) = t + off`, with `off` set per shot, lets one simulation
  serve a flashback, a time-lapse and an ending that loops into the first frame.

## Moving interiors (slow-train)

- `line.ts`: the high-speed line (two tracks 4.6 m apart, catenary masts at x ±5.75 m, a
  portal and bore with wall lamps, a wooded hill, patchwork fields, the `WHEAT` biome) and
  `buildTrain({coaches, dir})` (Sculta power car and coaches; ivory with a coral stripe).
- `cabin.ts` `buildCabin(world, accent)`: a carriage interior in bays 2.05 m apart (paired
  seats, tables, windows centred on the bays, lamps, racks, a destination display) with riders
  placed by `seat(side, bay, forward, window)`, phones whose screens switch mode (off,
  nosignal, bars, chat, video), a laptop, a router with LEDs, glasses and a bottle.
  `cab.drive(z0, v, t0, dir)` runs it along a track; `dir -1` turns it round on the other
  track. `cab.w(localPoint, t)` converts carriage-local points to world points at time t.
- `build.ts` `buildWave(near, far)`: sleepers drop in, rails extend, masts spring up and wires
  run out behind a front that sweeps along the line (hide the finished line's parts first).
- Inside a carriage the margins are centimetres. Heads are about 0.4 m across and the seat
  backs top out at about 1.03 m. A camera above or just in front of a seated rider fills the
  frame with that head: check every seat near the camera path, and move a rider (or the
  camera to an empty seat) rather than squeeze the lens. To see a table past the seat backs,
  the sightline must clear 1.03 m where it crosses them.
- A face turned to a dark window needs a motivated fill: a cool point light outside the glass
  (the "tunnel spill"), on for that shot only.

## Traffic (`traffic.ts`)

- `new Traffic(lanes[{x, speed(t)}], {spacing, loop, seed, kinds, paints})`. Lane speeds are
  functions of time. Build them from beats with a keyframe profile (see `profile()` in
  `episodes/other-line/main.tsx`): `[[t, v], ...]`, smooth steps between keys.
- `add(hero, lane, z0, {switches: [{at, to, dur}], gap})`: the hero moves with its lane,
  changes lanes (steers, blends speed), and the cars where it starts and merges are removed
  up front (±`gap`, default 15 m; 22 m when telephoto cameras stand further off, as in 16:9).
  `z0` shifts the hero against the traffic: use it to time an overtake (e.g. a car just behind
  the camera at frame 0 that sweeps in on the hook line). Cars keep their order whatever you
  clear; `keepClear` in the constructor reshuffles later cars, so prefer `z0` and `gap`. `positionOf(car, t)`, `laneOf(car, t)`, `distance(lane, t)`.
- `update(t, cameraZ, lights)` every frame: positions, wheel roll, brake lights from
  deceleration, lamps. Cars recycle out of sight around the camera.
- Story through speeds: the hero's lane slows on the "yours" beat; neighbours accelerate on
  theirs; a lane stops 0.1-0.5 s after its "stops" beat.

## Overlays (`overlays.ts`)

`LaneFlow(width, color, {length, tile})`: a glowing strip with chevrons that scroll with the
lane's real travel (`update(x, z, distance)`), so speeds read at a glance and a stopped lane's
chevrons stop. Animate `opacity` 0 to 1 (show), 0.3 (de-emphasise), 1 (highlight). Hero lane
in the accent, others cream `#FFF4DE`; `setColor` when the hero changes lanes. Hide all flows
on cuts to ground-level shots.

## An airport, a hall and a chibi cast (long-walk)

- `airport.ts` `buildAirport(world)`: a glass pier with eight gates (odd north, even south),
  jet bridges, parked Sculta airliners (own liveries, plain disc logos, no airline marks), a
  baggage hall with four carousels, the make-up area, a mezzanine office with a wall map, and
  `route(gate, car)` walking routes. `diagram.ts` `RouteLine`: a ribbon route with marching
  chevrons, an ink edge, caps, `draw(u, t)` and `widen(k)`.
- Build order: every static piece goes in one `set` group, then one `outline(set)` and
  `shadows`. `outline` does not skip meshes that already have an outline, so self-outlined
  pieces (carousels) and model-outlined ones (planes) are added after it, never inside `set`.
- Furniture is scaled to the cast, not to real people: the round-head cast is about 1.47 m
  tall, so a seat is 0.25 m high and a desk top 0.52 m.
- The kit's 'short' hair leaves the crown bald; for a full head add a crown cap over it.
- Moving belts (carousel plates) scroll a texture offset by distance travelled, so a stopped
  belt stops; bags ride the same distance function.
- Ceilings and roof undersides face down, so they only see the hemisphere's ground colour and
  go muddy brown. Give their toon materials a warm low emissive (about #8C7E70) to stand in
  for light bounced off the sunlit floor. Keep glowing strips and light panels subtle; strong
  ones read as blown-out blobs.
- Sculta: `mirror(x)` symmetrises (it keeps the original and adds the reflection), so model
  one side and mirror it; don't model both sides and then mirror.

## Set-dressing density (the long-walk polish pass)

A first cut with only the hero set reads as empty. Before look-dev sign-off, every shot's
frame should show lived-in detail in its middle distance. The long-walk pass
(`episodes/long-walk/dressing.ts`) is the reference:

- Per area, aim for: signage with words (shop fascias, ad light boxes, departures screens),
  furniture in use (cafe tables with sitters, benches, trolleys), plants, and one moving thing
  (cars, a passer-by). Empty floors get inlay bands or markings; empty ground outside gets
  grass masks, kerbs, car parks, trees and a building or two.
- Code-built dressing is fine (shops, shelves, trolleys, benches, cones, parked cars); hero
  objects still come from Sculta. Merge static dressing per material (a `Batch` of geometry plus
  matrix, then `mergeGeometries`) and run one `outline` and `shadows` pass, so hundreds of props
  cost a few draw calls. Instance repeated cars with per-instance paint.
- Canvas textures carry the detail cheaply: travel posters, fascias, FIDS rows, facades with a
  lit-window glow map. Make light boxes toon materials with `emissiveMap = map`, so they read
  in shade and at dusk. Keep names generic (COFFEE, TRAVEL SHOP); no brands or real places.
- Don't put a solid wall right behind an opening a character walks through: they appear to
  walk out of the wall. Leave a short lit corridor (carpet, a ceiling strip, ads on the side
  walls, not behind the head) so the doorway reads as a way through.
- Cheat per shot. A prop that crowds a close-up (a desk lamp on the subject's shoulder) is its
  own group, hidden in that shot and reset in `offstage()`.
- Moving traffic loops: pick the phases so every wrap-around happens off camera, and check
  with a projection that a car actually crosses the shots where the road shows.
- Aerial map shots from 300 m up are greyed by the mood's fog. Push `scene.fog` near and far out
  for that shot only; the next shot's `mood()` restores it.

## Sculta models (3D assets)

Every new solid model is a parametric Sculta generator. No hand-placed boxes for hero
objects, no downloaded meshes.

1. **Write** `models/<family>.mjs`: a JS generator that emits Sculta-Pipe text per variant
   (see `models/car.mjs`: superellipse loft sections for the body and cabin, conformal
   glass, lights and trim from intersecting a 1.008-1.012x scaled body copy with prisms,
   revolved tyres, `pivot("center")` on parts that move).
2. **Register** the variants in `tools/models.mjs`, then run `npm run models`. Each variant
   is evaluated with `--strict --scene`, giving `public/models/<name>.glb` plus a quad-view
   preview `models/preview/<name>.png`. The build must report WT=ok and NM=0 (watertight, no
   non-manifold edges).
3. **Look** at the preview PNG before using it. Smooth surfaces, no lumps, correct proportions.
4. **Skin** it in `world/models.ts`: `model(name, skin, {line})` swaps materials by glTF
   material name to `toon()` materials. Unmapped names render magenta on purpose.
5. **Load** it in the project: `await Promise.all([loadFonts(), loadModels([...names])])`.

Material-name contract (cars): `paint`, `glass`, `trim`, `head`, `tail`, `plate`, `tyre`,
`rim`; wheel nodes `wheel_fl/fr/rl/rr`. Coordinates: Sculta is Z-up in metres, and GLB export
maps them to three.js Y-up, so a model's front at Sculta +Y faces three.js -Z (the travel
direction).

Sculta tips: point lists are generated in JS (the macro-call limit is 2048); loft through
superellipse sections for clean quads; avoid three-view intersect plus subsurf (it gives lumpy
results); `bevel` is clamped by edge length. Use `node_modules/.bin/sculta`, not `npx sculta`.
Licence: sculta-3d is GPL-3.0; it is a build tool only, nothing of it ships in the videos.
Blender 5.2 is also installed (`/Applications/Blender.app`) for anything Sculta can't model.
Keep the same material-name contract if you use it.

## Performance

Renders run at about 16-20 fps at 1080x1920. Keep set dressing under about 1.5k props
(instancing for grass), clouds at 18, and traffic within the ±210 m loop. Typecheck before
rendering; a failed render costs 90 s.
