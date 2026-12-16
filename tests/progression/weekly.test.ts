import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { ProgressStore, type RideVerdict } from '../../src/core/progressStore';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { RuleEngine } from '../../src/rules/RuleEngine';
import { campaignCity } from '../../src/content/missions';
import {
  missionContent as content,
  runMissionRoute,
} from '../missions/run-mission-route';
import { campaignRoutes } from '../missions/warsaw-campaign-routes';
import { readMaps } from '../../tools/maps';

const { mastery } = content.balans;
const monday = '2026-12-28';
const sunday = '2027-01-03';
const next = '2027-01-04';
const city = 'warszawa';
const crossing = { ruleId: 'GDZIE-06', kind: 'good' } as const;

const zebraSeed = 3;

function courier(seed = zebraSeed) {
  const progress = new MissionProgress();
  progress.store.profile.missionPoints = 4000;
  progress.store.profile.nicknameSeed = seed;
  progress.milestones(content);
  return progress;
}

it('unlocks together with daily challenges and never credits earlier rides', () => {
  const progress = courier();
  progress.store.profile.missionPoints--;
  progress.recordRide([crossing], 1, mastery, monday, city);
  expect(progress.weeklyChallenge(content, city, monday)).toBeUndefined();
  expect(progress.store.profile.weekly).toBeUndefined();
  progress.store.profile.missionPoints++;
  expect(progress.weeklyChallenge(content, city, monday)?.count).toBe(0);
});

it('rotates on local Mondays across ISO week 53 and keeps city progress separate', async () => {
  const progress = courier();
  const first = progress.weeklyChallenge(content, city, monday)!;
  expect(first).toEqual(courier().weeklyChallenge(content, city, sunday));
  expect(first.id).not.toBe(
    courier(1).weeklyChallenge(content, city, monday)?.id,
  );
  expect(first.good).toBe(crossing.ruleId);
  progress.recordRide([crossing], 1, mastery, monday); // Training ground.
  progress.recordRide([crossing], 1, mastery, monday, 'gdansk');
  expect(progress.weeklyChallenge(content, city, monday)?.count).toBe(0);
  progress.recordRide([crossing], 1, mastery, monday, city);
  await progress.selectCity('gdansk', true);
  expect(progress.weeklyChallenge(content, undefined, sunday)?.miasto).toBe(
    'gdansk',
  );
  await progress.selectCity(city);
  expect(progress.weeklyChallenge(content, undefined, sunday)?.count).toBe(1);
  const replacement = progress.weeklyChallenge(content, city, next)!;
  expect(replacement.id).not.toBe(first.id);
  expect(replacement.count).toBe(0);
  expect(progress.tokens).toBe(0);
  expect(progress.weeklyChallenge(content, city, sunday)).toBeUndefined();
});

it.each(campaignCity.options)(
  'rotates through the full %s pool deterministically',
  (miasto) => {
    const pool = content.wyzwania.tygodniowe.filter(
      (card) => card.miasto === miasto,
    );
    const progress = courier();
    const ids = pool.map((_, i) => {
      const date = new Date(Date.UTC(2026, 11, 28 + 7 * i))
        .toISOString()
        .slice(0, 10);
      const card = progress.weeklyChallenge(content, miasto, date)!;
      expect(card).toEqual(courier().weeklyChallenge(content, miasto, date));
      return card.id;
    });
    expect(new Set(ids)).toEqual(new Set(pool.map(({ id }) => id)));
  },
);

it('persists partial progress and pays once across concurrent saves, even after a break', async () => {
  const factory = new IDBFactory();
  const store = await ProgressStore.open(factory);
  store.change((profile) => {
    profile.missionPoints = 4000;
    profile.nicknameSeed = zebraSeed;
  });
  const progress = new MissionProgress(store);
  const card = progress.weeklyChallenge(content, city, monday)!;
  for (let i = 1; i < card.ile; i++)
    progress.recordRide([crossing], i, mastery, monday, city);
  await store.flush();
  const second = new MissionProgress(await ProgressStore.open(factory));
  expect(second.weeklyChallenge(content, city, monday)?.count).toBe(
    card.ile - 1,
  );
  for (const tab of [progress, second]) {
    tab.recordRide([crossing], 1, mastery, monday, city);
    tab.recordRide([crossing], 2, mastery, monday, city);
    await tab.store.flush();
  }
  const saved = new MissionProgress(await ProgressStore.open(factory));
  expect(saved.weeklyChallenge(content, city, sunday)).toMatchObject({
    count: card.ile,
    completed: true,
  });
  expect(saved.weeklyChallenge(content, city, '2027-02-01')?.count).toBe(0);
  await saved.store.flush();
  const { profile } = await ProgressStore.open(factory);
  expect(profile.progression.tokens).toBe(card.zetony);
  expect(profile.stickers).toEqual([card.naklejka]);
});

it('counts walking a bike on a Warsaw crossing, never riding across or a mixed tick', async () => {
  const world = (await readMaps('.', content.balans.silnik.kafel_m)).get(city)!;
  const zebra = world.crossings.find((c) => c.kind === 'pedestrian')!;
  function cross(mode: 'riding' | 'walking_bike') {
    const engine = new RuleEngine(world, content);
    const verdicts: RideVerdict[] = [];
    engine.onVerdict((v) => verdicts.push(v));
    engine.step(
      {
        id: 'player',
        mode,
        ageBand: '10to15',
        speed: 1,
        pos: { x: zebra.x + zebra.width / 2, y: zebra.y + zebra.height / 2 },
        heading: zebra.axis === 'x' ? 0 : Math.PI / 2,
        helmet: { worn: true, fastened: true },
        signal: 'none',
      },
      [],
      { weather: 'clear', visibilityLow: false, time: 'day' },
    );
    engine.finish();
    return verdicts;
  }
  const legal = cross('walking_bike');
  const violation = cross('riding');
  expect(legal).toContainEqual(expect.objectContaining(crossing));
  expect(violation).toContainEqual(
    expect.objectContaining({ ruleId: crossing.ruleId, kind: 'minor' }),
  );
  const progress = courier();
  const goal = () => progress.weeklyChallenge(content, city, monday)!;
  const ride = (verdicts: RideVerdict[]) =>
    progress.recordRide(verdicts, 1, mastery, monday, city);
  for (let i = 1; i < goal().ile; i++) ride(legal);
  ride(violation);
  ride([...legal, { ruleId: 'SYG-01', kind: 'major' }]);
  expect(goal().count).toBe(goal().ile - 1);
  expect(progress.tokens).toBe(0);
  expect(progress.store.profile.stickers).toEqual([]);
  ride(legal);
  expect(goal().completed).toBe(true);
  expect(progress.tokens).toBe(goal().zetony);
});

it('credits waiting for Warsaw tram passengers, never riding through the active stop', () => {
  const progress = courier(9);
  const goal = () => progress.weeklyChallenge(content, city, monday)!;
  expect(goal()).toMatchObject({ good: 'MSC-02', count: 0 });
  const id = 'WAW-A2-03';
  const route = campaignRoutes[id];
  const unsafe = runMissionRoute(
    id,
    [
      route[0]!,
      { ...route[1]!, wait: undefined, until: 'tram-stopped' },
      route[2]!,
    ],
    undefined,
    true,
  );
  const legal = runMissionRoute(id, route);
  const violation = unsafe.verdicts.find((v) => v.ruleId === 'MSC-02')!;
  const waited = legal.mission.result!.verdicts.find(
    (v) => v.ruleId === 'MSC-02',
  )!;
  expect(violation.kind).toBe('major');
  expect(waited.kind).toBe('good');
  progress.recordRide([violation], 1, mastery, monday, city);
  expect(goal().count).toBe(0);
  progress.recordRide([waited], 1, mastery, monday, city);
  expect(goal().count).toBe(1);
});
