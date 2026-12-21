# UI and audio

## Layers (`setupShort` / `setupLong` → `k.layers`)

`fx` (under UI), `ui` (pins, stamps, marks), `captions`, `top` (boards). Coordinates are
centred on the frame. Read the layout lines from `k.frame` (`FORMATS` in `src/kit/video.tsx`);
never hard-code one format's numbers:

| `k.frame` | short (1080x1920) | long (1920x1080) |
|---|---|---|
| `captionY` / `captionSize` / `captionMaxWidth` | 300 (65%) / 96 / 940 | 335 (81%) / 76 / 1500 |
| `topY` / `boardScale` | -640 / 1 | -370 / 0.7 |
| `left` / `right` | -470 / 380 (buttons on the right) | -860 / 860 |
| `top` / `bottom` | -800 / 560 | -480 / 430 |

## Captions (`ui/captions.tsx`)

Automatic from `timeline.json` when the setup gets `timeline` (size and width from `k.frame`): chunks of 1-3 words, timed
to the voice, key words (from `*word*`) in the accent. Style: Bricolage Grotesque 800, white,
ink stroke, hard shadow, pop-in by scale (a chunk is visible from its first frame, so swaps
never blink). Don't hand-place captions in episodes. To turn them off for a
moment, re-word the line instead.

## Split-flap board (`ui/flip.tsx`): the recurring signature

`<FlipBoard style value={'      '} y={k.frame.topY} label={'your lane wins'} opacity={0} scale={k.frame.boardScale * 0.82} />`
- Enter: `all(board().opacity(1, 0.25), board().scale(k.frame.boardScale, 0.35))`.
- `flipTo('1 IN 3', 0.07, 0.05, 6)` on the reveal beat (cue `flap-run`), `relabel(text)`,
  `countTo(n, duration)` for numbers that climb. A digit always flips in through the digits
  before it, never through letters; a cell going blank takes one flap (no run through symbols).
- `setLabel(text)` swaps the label at once. Use it at a cut: a spawned `relabel` starts a frame
  late and shows the old label on the new shot's first frame. To reuse the board for several
  readouts (straw-boats: ARROWS SHOT AT HIM, DEADLINE, ARROWS MADE: 0, ARROWS COLLECTED), set
  `cells` for the longest value so the housing never resizes, then `set(value)` + `setLabel`
  synchronously at each cut.
- One board per video; it carries the reveal number.

## Ink pins and stamps (`ui/ink.tsx`)

- `Pin` labels a 3D object: `at={() => pos(tick()) + lift}`, `label`, `sub`, `tag` offset
  (px), `follow`. `pop()`, `show()`, `hide()` animate; `hideNow()` is for cuts. Keep the tag
  away from the board and captions. In 16:9 diagrams, set the tag level and behind the subject
  in its own lane (`tag={[-330, 0]}`): that stretch is kept clear of traffic, and the tag stays
  under the board even when the subject is in the top lane.
- `tag` is an absolute view position unless `follow` is set. Pop a pin only when its point is
  on screen and nearly still (after a pull-up settles), or its leader points off the frame.
- `stamp(text, {style, size, rotation, sub})` gives `{node, slam(), lift()}`. Slam it on the
  "promise" or verdict beat with `shake(0.05)` and the `stamp` SFX. At most one stamp per
  video.
- Pencil marks: `pencilCircle`, `pencilUnderline`, `pencilArrow`, `pencilCross`, then
  `drawOn(line)` (cue `pencil`).

## Reaction marks (`ui/marks.tsx`)

Manga-style marks over a character's head add life to crowd and close-up shots: `anger`
(throbbing cross), `sweat` (sliding drop), `zzz`, `spark` (twinkle), `bulb` (idea, flashing
rays), `plus` ("+1", rises and fades), `steam` (wisps over a cup). `<Mark rig at={() => point}
kind offset size />` projects its point each frame; `pop()` (easeOutBack), `hide()` and
`hideNow()` work like pins. Put the marks in their own UI node and clear it in `hideUI()`.

- Key each mark to a beat (`untilTime(t)` then `pop()`), one or two per shot, never stacked.
- Only mark faces that are on screen and above the caption line: project the head first.
- Sync marks to cues that are already there (a pop, a thunk, a chime). Add a sound only when
  the moment is otherwise silent (a `ping` under a sparkle).

## Progress meters under the board

A strip under the board can carry a running total the story keeps returning to (long-walk's
`TripMeter`: eight minute cells, green for walking and orange for standing, with pictograms).
Size it to the board's cells (same pitch and housing width) and leave a 12 px gap. Slide it in
once with its first number, and after that only change its contents on beats. Hide it on shots
where it doesn't apply. Its numbers must come from the narration; never invent a figure for it.
Check that it covers nothing the shot needs (long-walk lowered its hall clock to clear it).

## In-world graphics

`LaneFlow` (see world-and-models.md), gantry boards (`sign.write(i, text, sub)`), road signs.
Prefer these over 2D overlays when the information belongs to the world.

## Voice (`tools/narrate.mjs`)

- **Channel voice (since 2026-12-18): Google Gemini TTS `gemini-3.8-flash-tts`, voice Sadachbia**
  ("Lively, lower pitch"; the user picked it by ear in AI Studio). `script.json` holds
  `"tts": {"engine": "gemini", "model": "gemini-3.8-flash-tts", "voice": "Sadachbia", "style":
  "energetic YouTube Shorts narrator, warm and curious, fast-paced, speaking quickly, with a clear
  one-second pause after each line", "source": "voice-take.wav", "tempo": 1.0}`. Without `tts`,
  Kokoro is used (molten-crown is still on Kokoro).
- **Making a take (preferred: AI Studio in Chrome, on the user's Google AI Pro plan, no API
  quota).** aistudio.google.com/generate-speech -> Create new dialog -> speaker Sadachbia, Style =
  the style above, then type every script line (display words, no markup, no `{say}`
  respellings), each followed by ` <long pause> <long pause>` and a blank line (the user's idea:
  explicit pauses make every line break the longest gap). Run (cmd+Return), download (arrow icon
  beside the player; lands in ~/Downloads as "Generated Audio <date>.wav", 24 kHz mono), move it to
  `episodes/<slug>/voice-take.wav`, run narrate.
- **Without `source`** narrate calls the Gemini API itself (key in `~/.config/gemini/api_key`,
  never in the project; free tier = about 10 speech requests a day per model), one request per
  script with the same pause tags, cached in `episodes/<slug>/.tts-cache/`.
- **How narrate splits a take into lines (clip matching):** it cuts the take at every pause of
  0.2 s or more into short clips, joins them with beeps (`.tts-cache/clips-<hash>.wav`), gets every
  clip transcribed once, then gives each script line the run of clips whose words match it
  (digits, years and contractions normalised). The cuts come from the transcript, so no timing
  guess is trusted; a line more than 1 word in 8 off fails the take. Older fallbacks (longest
  pauses / Gemini timing estimates, each beep-checked) remain for takes with too few pauses.
  Timing estimates from Gemini drift by up to a second: never cut by them alone.
- **Transcribing clips when the free API quota is spent (it runs out after a few takes a day):**
  run `NARRATE_OFFLINE=1 node tools/narrate.mjs <slug>`; it names the clip file and clip count.
  In AI Studio (Playground, new chat) upload that wav and send: "This audio holds exactly N short
  spoken clips separated by N-1 beep tones. Only the beeps separate clips; a clip may be a single
  word or a fragment of a sentence. Transcribe each clip exactly as spoken, in order, one entry
  per clip (use an empty string if a clip has no words), spelling numbers as words. Reply only
  with a JSON array of exactly N strings." Save the array as the `clips-<hash>.json` it named and
  run narrate again. `NARRATE_DEBUG=1` prints which clips went to each line.
- **Long-form (more than ~25 lines):** make the take in parts of about 24 lines (AI Studio handles
  ~2 minutes per run), save them as `episodes/<slug>/takes/part1.wav`..., join them with 1.2 s of
  silence into `voice-take.wav` (ffmpeg concat), and note this in `tts.parts`. The clip files then
  come in batches of 40 (`clips-<hash>-p1.wav`...); send each batch to AI Studio the same way.
  For more than ~1000 characters of reply, read the array back in halves.
- **The voice can ad-lib.** One motion-gaming part ran on for a minute of invented sentences after
  its last line. The clip matcher drops clips that belong to no line and prints them as `NOTE: ...
  cut out`; read that list every time, and if it ever contains script words, make a new take.
  A part that runs much longer than its word count suggests (about 2.7 words a second plus the
  pauses) is the warning sign.
- Before trimming anything off a take, transcribe that piece alone: a burst after a long pause at
  the end is usually the line's own "... before you spend" half, not an extra word.
- `tempo` time-stretches the take (pitch kept). Keep 1.0 for Sadachbia (the user approved it at
  natural speed). Gemini reads names correctly, so `{say}` respellings are skipped.
- ElevenLabs was tried and dropped: its free plan forbids commercial use and needs "elevenlabs.io"
  in every video title.
- Kokoro (fallback, local): `kokoro-js` using the model from Video Studio's folder.
- Default voice `af_heart` at speed 1.04. Samples of every voice are in
  `~/Desktop/claude/project/samples/voices/` (af_alloy, af_aoede, af_bella, af_heart,
  af_jessica, af_kore, af_nicole, af_nova, af_river, af_sarah, af_sky, ...). Keep one voice
  per channel.
- Word timings are estimated from silences and syllables (usually within 0.1 s). Good enough
  for 1-3 word captions. Beats come from `[beat]` markers.

## Sound mix (`tools/mix.mjs`)

- Voice plus SFX at their cue times plus a music bed that ducks under the voice. Master at
  -14 LUFS integrated, -1.5 dBTP (two-pass loudnorm), 48 kHz stereo `mix.wav`.
- SFX kit (`assets/sfx`, CC0, made by `tools/make-sfx.mjs`): boom, chime, clack (rail
  joints), click, clink (glasses), crackle, creak (a wooden hull), drum (one war-drum hit),
  drums (seven hits 0.29 s apart), flap, flap-run, furnace, gong, lamp-click, lap (water
  against a hull, a 14 s bed), paper, pencil, ping (a notification), pop, riser, rumble,
  sizzle, splash, stamp, tape, thud, thunk (an arrow into straw or wood), tick-tock, volley
  (bowstrings, then the hiss of many arrows), whoosh, whoosh-soft, wind; and for airports and
  halls: hall (a 46 s room-tone bed), jet (a jet taxiing past), belt (a carousel motor
  starting, plates clacking), buzzer (the carousel start buzzer), pa-chime (three falling
  announcement notes), steps (ten brisk footsteps), roll (a wheeled case on tiles).
- A new synthesised sound is one SOUNDS entry (`d`, an ffmpeg `aevalsrc` expression, a filter,
  tags); `node tools/make-sfx.mjs` builds only the missing ones (`--force` rebuilds all).
- Cues: `script.json` `"sfx": [{at, id, gain, offset}]`; `at` is a beat, a line id or seconds.
  `narrate.mjs` resolves them into `timeline.json`. After editing cues without re-narrating,
  re-resolve them into `timeline.json` (same rule as `narrate.mjs`), or `mix.mjs` mixes the
  old list. A visual event that repeats on a grid (the drummer's strokes) should share the
  sound's grid: one constant for both.
- Music beds (`assets/music`, CC0): calm-drift (calm, reflective), hopeful-dawn (warm,
  playful: golden-hour stories), ominous-depths (dark), tense-pulse (suspense),
  wonder-shimmer (curious, documentary). Gain about -27 dB under voice.
