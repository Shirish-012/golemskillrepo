# Story and hooks

## What the references do (studied from their captions and frames)

- **Reference Short (59 s).** It opens on a counterintuitive claim stated as plain fact:
  "If you plant a tree beside an empty road, cars will steer right into it." Then come absurd
  escalating beats, each worse than the last: the town adds a flashing arrow and crashes
  double; the tow-truck driver sets up a lawn chair; the sheriff crashes, chops the tree down,
  then hits the stump. Then the turn: "So how does this keep happening? Well, it's called target
  fixation." A two-sentence mechanism follows, and it ends on a callback ("even when it's
  just a stump").
- **Reference long-form (15 min).** Second-person, present-tense immersion ("You just woke up
  from a hundred-year simulation. You are fifteen years old."). Short declarative sentences,
  hard specific numbers ("a thousand beds", "number one thousand", "24 hours vs 100 years"),
  rules revealed one at a time, scenes that open on a sensory detail.

## Our structure (Shorts, 20-45 s)

| Part | Length | Job | Example (`episodes/other-line`) |
|---|---|---|---|
| Hook | 0-2 s | the paradox as fact, with the picture proving it | "The other lane *always* moves faster." |
| Promise | 1-2 s | name the kind of answer | "It's not bad luck. It's *math.*" |
| Setup | 2-3 s | the rules of the world, one image | "Three lanes. You pick the middle one." |
| Escalation | 4-8 s | 2-3 beats, each worse, last one ironic | "Left lane moves. Right lane moves. Yours? *Nothing.*" / "So you switch... and your new lane *stops.*" |
| Reveal | 4-6 s | the named idea, as a number on the board | "...the chance yours is fastest is *one* in *three.*" |
| Twist | 3-5 s | the second, human layer | "And you only remember the times you *lost.*" |
| Loop | 2-4 s | the last line feeds into the first | "Which is why the other lane... always moves *faster.*" |

Long-form uses the same arc per chapter, hosted by the mascot, with "you" narration, a cold
open on the most surprising moment, and numbers made physical (boards, counters).

## Hook rules

1. The first frame already shows the situation (no logo, no black, no title card).
2. State it as fact, not a question. Paradox, surprising number, or "you" in a familiar bind.
3. Under 2 s and under 8 words. The key word (the one that hurts) is `*starred*`.
4. Motion in the first second: something overtakes, falls or flips. The camera moves too.
5. The loop: the final shot rhymes with the first (same composition, changed light) so a
   replay feels seamless.

## Writing narration lines (`script.json`)

- One sentence per line object, 3-14 words. Short words; contractions ("It's", "you're").
- Markup: `*word*` is a key word (accent caption, can drive punch-ins); `[beat]word` names
  a moment at the start of `word` (use it in scenes as `tl.t('beat')`). Put a beat on every
  word the picture must hit: the reveal number, the impact verb, each escalation step.
- `"pause": 0.4` after a line gives a beat of silence (before a twist or after an impact).
- Ellipsis "..." reads as a short hesitation in Kokoro, which is good before an ironic turn.
- Numbers: write them as words ("one in three") so captions and voice match.
- No filler ("Did you know", "In this video"), no calls to action in Shorts.
- Read it aloud at speed 1.04: 2.6-3 words per second is the right pace.

## SFX cue rules (`script.json` "sfx")

Cue on beats, never on silence: `whoosh` and `whoosh-soft` (passes, transitions), `pop` (pins
appearing), `flap-run` (board flips), `stamp` (stamp slams, the "math" moment), `thud`
(impacts, things stopping), `tick-tock` (waiting), `chime` (the "here's the trick" turn),
`pencil` (pencil marks), `riser` (into a reveal), `boom` (rarely). Gains -6 (impacts) to -14
(ambient whooshes).

## Checklist before narrating

- [ ] Hook under 2 s, a fact, picture-provable
- [ ] Exactly one idea, named in plain words
- [ ] 2-3 escalation beats, the last ironic
- [ ] The reveal lands on a beat with a number the board can show
- [ ] Final line loops to the first
- [ ] Every visual event has a `[beat]`
