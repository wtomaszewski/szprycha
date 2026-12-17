import { missionSchema } from '../../src/content/missions';
import { missionContent, runMissionRoute } from '../missions/run-mission-route';
import { warsawRoutes } from '../missions/warsaw-routes';
import { zapiekankaRoute } from '../missions/halina-route';
import { IDBFactory } from 'fake-indexeddb';
import { ProgressStore } from '../../src/core/progressStore';
import { expect, it } from 'vitest';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import {
  missionStars,
  tokensForImprovement,
} from '../../src/progression/missionRewards';

const { balans, misje } = missionContent;
const balance = balans.gwiazdki;
const mission = { par_s: 30, min_dobre_nawyki: 3 };

it.each([
  {
    completed: false,
    minor: 0,
    major: 0,
    elapsed: 29,
    goodHabits: 3,
    stars: 0,
  },
  { completed: true, minor: 0, major: 1, elapsed: 29, goodHabits: 3, stars: 1 },
  { completed: true, minor: 2, major: 0, elapsed: 29, goodHabits: 3, stars: 1 },
  { completed: true, minor: 1, major: 0, elapsed: 29, goodHabits: 3, stars: 2 },
  {
    completed: true,
    minor: 0,
    major: 0,
    elapsed: 30.01,
    goodHabits: 3,
    stars: 2,
  },
  { completed: true, minor: 0, major: 0, elapsed: 30, goodHabits: 2, stars: 2 },
  { completed: true, minor: 0, major: 0, elapsed: 30, goodHabits: 3, stars: 3 },
  { completed: true, minor: 0, major: 0, elapsed: 29, goodHabits: 4, stars: 3 },
])(
  'docs/04 §6 — $stars stars with $minor minor, $major major, $elapsed s, $goodHabits habits (completed = $completed)',
  ({ completed, elapsed, stars, ...score }) => {
    expect(missionStars(balance, mission, elapsed, completed, score)).toBe(
      stars,
    );
  },
);

it.each([
  [0, 0, 0],
  [0, 1, 10],
  [0, 2, 20],
  [0, 3, 35],
  [1, 2, 10],
  [1, 3, 25],
  [2, 3, 15],
  [3, 3, 0],
  [3, 2, 0],
  [2, 0, 0],
] as const)('pays %i → %i stars as %i tokens', (previous, earned, tokens) => {
  expect(tokensForImprovement(balance, previous, earned)).toBe(tokens);
});

it('restores the record, payouts and per-mission best stars on reload', async () => {
  const [first, second] = misje;
  const factory = new IDBFactory();
  const good = [{ ruleId: 'ZNAK-STOP', kind: 'good' }] as const;
  let progress = new MissionProgress(await ProgressStore.open(factory));
  expect(progress.longestSeries).toBe(0);
  expect(progress.tokens).toBe(0);
  progress.recordRide(good, 8, balans.mastery);
  progress.recordRide(good, 2, balans.mastery);
  expect(progress.complete(first!, { stars: 1, points: 1000, balance })).toBe(
    10,
  );
  expect(progress.complete(second!, { stars: 2, points: 1000, balance })).toBe(
    20,
  );
  await progress.store.flush();
  progress = new MissionProgress(await ProgressStore.open(factory));
  expect(progress.longestSeries).toBe(8);
  expect(progress.tokens).toBe(30);
  expect(progress.complete(first!, { stars: 3, points: 1000, balance })).toBe(
    25,
  );
  expect(progress.complete(first!, { stars: 3, points: 1000, balance })).toBe(
    0,
  );
  expect(progress.complete(first!, { stars: 2, points: 1000, balance })).toBe(
    0,
  );
  await progress.store.flush();
  expect(new MissionProgress(await ProgressStore.open(factory)).tokens).toBe(
    55,
  );
});

it('only configures positive whole tips for Halina’s two orders', () => {
  expect(
    misje
      .filter((m) => m.napiwek)
      .map((m) => m.id)
      .sort(),
  ).toEqual(['WAW-A1-03', 'WAW-B-01']);
  const order = misje.find((m) => m.id === 'WAW-A1-03')!;
  expect(
    missionSchema.parse({ ...order, napiwek: undefined }).napiwek,
  ).toBeUndefined();
  for (const zetony of [-1, 0, 1.5])
    expect(
      missionSchema.safeParse({ ...order, napiwek: { zetony } }).success,
    ).toBe(false);
});

it('pays the tip only with an improved star award, including after reload', async () => {
  const { definition, result } = runMissionRoute(
    'WAW-B-01',
    zapiekankaRoute,
  ).mission;
  expect(result).toMatchObject({ status: 'completed', stars: 3 });
  const factory = new IDBFactory();
  let progress = new MissionProgress(await ProgressStore.open(factory));
  const twoStars = { ...result!, stars: 2 as const };
  expect(progress.completeRide(definition, twoStars, balance)).toEqual({
    tokens: 20,
    tip: 5,
  });
  expect(progress.tokens).toBe(25);
  await progress.store.flush();
  progress = new MissionProgress(await ProgressStore.open(factory));
  expect(progress.completeRide(definition, twoStars, balance)).toEqual({
    tokens: 0,
    tip: 0,
  });
  expect(progress.completeRide(definition, result!, balance)).toEqual({
    tokens: 15,
    tip: 5,
  });
  expect(progress.completeRide(definition, twoStars, balance)).toEqual({
    tokens: 0,
    tip: 0,
  });
  expect(progress.tokens).toBe(45);
});

it('pays nothing on failure and no tip for the forbidden passage', () => {
  const progress = new MissionProgress();
  const id = 'WAW-A1-03';
  const { definition, result } = runMissionRoute(
    id,
    warsawRoutes[id].shortcut,
  ).mission;
  expect(result).toMatchObject({ status: 'completed', illegalShortcut: true });
  expect(
    progress.completeRide(
      definition,
      { ...result!, status: 'failed', reason: 'czas_minal' },
      balance,
    ),
  ).toEqual({ tokens: 0, tip: 0 });
  expect(progress.store.profile.completed).not.toContain(id);
  expect(progress.tokens).toBe(0);
  expect(progress.completeRide(definition, result!, balance).tip).toBe(0);
  // The reference detour avoids B-1 but still misses a turn signal.
  const detour = runMissionRoute(id, warsawRoutes[id].legal).mission.result!;
  expect(progress.completeRide(definition, detour, balance).tip).toBe(0);
  const clean = {
    ...detour,
    stars: 3 as const,
    verdicts: detour.verdicts.filter((v) => v.kind === 'good'),
  };
  expect(
    progress.completeRide(
      definition,
      { ...clean, illegalShortcut: true },
      balance,
    ).tip,
  ).toBe(0);
  expect(
    new MissionProgress().completeRide(definition, clean, balance).tip,
  ).toBe(5);
});
