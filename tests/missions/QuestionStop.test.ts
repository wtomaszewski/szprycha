import { expect, it } from 'vitest';
import {
  QuestionStop,
  safeQuestionStop,
} from '../../src/gameplay/QuestionStop';
import { TICKS_PER_SECOND } from '../../src/rules/types';

const twoSeconds = TICKS_PER_SECOND * 2;

it('requires two consecutive safe seconds and starts over after a window or movement', () => {
  const stop = new QuestionStop();
  for (let tick = 0; tick < 10 * twoSeconds; tick++) {
    if (stop.step(0.001, true, true) || stop.step(0, false, false))
      throw new Error('Question during movement or an unsafe stop');
  }
  for (const reset of [
    () => stop.interrupt(),
    () => stop.step(1, false, true),
    () => stop.step(0, false, false),
  ]) {
    for (let i = 1; i < twoSeconds; i++)
      expect(stop.step(0, false, true)).toBe(false);
    reset();
  }
  for (let i = 1; i < twoSeconds; i++)
    expect(stop.step(0, false, true)).toBe(false);
  expect(stop.step(0, false, true)).toBe(true);
});

it('allows a stationary pickup or delivery immediately except after a window', () => {
  const stop = new QuestionStop();
  expect(stop.step(0, true, false)).toBe(true);
  stop.interrupt();
  for (let tick = 1; tick < twoSeconds; tick++)
    expect(stop.step(0, true, false)).toBe(false);
  expect(stop.step(0, true, false)).toBe(true);
});

it('excludes crossings regardless of heading, driveways, rails and live lanes', () => {
  const box = { id: 'zone', x: 0, y: 0, width: 5, height: 5 };
  const empty = { crossings: [] };
  const zebra = {
    crossings: [{ ...box, kind: 'pedestrian' as const, axis: 'y' as const }],
  };
  for (const kind of [
    'roadway',
    'rail',
    'bike_lane',
    'bike_path',
    'tram_platform',
  ] as const)
    expect(
      safeQuestionStop(empty, { zone: { ...box, kind } }, box, false),
    ).toBe(false);
  expect(safeQuestionStop(zebra, {}, box, true)).toBe(false);
  expect(
    safeQuestionStop(
      empty,
      { driveway: { ...box, direction: 'E' } },
      box,
      false,
    ),
  ).toBe(false);
  expect(
    safeQuestionStop(empty, { zone: { ...box, kind: 'sidewalk' } }, box, false),
  ).toBe(true);
});
