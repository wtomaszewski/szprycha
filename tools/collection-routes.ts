import type { GameContent } from '../src/content/schemas';
import {
  validateRoute,
  type RouteStep,
} from '../src/gameplay/procedural/validateRoute.ts';
import { contains, type WorldModel } from '../src/rules/world/WorldModel.ts';

// Each branch starts at a previously reached node. Stop before changing mode.
// Coordinates use the same pixel grid as the generators.
type Stop = [x: number, y: number, mode?: 'walk'];
export function validateCollectionRoutes(
  city: 'warszawa' | 'wroclaw',
  world: WorldModel,
  content: GameContent,
) {
  const scale = world.metersPerPixel;
  if (!world.playerSpawn) throw new Error(`Missing spawn: ${city}`);
  const spawn = { poi: world.playerSpawn, walking: false };
  const reached: RouteStep[] = [spawn];
  function branch(start: RouteStep, ...via: Stop[]) {
    const path = [
      start,
      ...via.map(([x, y, mode]) => ({
        poi: {
          id: `${x}-${y}`,
          x: x * scale,
          y: y * scale,
          width: 0,
          height: 0,
          heading: 0,
        },
        walking: mode === 'walk',
      })),
    ];
    if (!validateRoute(world, content, path))
      throw new Error(
        `Illegal collection route: ${city} ${path.map((s) => s.poi.id).join('/')}`,
      );
    reached.push(...path.slice(1));
    return path.at(-1)!;
  }
  if (city === 'warszawa') {
    // Stop at the kerb (half-open roadway ends at y=1152).
    branch(spawn, [1216, 1151.99], [1216, 1168, 'walk'], [1518, 1168, 'walk']);
    const bridge = branch(
      spawn,
      [1024, 1136],
      [1136, 1024],
      [1136, 512],
      [1152, 496],
      [1792, 496],
      [1904, 384],
      [1920, 360],
      [2144, 350],
      [2848, 350],
      [3184, 350],
    );
    const square = branch(bridge, [3184, 672, 'walk'], [2880, 672, 'walk']);
    branch(square, [2880, 1260], [2880, 2180], [2880, 3300]);
  } else {
    const market = branch(spawn, [3024, 2016, 'walk'], [3504, 1936, 'walk']);
    branch(market, [3776, 1992, 'walk']);
    branch(
      market,
      [3436, 2016, 'walk'],
      [3436, 2350, 'walk'],
      [3240, 2350, 'walk'],
      [3240, 2464, 'walk'],
    );
    const river = branch(market, [3504, 1856, 'walk'], [3504, 1536]);
    const west = branch(river, [2624, 1536]);
    branch(west, [2624, 1200], [2624, 880]);
    branch(west, [2624, 2776], [3088, 2776], [3104, 2776, 'walk']);
    const bank = branch(west, [1824, 1536], [1328, 1536]);
    branch(bank, [1328, 1592], [1904, 1592]);
    branch(bank, [1104, 1536], [240, 1536]);
    branch(river, [3552, 1536], [3552, 1272]);
    const hall = branch(river, [4896, 1536], [4896, 2144]);
    branch(hall, [4992, 2144], [4992, 2704]);
    branch(hall, [4704, 2144]);
  }

  for (const item of world.collectibles.values()) {
    const zone = world.zones.find((z) => contains(z, item));
    if (
      !zone ||
      ![
        'bike_path',
        'shared_path',
        'sidewalk',
        'living_zone',
        'pedestrian_zone',
      ].includes(zone.kind) ||
      world.crossings.some((c) => contains(c, item))
    )
      throw new Error(`Unsafe collection site: ${item.id}`);
    const distance = ({ poi }: RouteStep) =>
      Math.hypot(poi.x - item.x, poi.y - item.y);
    const target = {
      poi: { ...item, heading: 0 },
      walking: zone.kind === 'sidewalk' || zone.kind === 'pedestrian_zone',
    };
    const connected = reached
      .slice()
      .sort((a, b) => distance(a) - distance(b))
      .some(
        (from) =>
          distance(from) === 0 || validateRoute(world, content, [from, target]),
      );
    if (!connected) throw new Error(`Unreachable collectible: ${item.id}`);
  }
}
