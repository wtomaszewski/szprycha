import { readFileSync } from 'node:fs';
import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { campaignCity, type CampaignCity } from '../../src/content/missions';
import { ProgressStore } from '../../src/core/progressStore';
import { parts } from '../../src/gameplay/garage/Inspection';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import {
  DailyOrderGenerator,
  type DailyOrder,
} from '../../src/gameplay/procedural/orders';
import { RouteCatalog } from '../../src/gameplay/procedural/RouteCatalog';
import {
  poiCentre,
  validateRoute,
} from '../../src/gameplay/procedural/validateRoute';
import { isoWeekIndex } from '../../src/progression/milestones';
import { showsLegend } from '../../src/progression/reputation';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readContent } from '../../tools/content';

const content = await readContent();
const monday = '2026-12-28';
const sunday = '2027-01-03';
const next = '2027-01-04';
const week = isoWeekIndex(monday);
const ranks = content.balans.rangi;
function setup(city: CampaignCity) {
  const world = new WorldModel(
    JSON.parse(readFileSync(`maps/${city}.tmj`, 'utf8')),
    content.balans.silnik.kafel_m,
  );
  const catalog = new RouteCatalog(city, world, content);
  const generator = new DailyOrderGenerator(city, catalog, content);
  return { world, generator, catalog };
}

it.each(['lodz', 'poznan', 'zakopane', 'wies'] as const)(
  'keeps the daily and season routes in %s identical to starting at pickup',
  (city) => {
    const { world, catalog } = setup(city);
    const misje = content.misje.map((mission) => {
      const first = mission.cele[0];
      if (
        mission.miasto !== city ||
        !mission.skrot ||
        first?.typ !== 'odbierz' ||
        !first.poi
      )
        return mission;
      return { ...mission, start: { ...mission.start, poi: first.poi } };
    });
    expect(catalog).toEqual(
      new RouteCatalog(city, world, { ...content, misje }),
    );
  },
  30000,
);

it.each(campaignCity.options)(
  'rotates three distinct certified routes for %s by seed and ISO week',
  (city) => {
    const { world, generator } = setup(city);
    const orders = generator.generateSeason(week, 17, {});
    expect(orders).toHaveLength(3);
    expect(new Set(orders.map((o) => o.route.id)).size).toBe(3);
    expect(orders).toEqual(
      generator.generateSeason(isoWeekIndex(sunday), 17, {}),
    );
    expect(orders).not.toEqual(generator.generateSeason(week, 18, {}));
    expect(orders).not.toEqual(
      generator.generateSeason(isoWeekIndex(next), 17, {}),
    );
    for (const { definition, route } of orders) {
      expect(definition.miasto).toBe(city);
      expect(definition.warunki_porazki).toContain('dowolny_blad');
      expect(
        validateRoute(world, content, route.steps, definition.start.noc),
      ).toEqual(route.proof);
    }
  },
  30000,
);

it('gates both unlocks, freezes weak rules per city, credits legal rides once and isolates profiles', async () => {
  const city = 'poznan';
  const { world, generator } = setup(city);
  const db = new IDBFactory();
  const store = await ProgressStore.open(db);
  const progress = new MissionProgress(store);
  const offers = (day = monday) =>
    progress.seasonOrders(content, generator, city, day);
  store.change((p) => {
    p.nicknameSeed = 42;
    p.missionPoints = 50000;
    for (const { id } of content.przepisy.przepisy)
      p.mastery[id] = {
        value:
          id === 'PP-01'
            ? 0
            : id === 'WYP-04'
              ? 5
              : id === 'PIER-01'
                ? 10
                : 100,
        goodToday: 0,
      };
  });
  expect(offers()).toBeUndefined();
  expect(showsLegend(ranks, store.profile)).toBe(false);
  store.change((p) => {
    p.licencePassed = true;
  });
  expect(showsLegend(ranks, store.profile)).toBe(true);
  const noUnlocks = ranks.map((r) => ({ ...r, odblokuj: [] }));
  expect(showsLegend(noUnlocks, store.profile)).toBe(false);
  expect(
    progress.seasonOrders(
      { ...content, balans: { ...content.balans, rangi: noUnlocks } },
      generator,
      city,
    ),
  ).toBeUndefined();
  const orders = offers()!.map((entry) => entry.order);
  expect(orders.map((o) => o.definition.reguly_cwiczone[0])).toEqual([
    'PP-01',
    'WYP-04',
    'PIER-01',
  ]);
  expect(orders[0]!.question?.przepisy).toContain('PP-01');
  store.change((p) => {
    p.mastery = {};
    p.hideLegend = true;
  });
  expect(showsLegend(ranks, store.profile)).toBe(false);
  expect(offers(sunday)!.map((e) => e.order)).toEqual(orders);
  const run = (order: DailyOrder, violation?: 'minor' | 'major') => {
    const { definition, route, question } = order;
    const mission = new MissionSystem(
      definition,
      { ...world, pois: new Map(route.steps.map(({ poi }) => [poi.id, poi])) },
      content.balans,
    );
    for (const step of route.steps) {
      const pos = poiCentre(step.poi);
      for (let i = 0; i <= definition.cele.length && !mission.result; i++) {
        if (mission.pendingChoice) mission.answerChoice(question!.poprawna);
        if (mission.canPhotograph(pos, 0)) mission.photograph(pos, 0);
        mission.step(
          pos,
          violation
            ? [
                {
                  ruleId: 'ZNAK-STOP',
                  kind: violation,
                  feedbackKey: '',
                  at: 0,
                  pos,
                  evidence: {},
                },
              ]
            : [],
          undefined,
          undefined,
          { helmet: true, lights: true },
        );
      }
    }
    expect(mission.result?.status).toBe(violation ? 'failed' : 'completed');
    return mission.result!;
  };
  const first = orders[0]!;
  for (const kind of ['minor', 'major'] as const)
    progress.completeSeasonOrder(content, first, run(first, kind), monday);
  progress.completeSeasonOrder(
    content,
    first,
    { ...run(first), fellInWater: true },
    monday,
  );
  expect(offers()!.some((e) => e.done)).toBe(false);
  expect(store.profile.missionPoints).toBe(50000);
  for (const order of orders) {
    expect(progress.tokens).toBe(0);
    progress.completeSeasonOrder(content, order, run(order), sunday);
  }
  const points = store.profile.missionPoints;
  progress.completeSeasonOrder(content, first, run(first), sunday);
  expect(store.profile.missionPoints).toBe(points);
  expect(progress.tokens).toBe(content.balans.sezon.zetony);
  expect(store.profile.stickers).toEqual(['sezon']);
  const second = await store.addProfile();
  expect(second!.profile.season).toBeUndefined();
  expect(second!.profile.hideLegend).toBeUndefined();
  expect(second!.profile.stickers).toEqual([]);
  const restored = await second!.selectProfile(store.localId);
  expect(restored!.profile.season).toEqual(store.profile.season);
  expect(restored!.profile.hideLegend).toBe(true);
  expect(offers(next)!.every((e) => !e.done)).toBe(true);
  progress.completeSeasonOrder(content, first, run(first), next);
  expect(offers(monday)).toBeUndefined();
  expect(progress.tokens).toBe(content.balans.sezon.zetony);
}, 30000);

function weakRule(rule: string) {
  return Object.fromEntries(
    content.przepisy.przepisy.map(({ id }) => [id, id === rule ? 0 : 100]),
  );
}

it('restores a v19 season with the same IDs and done flags, then switches pools next week', async () => {
  const { generator } = setup('warszawa');
  const mastery = weakRule('WYP-01');
  // Captured on main before the garage pool was added.
  const orders = [
    { id: 'warszawa-season-delivery-k5tdyv', done: true },
    { id: 'warszawa-season-pickup-bfoykf', done: false },
    { id: 'warszawa-season-escort-1y5qkxg', done: true },
  ];
  const previous = {
    ...new ProgressStore().profile,
    version: 19,
    nicknameSeed: 48,
    licencePassed: true,
    missionPoints: 40000,
    season: { week, cities: { warszawa: { mastery, orders } } },
  };
  const db = new IDBFactory();
  await ProgressStore.open(db, {
    getItem: () => JSON.stringify(previous),
    removeItem: () => {},
  });
  const store = await ProgressStore.open(db);
  const progress = new MissionProgress(store);
  const offers = (day: string) =>
    progress.seasonOrders(content, generator, 'warszawa', day)!;
  const restored = offers(sunday);
  expect(
    restored.map(({ order, done }) => ({ id: order.definition.id, done })),
  ).toEqual(orders);
  expect(
    restored.every(
      ({ order }) => order.definition.cele[0]?.typ !== 'przeglad_garaz',
    ),
  ).toBe(true);
  expect(store.profile.season?.cities.warszawa?.generatorVersion).toBe(1);
  store.change((p) => {
    p.mastery = Object.fromEntries(
      Object.entries(mastery).map(([rule, value]) => [
        rule,
        { value, goodToday: 0 },
      ]),
    );
  });
  const fresh = offers(next);
  expect(store.profile.season?.cities.warszawa?.generatorVersion).toBe(2);
  expect(fresh[0]!.order.definition.cele[0]?.typ).toBe('przeglad_garaz');
  expect(fresh.every(({ done }) => !done)).toBe(true);
  store.change((p) => {
    p.mastery = {};
  });
  expect(offers(next)).toEqual(fresh);
}, 30000);

it('keeps inspection corrections outside the road timer and clean time bonus', () => {
  const { generator, world } = setup('warszawa');
  const generate = () => generator.generateSeason(week, 48, weakRule('WYP-01'));
  const [order] = generate();
  expect(generate()[0]).toEqual(order);
  const { definition, route } = order!;
  expect(definition.cele[0]?.typ).toBe('przeglad_garaz');
  expect(definition.warunki_porazki).toContain('dowolny_blad');
  expect(definition.par_s).toBe(
    Math.max(30, Math.ceil(route.proof.seconds * 1.45)),
  );
  expect(validateRoute(world, content, route.steps)).toEqual(route.proof);
  const run = (withInspection: boolean) => {
    const mission = new MissionSystem(
      withInspection
        ? definition
        : { ...definition, cele: definition.cele.slice(1) },
      { ...world, pois: new Map(route.steps.map(({ poi }) => [poi.id, poi])) },
      content.balans,
      undefined,
      0,
      { cleanTimeBonus: true },
    );
    if (withInspection) {
      const round = mission.inspection!;
      expect(round.inspect('brake', 'leave')).toMatchObject({
        kind: 'minor',
        ruleId: 'WYP-01',
      });
      for (let i = 0; i < 10000; i++) mission.step(mission.start, []);
      expect(mission.elapsedSeconds).toBe(0);
      expect(mission.remainingSeconds).toBe(definition.limit_s);
      for (const part of parts) {
        if (part === 'tires') continue;
        round.inspect(
          part,
          round.status(part) === 'fault' ? 'repair' : 'leave',
        );
      }
      expect(round.departureError()?.kind).toBe('minor');
      expect(mission.finishInspection()).toBe(false);
      expect(mission.result).toBeUndefined();
      round.inspect(
        'tires',
        round.status('tires') === 'fault' ? 'repair' : 'leave',
      );
      expect(mission.finishInspection()).toBe(true);
    }
    for (const { poi } of route.steps)
      for (let i = 0; i < 3; i++) mission.step(poiCentre(poi), []);
    return mission.result;
  };
  const result = run(true);
  expect(result).toMatchObject({
    status: 'completed',
    timeBonus: content.balans.misja.bonus_czasu_max,
  });
  expect(result).toEqual(run(false));
}, 30000);

it('fails a clean-ride order on a major departure without a helmet', () => {
  const { world, generator } = setup('warszawa');
  const { definition, route } = generator.generateSeason(
    week,
    48,
    weakRule('KASK-01'),
  )[0]!;
  const mission = new MissionSystem(
    definition,
    { ...world, pois: new Map(route.steps.map(({ poi }) => [poi.id, poi])) },
    content.balans,
  );
  expect(mission.inspection!.inspect('helmet', 'leave')?.kind).toBe('minor');
  expect(mission.result).toBeUndefined();
  expect(mission.finishInspection()).toBe(false);
  expect(mission.result).toMatchObject({
    status: 'failed',
    reason: 'dowolny_blad',
    elapsedSeconds: 0,
    timeBonus: 0,
    verdict: {
      ruleId: 'KASK-01',
      kind: 'major',
      evidence: { action: 'depart' },
    },
  });
}, 30000);
