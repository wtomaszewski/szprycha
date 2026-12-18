import type { Vec2 } from '../rules/types';
import {
  contains,
  type Exhibit,
  type WorldModel,
} from '../rules/world/WorldModel';

type PhotoWorld = Pick<
  WorldModel,
  'zones' | 'crossings' | 'signs' | 'signals' | 'exhibits'
>;

/**
 * Size of an exhibit board in map pixels, measured from its anchor: the frame
 * spans ±halfWidth, from `top` above to `bottom` below (post and code plate).
 */
export const exhibitBoard = { halfWidth: 14, top: 13, bottom: 19 } as const;

/** A pedestrian place off the carriageway, cycle paths and crossings. */
export function safePhotoSpot(
  world: Pick<WorldModel, 'zones' | 'crossings'>,
  position: Vec2,
) {
  const zone = world.zones.find((area) => contains(area, position));
  return Boolean(
    zone &&
    (zone.kind === 'sidewalk' ||
      zone.kind === 'pedestrian_zone' ||
      zone.kind === 'park_path') &&
    !world.crossings.some((area) => contains(area, position)),
  );
}

/** Corners of the drawn board, which must all stand on a safe spot. */
export function exhibitFootprint(
  exhibit: Exhibit,
  metersPerPixel: number,
): Vec2[] {
  const { halfWidth, top, bottom } = exhibitBoard;
  return [
    [0, 0],
    [-halfWidth, -top],
    [halfWidth, -top],
    [-halfWidth, bottom],
    [halfWidth, bottom],
  ].map(([dx, dy]) => ({
    // Stay just inside the right and bottom edges of a zone.
    x: exhibit.x + (dx! - Math.sign(dx!) * 0.5) * metersPerPixel,
    y: exhibit.y + (dy! - Math.sign(dy!) * 0.5) * metersPerPixel,
  }));
}

export function nearbyPhotoSubject(
  world: PhotoWorld,
  position: Vec2,
  speed: number,
  walking: boolean,
  knownSigns: ReadonlyMap<string, unknown>,
  collected: Readonly<Record<string, string>>,
  range: number,
) {
  if (speed !== 0 || !walking || !safePhotoSpot(world, position)) return;
  let closest: (Vec2 & { code: string }) | undefined;
  let distance = range;
  // Alley boards are photographed exactly like the road signs they show.
  for (const candidates of [world.signs, world.signals, world.exhibits]) {
    for (const sign of candidates) {
      if (
        ('displayOnly' in sign && sign.displayOnly) ||
        !knownSigns.has(sign.code) ||
        Object.hasOwn(collected, sign.code)
      )
        continue;
      const next = Math.hypot(sign.x - position.x, sign.y - position.y);
      if (next <= distance) {
        closest = sign;
        distance = next;
      }
    }
  }
  return closest;
}
