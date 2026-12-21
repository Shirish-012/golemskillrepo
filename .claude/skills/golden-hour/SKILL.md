---
name: golden-hour
description: Make animated explainer videos in the GOLDEN HOUR style (a lush 3D world with anime cel shading, painted skies, ink-outlined captions, split-flap boards) with the Motion Canvas + three.js kit in ~/Desktop/aigenvid/code-videos. Use for a new YouTube Short or long-form episode, writing a hook or script, a look-dev, 3D props or Sculta models, camera, lighting, UI or motion-graphics work in that kit, and rendering, mixing, mastering or QA of an episode.
---

# GOLDEN HOUR explainers

One idea per video, told through a living 3D world rendered like a painted anime film: sunlit
grass that glows when backlit, cel-shaded props with ink outlines, cumulus with golden linings,
lavender shadows, and a time-of-day arc (golden hour sinking into dusk is the signature).
Explainer graphics live inside the world (lane flows, signs) and on top of it (split-flap
boards, ink pins, rubber stamps), with 1-3 word outlined captions.

- **Shorts (9:16, 1080x1920, 20-60 s): no recurring host.** The world and its objects are
  the characters; a story Short may build its own cast on the mascot rig (`world/cast.ts`).
  `setupShort`.
- **Long-form (16:9, 1920x1080): a mascot host** (`src/kit/world/mascot.ts`). `setupLong`.
  The 16:9 layout is built and proven; the mascot still needs its look-dev (see the end).

Project: `~/Desktop/aigenvid/code-videos` (Motion Canvas 3.17, three r187, vite 5, TS 5).
Worked examples: `episodes/other-line/` (9:16) and `episodes/other-line-wide/` (the same story
re-framed for 16:9; its header lists what changes between formats), and `episodes/molten-crown/`
(a story Short with a cast, a castle set, slow motion, a cutaway diagram and a coronation
ending), and `episodes/slow-train/` (a story Short set on a moving train: a carriage interior
with a cast of riders, cameras that ride inside it, a track-building wave, a tunnel and a
golden-to-dusk arc). Each main.tsx has its shot list on top.

## Pipeline (each step is a gate: do not start the next until it passes)

1. **Story.** Write `episodes/<slug>/script.json` (template: `templates/script.json`). Set
   `"format"`: `"short"` (9:16) or `"long"` (16:9); it decides the project size.
   Read `references/story-and-hooks.md` first. Gate: the hook states the paradox in under
   2 s, the whole video explains one idea, and the last line loops back into the first.
2. **Voice and timing.** `node tools/narrate.mjs <slug>` (Google Gemini TTS, voice Sadachbia, from a take made in AI Studio; see ui-and-audio.md "Voice"; Kokoro if `tts` is unset) gives
   `voice.wav` and `timeline.json` (word times plus `[beat]` times). Then
   `node tools/mix.mjs <slug>` gives `mix.wav` (voice, SFX on beats, ducked music, -14 LUFS).
   Listen once. Re-word lines that sound wrong rather than fighting timings.
3. **Shot list.** A comment block at the top of `main.tsx`: shot, lens, move, beat.
   Read `references/camera-and-lighting.md`. Cut every 2-4 s; every cut has a reason.
4. **Build.** `project.ts` and `main.tsx` from `templates/`. Call `setupShort` or `setupLong`
   to match the format and place UI from `k.frame` (never hard-coded 9:16 numbers). A 16:9
   video needs its own shot list: re-frame, never crop. Sets, props, traffic and models:
   `references/world-and-models.md`. UI and sound: `references/ui-and-audio.md`. New 3D models
   come from Sculta generators (`npm run models`), never from guesswork meshes.
5. **Look-dev gate.** `node tools/render.mjs <slug> --clean`, then a contact sheet of one
   frame per shot. Check it against `references/qa-checklist.md`. When the look itself changed
   (new set, mood, model), show the user the frames before polishing further.
6. **Master.** `node tools/master.mjs <slug>` gives `output/<slug>.mp4` (H.264 CRF 16, AAC).
7. **QA.** `node tools/qa.mjs <slug>` must print `qa: all checks passed`; then review
   `output/<slug>-qa.jpg` with the visual checklist. Report the file path to the user.

## Hard rules

- **Look:** only `toon()` materials (cel bands, rim, ink outline); no PBR, no photo textures.
  Shadows stay lavender at about half the lit value, never navy. That comes from the sun and
  sky-fill balance in `SKIES` plus the cel tone curve in `Three.tsx`. Don't switch back to
  three's Neutral or ACES tone mapping; they crush the shadows.
- **Framing:** the subject sits above the caption line. Shorts: caption centre 65% down;
  nothing important in the bottom 20% (platform UI) or the top 8%. 16:9: caption centre 81%
  down; subject between 25% and 72% down; text inside the title-safe 90%; the bottom 10% is
  the player's controls. UI pieces (board, pin tags, stamp, captions) never overlap each
  other.
- **Timing:** every cut, flip, pop, speed change and mood change is keyed to narration beats
  (`tl.t('beat')`, `tl.line(id).start`, word starts). No bare seconds except small offsets.
- **Determinism:** everything derives from time t (traffic integrates speed from 0; seeded
  `prng`). Never `Math.random()`. Scrubbing and re-rendering must give identical frames.
- **Variation:** every episode gets its own `pickStyle(seed, {biome, accent, sunAzim})`,
  set, mood arc and lens plan. Reuse moves and modules, never a previous episode's shot list.
  It must read as the same channel, never as a copy of the reference channels.
- **Cameras:** `rig.follow(t => pos(t), ...)` (time-aware subject, so speed never drifts the
  framing); `punchIn` is a zoom; shake only on impacts. Keep the camera at least 1.1 m clear of
  any lane a car drives through. When shooting into a low sun, put the camera on the sun side of
  the subject so its long shadow rakes away diagonally, not at the lens.
- **Project setup:** `makeProject({name: '<slug>', ...})`, so frames go to `output/<slug>/`.
  Never add `"type": "module"` to package.json. tsconfig keeps extending
  `@motion-canvas/2d/tsconfig.project.json`.
- **Off limits:** don't install Whisper (removed on purpose), no cloud voice other than Google Gemini TTS (ElevenLabs free plan is non-commercial), and don't
  modify `Video Studio.app` (only its Kokoro model and CC0 sound files are read).

## Kit map (`src/kit/`)

| Area | Files | What |
|---|---|---|
| Frame | `video.tsx` (`short.tsx` re-exports it) | `setupShort` / `setupLong(view, {style, timeline, world})` give world, rig, tl, `frame` (size, caption and board lines, safe bounds, board scale), layers `{fx, ui, captions, top}`, `focus()`, `bokeh()`, `flash()`, `onFrame()`, `start()`; `FORMATS` holds both layouts |
| Look | `theme.ts`, `world/toon.ts`, `three/Three.tsx`, `three/post.ts` | moods (`SKIES`), biomes, `pickStyle`; toon materials, outlines; cel tone curve; DOF, bloom (emissive only), grade, whip blur |
| World | `world/env.ts`, `sky.ts`, `grass.ts`, `sets.ts`, `props.ts` | `World` (`toMood`), sky dome with cel cumulus, backlit grass, `highwaySet`, trees, bushes, rocks, houses, lamps, highway, gantry |
| Motion | `world/rig.ts`, `world/traffic.ts`, `world/fx.ts` | lenses and cinematography moves; deterministic traffic with hero lane changes; puffs, rings, confetti, rain |
| Models | `world/models.ts`, `models/*.mjs`, `tools/models.mjs` | Sculta GLBs skinned by material name; `car(kind, paint)` |
| Explainer | `world/overlays.ts`, `ui/flip.tsx`, `ui/ink.tsx`, `ui/marks.tsx`, `ui/captions.tsx`, `ui/glare.tsx` | `LaneFlow`; `FlipBoard`; `Pin`, `stamp`, pencil marks; reaction marks (anger, sweat, zzz, spark, bulb, +1, steam); captions; sun glare |
| Mascot | `world/mascot.ts` | long-form host; the rig behind every character: poses, walk, `lean`, `laugh`, `headTo`, two-bone hand IK `reachTo(side, worldPoint)` (arms reach 0.36 m) |
| Cast and court | `world/cast.ts`, `world/court.ts`, `world/molten.ts` | story characters (king, knights, smith, farmer, courtiers: garments, hats, hair, beards); castle courtyard set with shrine, throne, braziers, banners; molten curtain/pool, sparks, `TimeWarp` slow motion |

## Commands (run in `code-videos/`)

```
npm start                              # editor at http://localhost:9000 (pick the project)
node tools/narrate.mjs <slug>          # script.json -> voice.wav + timeline.json
node tools/mix.mjs <slug>              # -> mix.wav (-14 LUFS, -1.5 dBTP)
npm run models                         # models/*.mjs -> public/models/*.glb + previews
node tools/render.mjs <slug> --clean   # -> output/<slug>/NNNNNN.jpeg   (lab = look-dev bench;
                                       #    keeps output/<slug>.mp4, which is stale until re-mastered)
node tools/render.mjs <slug> --verbose # relay every browser console line when debugging
node tools/master.mjs <slug>           # -> output/<slug>.mp4
node tools/qa.mjs <slug>               # checks + output/<slug>-qa.jpg
npx tsc --noEmit -p .                  # typecheck before every render
```

Contact sheet of chosen frames (4 wide):
`ffmpeg -start_number 0 -i output/<slug>/%06d.jpeg -vf "select='eq(n,30)+eq(n,120)+...',scale=270:-1,tile=4x2" -frames:v 1 -fps_mode passthrough sheet.jpg`
(the installed ffmpeg rejects `-vsync`). Tiles come out in frame order, whatever order the
`select` lists them in, and tile row r of a 360x640 sheet spans y 640r to 640(r+1): count rows
before judging a vertical position, and open the full-resolution frame when it matters.

## References: read when

- `references/style-bible.md`: before any visual decision (palette, moods, materials,
  skies, what we take from the references and what makes this style ours).
- `references/story-and-hooks.md`: writing or reviewing a script.
- `references/camera-and-lighting.md`: shot lists, lenses, moves, framing, light.
- `references/world-and-models.md`: sets, props, traffic, overlays, Sculta model workflow.
- `references/ui-and-audio.md`: captions, boards, pins, stamps, voice, SFX, music.
- `references/qa-checklist.md`: the look-dev gate and before delivering.

## Gotchas already paid for

- **Cameras on moving sets read the frame clock.** Trains, carriages and cars are placed in
  `onFrame` at the frame time. A camera computed in a tween from `useTime()` uses the thread's
  own clock, which snaps to each cut's exact second and runs up to a frame off: at 45 m/s
  that is 1.5 m, enough to put the lens inside a seat or a head. Compute riding cameras from
  `useThread().fixed` (slow-train `frameTime()`, `ride()`, `shoot()`), or place the camera in
  the same `onFrame` callback as the subject.
- **Captions pop by scale, not opacity.** A fade-in on each chunk left two blank frames at
  every swap (the tween's first frame lands a frame late). Fixed in `ui/captions.tsx`: a chunk
  is visible from its first frame. Keep it that way.

- **Threads outlive cuts.** A walk or pose tween started in one shot keeps running into the
  next and overrides that shot's `at()` placement. End every action before its shot's cut.
  Steam, glints and other spawned effects too: clear or time them out by the cut (the
  molten-crown `clearSteam()` at the top of every shot block).
- **Chibi proportions block the hands.** The head is as wide as the shoulders, so anything held
  in front of the chest hides behind the head from any camera behind the character. Hold props
  out to the side, cut to the front, or film the reverse angle.
- Hand IK targets must be functions re-evaluated each frame (`st.ik(side, () => point)`), with
  the target itself eased. IK runs in `onFrame` (render time), after the animation threads.
- A punch-in that holds (`punchIn(..., true)`) carries into the next shot unless that shot
  calls `rig.set` with a position (which resets it).
- Rendering frames when `output/<slug>.mp4` exists used to stop after ~10 s (the old mp4 was
  read as FFmpeg-exporter progress). Fixed in `tools/render.mjs`; if a render ever ends early,
  `qa.mjs`'s duration check catches it.

- **Spawned threads start one frame late.** Anything that must be right on frame 0 is set
  synchronously: `setupShort` sets the clock (`tick`), `start()` sets the drift, and `Three`
  builds its passes before `onBeforeRender` fills their uniforms. At a cut, hide the old
  shot's UI synchronously (`pin().hideNow()`, `board().opacity(0)`). A spawned `hide()` or fade
  hangs over the new shot for several frames. `qa.mjs` fails a first-frame pop (`start`).
- The output size lives in the project's `.meta` (`shared.size`), not in code. The render tool
  writes a new episode's `.meta` from `script.json`'s format and stops on a mismatch;
  `setupShort` / `setupLong` also throw if the project size doesn't match their format.
- Motion Canvas reports render-time exceptions to its own logger, not the browser console.
  The kit mirrors errors and warnings (`video.tsx`). If a render produces no frames, rerun with
  `--verbose`; the tool also dumps the editor's on-screen text.
- The output folder is the `makeProject` name. Without one, every episode is called "project".
- A critically damped follow trails a subject by 2v/omega. The rig feeds velocity forward, but
  only exactly when the subject takes `t`.
- An old `punchIn` dollied toward the look target (a 60 m target meant a 3.6 m lurch). It is
  a zoom now. Keep it that way.
- Mipmapped cloud edges made linings run all round each cloud. Linings measure coverage
  *drop* along the sun direction (`sky.ts`). Don't reintroduce fixed 8-direction taps.
- `npx sculta` resolves to a different npm package. Use `node_modules/.bin/sculta`.
- A look-dev bench project (`src/<name>.ts` + `.meta`) must also be listed in the `project`
  array of `vite.config.ts`, or the render gets a 404 and writes no frames.
- `ui/glare.tsx` ray-tests the sun against `world.root`. Every `THREE.Sprite` (halos, mist,
  glows) needs `raycast = () => {}`, or the render dies on a null `matrixWorld`. Give sprites
  `userData.noOutline = true` too.
- Pale mist sprites vanish against sunlit water. To show fog, put a soft sprite in front of
  something with edges (the next boat in a line) so it visibly veils it, and point pins there.
- Props in a mascot's hand (cups, arrows): set their world orientation each frame in `onFrame`
  after `reachTo` (`hand.getWorldQuaternion().invert().multiply(want)`); with IK the hand's own
  orientation is arbitrary, so a fixed local rotation ends up across the face. A prop parked at
  the hand's origin hides inside the hand sphere: offset it (a cup sits 0.05 above the hand).
- The mascot's arm reaches 0.36 m from the shoulder (0.17 + 0.19). A seated character cannot
  lift a hand above face height; anything raised near the face crosses it. Toast out to the side.
- Plan close framings numerically before rendering: project the key points (faces, head tops,
  pin anchors) through a 9:16 camera with vertical fov `2 atan(18 / mm)`; the render matched
  these predictions to within a few pixels in straw-boats.
- Episode-scale sets belong in the episode folder, not the kit: `episodes/straw-boats/` has a
  river with fog-bank cards (keep-out uniforms fade cards near the boat line, the camp wall and
  the water, so no card cuts through a hull), a 20-boat fleet with per-side hit counts, a
  water-stockade camp, a riverbank pavilion and a boat cabin. Reuse them by copying.
- npm 11 blocks install scripts. These are approved: @ffmpeg-installer/darwin-arm64,
  @ffprobe-installer/darwin-arm64, esbuild. Python 3.15 is too new for some tools; use
  `uv` with Python 3.12 if one is needed.

## Long-form status (do this before the first long-form episode)

The 16:9 frame is ready: `setupLong`, the `long` format in `FORMATS` (captions on the lower
third at 76 px, board at 0.7 scale, landscape film back), format-aware render and QA tools,
and the worked example `episodes/other-line-wide`. Still to do: `mascot.ts` exists (round head,
minimal face, scarf, poses, expressions, walk, hop, say, react) but has not had a look-dev pass
in this style. Look-dev the mascot in a GOLDEN HOUR set at 16:9 and show the user before
writing the first long-form episode.
