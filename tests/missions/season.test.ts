import { readFileSync } from 'node:fs';
import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { campaignCity, type CampaignCity } from '../../src/content/missions';
import { ProgressStore } from '../../src/core/progressStore';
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
  const generator = new DailyOrderGenerator(
    city,
    new RouteCatalog(city, world, content),
    content,
  );
  return { world, generator };
}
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
