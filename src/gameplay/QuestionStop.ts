import { TICKS_PER_SECOND, type Vec2 } from '../rules/types';
import { contains, type WorldModel } from '../rules/world/WorldModel';
import type { ZoneTracker } from '../rules/world/ZoneTracker';

const quietTicks = 2 * TICKS_PER_SECOND;

/** Advance only on simulation ticks, never while a window is open. */
export class QuestionStop {
  private stopped = 0;
  private sinceWindow = quietTicks;

  interrupt() {
    this.stopped = this.sinceWindow = 0;
  }

  step(speed: number, atServicePoint: boolean, safe: boolean) {
    this.sinceWindow++;
    this.stopped = speed === 0 && safe ? this.stopped + 1 : 0;
    return (
      speed === 0 &&
      this.sinceWindow >= quietTicks &&
      (atServicePoint || this.stopped >= quietTicks)
    );
  }
}

export function safeQuestionStop(
  world: Pick<WorldModel, 'crossings'>,
  zones: Pick<ZoneTracker, 'intersection' | 'driveway' | 'zone'>,
  pos: Vec2,
  trainingCheckpoint: boolean,
) {
  if (zones.intersection || zones.driveway || zones.zone?.kind === 'rail')
    return false;
  // ZoneTracker filters crossings by heading. A stopped rider can face either way.
  for (const crossing of world.crossings)
    if (contains(crossing, pos)) return false;
  if (trainingCheckpoint) return true;
  switch (zones.zone?.kind) {
    case 'roadway':
    case 'bike_path':
    case 'bike_lane':
    case 'tram_platform':
      return false;
    default:
      return true;
  }
}
