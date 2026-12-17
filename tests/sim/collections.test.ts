import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { PNG } from 'pngjs';
import { collectionArt } from '../../tools/collection-art';
import { readContent } from '../../tools/content';
import { readMaps } from '../../tools/maps';
import { validateCollectionRoutes } from '../../tools/collection-routes';
import { collectionIds } from '../../src/progression/collections';
import pl from '../../i18n/pl.json';

const content = await readContent();
const worlds = await readMaps('.', content.balans.silnik.kafel_m);

it.each([
  ['warszawa', 'mermaid', collectionIds.mermaids, 10],
  ['wroclaw', 'gnome', collectionIds.gnomes, 100],
] as const)(
  'connects each %s find to the spawn and the question bank',
  (city, kind, ids, total) => {
    const world = worlds.get(city)!;
    const items = [...world.collectibles.values()];
    expect(items).toHaveLength(total);
    expect(items.map((item) => item.id)).toEqual(ids);
    for (const item of items) {
      expect(item.kind).toBe(kind);
      expect(
        content.pytania.pytania.some((q) => q.id === item.question),
        item.id,
      ).toBe(true);
      for (const other of items)
        if (other !== item)
          expect(
            Math.hypot(item.x - other.x, item.y - other.y),
          ).toBeGreaterThan(32 * world.metersPerPixel);
    }
    validateCollectionRoutes(city, world, content);
  },
  15000,
);

it('rejects a disconnected path even when every item is in a legal zone', () => {
  const world = worlds.get('warszawa')!;
  const walls = [
    ...world.walls,
    {
      id: 'barrier',
      x: 2300 * world.metersPerPixel,
      y: 0,
      width: 1,
      height: world.height,
    },
  ];
  const blocked = Object.assign(
    Object.create(Object.getPrototypeOf(world)),
    world,
    { walls },
  ) as typeof world;
  expect(() => validateCollectionRoutes('warszawa', blocked, content)).toThrow(
    'Illegal collection route',
  );
});

it('pairs the roundabout with PIER-08 and provides ten short facts', () => {
  const roundabout = worlds.get('warszawa')!.collectibles.get('syrenka-2')!;
  expect(
    content.pytania.pytania.find((q) => q.id === roundabout.question)?.przepisy,
  ).toContain('PIER-08');
  expect(Object.keys(pl.driving.mermaidFacts)).toEqual(collectionIds.mermaids);
  for (const fact of Object.values(pl.driving.mermaidFacts))
    expect(fact.length).toBeLessThanOrEqual(140);
});

it.each([16, 64])('reproduces the %i px collection atlas', (size) => {
  expect(PNG.sync.write(collectionArt(size))).toEqual(
    readFileSync(`assets/generated/collections-${size}.png`),
  );
});
