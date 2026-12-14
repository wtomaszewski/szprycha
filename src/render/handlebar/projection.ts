import type { Vec2 } from '../../rules/types';

export interface Wall extends Vec2 {
  width: number;
  height: number;
  floors: number;
  wall?: string;
}

// Ray = forward + screen offset × right. Its forward component is always one,
// so slab entry gives perpendicular depth, even at the edges of the screen.
export function castRay(
  origin: Vec2,
  dx: number,
  dy: number,
  walls: readonly Wall[],
  far: number,
) {
  let depth = far;
  let hit: Wall | undefined;
  let vertical = false;
  for (const wall of walls) {
    const x = wall.x - origin.x,
      y = wall.y - origin.y;
    if (
      (!dx && (x > 0 || x + wall.width < 0)) ||
      (!dy && (y > 0 || y + wall.height < 0))
    )
      continue;
    const nx = dx ? (dx > 0 ? x : x + wall.width) / dx : -Infinity;
    const ny = dy ? (dy > 0 ? y : y + wall.height) / dy : -Infinity;
    const entry = Math.max(nx, ny);
    if (entry <= 0 || entry >= depth) continue;
    if (dx && entry > (dx > 0 ? x + wall.width : x) / dx) continue;
    if (dy && entry > (dy > 0 ? y + wall.height : y) / dy) continue;
    depth = entry;
    vertical = nx > ny;
    hit = wall;
  }
  return {
    depth,
    hit,
    vertical,
    u: vertical ? origin.y + depth * dy : origin.x + depth * dx,
  };
}

export function project(
  origin: Vec2,
  forward: Vec2,
  point: Vec2,
  focal: number,
) {
  const x = point.x - origin.x,
    y = point.y - origin.y;
  const depth = x * forward.x + y * forward.y;
  if (depth < 0.15) return;
  const scale = focal / depth;
  return { depth, scale, offset: (y * forward.x - x * forward.y) * scale };
}
