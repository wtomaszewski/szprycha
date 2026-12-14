import { TICKS_PER_SECOND, type RiderState } from '../../rules/types';
import {
  contains,
  distanceToLine,
  type Intersection,
} from '../../rules/world/WorldModel';
import type { ZoneTracker } from '../../rules/world/ZoneTracker';

// Sample once per simulation tick. A turn can briefly lose the approach lane.
export class Approach {
  private target?: Intersection;
  private entered = false;
  private lost = 0;

  reset() {
    this.target = undefined;
    this.entered = false;
    this.lost = 0;
  }

  update(
    { lane, intersection }: Pick<ZoneTracker, 'lane' | 'intersection'>,
    { pos, speed, mode }: Pick<RiderState, 'pos' | 'speed' | 'mode'>,
  ) {
    if (mode !== 'riding') {
      this.reset();
      return false;
    }
    const distance = lane ? distanceToLine(lane, pos) : Infinity;
    if (this.target) {
      if (intersection === this.target) this.entered = true;
      const near = this.entered
        ? contains(this.target, pos, 0.65)
        : lane?.intersection === this.target && distance <= 12;
      if (near) this.lost = 0;
      else if (++this.lost >= TICKS_PER_SECOND / 5) this.reset();
    }
    if (!this.target && lane && distance >= 0 && distance <= 10 && speed <= 3.5)
      this.target = lane.intersection;
    return !!this.target;
  }
}
