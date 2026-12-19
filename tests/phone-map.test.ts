import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import pl from '../i18n/pl.json';
import { WorldModel } from '../src/rules/world/WorldModel';
import {
  fullProjection,
  navigation,
  showPhoneMap,
  streetZones,
} from '../src/gameplay/minimap';
import { streetSite } from '../src/gameplay/StreetSites';
import { phoneMapModel } from '../src/ui/PhoneMap';

const krakow = new WorldModel(
  JSON.parse(readFileSync('maps/krakow.tmj', 'utf8')),
  1.5,
);

it('fits every street of the whole map in the viewBox, north up', () => {
  for (const map of ['krakow', 'warszawa', 'wroclaw']) {
    const world =
      map === 'krakow'
        ? krakow
        : new WorldModel(
            JSON.parse(readFileSync(`maps/${map}.tmj`, 'utf8')),
            1.5,
          );
    const view = fullProjection(world.zones);
    expect(Math.max(view.width, view.height)).toBe(160);
    const streets = streetZones(world.zones);
    expect(streets.length).toBeGreaterThan(0);
    for (const z of streets)
      for (const corner of [
        { x: z.x, y: z.y },
        { x: z.x + z.width, y: z.y + z.height },
      ]) {
        const p = view.project(corner);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(view.width);
        expect(p.y).toBeLessThanOrEqual(view.height);
      }
    const north = view.project({ x: 10, y: 0 }),
      south = view.project({ x: 10, y: 50 });
    expect(north.x).toBe(south.x);
    expect(north.y).toBeLessThan(south.y);
  }
});

it('marks the mission goal, the detour and the legal route', () => {
  const pos = { x: 33, y: 52.5 };
  const site = streetSite('roboty_drogowe', krakow, { pos, heading: 0 });
  if (site?.type !== 'works') throw new Error('Expected works');
  const target = { x: 112, y: 52.5 };
  const view = fullProjection(krakow.zones);
  const model = phoneMapModel(view, navigation(krakow, []), {
    pos,
    heading: 0,
    target,
    detour: site.detour,
    starts: [{ x: 5, y: 5 }],
  });
  expect(model.goal).toEqual(view.project(target));
  expect(model.detour).toEqual(view.project(site.detour.waypoint(target)!));
  expect(model.player).toEqual({ ...view.project(pos), angle: 0 });
  expect(model.route).toMatch(/^M[^M]+L/);
  // An active mission hides the order starts.
  expect(model.starts).toEqual([]);
  expect(model.legend).toEqual(['player', 'goal', 'detour', 'route']);
  expect(model.description).toContain(
    pl.minimap.heading.replace('{direction}', pl.missionUi.compass[0]!),
  );
  expect(model.description).toContain(pl.minimap.goal.split('{')[0]);
  expect(model.description).toContain(pl.minimap.detour.split('{')[0]);
  expect(model.description).toContain(pl.minimap.route);
});

it('shows order starts and collected items without an active mission', () => {
  const view = fullProjection(krakow.zones);
  const pos = { x: 33, y: 52.5 };
  const starts = [
    { x: 33, y: 90 },
    { x: 200, y: 52.5 },
  ];
  const found = [{ x: 60, y: 40 }];
  const model = phoneMapModel(view, navigation(krakow, []), {
    pos,
    heading: Math.PI / 2,
    starts,
    found,
  });
  expect(model.goal).toBeUndefined();
  expect(model.route).toBe('');
  expect(model.starts).toEqual(starts.map(view.project));
  expect(model.found).toEqual(found.map(view.project));
  expect(model.legend).toEqual(['player', 'start', 'found']);
  expect(model.description).toContain(pl.minimap.free);
  // The closer start lies to the south (y grows southwards).
  expect(model.description).toContain(
    pl.phone.map.nearest.replace('{direction}', pl.missionUi.compass[2]!),
  );
  expect(model.description).toContain(
    pl.phone.map.foundCount.replace('{count}', '1'),
  );
  // Markers outside the streets stay inside the frame.
  const far = phoneMapModel(view, navigation(krakow, []), {
    pos: { x: -1000, y: 99999 },
    heading: 0,
  });
  expect(far.player.x).toBe(0);
  expect(far.player.y).toBe(view.height);
});

it('has no map in the mock exam', () => {
  expect(showPhoneMap(true)).toBe(false);
  expect(showPhoneMap(false)).toBe(true);
});

it('marks the school with the quiz in Miasteczko (#329)', async () => {
  const { SchoolQuizEntrance } = await import('../src/gameplay/schoolQuiz');
  const world = new WorldModel(
    JSON.parse(readFileSync('maps/miasteczko.tmj', 'utf8')),
    1.5,
  );
  const school = SchoolQuizEntrance.find(world)!.door;
  const view = fullProjection(world.zones);
  const pos = { x: school.x, y: school.y - 30 };
  const model = phoneMapModel(view, navigation(world, []), {
    pos,
    heading: 0,
    school,
  });
  expect(model.legend).toContain('school');
  expect(model.school).toEqual(view.project(school));
  expect(model.description).toContain(
    pl.phone.map.school.replace('{direction}', pl.missionUi.compass[2]!),
  );
  const without = phoneMapModel(view, navigation(world, []), {
    pos,
    heading: 0,
  });
  expect(without.legend).not.toContain('school');
  expect(without.school).toBeUndefined();
});
