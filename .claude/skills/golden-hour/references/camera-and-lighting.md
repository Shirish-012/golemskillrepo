# Camera and lighting

All cameras go through `Rig` (`src/kit/world/rig.ts`). `lens(mm)` maps focal lengths onto a
36 x 20.25 mm film back: portrait for Shorts, landscape for 16:9 (`setupShort` / `setupLong` set
`FILM.height`). So a lens has the same field of view along the frame's long side in both
formats, and pixel sizes (outlines, bokeh, tags) carry over. In 16:9 the vertical view is
narrower: a subject takes more of the frame height, so stand about 1.3x further back for the same
size. A shot is `{pos, target, mm, roll}`; `aim(pos, yaw, {horizon, mm})` places the horizon on
a chosen screen line.

## Lens palette (Shorts; 16:9 is in its own section below)

| mm | Use | Notes |
|---|---|---|
| 24 | hooks, establishing, low chases into the sun | big sky, strong perspective; keep the subject 5-8 m away so it isn't tiny |
| 35 | high chases, actions with context (lane changes) | camera 3-4 m up, 10 m back |
| 50 | tracking leads, top-down diagrams | 9-10 m for a car; top-down from about 35 m |
| 85 | close-ups, emotional beats, brake lights | 12-14 m away; compresses traffic, heavy bokeh |

Portrait lenses are narrow across: the film back is 36 x 20.25 mm on its side, so
tan(hfov/2) = 18/mm x 9/16. At 35 mm the frame is only about 32 degrees wide (about 54
degrees tall). Before building a set piece or placing UI over a shot, project its corners
with the shot's camera (pos, target, mm) to see where it lands in screen percent.

## Shot vocabulary (proven in `episodes/other-line`)

- **Low chase into the sun** (24 mm). Camera at bumper height (0.9-1.0 m), 5-7 m behind, on
  the sun side of the subject. The sun sits on the left or right third and the subject on the
  other third, above the caption line. Traffic overtakes past the lens. Use it for hooks and
  loops.
- **Front 3/4 lead** (50 mm). 9-10 m ahead and 1.5 m to the side, looking back; the subject a
  little above centre.
- **Top-down diagram** (50 mm). `offset (0, 34-37, 8-10)`, `lookAt (0, 0, 0.8)` puts the
  subject about 47% down. Bokeh 0. Overlays on (lane flows), board on top.
- **Rear telephoto** (85 mm). 12-13 m behind, 1 m up: brake lights, waiting, "nothing
  happens" beats; other lanes stream past.
- **High chase** (35 mm). `offset (2.4, 3.4, 10.5)`, `lookAt (-0.8, -0.3, 0.5)` keeps the
  subject about 42% down while it manoeuvres.
- **High 3/4 aerial** (35 mm). `offset (7, 12, 22)`, `lookAt (-0.8, 0, -2)`: the whole system
  in perspective with the horizon at the top. Good under a board.
- **Front telephoto close-up** (85 mm). 12-14 m ahead, 0.55 m up, a slow push; use it with
  mood changes.

## Moves

- `follow(t => pos(t), offset, duration, {lag, lookAt, snap, offsetTo, lookAtTo})`: the
  default for anything moving. Velocity feed-forward keeps the framing exact at any speed;
  `offsetTo` and `lookAtTo` give a push or arc during the shot. `snap: true` on cuts. Lag
  0.2-0.3 for tight shots, 0.4-0.5 for floaty telephoto.
- `whip(shot, 0.45, 'up')`: the transition into diagrams (drives the post motion blur).
- `punchIn(0.06-0.08, 0.18-0.25)`: a lens zoom on a key word. `hold` for the final beat.
- `shake(0.05-0.12, 0.25-0.35)`: only on impacts (a stamp, a car stopping, a thud).
- `drift`: always on via `k.start({drift: 0.035})`, a handheld breath.
- `dolly`, `truck`, `crane`, `orbit`, `track`, `to`: for static subjects and reveals.

## Cutting

- Cut 0.1-0.15 s before a narration line starts; whip 0.12 s before.
- One idea per shot, 2-4 s each. A diagram can hold longer (4-5 s) if the board or flows
  change inside it.
- Alternate scale: wide, close, diagram, close, wide. Never two similar framings in a row.
- On cuts: set the lens (`rig.set({mm})`), focus (`k.focus(fn, bokeh)`) and overlay
  visibility before the first follow frame. UI that belongs to the old shot leaves on the cut
  frame: `pin().hideNow()`, `board().opacity(0)`, `flow.opacity = 0`. Never spawn a fade
  there; it starts a frame late and hangs over the new shot.

## Framing rules (Shorts, 1080x1920)

- Captions sit centred 300 px below the frame centre (65% down). Keep the subject between
  30% and 58% down and clear of the caption's 10% band.
- Top 8% and bottom 20% are platform UI zones: no subject, no text.
- UI never collides: board top (`k.frame.topY`), pin tags offset away from the board, stamp
  above the subject.
- Lead room: a moving subject gets more space ahead of it than behind.
- Horizon: on a third, or out of frame (diagrams). Never tilted unless deliberate (roll).
- Solve framings on paper before rendering: project the key world points through the camera
  (lookAt with up +Y, vertical half-FOV tan = 18/mm for the 36 mm film back, aspect 9:16) and
  read their x/y percentages. A small script doing this saved many 55 s renders in long-walk
  (gate doors, carousel ends and plane tails against the board, caption and safe lines).
- Wide objects in portrait: shoot them head-on (an airliner nose-on through the glass) or
  along their length; side-on they shrink to a sliver.
- A long top-down map in portrait: everything that matters must fit between the board's
  bottom (about 24%) and the bottom safe line (80%), and the caption band (62-68%) should
  cross something unimportant. In long-walk the full route only fitted with the map turned
  round (hall under the board, pier running down), so the caption crossed the pier instead of
  the short route. Turn it on a cut where the viewer can't compare, not with a camera roll.
- Graphics drawn in the world (route ribbons) thin out on a big pull-up: widen them with the
  camera height (`RouteLine.widen(k)` in long-walk) instead of swapping to a wider copy, which
  shows as a fat band early in the move.
- A shot continued across a cut (S12b into S13, one camera move) keeps its pin through the cut:
  hide the rest of the UI but pass the carried pieces to the hide helper's keep list.

## 16:9 (1920x1080): re-frame, never crop

Same lenses and moves; the composition changes. Proven in `episodes/other-line-wide`:

- **Thirds, not centre lines.** The subject on one vertical third, the sun or a graphic on the
  other (car on the right third, MATH stamp in the left third, up in the hills clear of
  traffic). Centre the subject only for a deliberate stillness beat ("Nothing.").
- **Low chase into the sun** (24 mm): `offset (-1.3, 1.15, 8.5)`, look 3.5 deg left of the road
  and 4.5 deg down. With `sunAzim -16` this puts the sun on the left third, the car on the
  right third and the horizon at 41%.
- **Front 3/4 lead** (50 mm): 12 m ahead, `lookAt` 1.5 m to the far side of the car so it sits
  on a third and its nose points into the empty side.
- **Side-on diagram** (35 mm): the camera beside the road, `offset (13, 36, 0)` from the road's
  centre line level with the subject (`t => V(0, 0, H(t).z)`), `lookAt (-0.4, 0, 0)`. The road
  runs left to right, traffic flows toward screen right (reading direction), and all lanes sit
  in the same place in every diagram shot. The band fits between the board and the captions;
  keep any push-in small (36 -> 34 m), because pushing spreads the lanes.
- **Moves across the frame.** Lateral action (a lane change) reads best when the camera tracks
  along the road only (`t => V(laneLineX, 0, H(t).z)`), so the subject crosses from one third to
  the other.
- **Telephoto stands further back:** 85 mm at 16-18 m (not 12-14) keeps a car near 40% of
  the frame height. Clear the subject's lane further to match (`traffic.add(..., {gap: 22})`).

Framing lines (centre-origin px; read them from `k.frame`): caption centre y = +335 (81%),
board centre y = -370 at 0.7 scale, text inside x of ±860 and y from -480 to +430. Subject
between 25% and 72% down.

## Camera safety

- Lanes are 3.6 m wide. The camera stays at least 1.1 m from any passing car's side: on a
  lane line next to the subject, or above roof height (over 2 m).
- A car ahead of the camera in the subject's lane must be at least 15 m out (traffic clears
  ±15 m around the hero in every lane it uses; raise `gap` when the camera stands further
  off, as in 16:9).
- Check the shot against fixed set pieces too: a gantry or sign between the camera and the
  subject hides it. Move the piece (`highwaySet(..., {gantryZ})`) or the camera.
- Check the first and last frame of every shot for clipping and popping (cars recycle about
  ±210 m from the camera).
- Railways: a camera beside a moving train stays inside the mast line (masts at x ±5.75 m)
  so poles never flash across the lens. Low rail-level shots sit in the gap between the two
  tracks: the rails become leading lines and no wire splits the frame.
- Riding cameras (inside a moving carriage) work in carriage-local coordinates and read the
  frame clock (see the SKILL gotcha); a one-frame mismatch shows as the lens inside a seat.

## Lighting

- Pick the mood arc per story (style-bible.md). `world.toMood('dusk', 2)` crossfades sky,
  sun, fill, clouds, ink and grade. Ramp lamps (`lights` 0 to 1) in step.
- **Into the sun** is the house look: backlit rims, glowing grass, cloud linings, glare.
  Shadows then run toward the camera, so stand on the sun side of the subject; its shadow
  rakes away on a diagonal and the foreground stays lit road or grass.
- **Sun azimuth** (`sunAzim`): -6 to -14 deg puts the sun slightly left of the road axis.
  Front shots (looking back) are then front-lit with soft side modelling.
- Shadow strength comes from the sun to sky-fill ratio (sun about 2.7, fill about 1.7 in
  golden), never from the grade.
- DOF: 3-5 px wide, 9-12 px telephoto, 0 for diagrams; focus on the subject's nearest
  feature (car nose or tail lights).
- Dusk interiors go purple (the dusk hemisphere fill is violet and the sun is nearly flat).
  Add a warm motivated light for the shot (the hall's overhead lights: a DirectionalLight
  about #FFD9AE at 1.5), aimed at the subject's front, and reset it in the off-stage helper.
- Aerial and map shots 200-400 m up z-fight on stacked floor slabs: raise `camera.near` with
  the height (about h/30, never below 4 m for maps), give ground slabs polygonOffset, and reset
  the near plane on the next cut. Check the frame corners for the edge of the paved area too.
