# QA checklist

## Automated (`node tools/qa.mjs <slug>`, must be all PASS)

- format: the episode's format from `script.json` (short 1080x1920, long 1920x1080), 30 fps,
  H.264 + AAC 48 kHz
- duration: picture covers the narration with a 0.1-1.5 s tail; audio and video agree
- black: no black stretch of 0.1 s or more
- frozen: no frozen stretch of 0.8 s or more (the world always moves)
- start: frame 0 flows into frame 1 like any later pair (no one-frame pop at the open)
- loudness: -14 ±1 LUFS integrated, true peak at most -1.0 dBTP
- sheet: `output/<slug>-qa.jpg` (16 frames) for the visual pass below

## Visual pass (one frame per shot, plus the first and last frame)

Framing and UI
- [ ] Subject above the caption line, never under a caption (Shorts: 30-58% down; 16:9:
      25-72% down)
- [ ] Nothing important in the platform zones (Shorts: bottom 20%, top 8%; 16:9: bottom 10%,
      outside the title-safe 90%)
- [ ] No fixed set piece (gantry, sign, tree) between the camera and the subject
- [ ] Board, pin tags, stamp and captions never overlap each other; a strip under the board
      (a meter) doesn't hide anything the shot needs
- [ ] Every shot has lived-in detail in its middle distance (signage, furniture in use,
      plants, a moving thing); no bare walls behind the subject, no empty ground outside
      (see world-and-models.md, "Set-dressing density")
- [ ] No prop crowds a close-up (on the subject's shoulder or cut by the frame edge); reaction
      marks sit over on-screen faces and never cover the board or captions
- [ ] Caption chunk matches the word being spoken; key words in the accent

Look
- [ ] Shadows lavender or violet at about half brightness, not navy or black
- [ ] Ink outlines present on all solid objects, none on grass, sky or overlays
- [ ] Clouds: crisp silhouettes; linings only on edges facing the sun; no rings or halos
- [ ] Daytime lamps read as coloured lenses (red tail, cream head), not white blobs
- [ ] Grass glows when backlit; no dark grass walls in the foreground
- [ ] Mood changes are smooth crossfades, lamps ramp with them

Camera
- [ ] Each shot has one readable idea; scale alternates between shots
- [ ] Horizon level and on a third (or out of frame)
- [ ] No camera clipping through cars or props; no car popping in or out in view
- [ ] Moving sets: the camera rides with the subject (no lens inside a seat, a wall or a head;
      no near rider's head filling the bottom of the frame)
- [ ] Follow shots hold their framing at speed (no drift toward or away from the subject)
- [ ] Transitions: whips are clean streaks; punch-ins are zooms (no lurch)
- [ ] Cuts: look at the 3 frames after every cut. No pin, board or stamp from the old shot
      hangs over the new one (unless it is meant to carry across and re-anchors cleanly)

Story and sound
- [ ] The first frame shows the situation; motion starts in the first second
- [ ] Every beat (`[beat]`) has a visible event on it
- [ ] SFX land on their beats; music never masks the voice
- [ ] Last shot rhymes with the first (loop). If the last shot replays the first in story
      time, its last frame must be story time -1/30, not 0: compare the last frame with frame
      0 (`ffmpeg -i last.jpeg -i 000000.jpeg -lavfi ssim -f null -`). SSIM 1.0 means a
      repeated frame (a hitch on every loop); it should match normal frame-to-frame change.

## When something fails

- No frames: `node tools/render.mjs <slug> --verbose` and read the editor text it dumps.
  Check `makeProject({name})` matches the output folder.
- Framing drifts: follow must get `t => pos(t)`.
- Navy shadows: a weak sky fill or the wrong tone mapping (must be `CustomToneMapping`).
- Loudness off: rerun `node tools/mix.mjs <slug>`, then master again.
