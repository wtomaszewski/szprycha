import type { Vec2 } from '../../rules/types';

export const near = 0.15;

export interface Wall extends Vec2 {
  width: number;
  height: number;
  floors: number;
  wall?: string;
  /** Storeys of clear space under a viaduct deck; the ray passes below it. */
  elevation?: number;
}

// Ray = forward + screen offset × right. Its forward component is always one,
// so slab entry gives perpendicular depth, even at the edges of the screen.
export function castRay(
  origin: Vec2,
  dx: number,
  dy: number,
  walls: readonly Wall[],
  far: number,
  padding = 0,
) {
  let depth = far;
  let hit: Wall | undefined;
  let vertical = false;
  for (const wall of walls) {
    const x = wall.x - origin.x - padding,
      y = wall.y - origin.y - padding;
    if (
      (!dx && (x > 0 || x + wall.width + 2 * padding < 0)) ||
      (!dy && (y > 0 || y + wall.height + 2 * padding < 0))
    )
      continue;
    if (
      padding &&
      x <= 0 &&
      x + wall.width + 2 * padding >= 0 &&
      y <= 0 &&
      y + wall.height + 2 * padding >= 0
    ) {
      depth = 0;
      break;
    }
    const nx = dx
      ? (dx > 0 ? x : x + wall.width + 2 * padding) / dx
      : -Infinity;
    const ny = dy
      ? (dy > 0 ? y : y + wall.height + 2 * padding) / dy
      : -Infinity;
    const entry = Math.max(nx, ny);
    if (entry <= 0 || entry >= depth) continue;
    if (dx && entry > (dx > 0 ? x + wall.width + 2 * padding : x) / dx)
      continue;
    if (dy && entry > (dy > 0 ? y + wall.height + 2 * padding : y) / dy)
      continue;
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
  if (depth < near) return;
  const scale = focal / depth;
  return { depth, scale, offset: (y * forward.x - x * forward.y) * scale };
}

// Keep a strip of ground visible on approach. Sweep the camera backwards
// against expanded buildings so even the corners of its near plane stay clear.
export function frameWall(
  pos: Vec2,
  f: Vec2,
  walls: readonly Wall[],
  distance: number,
) {
  const front = castRay(pos, f.x, f.y, walls, distance);
  if (!front.hit) return;
  const margin = near * 2;
  const back = castRay(
    pos,
    -f.x,
    -f.y,
    walls,
    distance - front.depth,
    margin,
  ).depth;
  pos.x -= f.x * back;
  pos.y -= f.y * back;
}
