import type { Vec2 } from '../rules/types';
import {
  overlaps,
  RIDER_RADIUS,
  type Obstacle,
  type WaterEntry,
} from './bicycle';

export const pickupRadius = 13;
export const skipAfter = 60;
export const fallTicks = (reduced: boolean) => (reduced ? 90 : 216);

export interface WaterPlan {
  entry: WaterEntry;
  splash: Vec2;
  shore: Vec2;
  bike: Vec2;
  reduced: boolean;
}

export interface WaterFrame {
  plan: WaterPlan;
  tick: number;
}

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(x, max));

/** All coordinates are pixels. Search only banks reachable on foot from the
 * last dry position, so a narrow stream or a quay can never become a shortcut. */
export function planWaterFall(
  entry: WaterEntry,
  dry: Vec2,
  obstacles: readonly Obstacle[],
  width: number,
  height: number,
  roads: readonly Obstacle[],
  reduced: boolean,
): WaterPlan | undefined {
  const water = obstacles.filter((o) => o.kind === 'water');
  const solid = obstacles.filter((o) => o.kind !== 'curb');
  const clear = (x: number, y: number, radius: number) =>
    x >= radius &&
    y >= radius &&
    x <= width - radius &&
    y <= height - radius &&
    !solid.some((o) => overlaps(x, y, radius, o));
  function walkable(a: Vec2, b: Vec2) {
    const steps = Math.ceil(distance(a, b) / 3);
    for (let i = 1; i < steps; i++)
      if (
        !clear(
          a.x + ((b.x - a.x) * i) / steps,
          a.y + ((b.y - a.y) * i) / steps,
          RIDER_RADIUS,
        )
      )
        return false;
    return true;
  }

  // The footpath may turn at the corner of a pond or the end of a bridge.
  function reachable(a: Vec2, b: Vec2) {
    if (walkable(a, b)) return true;
    return [
      { x: a.x, y: b.y },
      { x: b.x, y: a.y },
    ].some(
      (corner) =>
        clear(corner.x, corner.y, RIDER_RADIUS) &&
        walkable(a, corner) &&
        walkable(corner, b),
    );
  }

  // Bias a glancing approach into the water. Stop before the opposite bank.
  const inward = Math.atan2(entry.y - dry.y, entry.x - dry.x);
  const angle =
    inward +
    clamp(
      Math.atan2(
        Math.sin(entry.heading - inward),
        Math.cos(entry.heading - inward),
      ),
      -0.6,
      0.6,
    );
  let splash: Vec2 = entry;
  for (let d = 2; d <= 44; d += 2) {
    const x = entry.x + d * Math.cos(angle),
      y = entry.y + d * Math.sin(angle);
    if (
      !water.some((o) => overlaps(x, y, 0.01, o)) ||
      solid.some((o) => o.kind === 'wall' && overlaps(x, y, 1, o))
    )
      break;
    splash = { x, y };
  }
  if (splash === entry) return;

  // Project onto actual edges, rejecting internal seams between Tiled runs.
  const edges = water
    .filter((o) => overlaps(entry.x, entry.y, 128, o))
    .flatMap((o) => [
      { vertical: true, x: o.x, y: o.y, length: o.height, side: -1 },
      { vertical: true, x: o.x + o.width, y: o.y, length: o.height, side: 1 },
      { vertical: false, x: o.x, y: o.y, length: o.width, side: -1 },
      { vertical: false, x: o.x, y: o.y + o.height, length: o.width, side: 1 },
    ]);
  function project(
    edge: (typeof edges)[number],
    from: Vec2,
    inset: number,
    offset = 0,
  ) {
    const { vertical, x, y, length, side } = edge;
    const along = clamp(vertical ? from.y - y : from.x - x, 0, length) + offset;
    return vertical
      ? { x: x + side * inset, y: y + along }
      : { x: x + along, y: y + side * inset };
  }
  let shore: Vec2 | undefined;
  for (const edge of edges) {
    const p = project(edge, splash, RIDER_RADIUS + 2);
    if (
      distance(p, entry) <= 72 &&
      (!shore || distance(p, splash) < distance(shore, splash)) &&
      clear(p.x, p.y, RIDER_RADIUS) &&
      walkable(dry, p)
    )
      shore = p;
  }
  const exit = shore ?? { x: dry.x, y: dry.y };
  // Allow the bike just past a corner. Long stretches where the carriageway
  // meets the water need a wider search for the first safe patch of land.
  let bike: Vec2 | undefined;
  const radius = 15;
  for (const edge of edges) {
    const origin = project(edge, entry, radius);
    if (distance(origin, entry) > (bike ? distance(bike, entry) : 160))
      continue;
    const maxOffset = Math.min(288, edge.length + 32);
    for (let offset = 0; offset <= maxOffset; offset += 4) {
      if (bike && offset > distance(bike, entry)) break;
      for (const delta of offset ? [offset, -offset] : [0]) {
        const p = project(edge, entry, radius, delta);
        if (
          (bike && distance(p, entry) >= distance(bike, entry)) ||
          distance(p, exit) < 26
        )
          continue;
        if (
          !water.some((o) => overlaps(p.x, p.y, 36, o)) ||
          roads.some((road) => overlaps(p.x, p.y, radius, road))
        )
          continue;
        if (clear(p.x, p.y, radius) && reachable(exit, p)) bike = p;
      }
    }
  }
  // A short strip of land between a road and a building may be too narrow
  // for two sprites side by side. Look one bike length inland as well.
  if (!bike) {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const p = {
        x: exit.x + 28 * Math.cos(angle),
        y: exit.y + 28 * Math.sin(angle),
      };
      if (
        distance(p, exit) >= 26 &&
        clear(p.x, p.y, radius) &&
        !roads.some((road) => overlaps(p.x, p.y, radius, road)) &&
        reachable(exit, p)
      ) {
        bike = p;
        break;
      }
    }
  }
  return bike ? { entry, splash, shore: exit, bike, reduced } : undefined;
}

export function swimming(frame: WaterFrame | undefined) {
  return !!frame && frame.tick < fallTicks(frame.plan.reduced);
}

export function advanceWater(frame: WaterFrame, skip: boolean): WaterFrame {
  const { plan, tick } = frame;
  return {
    plan,
    tick: skip && tick >= skipAfter ? fallTicks(plan.reduced) : tick + 1,
  };
}
