import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { tiles } from '../src/render/artFrames';
import {
  isViaduct,
  viaductDecks,
  viaductParts,
} from '../src/render/viaductArt';
import { castRay } from '../src/render/handlebar/projection';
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

const map = JSON.parse(readFileSync('maps/wroclaw.tmj', 'utf8')) as TiledMap;
const value = (object: TiledObject, name: string) =>
  object.properties?.find((p) => p.name === name)?.value;
const objects = (name: string, from = map) =>
  from.layers.find((layer) => layer.name === name)?.objects ?? [];
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.height &&
  b.y < a.y + a.height;
const box = ({ x, y, width = 0, height = 0 }: TiledObject): Box => ({
  x,
  y,
  width,
  height,
});
const grow = (b: Box, by: number) => ({
  x: b.x - by,
  y: b.y - by,
  width: b.width + 2 * by,
  height: b.height + 2 * by,
});

// Sample each polyline every 4 px, enough for the narrowest lanes.
function touchesPath(area: Box, object: TiledObject) {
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
        x >= area.x &&
        x <= area.x + area.width &&
        y >= area.y &&
        y <= area.y + area.height
      )
        return true;
    }
    return false;
  });
}

const decks = objects('map_decorations').filter(
  (o) => value(o, 'kind') === 'viaduct',
);
const solid = objects('blocks').filter((o) =>
  isViaduct({ landmarkId: value(o, 'landmarkId') as string | undefined }),
);
const pillars = solid.filter(
  (o) => value(o, 'landmarkId') === viaductParts.pillar,
);

describe('Wrocław viaducts (#336)', () => {
  it('places a railway viaduct by the station and the bypass viaduct', () => {
    expect(decks.map(({ name }) => name)).toEqual([
      'wiadukt-kolejowy-dworzec',
      'wiadukt-obwodnicy',
    ]);
    expect(decks.map((d) => value(d, 'deck'))).toEqual(['rail', 'road']);
    expect(pillars).toHaveLength(8);
    expect(solid.length - pillars.length).toBe(4);
    // Every pillar holds up a deck.
    for (const pillar of pillars)
      expect(
        decks.some((d) => overlaps(box(pillar), box(d))),
        pillar.name,
      ).toBe(true);
  });

  it('reads decks as raised blocks for both cameras', () => {
    const blocks = viaductDecks(decks);
    expect(blocks).toHaveLength(2);
    for (const deck of blocks) {
      expect(deck.elevation).toBe(2);
      expect(deck.floors).toBe(3);
      expect(isViaduct(deck)).toBe(true);
    }
    expect(viaductDecks(objects('blocks'))).toEqual([]);
  });

  it('stands pillars and the embankment on grass only', () => {
    const ground = map.layers.find((l) => l.name === 'ground')!.data!;
    const tile = map.tilewidth;
    const grass = new Set<number>(tiles.grassVariants);
    for (const object of solid) {
      const area = box(object);
      for (
        let ty = Math.floor(area.y / tile);
        ty * tile < area.y + area.height;
        ty++
      )
        for (
          let tx = Math.floor(area.x / tile);
          tx * tile < area.x + area.width;
          tx++
        )
          expect(
            grass.has(ground[ty * map.width + tx]!),
            `${object.name} @ ${tx},${ty}`,
          ).toBe(true);
      // Not on a roadway, lane, path, sidewalk, crossing or any other zone.
      for (const layer of [
        'zones',
        'crossings',
        'intersections',
        'traffic_islands',
        'driveways',
        'parked_cars',
        'collisions',
        'triggers',
        'coach_sweep',
      ])
        for (const other of objects(layer))
          expect(
            overlaps(area, box(other)),
            `${object.name} × ${other.name}`,
          ).toBe(false);
      for (const other of objects('blocks'))
        if (other !== object)
          expect(
            overlaps(area, box(other)),
            `${object.name} × ${other.name}`,
          ).toBe(false);
      for (const layer of ['lanes', 'traffic_routes', 'race_routes'])
        for (const route of objects(layer).filter((o) => o.polyline))
          expect(
            touchesPath(grow(area, 8), route),
            `${object.name} × ${route.name}`,
          ).toBe(false);
      for (const layer of ['props', 'collectibles', 'pois', 'spawns', 'signs'])
        for (const other of objects(layer))
          expect(
            overlaps(grow(area, 16), box(other)),
            `${object.name} × ${other.name}`,
          ).toBe(false);
    }
  });

  it('collides only at the pillars and embankment, the road underneath stays open', () => {
    const world = new WorldModel(map, 1.5);
    const m = world.metersPerPixel;
    const metres = (b: Box) => ({
      x: b.x * m,
      y: b.y * m,
      width: b.width * m,
      height: b.height * m,
    });
    const roads = world.zones.filter(({ kind }) => kind === 'roadway');
    for (const deck of decks) {
      const span = metres(box(deck));
      const under = roads.filter((road) => overlaps(road, span));
      expect(under.length, deck.name).toBeGreaterThan(0);
      // The roadway, its lanes and sidewalks below the deck have no walls.
      for (const zone of world.zones.filter((z) => overlaps(z, span))) {
        const below = {
          x: Math.max(zone.x, span.x),
          y: Math.max(zone.y, span.y),
          width: Math.min(zone.x + zone.width, span.x + span.width),
          height: Math.min(zone.y + zone.height, span.y + span.height),
        };
        below.width -= below.x;
        below.height -= below.y;
        for (const wall of world.walls)
          expect(overlaps(wall, below), `${deck.name}: ${zone.id} × wall`).toBe(
            false,
          );
      }
      // A ray along each road through the deck meets nothing.
      for (const road of under) {
        const along = road.height > road.width;
        const start = along
          ? { x: road.x + road.width / 2, y: span.y - 20 }
          : { x: span.x - 20, y: road.y + road.height / 2 };
        const hit = castRay(
          start,
          along ? 0 : 1,
          along ? 1 : 0,
          world.walls.map((w) => ({ ...w, floors: 1 })),
          40 + (along ? span.height : span.width),
        );
        expect(hit.hit, `${deck.name} over ${road.id}`).toBeUndefined();
      }
    }
    const same = (a: Box, b: Box) =>
      (['x', 'y', 'width', 'height'] as const).every(
        (k) => Math.abs(a[k] - b[k]) < 1e-9,
      );
    for (const pillar of solid)
      expect(
        world.walls.some((wall) => same(wall, metres(box(pillar)))),
        pillar.name,
      ).toBe(true);
    for (const deck of decks)
      expect(
        world.walls.some(
          (wall) =>
            overlaps(wall, metres(box(deck))) &&
            !solid.some((s) => overlaps(wall, metres(box(s)))),
        ),
        deck.name,
      ).toBe(false);
  });

  it('leaves the rules and traffic model untouched apart from those walls', () => {
    const without = {
      ...map,
      layers: map.layers.map((layer) =>
        layer.name === 'map_decorations'
          ? {
              ...layer,
              objects: layer.objects!.filter((o) => !decks.includes(o)),
            }
          : layer.name === 'blocks'
            ? {
                ...layer,
                objects: layer.objects!.filter((o) => !solid.includes(o)),
              }
            : layer,
      ),
    };
    const snapshot = (world: WorldModel) =>
      JSON.stringify({
        zones: world.zones.map(({ id, kind, x, y, width, height }) => ({
          id,
          kind,
          x,
          y,
          width,
          height,
        })),
        crossings: world.crossings.map(({ id }) => id),
        intersections: world.intersections.map(({ id }) => id),
        lanes: world.lanes.map(({ id }) => id),
        signs: world.signs.map(({ id }) => id),
        signals: world.signals.map(({ id }) => id),
        routes: world.trafficRoutes.map(({ id }) => id),
        spawns: world.pedestrianSpawns,
        pois: [...world.pois.keys()],
        triggers: world.triggers,
      });
    const withViaducts = new WorldModel(map, 1.5);
    const before = new WorldModel(without, 1.5);
    expect(snapshot(withViaducts)).toBe(snapshot(before));
    expect(withViaducts.walls.length - before.walls.length).toBe(solid.length);
  });
});
