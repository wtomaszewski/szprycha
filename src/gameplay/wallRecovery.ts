import type { AgentState, Vec2 } from '../rules/types';
import {
  contains,
  sideVector,
  type WorldModel,
} from '../rules/world/WorldModel.ts';
import {
  rightEdgeDistance,
  RIGHT_EDGE_RANGE,
} from '../rules/detectors/GDZIE-03.ts';

const rideable = new Set([
  'bike_path',
  'bike_lane',
  'shared_path',
  'park_path',
  'roadway',
]);

function trafficClear(point: Vec2, agents: readonly AgentState[]) {
  for (const agent of agents) {
    const x = point.x - agent.pos.x,
      y = point.y - agent.pos.y;
    const dx = Math.cos(agent.heading),
      dy = Math.sin(agent.heading);
    const along = x * dx + y * dy;
    const length = agent.kind === 'bus' || agent.kind === 'tram' ? 10 : 3;
    if (
      Math.abs(x * dy - y * dx) < 2 &&
      along >= -length &&
      along <= length + agent.speed * 2
    )
      return false;
  }
  return true;
}

/** Sweep each ray outwards. A blocked ray stays blocked even beyond a thin crossing. */
export function recoveryPoint(
  origin: Vec2,
  away: number,
  scale: number,
  free: (x: number, y: number, radius: number) => boolean,
  radius: number,
  world: WorldModel | undefined,
  agents: readonly AgentState[],
  rescue: boolean,
  heading: number,
) {
  const pos = { x: origin.x * scale, y: origin.y * scale };
  const start = world?.zones.find((z) => contains(z, pos));
  const protectedAreas = world
    ? [
        ...world.crossings,
        ...world.intersections,
        ...world.driveways,
        ...world.tramStops,
        ...world.triggers.values(),
      ].filter((b) => contains(b, pos, 6))
    : [];
  const zones = world?.zones.filter((z) => contains(z, pos, 6));
  const rays = Array.from({ length: rescue ? 32 : 1 }, (_, i) => {
    const angle = away + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 16;
    return { angle, dx: Math.cos(angle), dy: Math.sin(angle), blocked: false };
  });
  const point = { x: 0, y: 0 };
  const limit = rescue ? 5 : 1.5;
  let bounce: Vec2 | undefined;
  for (let step = 1; step <= limit * 20; step++) {
    const meters = step / 20;
    for (const ray of rays) {
      if (ray.blocked) continue;
      const x = origin.x + (ray.dx * meters) / scale,
        y = origin.y + (ray.dy * meters) / scale;
      point.x = x * scale;
      point.y = y * scale;
      const zone = zones?.find((z) => contains(z, point));
      const direction = zone?.direction && sideVector[zone.direction];
      let facing = heading;
      if (rescue && zone?.kind === 'roadway') {
        const axis = zone.width > zone.height ? 0 : Math.PI / 2;
        const alignment = Math.cos(heading - axis);
        const reverse =
          Math.abs(alignment) < 1e-9
            ? rightEdgeDistance(zone, point, axis) >
              rightEdgeDistance(zone, point, axis + Math.PI)
            : alignment < 0;
        facing = axis + (reverse ? Math.PI : 0);
      }
      const lane = world?.approachAt(point, facing, zone);
      if (
        (lane &&
          (lane.accessSign ||
            lane.parallelBikeInfra ||
            lane.shoulder ||
            lane.stopSign ||
            lane.mainSignal)) ||
        !free(x, y, radius) ||
        protectedAreas.some((b) => contains(b, point, 0.05)) ||
        !trafficClear(point, agents) ||
        (zone !== start && (!zone || !rideable.has(zone.kind))) ||
        (zone &&
          (world?.accessByZone.has(zone) ||
            zone.parallelBikeInfra ||
            zone.ruralShoulders ||
            zone.sharedSide === 'pedestrian')) ||
        (direction &&
          direction.x * Math.cos(facing) + direction.y * Math.sin(facing) <
            Math.SQRT1_2) ||
        (zone?.kind === 'roadway' &&
          rightEdgeDistance(zone, point, facing) > RIGHT_EDGE_RANGE)
      ) {
        ray.blocked = true;
        continue;
      }
      if (!rescue) {
        if (meters >= 1) bounce = { x, y };
        continue;
      }
      if (meters < 1 || !free(x, y, radius * 2)) continue;
      if (world && (!zone || !rideable.has(zone.kind))) continue;
      return { x, y, heading: facing };
    }
    if (rays.every((ray) => ray.blocked)) break;
  }
  return bounce;
}
