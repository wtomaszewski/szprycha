import { expect, it } from 'vitest';
import { nearbyPhotoSubject } from '../../src/gameplay/signPhoto';
import type { WorldModel } from '../../src/rules/world/WorldModel';

type PhotoWorld = Parameters<typeof nearbyPhotoSubject>[0];
const sidewalk: PhotoWorld['zones'][number] = {
  id: 'sidewalk',
  kind: 'sidewalk',
  x: 0,
  y: 0,
  width: 30,
  height: 2,
};
const road: PhotoWorld['zones'][number] = {
  id: 'road',
  kind: 'roadway',
  x: 0,
  y: 2,
  width: 30,
  height: 6,
};
const crossing: PhotoWorld['crossings'][number] = {
  id: 'crossing',
  kind: 'pedestrian',
  axis: 'y',
  x: 14,
  y: 1,
  width: 2,
  height: 7,
};
const sign: WorldModel['signs'][number] = {
  id: 'stop',
  code: 'B-20',
  affects: 'road',
  facing: 'N',
  exceptBicycles: false,
  x: 10,
  y: 2,
};
const displayOnly = {
  ...sign,
  id: 'moved',
  code: 'A-7',
  displayOnly: true,
  x: 9,
};
const unknown = { ...sign, id: 'unknown', code: 'D-47', x: 8 };
const world: PhotoWorld = {
  zones: [road, sidewalk],
  crossings: [crossing],
  signs: [displayOnly, sign, unknown],
  signals: [],
  exhibits: [],
};
const known = new Map([
  ['B-20', true],
  ['A-7', true],
]);

it('allows a nearby catalog sign from a safe and stationary walking position', () => {
  expect(nearbyPhotoSubject(world, { x: 8, y: 1 }, 0, true, known, {}, 6)).toBe(
    sign,
  );
});

it.each([
  [{ x: 8, y: 1 }, 1, true, {}],
  [{ x: 8, y: 1 }, 0, false, {}],
  [{ x: 8, y: 3 }, 0, true, {}],
  [{ x: 15, y: 1 }, 0, true, {}],
  [{ x: 18, y: 1 }, 0, true, {}],
  [{ x: 8, y: 1 }, 0, true, { 'B-20': 'photo' }],
] as const)(
  'declines an ineligible photo at %j',
  (position, speed, walking, collected) => {
    expect(
      nearbyPhotoSubject(world, position, speed, walking, known, collected, 6),
    ).toBeUndefined();
  },
);

// An Aleja znaków board next to the crossing, away from the stop sign.
const board: WorldModel['exhibits'][number] = {
  id: 'aleja-P-13',
  kind: 'board',
  code: 'P-13',
  x: 19,
  y: 1,
  width: 0,
  height: 0,
};
const alley: PhotoWorld = { ...world, exhibits: [board] };
const alleyKnown = new Map([...known, ['P-13', true]]);

it('photographs an alley board on foot at a standstill on the sidewalk', () => {
  expect(
    nearbyPhotoSubject(alley, { x: 20, y: 1 }, 0, true, alleyKnown, {}, 6),
  ).toBe(board);
  expect(world.signs).not.toContain(board);
});

it.each([
  ['riding', { x: 20, y: 1 }, 0, false, {}],
  ['moving', { x: 20, y: 1 }, 0.5, true, {}],
  ['on the crossing', { x: 15, y: 1 }, 0, true, {}],
  ['on the roadway', { x: 20, y: 3 }, 0, true, {}],
  ['already in the album', { x: 20, y: 1 }, 0, true, { 'P-13': 'photo' }],
] as const)(
  'does not photograph an alley board when %s',
  (_, position, speed, walking, collected) => {
    expect(
      nearbyPhotoSubject(
        alley,
        position,
        speed,
        walking,
        alleyKnown,
        collected,
        6,
      ),
    ).toBeUndefined();
  },
);

it('never photographs an alley header board', () => {
  const header: WorldModel['exhibits'][number] = {
    id: 'aleja-poczatek',
    kind: 'header',
    x: 19,
    y: 1,
    width: 0,
    height: 0,
  };
  expect(
    nearbyPhotoSubject(
      { ...world, exhibits: [header] },
      { x: 20, y: 1 },
      0,
      true,
      alleyKnown,
      {},
      6,
    ),
  ).toBeUndefined();
});
