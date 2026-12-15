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
  x: number;
  y: number;
  heading: number;
  speed: number;
  walking: boolean;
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
  const magnitude = Math.min(1, Math.hypot(input.x, input.y));
  const limit = r.walking ? 32 : (tuning?.maxSpeed ?? MAX_RIDING_SPEED);
  let target = 0;
  if (input.scheme === 'simple') {
    if (magnitude > 0.12) {
      const desired = Math.atan2(input.y, input.x);
      const difference = Math.atan2(
        Math.sin(desired - r.heading),
        Math.cos(desired - r.heading),
      );
      r.heading += Math.max(-3.6 * dt, Math.min(3.6 * dt, difference));
      target = limit * magnitude * Math.max(0.2, Math.cos(difference));
    }
  } else {
    target = Math.max(0, -input.y) * limit;
    r.heading += input.x * 2.4 * dt * Math.max(0.35, Math.min(1, r.speed / 35));
  }
  const brake = input.brake || (input.scheme === 'classic' && input.y > 0.1);
  const direction = r.heading + (tuning?.driftAngle ?? 0);
  const world = tuning?.world;
  const scale = world?.metersPerPixel ?? METERS_PER_PIXEL;
  const road = r.walking
    ? undefined
    : world?.roadGradeAt(r.x * scale, r.y * scale);
  const acceleration = road ? gradeAcceleration(road, direction) / scale : 0;
  r.speed = advanceBicycleSpeed(
    r.speed,
    target,
    brake,
    dt,
    tuning?.brakeForce ?? BRAKE_DECELERATION,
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
  for (let i = 0; i < steps; i++) {
    const x = r.x + dx,
      y = r.y + dy;
    if (
      x < RIDER_RADIUS ||
      y < RIDER_RADIUS ||
      x > width - RIDER_RADIUS ||
      y > height - RIDER_RADIUS
    ) {
      r.speed = 0;
      return true;
    }
    // A solid quay takes precedence even if its water rectangle came first.
    let water: Obstacle | undefined;
    for (const o of obstacles) {
      if (o.kind === 'curb' || !overlaps(x, y, RIDER_RADIUS, o)) continue;
      if (o.kind === 'wall' || r.walking) {
        r.speed = 0;
        return true;
      }
      water = o;
    }
    if (water) {
      r.speed = 0;
      return {
        kind: 'fellInWater',
        x: Math.max(water.x, Math.min(x, water.x + water.width)),
        y: Math.max(water.y, Math.min(y, water.y + water.height)),
        heading: direction,
      };
    }
    r.x = x;
    r.y = y;
  }
  return false;
}
