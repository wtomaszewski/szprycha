import type { Vec2 } from '../rules/types';
import {
  boxCenter,
  contains,
  type Box,
  type WorldModel,
} from '../rules/world/WorldModel';

/** The school door in the Miasteczko map (#329). Other cities have none. */
export const schoolQuizPoi = 'school-quiz';
export const schoolEntrance = 'school-entrance';
export const schoolApproach = 'school-approach';

export type SchoolStep = 'open' | 'hint' | undefined;

/**
 * Opens the quiz in the school forecourt only after a stop or while the
 * rider walks the bike. One opening per visit: the rider has to leave the
 * forecourt before it can open again, so closing the panel resumes the ride.
 * A rider still on the bike in the street in front gets one hint per ride,
 * like the sign hints in Miasteczko.
 */
export class SchoolQuizEntrance {
  private used = false;
  private hinted = false;

  private constructor(
    readonly area: Box,
    /** Where the map markers point: the school door. */
    readonly door: Vec2,
    private readonly approach?: Box,
  ) {}

  static find(world: WorldModel) {
    const area = world.triggers.get(schoolEntrance);
    const door = world.pois.get(schoolQuizPoi);
    if (!area || !door) return undefined;
    return new SchoolQuizEntrance(
      area,
      boxCenter(door),
      world.triggers.get(schoolApproach),
    );
  }

  step(pos: Vec2, speed: number, walking: boolean): SchoolStep {
    const entrance = contains(this.area, pos);
    if (!entrance) this.used = false;
    if (!entrance && !(this.approach && contains(this.approach, pos)))
      return undefined;
    if (entrance && !this.used && (speed === 0 || walking)) {
      this.used = this.hinted = true;
      return 'open';
    }
    if (this.hinted || walking || speed === 0) return undefined;
    this.hinted = true;
    return 'hint';
  }

  /** The panel could not open (another dialog was up): try at the next step. */
  retry() {
    this.used = false;
  }
}
