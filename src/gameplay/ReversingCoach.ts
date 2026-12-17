import { TICKS_PER_SECOND, type RiderState } from '../rules/types';
import { trafficFootprints } from '../rules/world/Footprint';
import { contains, type Box } from '../rules/world/WorldModel';

const parked = 6 * TICKS_PER_SECOND;
const leg = 5 * TICKS_PER_SECOND;
const { halfLength, halfWidth } = trafficFootprints.bus;

// The map rectangle covers the entire sweep, from the westernmost rear
// bumper to the parked nose. Only advance the clock on clear ticks.
export function coachPose(area: Box, tick: number) {
  const progress = Math.max(0, tick - parked) / leg;
  const travel = area.width - 2 * halfLength;
  return {
    x: area.x + halfLength + travel * Math.abs(1 - progress),
    y: area.y + area.height / 2,
    reversing: tick >= parked && tick < parked + leg,
  };
}

export function stepCoach(
  area: Box,
  tick: number,
  occupied: boolean,
  radius: number,
  rider?: Pick<RiderState, 'pos'>,
) {
  if (tick === parked - 1 && occupied) return tick;
  if (tick >= parked && rider && contains(area, rider.pos, radius)) {
    const { x, reversing } = coachPose(area, tick);
    if (reversing ? rider.pos.x < x : rider.pos.x > x) return tick;
  }
  return (tick + 1) % (parked + 2 * leg);
}

export function coachHint(
  area: Box,
  tick: number,
  rider: Pick<RiderState, 'pos' | 'speed' | 'mode'>,
) {
  const { x, y, reversing } = coachPose(area, tick);
  const behind = x - halfLength - rider.pos.x;
  return (
    reversing &&
    rider.mode === 'riding' &&
    rider.speed > 0 &&
    behind > 0 &&
    behind <= 2 * halfWidth &&
    Math.abs(rider.pos.y - y) <= halfWidth
  );
}
