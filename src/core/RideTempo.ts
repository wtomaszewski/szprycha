import { TICKS_PER_SECOND } from '../rules/types';

export const gameSpeeds = [100, 75, 50] as const;
export type GameSpeed = (typeof gameSpeeds)[number];

/** Accumulate fractions of a fixed tick. Only a new attempt restores ranking eligibility. */
export class RideTempo {
  private fraction = 0;
  slowed = false;

  reset() {
    this.clearFraction();
    this.slowed = false;
  }

  clearFraction() {
    this.fraction = 0;
  }

  steps(seconds: number, speed: GameSpeed) {
    this.slowed ||= speed < 100;
    this.fraction += seconds * TICKS_PER_SECOND * (speed / 100);
    const ticks = Math.floor(this.fraction + 1e-9);
    this.fraction -= ticks;
    return ticks;
  }
}
