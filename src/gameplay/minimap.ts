import type { Vec2 } from '../rules/types';
import type { LaneEdge, Movement } from '../rules/world/LaneGraph';
import { RoadPath } from '../rules/world/RoadPath';
import {
  contains,
  sideVector,
  type WorldModel,
  type Zone,
} from '../rules/world/WorldModel';
import { accessible, type Detour } from './StreetSites';

export function showMinimap(
  enabled: boolean | undefined,
  exam: boolean,
  handlebar: boolean,
) {
  return !!enabled && !exam && !handlebar;
}

// The SzprychaApp map (#325) ignores the HUD minimap setting and the
// handlebar view, but the mock exam stays without a map (docs/08).
export function showPhoneMap(exam: boolean) {
  return !exam;
}

// Tiled contains overlapping surface patches. Keep just the street silhouettes.
export function streetZones(zones: readonly Zone[]) {
  return zones.filter(
    (z) =>
      [
        'roadway',
        'bike_path',
        'bike_lane',
        'shared_path',
        'living_zone',
      ].includes(z.kind) && z.sharedSide !== 'pedestrian',
  );
}

export function streetOutline(zones: readonly Zone[]) {
  return streetZones(zones)
    .map(
      ({ x, y, width, height }) => `M${x} ${y}h${width}v${height}h${-width}Z`,
    )
    .join('');
}

// North up, in a 160-unit square. Leave room for both markers near the edges.
export function projection(player: Vec2, points: readonly Vec2[]) {
  let left = player.x,
    right = left,
    top = player.y,
    bottom = top;
  for (const p of points) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y);
  }
  const scale = 128 / Math.max(48, right - left, bottom - top);
  const x = 80 - (scale * (left + right)) / 2,
    y = 80 - (scale * (top + bottom)) / 2;
  return {
    scale,
    x,
    y,
    project: (p: Vec2) => ({ x: x + p.x * scale, y: y + p.y * scale }),
  };
}

// SzprychaApp (#325): the whole map, north up. The longer side spans 144
// units with an 8-unit margin, so every street corner stays in the viewBox.
export function fullProjection(zones: readonly Zone[]) {
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  for (const z of streetZones(zones)) {
    left = Math.min(left, z.x);
    right = Math.max(right, z.x + z.width);
    top = Math.min(top, z.y);
    bottom = Math.max(bottom, z.y + z.height);
  }
  if (left > right) left = right = top = bottom = 0;
  const scale = 144 / Math.max(1, right - left, bottom - top);
  const x = 8 - left * scale,
    y = 8 - top * scale;
  return {
    scale,
    x,
    y,
    width: Math.ceil((right - left) * scale + 16 - 1e-6),
    height: Math.ceil((bottom - top) * scale + 16 - 1e-6),
    project: (p: Vec2) => ({ x: x + p.x * scale, y: y + p.y * scale }),
  };
}

function nearest(edges: LaneEdge[], pos: Vec2) {
  let best:
    | { edge: LaneEdge; index: number; distance: number; point: Vec2 }
    | undefined;
  let gap = Infinity;
  for (const edge of edges) {
    for (const [index, s] of edge.path.segments.entries()) {
      const along = Math.max(
        0,
        Math.min(
          s.length,
          (pos.x - s.start.x) * s.direction.x +
            (pos.y - s.start.y) * s.direction.y,
        ),
      );
      const point = {
        x: s.start.x + along * s.direction.x,
        y: s.start.y + along * s.direction.y,
      };
      const d = Math.hypot(pos.x - point.x, pos.y - point.y);
      if (d < gap) {
        gap = d;
        best = { edge, index, distance: s.offset + along, point };
      }
    }
  }
  return best;
}

// Follow the same directed turns and access restrictions as M14. Never draw
// a straight connector from a lane to an off-road delivery point.
export function routeTo(
  edges: LaneEdge[],
  player: Vec2,
  goal: Vec2,
  closed?: LaneEdge,
): Vec2[] {
  const start = nearest(edges, player),
    end = nearest(edges, goal);
  if (!start || !end || start.edge === closed || end.edge === closed) return [];
  if (start.edge === end.edge && start.distance <= end.distance)
    return [
      start.point,
      ...start.edge.path.points.slice(start.index + 1, end.index + 1),
      end.point,
    ];
  const queue: Movement[][] = [[]];
  const seen = new Set<LaneEdge>();
  for (const turns of queue) {
    const current = turns.at(-1)?.to ?? start.edge;
    for (const turn of current.movements) {
      const next = turn.to;
      if (next === closed || seen.has(next) || !edges.includes(next)) continue;
      seen.add(next);
      if (next === end.edge)
        return [
          start.point,
          ...start.edge.path.points.slice(start.index + 1),
          ...turns.flatMap((t) => [...t.path.points, ...t.to.path.points]),
          ...turn.path.points,
          ...next.path.points.slice(1, end.index + 1),
          end.point,
        ];
      queue.push([...turns, turn]);
    }
  }
  return [];
}

export function navigation(world: WorldModel, completed: readonly string[]) {
  const locked = world.districts.filter(
    ({ unlock }) => unlock && !completed.includes(unlock.missionId),
  );
  const edges = world.laneGraph.edges.filter((edge) =>
    accessible(world, edge, locked),
  );
  // Some cycleways (e.g. Warsaw's bridge) exist only as Tiled rectangles.
  // A segment inside one convex zone stays on that surface.
  const paths = world.zones.filter(
    (z) =>
      z.kind === 'bike_path' ||
      z.kind === 'bike_lane' ||
      (z.kind === 'shared_path' && z.sharedSide !== 'pedestrian'),
  );
  const obstacles = [
    ...locked,
    ...world.walls,
    ...world.zones.filter(
      (z) => z.kind === 'no_bikes' || world.accessByZone.get(z)?.code === 'B-1',
    ),
  ];
  function cycleRoute(pos: Vec2, target: Vec2) {
    const dx = target.x - pos.x,
      dy = target.y - pos.y;
    if (Math.hypot(dx, dy) < 1e-6) return [];
    for (const z of paths) {
      if (!contains(z, pos) || !contains(z, target)) continue;
      if (z.direction) {
        const d = sideVector[z.direction];
        if (dx * d.x + dy * d.y <= 0) return [];
      }
      const line = new RoadPath(z.id, [pos, target]);
      return obstacles.some((area) => line.boxAhead(0, area, 0) < Infinity)
        ? []
        : [pos, target];
    }
  }
  return (pos: Vec2, goal?: Vec2, detour?: Detour) => {
    const waypoint = detour?.waypoint(goal);
    const target = waypoint ?? goal;
    return {
      waypoint,
      route: target
        ? (cycleRoute(pos, target) ??
          routeTo(edges, pos, target, detour?.closed))
        : [],
    };
  };
}
