import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { WorldModel } from '../src/rules/world/WorldModel';
import {
  navigation,
  projection,
  showMinimap,
  streetOutline,
} from '../src/gameplay/minimap';
import { streetSite } from '../src/gameplay/StreetSites';

const world = new WorldModel(
  JSON.parse(readFileSync('maps/krakow.tmj', 'utf8')),
  1.5,
);
it('keeps north up, includes bends and handles a stationary rider', () => {
  const pos = { x: 10, y: 15 };
  expect(projection(pos, []).project(pos)).toEqual({ x: 80, y: 80 });
  const bend = { x: 210, y: 115 };
  const { project } = projection(pos, [bend]);
  expect(project(pos)).toEqual({ x: expect.closeTo(16), y: 48 });
  expect(project(bend)).toEqual({ x: 144, y: 112 });
});
it('keeps only road and cycling surfaces from Tiled', () => {
  const road = world.zones.find((z) => z.kind === 'roadway')!;
  const outline = streetOutline([road]);
  expect(outline).toContain('M');
  expect(
    streetOutline([
      road,
      { ...road, kind: 'no_bikes' },
      { ...road, kind: 'sidewalk' },
    ]),
  ).toBe(outline);
});
it('requires opt-in and hides for exams and handlebar view', () => {
  expect(showMinimap(undefined, false, false)).toBe(false);
  expect(showMinimap(true, false, false)).toBe(true);
  expect(showMinimap(true, true, false)).toBe(false);
  expect(showMinimap(true, false, true)).toBe(false);
});
it('follows the M14 waypoint instead of crossing the closed lane', () => {
  const pos = { x: 33, y: 52.5 };
  const site = streetSite('roboty_drogowe', world, { pos, heading: 0 });
  if (site?.type !== 'works') throw new Error('Expected works');
  const goal = { x: 112, y: 52.5 };
  const { route, waypoint } = navigation(world, [])(pos, goal, site.detour);
  expect(waypoint).toEqual(site.detour.waypoint(goal));
  expect(route.at(-1)).toEqual(waypoint);
  expect(route).not.toContainEqual(site.detour.closed.path.end);
});

it('respects one-way bike lanes and never draws a line through a restriction', () => {
  const city = new WorldModel(
    JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
    1.5,
  );
  const lane = city.zones.find(
    (z) => z.kind === 'bike_lane' && z.direction === 'E',
  )!;
  const start = { x: lane.x + 1, y: lane.y + lane.height / 2 };
  const end = { x: lane.x + lane.width - 1, y: start.y };
  const navigate = navigation(city, []);
  expect(navigate(start, end).route).toEqual([start, end]);
  expect(navigate(end, start).route).toEqual([]);
  const blocked = {
    ...lane,
    kind: 'no_bikes' as const,
    x: lane.x + lane.width / 2,
    width: 1,
  };
  const restricted = Object.assign(Object.create(city) as WorldModel, {
    zones: [...city.zones, blocked],
  });
  expect(navigation(restricted, [])(start, end).route).toEqual([]);
});
