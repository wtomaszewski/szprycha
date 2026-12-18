import { IDBFactory } from 'fake-indexeddb';
import { afterEach, expect, it, vi } from 'vitest';
import { ProgressStore } from '../../src/core/progressStore';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { riddenMeters } from '../../src/gameplay/bicycle';
import { readContent } from '../../tools/content';

const { balans, misje } = await readContent();
const good = { kind: 'good', ruleId: 'ZNAK-STOP' } as const;

afterEach(() => {
  vi.restoreAllMocks();
});

it.each([false, true])(
  'keeps the same profile totals with online rankings set to %s',
  async (online) => {
    const factory = new IDBFactory();
    const store = await ProgressStore.open(factory);
    const progress = new MissionProgress(store);
    if (online) {
      store.rankingXpVersion = 'test';
      store.change((profile) => {
        profile.onlineRankings = true;
        profile.rankings = { consent: 1, queue: [] };
      });
    }
    progress.complete(misje[0]!, {
      points: 101,
      stars: 1,
      balance: balans.gwiazdki,
    });
    progress.completeDailyOrder('warszawa', 20, true);
    store.recordDistance(10.75);
    progress.recordRide([good, good], 90, balans.mastery);
    progress.recordRide([{ ...good, kind: 'minor' }, good], 90, balans.mastery);
    progress.recordQuizAnswer(good.ruleId, true, balans.mastery, 2);
    store.setGameSpeed(50);
    progress.recordQuizAnswer('KASK-01', true, balans.mastery, 3);
    store.recordDistance(0.5);
    await store.flush();
    const next = await ProgressStore.open(factory);
    expect(next.profile.weekStats).toEqual(store.profile.weekStats);
    expect(next.currentWeekStats()).toMatchObject({
      xp: 65.5,
      missions: 2,
      meters: 11.25,
      longestSeries: 2,
      improved: ['ZNAK-STOP', 'KASK-01'],
    });
    expect(next.profile.rankings?.weekly?.xp).toBe(online ? 62.5 : undefined);
    if (!online) {
      expect(await next.removeLocalProfile()).toBe(true);
      expect(
        (await ProgressStore.open(factory)).profile.weekStats,
      ).toBeUndefined();
    }
  },
);

it.each(['2026-03-29T22:00:00Z', '2026-10-25T23:00:00Z'])(
  'splits a pending ride at Warsaw Monday after the clock change at %s',
  async (boundary) => {
    const monday = Date.parse(boundary);
    const now = vi.spyOn(Date, 'now').mockReturnValue(monday - 1);
    const factory = new IDBFactory();
    const store = await ProgressStore.open(factory);
    store.recordDistance(15);
    store.recordRide([good, good], 7, balans.mastery);
    now.mockReturnValue(monday);
    store.recordDistance(2);
    store.recordRide([good], 7, balans.mastery);
    await store.flush();
    const next = await ProgressStore.open(factory);
    expect(next.currentWeekStats()).toEqual({
      week: new Date(monday + 3600000 * 2).toISOString().slice(0, 10),
      meters: 2,
      xp: 0,
      missions: 0,
      longestSeries: 1,
      improved: [good.ruleId],
      previous: {
        meters: 15,
        xp: 0,
        missions: 0,
        longestSeries: 2,
        improved: 1,
      },
    });
    now.mockReturnValue(monday + 15 * 86400000);
    expect(next.currentWeekStats().previous).toBeUndefined();
    await next.flush();
    expect(
      (await ProgressStore.open(factory)).profile.weekStats,
    ).toBeUndefined();
  },
);

it('counts cycling only, excluding walking and all forced displacements', () => {
  const rider = { x: 3, y: 4 };
  expect(riddenMeters(rider, 0, 0, false, 0.5)).toBe(2.5);
  expect(riddenMeters(rider, 0, 0, true, 0.5)).toBe(0);
  for (const impact of ['bounce', 'rescue', 'rebound'] as const)
    expect(riddenMeters({ ...rider, impact }, 0, 0, false, 0.5)).toBe(0);
});

it('rolls over on opening a profile and counts only real mastery increases', async () => {
  const now = vi
    .spyOn(Date, 'now')
    .mockReturnValue(Date.parse('2026-12-27T18:00Z'));
  const factory = new IDBFactory();
  const store = await ProgressStore.open(factory);
  store.change((profile) => {
    profile.mastery[good.ruleId] = { value: 100, goodToday: 0 };
  });
  const progress = new MissionProgress(store);
  progress.recordQuizAnswer(good.ruleId, true, balans.mastery, 5);
  progress.recordQuizAnswer('KASK-01', false, balans.mastery);
  expect(store.currentWeekStats().improved).toEqual([]);
  await store.flush();
  now.mockReturnValue(Date.parse('2026-12-28T01:00Z'));
  const next = await ProgressStore.open(factory);
  expect(next.profile.weekStats).toMatchObject({
    week: '2026-12-28',
    xp: 0,
    previous: { xp: 5, improved: 0 },
  });
  now.mockReturnValue(Date.parse('2027-01-04T01:00Z'));
  const january = await ProgressStore.open(factory);
  expect(january.profile.weekStats?.previous).toEqual({
    xp: 0,
    missions: 0,
    meters: 0,
    longestSeries: 0,
    improved: 0,
  });
});
