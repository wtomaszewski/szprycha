import { TICKS_PER_SECOND, type RiderState } from '../../rules/types';
import {
  contains,
  distanceToLine,
  type Intersection,
  type WorldModel,
} from '../../rules/world/WorldModel';
import type { ZoneTracker } from '../../rules/world/ZoneTracker';

// Metres. Leave room to fade out between Bazar and the roundabout (23.25 m).
const enterDistance = 18;
const releaseDistance = enterDistance + 2;
const edgeMargin = 0.65;
// The bridge cycle crossing runs up to 3 m outside the castle junction.
const cycleMargin = 3;
const lostTicks = TICKS_PER_SECOND / 5;

type Position = Pick<RiderState, 'pos' | 'heading' | 'mode' | 'speed'>;

// Cycle paths can run beside the car lanes. Project onto the junction edge
// for the camera only, without assigning a traffic lane to the rider.
function cycleApproach(
  world: WorldModel,
  { pos, heading }: Position,
  target?: Intersection,
) {
  const dx = Math.cos(heading);
  const dy = Math.sin(heading);
  const horizontal = Math.abs(dx) > Math.abs(dy);
  let nearest: Intersection | undefined;
  let best = releaseDistance;
  for (const junction of world.intersections) {
    const across = horizontal ? pos.y - junction.y : pos.x - junction.x;
    const span = horizontal ? junction.height : junction.width;
    if (across < -cycleMargin || across > span + cycleMargin) continue;
    const along = horizontal ? pos.x - junction.x : pos.y - junction.y;
    const distance =
      (horizontal ? dx : dy) > 0
        ? -along
        : along - (horizontal ? junction.width : junction.height);
    if (
      distance >= 0 &&
      distance <= best &&
      (junction === target || distance <= enterDistance)
    ) {
      nearest = junction;
      best = distance;
    }
  }
  return nearest;
}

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
    {
      lane,
      intersection,
      zone,
      crossing,
    }: Pick<ZoneTracker, 'lane' | 'intersection' | 'zone' | 'crossing'>,
    rider: Position,
    world: WorldModel,
  ) {
    const { pos, mode } = rider;
    if (mode !== 'riding') {
      this.reset();
      return false;
    }
    const bikeCrossing = crossing?.kind === 'bike';
    const cycle = !lane && (zone?.kind === 'bike_path' || bikeCrossing);
    const inside =
      intersection ??
      (bikeCrossing
        ? world.intersections.find((j) => contains(j, pos, cycleMargin))
        : undefined);
    const ahead =
      lane?.intersection ??
      (cycle && !inside ? cycleApproach(world, rider, this.target) : undefined);
    // Projecting onto the final straight alone would trigger over 100 m
    // early on the long bend leading into the east side of the roundabout.
    const distance = !lane
      ? 0
      : lane.path.segments.length === 1
        ? distanceToLine(lane, pos)
        : Math.hypot(lane.end.x - pos.x, lane.end.y - pos.y);
    if (this.target) {
      if (inside === this.target) this.entered = true;
      const near = this.entered
        ? inside === this.target || contains(this.target, pos, edgeMargin)
        : ahead === this.target && distance <= releaseDistance;
      if (near) this.lost = 0;
      else if (++this.lost >= lostTicks) this.reset();
    }
    if (!this.target && bikeCrossing && inside) {
      this.target = inside;
      this.entered = true;
    }
    if (!this.target && ahead && distance <= enterDistance && distance >= 0)
      this.target = ahead;
    return !!this.target;
  }
}
