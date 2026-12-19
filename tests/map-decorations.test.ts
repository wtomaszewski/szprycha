import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tiles } from '../src/render/artFrames';
import { standingKinds } from '../src/render/ParkArt';
import { WorldModel } from '../src/rules/world/WorldModel';

type Property = { name: string; value: unknown };
type TiledObject = {
  name: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  polyline?: { x: number; y: number }[];
  properties?: Property[];
};
type Layer = {
  name: string;
  type: string;
  data?: number[];
  objects?: TiledObject[];
};
type TiledMap = { width: number; tilewidth: number; layers: Layer[] };
type Box = { x: number; y: number; width: number; height: number };

const read = (file: string) =>
  JSON.parse(readFileSync(`maps/${file}.tmj`, 'utf8')) as TiledMap;
const kindOf = (object: TiledObject) =>
  object.properties?.find(({ name }) => name === 'kind')?.value;
const objects = (map: TiledMap, name: string) =>
  map.layers.find((layer) => layer.name === name)?.objects ?? [];

// What the renderer paints: the rectangle with its drop shadow, or a group of
// sitters round a point.
function footprint(object: TiledObject): Box {
  const { x, y, width = 0, height = 0 } = object;
  if (kindOf(object) === 'youth-group')
    return { x: x - 20, y: y - 14, width: 40, height: 28 };
  return { x: x - 1, y: y - 1, width: width + 5, height: height + 7 };
}
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;
const grow = (box: Box, by: number) => ({
  x: box.x - by,
  y: box.y - by,
  width: box.width + 2 * by,
  height: box.height + 2 * by,
});

// Sample each polyline every 4 px, enough for 64 px wide paths and lanes.
function touchesPath(box: Box, object: TiledObject) {
  const points = object.polyline!.map((p) => ({
    x: object.x + p.x,
    y: object.y + p.y,
  }));
  return points.slice(1).some((end, i) => {
    const start = points[i]!;
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 4),
    );
    for (let step = 0; step <= steps; step++) {
      const x = start.x + ((end.x - start.x) * step) / steps;
      const y = start.y + ((end.y - start.y) * step) / steps;
      if (
        x >= box.x &&
        x <= box.x + box.width &&
        y >= box.y &&
        y <= box.y + box.height
      )
        return true;
    }
    return false;
  });
}

const cases = [
  { map: 'warszawa', expected: { playground: 1 } },
  { map: 'wroclaw', expected: { 'open-air-stage': 1, 'youth-group': 4 } },
] as const;

describe.each(cases)(
  '$map: playground, stage and youth decorations',
  ({ map: file, expected }) => {
    const map = read(file);
    const decorations = objects(map, 'map_decorations').filter((object) =>
      standingKinds.includes(String(kindOf(object))),
    );

    it('places the expected scenery', () => {
      const counts: Record<string, number> = {};
      for (const object of decorations) {
        const kind = String(kindOf(object));
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
      expect(counts).toEqual(expected);
    });

    it('lies on grass only, never on a road, path, sidewalk or crossing', () => {
      const ground = map.layers.find((layer) => layer.name === 'ground')!.data!;
      const tile = map.tilewidth;
      const grass = new Set<number>(tiles.grassVariants);
      for (const object of decorations) {
        const box = footprint(object);
        for (
          let ty = Math.floor(box.y / tile);
          ty * tile < box.y + box.height;
          ty++
        )
          for (
            let tx = Math.floor(box.x / tile);
            tx * tile < box.x + box.width;
            tx++
          )
            expect(
              grass.has(ground[ty * map.width + tx]!),
              `${object.name} @ ${tx},${ty}`,
            ).toBe(true);
        // Park zones cover Wyspa Słodowa's lawns too; their paths are not grass,
        // which the tile check above already rules out.
        for (const zone of objects(map, 'zones'))
          if (kindOf(zone) !== 'park_path')
            expect(
              overlaps(box, zone as Box),
              `${object.name} × ${zone.name}`,
            ).toBe(false);
        for (const layer of [
          'crossings',
          'intersections',
          'traffic_islands',
          'driveways',
          'parked_cars',
          'blocks',
          'collisions',
          'triggers',
        ])
          for (const other of objects(map, layer))
            expect(
              overlaps(box, other as Box),
              `${object.name} × ${other.name}`,
            ).toBe(false);
        for (const layer of ['lanes', 'traffic_routes', 'race_routes'])
          for (const route of objects(map, layer).filter((o) => o.polyline))
            expect(
              touchesPath(box, route),
              `${object.name} × ${route.name}`,
            ).toBe(false);
        // Props, gnomes and mission spots stay readable beside the scenery.
        for (const layer of ['props', 'collectibles', 'pois', 'spawns'])
          for (const other of objects(map, layer))
            expect(
              overlaps(grow(box, 16), { width: 0, height: 0, ...other } as Box),
              `${object.name} × ${other.name}`,
            ).toBe(false);
      }
    });

    it('stays out of the WorldModel used by detectors and traffic', () => {
      const withoutScenery = {
        ...map,
        layers: map.layers.filter(({ name }) => name !== 'map_decorations'),
      };
      const snapshot = (world: WorldModel) =>
        JSON.stringify({
          walls: world.walls,
          zones: world.zones.map(({ id, kind, x, y, width, height }) => ({
            id,
            kind,
            x,
            y,
            width,
            height,
          })),
          crossings: world.crossings.map(({ id }) => id),
          lanes: world.lanes.map(({ id }) => id),
          routes: world.trafficRoutes.map(({ id }) => id),
          spawns: world.pedestrianSpawns,
          pois: [...world.pois.keys()],
        });
      expect(snapshot(new WorldModel(map, 1.5))).toBe(
        snapshot(new WorldModel(withoutScenery, 1.5)),
      );
      const world = new WorldModel(map, 1.5);
      const scale = world.metersPerPixel;
      for (const object of decorations) {
        const box = footprint(object);
        const metres = {
          x: box.x * scale,
          y: box.y * scale,
          width: box.width * scale,
          height: box.height * scale,
        };
        for (const wall of world.walls)
          expect(overlaps(metres, wall)).toBe(false);
      }
    });
  },
);
