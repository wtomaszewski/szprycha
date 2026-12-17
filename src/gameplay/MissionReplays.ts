import { TICKS_PER_SECOND } from '../rules/types';
import type { Verdict } from '../rules/types';
import type { ReplayBuffer, ReplayFrame } from './ReplayBuffer';

export type Moment = { frames: readonly ReplayFrame[] } & (
  { verdict: Verdict } | { verdict: undefined; waterAt: number }
);

// Keep a 15 fps copy of the rolling history. Adjacent errors can share samples,
// even when the rolling buffer has since wrapped or been cleared at a checkpoint.
export class MissionReplays {
  readonly moments: Moment[] = [];
  private readonly copies = new WeakMap<ReplayFrame, ReplayFrame>();

  capture(buffer: ReplayBuffer, verdicts: readonly Verdict[]) {
    let frames: ReplayFrame[] | undefined;
    for (const verdict of verdicts) {
      if (verdict.kind === 'good') continue;
      frames ??= this.snapshot(buffer);
      this.moments.push({ verdict, frames });
    }
  }

  captureWater(buffer: ReplayBuffer, waterAt: number) {
    this.moments.push({
      verdict: undefined,
      waterAt,
      frames: this.snapshot(buffer),
    });
  }

  private snapshot(buffer: ReplayBuffer) {
    const frames: ReplayFrame[] = [];
    for (let i = 0; i < buffer.size; i++) {
      const frame = buffer.frame(i)!;
      if (
        i &&
        i !== buffer.size - 1 &&
        Math.round(frame.at * TICKS_PER_SECOND) % 4
      )
        continue;
      let copy = this.copies.get(frame);
      if (!copy || copy.at !== frame.at) {
        copy = {
          ...frame,
          environment: { ...frame.environment },
          rider: { ...frame.rider },
          rival: frame.rival && { ...frame.rival },
          actions: { ...frame.actions },
          actors: frame.actors.map((actor) => ({ ...actor })),
          props: frame.props.map((prop) => ({ ...prop })),
        };
        this.copies.set(frame, copy);
      }
      frames.push(copy);
    }
    return frames;
  }
}
