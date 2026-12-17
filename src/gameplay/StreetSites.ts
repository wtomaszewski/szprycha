import type { RiderState, Vec2 } from '../rules/types.ts';
import { trafficFootprints } from '../rules/world/Footprint.ts';
import type { LaneEdge } from '../rules/world/LaneGraph.ts';
import { RoadPath } from '../rules/world/RoadPath.ts';
import {
  contains,
  distanceToLine,
  sideVector,
  type WorldModel,
  type Box,
} from '../rules/world/WorldModel.ts';

type Location = Pick<RiderState, 'pos' | 'heading'>;
export const streetEvents = [
  'roboty_drogowe',
  'dorozka',
  'ptaki_na_sciezce',
] as const;
export type StreetEvent = (typeof streetEvents)[number];

export type StreetSite =
  | { type: 'works'; path: RoadPath; sign: Vec2; detour: Detour }
  | { type: 'carriage' | 'birds'; path: RoadPath };

export function accessible(
  world: WorldModel,
  edge: LaneEdge,
  locked: readonly Box[],
) {
  const lane = edge.lane;
  if (
    !lane ||
    locked.some((area) => edge.path.boxAhead(0, area, 0) < Infinity) ||
    world.walls.some((area) => edge.path.boxAhead(0, area, 0.42) < Infinity) ||
    lane.parallelBikeInfra ||
    (lane.accessSign && !lane.accessSign.exceptBicycles)
  )
    return false;
  return !world.zones.some(
    (zone) =>
      (zone.kind === 'no_bikes' ||
        world.accessByZone.get(zone)?.code === 'B-1') &&
      edge.path.boxAhead(0, zone, 0) < Infinity,
  );
}

// Follow only permitted turns. The alternate approach must reach the same
// junction without traversing the narrowed lane, including on one-way roads.
function alternate(
  world: WorldModel,
  from: LaneEdge,
  closed: LaneEdge,
  locked: readonly Box[],
) {
  const seen = new Set([from, closed]);
  const queue: LaneEdge[][] = [[from]];
  for (const path of queue) {
    for (const { to } of path.at(-1)!.movements) {
      if (seen.has(to) || !accessible(world, to, locked)) continue;
      seen.add(to);
      const route = [...path, to];
      if (to.lane!.intersection === closed.lane!.intersection)
        return route.slice(1);
      queue.push(route);
    }
  }
}

const worksDistance = 9;
export class Detour {
  private index = 0;
  private readonly via: Vec2[];
  constructor(
    readonly closed: LaneEdge,
    readonly route: LaneEdge[],
  ) {
    this.via = route.flatMap((edge) => edge.path.points);
  }

  advance(pos: Vec2) {
    if (this.index === this.via.length) return;
    // A rider who safely passed the barriers no longer needs a diversion.
    const { start, direction } = this.closed.path.segments[0]!;
    const dx = pos.x - start.x,
      dy = pos.y - start.y;
    if (
      dx * direction.x + dy * direction.y >
        worksDistance + trafficFootprints.car.halfLength &&
      Math.abs(dx * direction.y - dy * direction.x) < 3.5
    ) {
      this.index = this.via.length;
      return;
    }
    // Accept a cut corner or rejoining the detour further along.
    for (let i = this.via.length - 1; i >= this.index; i--) {
      const point = this.via[i]!;
      if (Math.hypot(pos.x - point.x, pos.y - point.y) < 4) {
        this.index = i + 1;
        break;
      }
    }
  }

  waypoint(goal?: Vec2) {
    if (goal) {
      const { start, segments } = this.closed.path;
      const { x, y } = segments[0]!.direction;
      const dx = goal.x - start.x,
        dy = goal.y - start.y;
      // Do not redirect a delivery on this side of the works or on a side street.
      if (dx * x + dy * y < Math.max(worksDistance, Math.abs(dx * y - dy * x)))
        return;
    }
    return this.via[this.index];
  }
}

function works(
  world: WorldModel,
  { pos, heading }: Location,
  locked: readonly Box[],
): StreetSite | undefined {
  const lane = world.approachAt(pos, heading);
  if (!lane || lane.type !== 'car') return;
  const distance = distanceToLine(lane, pos);
  if (distance < 6 || distance > 22) return;
  const from = world.laneGraph.approach(lane);
  const closed = from?.movements.find((m) => m.maneuver === 'straight')?.to;
  if (
    !from ||
    !closed ||
    !accessible(world, from, locked) ||
    !accessible(world, closed, locked)
  )
    return;
  const first = closed.path.segments[0]!;
  if (first.length < 14) return;
  const start = { x: 0, y: 0 };
  closed.path.place(worksDistance, start);
  if (
    world.crossings.some((area) => contains(area, start, 3)) ||
    world.parkedCars.some((area) => contains(area, start, 3))
  )
    return;
  const route = alternate(world, from, closed, locked);
  if (!route) return;
  const { x, y } = lane.forward;
  const side = lane.width / 2;
  const sign = {
    x: lane.end.x - 3 * x - side * y,
    y: lane.end.y - 3 * y + side * x,
  };
  return {
    type: 'works',
    path: new RoadPath('roboty_drogowe', [start, first.end]),
    sign,
    detour: new Detour(closed, route),
  };
}

const oldTowns = new Set([
  'stare-miasto',
  'rynek-stare-miasto',
  'rynek',
  'dlugi-targ',
]);

export function streetSite(
  id: StreetEvent,
  world: WorldModel,
  location: Location,
  locked: readonly Box[] = [],
): StreetSite | undefined {
  if (id === 'roboty_drogowe') return works(world, location, locked);
  const { pos, heading } = location;
  const carriage = id === 'dorozka';
  const town =
    carriage &&
    world.districts.find((d) => oldTowns.has(d.id) && contains(d, pos));
  if (carriage && !town) return;
  const dx = Math.round(Math.cos(heading)),
    dy = Math.round(Math.sin(heading));
  if (Math.abs(dx) + Math.abs(dy) !== 1) return;
  const ahead = (distance: number) => ({
    x: pos.x + dx * distance,
    y: pos.y + dy * distance,
  });
  const start = ahead(8),
    end = ahead(carriage ? 18 : 9);
  if (town && !contains(town, end)) return;
  const zone = world.zones.find(
    (z) =>
      (carriage
        ? z.kind === 'living_zone' || z.kind === 'roadway'
        : z.kind === 'bike_path' ||
          (z.kind === 'shared_path' && z.sharedSide !== 'pedestrian')) &&
      contains(z, pos) &&
      contains(z, end) &&
      (!carriage || (contains(z, start, -0.9) && contains(z, end, -0.9))),
  );
  if (!zone) return;
  if (zone.direction) {
    const direction = sideVector[zone.direction];
    if (direction.x !== dx || direction.y !== dy) return;
  } else if (zone.kind === 'roadway') {
    const side =
      dx * (pos.y - zone.y - zone.height / 2) -
      dy * (pos.x - zone.x - zone.width / 2);
    if (side <= 0) return;
  }
  const path = new RoadPath(id, [start, end]);
  if (!carriage && locked.some((area) => path.boxAhead(0, area, 0) < Infinity))
    return;
  if (carriage) {
    const blocked = (area: Box) =>
      path.boxAhead(0, area, 0.2, trafficFootprints.car) < Infinity;
    if (
      world.walls.some(blocked) ||
      locked.some(blocked) ||
      world.intersections.some(blocked) ||
      world.crossings.some(blocked) ||
      world.zones.some(
        (z) =>
          (z.kind === 'pedestrian_zone' ||
            z.kind === 'no_bikes' ||
            world.accessByZone.get(z)?.code === 'B-1') &&
          blocked(z),
      )
    )
      return;
  }
  return { type: carriage ? 'carriage' : 'birds', path };
}
