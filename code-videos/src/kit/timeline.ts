// The episode timeline: one JSON (written by tools/narrate.mjs) that drives animation beats,
// captions and the sound mix, so picture and audio can never drift apart.
import {useTime, waitFor, ThreadGenerator} from '@motion-canvas/core';

export interface Word {
  w: string;
  start: number;
  end: number;
  /** Marked *like this* in the script: printed on key-word tape. */
  key?: boolean;
}
export interface Line {
  id: string;
  text: string;
  start: number;
  end: number;
  words: Word[];
}
export interface TimelineData {
  version: number;
  duration: number;
  lines: Line[];
  beats: Record<string, number>;
}

export class Timeline {
  /**
   * @param offset - where this Motion Canvas scene starts inside the episode audio (s).
   *   Shorts are usually one scene (offset 0). For multi-scene episodes pass each scene's
   *   start so every scene still reads episode-absolute beats.
   */
  public constructor(
    public readonly data: TimelineData,
    public readonly offset = 0,
  ) {}

  public get duration() {
    return this.data.duration;
  }

  /** Scene-local time (s) of a named beat, a line id ("hook", "hook.end"), or a number. */
  public t(at: string | number): number {
    if (typeof at === 'number') return at;
    const [name, edge] = at.split('.');
    if (name in this.data.beats && !edge) return this.data.beats[name] - this.offset;
    const line = this.data.lines.find(l => l.id === name);
    if (line) return (edge === 'end' ? line.end : line.start) - this.offset;
    throw new Error(`timeline: no beat or line "${at}"`);
  }

  public line(id: string): Line {
    const line = this.data.lines.find(l => l.id === id);
    if (!line) throw new Error(`timeline: no line "${id}"`);
    return line;
  }

  /** Seconds from now until `at` (never negative). */
  public left(at: string | number, offset = 0): number {
    return Math.max(0, this.t(at) + offset - useTime());
  }

  /** Wait until a beat/line (plus offset). Use `lead` to start a move slightly early. */
  public *until(at: string | number, offset = 0): ThreadGenerator {
    const dt = this.left(at, offset);
    if (dt > 0) yield* waitFor(dt);
  }

  /** Duration between two marks, handy for "move until the next beat". */
  public span(from: string | number, to: string | number): number {
    return Math.max(0.05, this.t(to) - this.t(from));
  }

  /** All words with scene-local times. */
  public get words(): Word[] {
    return this.data.lines.flatMap(l =>
      l.words.map(w => ({...w, start: w.start - this.offset, end: w.end - this.offset})),
    );
  }
}

/** Wait until absolute time t (s) in the current scene. */
export function* untilTime(t: number): ThreadGenerator {
  const dt = t - useTime();
  if (dt > 0) yield* waitFor(dt);
}
