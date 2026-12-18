import type { Vec2 } from '../rules/types';
import {
  contains,
  type Box,
  type Exhibit,
  type WorldModel,
} from '../rules/world/WorldModel';

type PhotoWorld = Pick<
  WorldModel,
  'zones' | 'crossings' | 'signs' | 'signals' | 'exhibits'
>;

/**
 * Exhibit boards are drawn dot for dot at the riding camera's zoom (0.75), so
 * one board dot spans 4/3 map pixels. Sizes are in board dots; the board
 * stands on its legs at the anchor and rises above it.
 */
export const exhibitBoard = {
  pixel: 4 / 3,
  board: { width: 22, height: 23 },
  header: { width: 32, height: 23 },
} as const;

const pedestrianZones = new Set(['sidewalk', 'pedestrian_zone', 'park_path']);

/** A pedestrian place off the carriageway, cycle paths and crossings. */
export function safePhotoSpot(
  world: Pick<WorldModel, 'zones' | 'crossings'>,
  position: Vec2,
) {
  const zone = world.zones.find((area) => contains(area, position));
  return Boolean(
    zone &&
    pedestrianZones.has(zone.kind) &&
    !world.crossings.some((area) => contains(area, position)),
  );
}

/** The drawn board above its legs, in meters. */
export function exhibitFace(exhibit: Exhibit, metersPerPixel: number): Box {
  const { width, height } = exhibitBoard[exhibit.kind];
  const w = width * exhibitBoard.pixel * metersPerPixel;
  const h = height * exhibitBoard.pixel * metersPerPixel;
  return {
    id: exhibit.id,
    x: exhibit.x - w / 2,
    y: exhibit.y - h,
    width: w,
    height: h,
  };
}

/** Where a photo is centred: the board itself, or the sign. */
export function photoCenter(
  subject: Vec2 | Exhibit,
  metersPerPixel: number,
): Vec2 {
  if (!('kind' in subject)) return subject;
  const face = exhibitFace(subject, metersPerPixel);
  return { x: face.x + face.width / 2, y: face.y + face.height / 2 };
}

/**
 * An exhibit's legs stand on a pedestrian surface, off crossings, and the
 * board above them may reach over a lawn but never over the roadway, a cycle
 * path, a crossing or a building.
 */
export function exhibitPlacementOk(
  world: Pick<WorldModel, 'zones' | 'crossings' | 'walls' | 'metersPerPixel'>,
  exhibit: Exhibit,
) {
  const inset = world.metersPerPixel / 2;
  if (!safePhotoSpot(world, { x: exhibit.x, y: exhibit.y - inset }))
    return false;
  const face = exhibitFace(exhibit, world.metersPerPixel);
  const step = 2 * world.metersPerPixel;
  for (let dx = inset; dx <= face.width - inset + 1e-9; dx += step)
    for (let dy = inset; dy <= face.height - inset + 1e-9; dy += step) {
      const point = {
        x: face.x + Math.min(dx, face.width - inset),
        y: face.y + Math.min(dy, face.height - inset),
      };
      const zone = world.zones.find((area) => contains(area, point));
      if (
        (zone && !pedestrianZones.has(zone.kind)) ||
        world.crossings.some((area) => contains(area, point)) ||
        world.walls.some((wall) => contains(wall, point))
      )
        return false;
    }
  return true;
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
  let closest: ((Vec2 | Exhibit) & { code: string }) | undefined;
  let distance = range;
  // Alley boards are photographed exactly like the road signs they show;
  // the alley's header boards show no sign and are never a photo subject.
  const boards = world.exhibits.filter(
    (exhibit): exhibit is Exhibit & { code: string } =>
      exhibit.kind === 'board',
  );
  for (const candidates of [world.signs, world.signals, boards]) {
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
