import { recoveryPoint } from './wallRecovery.ts';
import type { AgentState } from '../rules/types';
import {
  BRAKE_DECELERATION,
  advanceBicycleSpeed,
  gradeAcceleration,
} from '../rules/world/RoadGrade.ts';
import type { WorldModel } from '../rules/world/WorldModel';

export { BRAKE_DECELERATION };
export type Scheme = 'simple' | 'classic';
export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'wall' | 'curb' | 'water';
  rotation?: { cos: number; sin: number };
}
export interface WaterEntry {
  kind: 'fellInWater';
  x: number;
  y: number;
  heading: number;
}

export interface RiderState {
  signal: 'left' | 'right' | null;
  looking: boolean;
  bell: boolean;
  lights: boolean;
}
export interface Rider {
  actions?: RiderState;
  blockedSeconds?: number;
  lastBounce?: { normal: number; wall?: Obstacle; x: number; y: number };
  rebound?: { elapsed: number; dx: number; dy: number; turn: number };
  impact?: 'bounce' | 'rescue' | 'rebound';
  x: number;
  y: number;
  heading: number;
  speed: number;
  walking: boolean;
}
/** Shared by local stats and ranking evidence. Forced recovery is not pedalling. */
export function riddenMeters(
  rider: Pick<Rider, 'x' | 'y' | 'impact'>,
  x: number,
  y: number,
  walking: boolean,
  metersPerPixel: number,
) {
  return walking || rider.impact
    ? 0
    : Math.hypot(rider.x - x, rider.y - y) * metersPerPixel;
}

export interface DriveInput {
  x: number;
  y: number;
  brake: boolean;
  scheme: Scheme;
  brakePressure?: number;
}

export interface RiderTuning {
  maxSpeed: number;
  brakeForce: number;
  driftAngle: number;
  world: WorldModel;
  agents: readonly AgentState[];
}
export const METERS_PER_PIXEL = 1.5 / 32;
export const FIXED_STEP = 1 / 60;
export const RIDER_RADIUS = 9;
export const MAX_RIDING_SPEED = 150;
export function overlaps(x: number, y: number, radius: number, o: Obstacle) {
  if (o.rotation) {
    const halfWidth = o.width / 2;
    const halfHeight = o.height / 2;
    const cx = o.x + halfWidth;
    const cy = o.y + halfHeight;
    const rx = x - cx;
    const ry = y - cy;
    // Broad phase before testing the rider against the oriented obstacle.
    const reach = halfWidth + halfHeight + radius;
    if (Math.abs(rx) >= reach || Math.abs(ry) >= reach) return false;
    const { cos, sin } = o.rotation;
    x = cx + rx * cos + ry * sin;
    y = cy + ry * cos - rx * sin;
  }
  const dx = x - Math.max(o.x, Math.min(x, o.x + o.width));
  const dy = y - Math.max(o.y, Math.min(y, o.y + o.height));
  return dx * dx + dy * dy < radius * radius;
}
export function canRide(r: Rider, obstacles: readonly Obstacle[]) {
  return !obstacles.some(
    (o) => o.kind !== 'curb' && overlaps(r.x, r.y, RIDER_RADIUS, o),
  );
}
/** Fixed-step kinematics, independent of Phaser. Speed in px/s; heading clockwise from +X. */
export function stepRider(
  r: Rider,
  input: DriveInput,
  obstacles: readonly Obstacle[],
  width: number,
  height: number,
  dt = FIXED_STEP,
  tuning?: Partial<RiderTuning>,
): boolean | WaterEntry {
  r.impact = undefined;
  const magnitude = Math.min(1, Math.hypot(input.x, input.y));
  const rebound = r.rebound;
  if (rebound && rebound.elapsed < 0.3) {
    // Ease out over 18 ticks. Recheck traffic obstacles as the world moves.
    const before = 1 - rebound.elapsed / 0.3;
    rebound.elapsed = Math.min(0.3, rebound.elapsed + dt);
    const after = 1 - rebound.elapsed / 0.3;
    const fraction = before * before - after * after;
    const x = r.x + fraction * rebound.dx,
      y = r.y + fraction * rebound.dy;
    if (
      !obstacles.some(
        (o) => o.kind !== 'curb' && overlaps(x, y, RIDER_RADIUS, o),
      )
    ) {
      r.x = x;
      r.y = y;
      r.heading += fraction * rebound.turn;
    } else rebound.elapsed = 0.3;
    r.impact = 'rebound';
    return false;
  }
  const limit = r.walking ? 32 : (tuning?.maxSpeed ?? MAX_RIDING_SPEED);
  let target = 0;
  if (input.scheme === 'simple') {
    if (magnitude > 0.12) {
      const desired = Math.atan2(input.y, input.x);
      const difference = Math.atan2(
        Math.sin(desired - r.heading),
        Math.cos(desired - r.heading),
      );
      // Holding the original direction must not steer away the rebound turn.
      if (
        !r.lastBounce ||
        Math.cos(desired - r.lastBounce.normal) > -Math.cos(Math.PI / 36)
      )
        r.heading += Math.max(-3.6 * dt, Math.min(3.6 * dt, difference));
      target = limit * magnitude * Math.max(0.2, Math.cos(difference));
    }
  } else {
    target = Math.max(0, -input.y) * limit;
    r.heading +=
      input.x *
      2.4 *
      dt *
      (r.speed < 5 ? 1 : Math.max(0.35, Math.min(1, r.speed / 35)));
  }
  const brake = input.brake || (input.scheme === 'classic' && input.y > 0.1);
  if (rebound) {
    rebound.elapsed += dt;
    if (rebound.elapsed >= 0.7 - 1e-9) r.rebound = undefined;
    return false;
  }
  let direction = r.heading + (tuning?.driftAngle ?? 0);
  const world = tuning?.world;
  const scale = world?.metersPerPixel ?? METERS_PER_PIXEL;
  const driving = target > 0 && !brake;
  if (!driving) r.blockedSeconds = 0;
  // A held accelerator may carry the rider along the wall, never straight back into it.
  const contact = r.lastBounce;
  if (contact) {
    const toward = Math.cos(direction - contact.normal);
    if (
      (!driving && r.speed === 0) ||
      toward >= 0 ||
      (contact.wall
        ? !overlaps(r.x, r.y, 2.5 / scale, contact.wall)
        : Math.hypot(contact.x - r.x, contact.y - r.y) * scale > 2.5)
    ) {
      r.lastBounce = undefined;
    } else {
      const tangent = contact.normal + Math.PI / 2;
      const along = Math.cos(direction - tangent);
      direction = tangent + (along < 0 ? Math.PI : 0);
      target *= Math.abs(along) < 0.01 ? 0 : Math.abs(along);
    }
  }
  const road = r.walking
    ? undefined
    : world?.roadGradeAt(r.x * scale, r.y * scale);
  const acceleration = road ? gradeAcceleration(road, direction) / scale : 0;
  r.speed = advanceBicycleSpeed(
    r.speed,
    target,
    brake,
    dt,
    r.walking ? BRAKE_DECELERATION : (tuning?.brakeForce ?? BRAKE_DECELERATION),
    acceleration,
  );
  const onCurb =
    !r.walking &&
    obstacles.some(
      (o) => o.kind === 'curb' && overlaps(r.x, r.y, RIDER_RADIUS, o),
    );
  if (onCurb) r.speed = Math.min(r.speed, 40);
  const travel = r.speed * dt;
  // Sweep in <=2 px increments to avoid tunnelling through thin walls.
  const steps = Math.max(1, Math.ceil(travel / 2));
  const dx = (Math.cos(direction) * travel) / steps,
    dy = (Math.sin(direction) * travel) / steps;

  let sliding = false;
  let moveX = dx,
    moveY = dy;
  for (let i = 0; i < steps; i++) {
    const x = r.x + moveX,
      y = r.y + moveY;
    let water: Obstacle | undefined, wall: Obstacle | undefined;
    for (const o of obstacles) {
      if (o.kind === 'curb' || !overlaps(x, y, RIDER_RADIUS, o)) continue;
      if (o.kind === 'water') water = o;
      else wall ??= o;
    }
    const edgeX = x < RIDER_RADIUS || x > width - RIDER_RADIUS;
    const edgeY = y < RIDER_RADIUS || y > height - RIDER_RADIUS;
    if (r.walking) wall ??= water;
    if (!wall && !edgeX && !edgeY) {
      if (water) {
        r.speed = 0;
        r.blockedSeconds = 0;
        r.lastBounce = undefined;
        return {
          kind: 'fellInWater',
          x: Math.max(water.x, Math.min(x, water.x + water.width)),
          y: Math.max(water.y, Math.min(y, water.y + water.height)),
          heading: direction,
        };
      }
      r.x = x;
      r.y = y;
      continue;
    }
    const free = (px: number, py: number, radius: number) =>
      px >= radius &&
      py >= radius &&
      px <= width - radius &&
      py <= height - radius &&
      !obstacles.some((o) => o.kind !== 'curb' && overlaps(px, py, radius, o));
    const normal = wall
      ? wallNormal(wall, r.x, r.y)
      : Math.atan2(edgeY ? -dy : 0, edgeX ? -dx : 0);
    const tangent = normal + Math.PI / 2;
    const projection = Math.cos(direction - tangent);
    if (!sliding && Math.abs(projection) >= Math.sin((25 * Math.PI) / 180)) {
      moveX = (Math.cos(tangent) * projection * travel) / steps;
      moveY = (Math.sin(tangent) * projection * travel) / steps;
      if (free(r.x + moveX, r.y + moveY, RIDER_RADIUS)) {
        sliding = true;
        r.x += moveX;
        r.y += moveY;
        r.heading = Math.atan2(moveY, moveX);
        r.speed *= Math.abs(projection);
        continue;
      }
    }
    const bounce =
      (!r.lastBounce || r.lastBounce.wall !== wall) &&
      r.speed >= 5 &&
      !sliding &&
      Math.abs(projection) < Math.sin((25 * Math.PI) / 180);
    r.speed = 0;
    if (driving) r.blockedSeconds = (r.blockedSeconds ?? 0) + dt;
    const rescue = (r.blockedSeconds ?? 0) >= 1 - 1e-9;
    if (bounce || rescue) {
      const turn = ((projection >= -1e-6 ? -1 : 1) * Math.PI) / 6;
      const destination = recoveryPoint(
        r,
        normal,
        scale,
        free,
        RIDER_RADIUS,
        world,
        tuning?.agents ?? [],
        rescue,
        rescue ? r.heading : r.heading + turn,
      );
      if (destination) {
        r.lastBounce = { normal, wall, x: r.x, y: r.y };
        if (rescue) Object.assign(r, destination);
        else
          r.rebound = {
            elapsed: 0,
            dx: destination.x - r.x,
            dy: destination.y - r.y,
            turn,
          };
        r.impact = rescue ? 'rescue' : 'bounce';
        r.blockedSeconds = 0;
      } else if (rescue) r.blockedSeconds = 0.75;
    }
    return true;
  }
  r.blockedSeconds = 0;
  return sliding;
}

// Closest point on the rectangle in its local axes, rotated back to map space.
function wallNormal(wall: Obstacle, x: number, y: number) {
  const cos = wall.rotation?.cos ?? 1,
    sin = wall.rotation?.sin ?? 0;
  const w = wall.width / 2,
    h = wall.height / 2;
  const dx = x - wall.x - w,
    dy = y - wall.y - h;
  const u = dx * cos + dy * sin,
    v = dy * cos - dx * sin;
  const nx = u - Math.max(-w, Math.min(w, u)),
    ny = v - Math.max(-h, Math.min(h, v));
  return Math.atan2(nx * sin + ny * cos, nx * cos - ny * sin);
}
