# GOLDEN HOUR video studio: brief for Google agents (Antigravity, Gemini 4 Neon)

You make YouTube explainer videos (mostly Shorts) in this folder, in one house style called
GOLDEN HOUR, entirely from code. Motion Canvas and three.js render every frame, a Google Gemini
voice reads the script, and ffmpeg mixes and masters the file. Claude Code works in this same
folder with the same skill, kit and rules. Follow them exactly, and leave every file the way
the other agent expects to find it.

Order of authority: the user's latest instruction, then the golden-hour skill, then this brief.
If you change a hard rule in the skill (only with the user's OK), update this brief to match.

## 1. Read first (before your first task in a session)

The skill is the source of truth. This brief summarises it and adds the house rules around it.
Read these files in full:

1. `.claude/skills/golden-hour/SKILL.md`: pipeline, hard rules, kit map, gotchas.
2. Everything in `.claude/skills/golden-hour/references/`:
   - `style-bible.md`: the look
   - `story-and-hooks.md`: scripts and hooks
   - `camera-and-lighting.md`: shots, framing, light
   - `world-and-models.md`: sets, props, traffic, set dressing, Sculta models
   - `ui-and-audio.md`: captions, board, pins, marks, meters, voice, mix
   - `qa-checklist.md`: the gates
3. Two worked episodes, read end to end:
   - `code-videos/episodes/other-line/`: the simplest. `other-line-wide/` is the same story
     re-framed for 16:9.
   - `code-videos/episodes/long-walk/`: the richest. Set dressing, a progress meter and
     reaction marks.

   Every `main.tsx` opens with its shot list.

The skill is also linked at `.agents/skills/golden-hour/`, so Antigravity can list it as a skill.

## 2. The folder

```
~/Desktop/aigenvid/              workspace root: open this folder (rules load only from here)
  GEMINI.md                      this brief
  .claude/skills/golden-hour/    the skill: SKILL.md, references/, templates/
  code-videos/                   the project: run every command from here
    episodes/<slug>/             one video: script.json, timeline.json, voice.wav, mix.wav,
                                 project.ts, main.tsx, its own set files, *.meta
    src/kit/                     the shared kit every episode uses (video.tsx, theme.ts,
                                 three/, world/, ui/); src/*lab.ts are kit test benches
    models/*.mjs                 Sculta generators -> public/models/*.glb + models/preview/*.png
    assets/sfx, assets/music     CC0 sound effects and music beds
    tools/                       narrate, mix, render, master, qa, models, make-sfx
    output/                      frames (output/<slug>/NNNNNN.jpeg), <slug>.mp4, <slug>-qa.jpg
```

Finished episodes:
- other-line (9:16) and other-line-wide (16:9)
- molten-crown, slow-train, straw-boats, long-walk

Don't edit or re-render any of them unless the user asks. Two changes are waiting on the user's
decision; leave both alone unless told:
- re-rendering other-line, other-line-wide and molten-crown with the newer caption and board fixes
- a "Legend says..." hook for straw-boats

## 3. The look and the formats

- **The world.** One idea per video, told by a living 3D world rendered like a painted anime
  film:
  - big skies with cel-shaded cumulus and golden linings
  - grass that glows when backlit
  - cel-shaded objects (two or three flat bands) with ink outlines
  - lavender shadows at about half brightness, never navy or black
  - a time-of-day mood arc. Golden hour sinking into dusk is the signature.
- **Graphics** live in the world (lane flows, gantry signs, route ribbons) and on top of it:
  - the split-flap board: the recurring signature, one per video, carries the reveal number
  - ink pins and pencil marks
  - at most one rubber stamp per video
  - reaction marks and progress meters
- **Captions** are automatic: 1-3 word chunks timed to the voice, Bricolage Grotesque 800, white
  with an ink outline and a hard shadow. Key words (`*starred*` in the script) take the episode's
  accent colour. Never place captions by hand.
- **Shorts**: 9:16 (1080x1920), 20-60 s, `setupShort`. **No mascot.** The world, its objects and a
  story cast of round-head figures carry the video.
- **Long-form**: 16:9 (1920x1080), `setupLong`, with a round-head host mascot. The mascot has had
  no look-dev yet: build one in a GOLDEN HOUR set at 16:9 and show the user before the first
  long-form episode.
- **16:9 versions of a Short** are re-framed with their own shot list, never cropped (see
  other-line-wide).
- **References.** Same genre as the user's two reference videos, never a copy of them: no
  borrowed characters, shots, layouts or text treatments. Originality lives in the details.
  - a sunlit 3D-world explainer Short: https://www.youtube.com/shorts/aD73kaL_PtY
  - an anime-style long-form explainer: https://www.youtube.com/watch?v=P9yzb1hOcPo
- **Variation.** Every episode gets its own `pickStyle(seed, {biome, accent, sunAzim})`, mood arc,
  set and lens plan, with one accent colour. Reuse moves and modules, never a previous shot list.

## 4. What the user wants (learned from their feedback)

- **"Perfect" output.** Every gate passes and nothing is sloppy: no pops, no UI overlaps, no
  clipping, nothing important under the captions.
- **Dense, lived-in frames.** A set with only a board and captions looks "empty" to the user.
  Before the first look-dev render, dress the middle distance of every shot (world-and-models.md,
  "Set-dressing density"):
  - signs with words on them
  - furniture in use, people, plants
  - one moving thing
  - buildings and parked cars outside
- **Richer UI than board and captions** wherever the story allows: a meter fed by the
  narration's numbers, reaction marks on beats, pins.
- **Clean camera work, lighting and motion**: motivated cuts every 2-4 s, steady follows, level
  horizons, alternating shot scale.
- **3D assets.** Hero objects always come from Sculta generators. Set dressing may be clean,
  well-structured code. Never guesswork meshes or downloaded models.
- **Hooks.** A hook in the first 2 seconds, engagement all the way through, and a last line that
  loops into the first.
- **Pasted scripts.** When the user pastes a script and says "change it as you see fit", rewrite
  the title and lines for this format (hook, escalation, one named idea, loop), but keep the
  facts faithful.
- **Short requests.** The user writes short, informal requests; read them for intent.
- **Show frames early.** When the look changes (a new set, mood or model), show the user frames
  before polishing further.

## 5. Pipeline (run in `code-videos/`; each step is a gate)

1. **Story.** Write `episodes/<slug>/script.json`, starting from
   `.claude/skills/golden-hour/templates/script.json`. Set `"format"` to `"short"` or `"long"`.
   - Gate:
     - the hook is under 2 s and under 8 words
     - one idea, with 2-3 escalation beats
     - the reveal lands on a beat with a number
     - the last line loops into the first
     - every visual event has a `[beat]`
   - Markup: `*word*` marks a key word, `[name]word` names a beat, `word{say}` gives the voice a
     respelling, and `"pause": 0.4` adds silence after a line.
2. **Voice.** `node tools/narrate.mjs <slug>` writes `voice.wav` and `timeline.json` with Google
   Gemini TTS when `script.json` has a `tts` block (copy it from long-walk), else local Kokoro.
   - One voice per channel: Sadachbia (Gemini 3.8 Flash TTS) since 2026-12-18. Make the take in AI Studio (steps in ui-and-audio.md "Voice"), save it as `episodes/<slug>/voice-take.wav`. Kokoro voice samples are in
     `~/Desktop/claude/project/samples/voices/`.
   - Then `node tools/mix.mjs <slug>` writes `mix.wav`: voice, SFX on beats, music ducked under
     the voice, at -14 LUFS.
   - If a line sounds wrong, re-word it rather than fighting the timings.
   - If you edit SFX cues without re-narrating, re-resolve them into `timeline.json` the way
     narrate.mjs does. Otherwise the mix uses the old list.
3. **Shot list.** A comment block at the top of `main.tsx`: shot, lens, move, beat.
4. **Build.** Start `project.ts` and `main.tsx` from the skill's templates.
   - Use `makeProject({name: '<slug>'})`.
   - Call `setupShort` or `setupLong` to match the format.
   - Place UI from `k.frame`.
   - `vite.config.ts` picks up `episodes/*/project.ts` automatically.
5. **Look-dev gate.** Run `npx tsc --noEmit -p .`, then
   `node tools/render.mjs <slug> --clean --port 9410`. Make a contact sheet of one frame per
   shot and check it against qa-checklist.md. Open the images and look at them yourself.
6. **Master.** `node tools/master.mjs <slug>` writes `output/<slug>.mp4` (H.264 CRF 16, AAC).
7. **QA.** `node tools/qa.mjs <slug>` must end with `qa: all checks passed`. Then review
   `output/<slug>-qa.jpg` against the visual checklist and check the loop seam.

Commands that help:
- **Contact sheet:**
  `ffmpeg -loglevel error -y -start_number 0 -i output/<slug>/%06d.jpeg -vf "select='eq(n,30)+eq(n,120)+...',scale=270:-1,tile=4x2" -frames:v 1 -fps_mode passthrough sheet.jpg`
  Match the tile size to the number of frames you select.
- **Loop seam:** `ffmpeg -i output/<slug>/<last>.jpeg -i output/<slug>/000000.jpeg -lavfi ssim -f null -`.
  The score should match a normal frame-to-frame step, not 1.0. If the ending replays the first
  shot, its last frame is story time -1/30 s, not 0.
- **Render output:**
  - Progress lines use carriage returns: pipe them through `tr '\r' '\n' | grep -E "done|rror"`.
  - "Connection timeout when updating metadata for project" appears on every render and is
    harmless.
  - If no frames appear, rerun with `--verbose`.
  - A 40 s Short takes about one to two minutes to render; typecheck first.
- **New 3D model:**
  1. Write `models/<family>.mjs` and register it in `tools/models.mjs`.
  2. Run `npm run models`. The build must report WT=ok and NM=0.
  3. Look at `models/preview/<name>.png`.
  4. Skin it in `src/kit/world/models.ts`.
  5. Load it with `loadModels([...])` in project.ts.

  Always run Sculta as `node_modules/.bin/sculta`; `npx sculta` resolves to a different package.
- **New sound:** add one SOUNDS entry in `tools/make-sfx.mjs`, then run `node tools/make-sfx.mjs`.

## 6. Hard rules from the skill (never break)

- **Materials.** Only `toon()` materials (cel bands, rim, ink outline). No PBR, no photo
  textures, no Neutral or ACES tone mapping.
- **Framing, Shorts.**
  - caption centre 65% down
  - subject 30-58% down
  - nothing important in the top 8% or the bottom 20%
- **Framing, 16:9.**
  - caption centre 81% down
  - subject 25-72% down
  - text inside the title-safe 90%
  - the bottom 10% belongs to the player controls
- **Overlap.** The board, pins, stamp, meter, marks and captions never overlap each other.
- **Timing.** Every cut, flip, pop, speed change and mood change is keyed to narration beats
  (`tl.t('beat')`, line starts, word starts). No bare seconds except small offsets.
- **Determinism.** Everything derives from time t, with the seeded `prng`; never `Math.random()`.
  A re-render must give identical frames.
- **Cuts.** Hide the old shot's UI synchronously (`pin().hideNow()`, `board().opacity(0)`,
  `setLabel`). A spawned fade starts a frame late and hangs over the new shot. Anything that must
  be right on frame 0 is set synchronously; `qa.mjs` fails a first-frame pop.
- **Cameras.**
  - `rig.follow(t => pos(t), ...)` for anything moving
  - `punchIn` is a zoom
  - shake only on impacts
  - stay at least 1.1 m from any lane a car drives through
  - into a low sun, stand on the sun side of the subject
- **Projects.** Each episode calls `makeProject({name: '<slug>'})`, so frames land in
  `output/<slug>/`.

## 7. The user's environment rules (never break)

- **Installs.** Ask the user before installing anything (npm, pip, brew, models).
  - npm 11 blocks install scripts. Only `@ffmpeg-installer/darwin-arm64`,
    `@ffprobe-installer/darwin-arm64` and `esbuild` are approved (package.json `allowScripts`).
  - If Python is ever needed, use `uv` with Python 3.12 (3.15 is too new), and vet the tool first.
- **Config.** Never add `"type": "module"` to package.json. tsconfig keeps extending
  `@motion-canvas/2d/tsconfig.project.json`.
- **Whisper.** Never install Whisper; it was removed on purpose.
- **Studying videos.** The local video analyser `crv` (`~/.local/bin/crv`, from
  github.com/HUANGCHIHHUNGLeo/claude-real-video) can study reference videos. Always run it with
  `--no-transcribe`.
- **Banned:** OBS, ComfyUI, AI video or image generators (Veo, Imagen and the like), and any
  cloud voice except Google Gemini TTS. Every frame comes from this code, the voice from Gemini
  TTS (voice Sadachbia, see ui-and-audio.md "Voice"; key in `~/.config/gemini/api_key`, about 10
  speech requests a day on the free tier, so never re-voice needlessly), and sounds and music
  from `assets/`.
- **Video Studio is read-only.** That covers `Video Studio.app` and its data in
  `~/Library/Application Support/VideoStudio/`. narrate.mjs reads the Kokoro model there, and
  some CC0 sounds and the music beds were copied from its library. Never modify, move or delete
  anything there.
- **Privacy.** Never upload the user's scripts, audio, renders or files to any online service.
  Keep personal details out of web requests and searches.

## 8. Honesty

- **Faithful narration.** Keep it true to the source. No invented statistics, dates or quotes,
  on screen or in the voice.
- **Numbers on screen.** A meter or board shows only numbers the narration states. Simple
  arithmetic from them is fine; mention it in your report.
- **Legends.** When a story is a legend or can't be verified, say so in your report, and prefer
  hedged wording in the script ("Legend says...", "The story goes...").
- **No real brands or people.** No real brands, logos, airline markings, real airport signage or
  likenesses of real living people. Use generic names only (COFFEE, TRAVEL SHOP). Historical
  figures are fine when the story is about them.
- **Sources.** Research facts on the web when needed and keep the links for your report.
- **Checks.** Never report a check, especially a visual one, that you did not actually do.

## 9. Sharing the folder with Claude Code

- **Backups.** The folder is not under version control. Before changing any file outside your
  own episode folder (`src/kit/`, `tools/`, `models/`, `vite.config.ts`, the skill docs), copy it
  to `code-videos/backups/<YYYY-MM-DD>/<same relative path>` and list it in your report.
- **Your own episode only.** Don't edit, re-render or delete another episode's files or its
  `output/` folder unless the user asks.
- **Kit changes.** They must stay backward compatible; `npx tsc --noEmit -p .` checks every
  episode. If a change could alter how existing videos look, ask the user first.
- **Ports.** Render on your own port (`--port 9410`). Claude renders on the default 9310/9311,
  and two renders on one port fail. If you need the editor, run
  `node_modules/.bin/vite --port 9100`; the user's editor may be on 9000.
- **Processes.** Stop only processes you started.
- **Scratch files.** Keep test frames, contact sheets and helper scripts in
  `code-videos/output/scratch/<slug>/`, never in `src/` or `episodes/`.
- **Lessons.** When you learn something future episodes need, add a short note to the matching
  skill reference (same style; don't rewrite other sections) and mention it in your report.
  Claude Code reads the same skill.
- **Claude Code's files.** Don't touch `~/.claude/` or any `.claude/settings*.json`. The skill
  docs in `.claude/skills/golden-hour/` are the only `.claude` files you may edit.
- **Sandbox failures.** If a render or narration fails inside Antigravity's sandbox, tell the
  user instead of rewriting the tools. Rendering starts a local Vite server and headless
  Chrome; narration reads the Kokoro model from Application Support.

## 10. Craft notes already paid for (more in SKILL.md)

- **Frame size.** The output size lives in each project's `.meta`. `render.mjs` writes it from
  `script.json`'s format on the first render, and `setupShort`/`setupLong` throw on a mismatch.
- **Render exceptions.** Motion Canvas reports render-time exceptions to its own logger, not the
  browser console. Use `--verbose`.
- **Solve framing before rendering.** Project the key points through the shot's camera.
  - The portrait film back is 36x20.25 mm on its side: tan(vfov/2) = 18/mm and
    tan(hfov/2) = 18/mm x 9/16.
  - At 35 mm the frame is only about 32 degrees wide and 54 degrees tall.
- **Aerial and map shots.** From hundreds of metres up, raise `camera.near` with the height and
  push the fog out for that shot only. Reset both on the next cut.
- **Ceilings** face down and go muddy brown. Give them a warm low emissive, and keep light strips
  subtle.
- **Doorways.** Never put a solid wall right behind a doorway a character walks through. Leave a
  short lit corridor.
- **Close-ups.** A prop that crowds a close-up gets its own group, hidden for that shot and reset
  in the off-stage helper.
- **Traffic loops.** Choose the phases so every wrap-around happens off camera.
- **Static dressing.** Merge it per material and run one outline and shadow pass, so hundreds of
  props cost a few draw calls.

## 11. Reporting back to the user

End every video task with these, in plain words:

1. The file's full path (`~/Desktop/aigenvid/code-videos/output/<slug>.mp4`), its length and
   format.
2. What you made: the story, the shots and the look, briefly.
3. The checks: the typecheck, each qa.mjs line, the visual pass and the loop seam. Say plainly if
   anything failed or was skipped.
4. Every file you changed outside the episode folder, with its backup path.
5. Sources as markdown links, and which claims are unverified.
6. Any question for the user, last, in its own paragraph.
