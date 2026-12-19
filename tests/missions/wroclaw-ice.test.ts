import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import pl from '../../i18n/pl.json';
import { missionEnvironment } from '../../src/gameplay/missionEnvironment';
import { eventRules } from '../../src/gameplay/TrafficEvents';
import { stoppingDistance } from '../../src/rules/world/RoadGrade';
import {
  boxCenter,
  contains,
  WorldModel,
} from '../../src/rules/world/WorldModel';
import { missionContent, runMissionRoute } from './run-mission-route';
import { sideRoutes } from './wroclaw-routes';

const id = 'WRO-B-08';
const mission = missionContent.misje.find((entry) => entry.id === id)!;
const route = sideRoutes[id];
const world = new WorldModel(
  JSON.parse(readFileSync('maps/wroclaw.tmj', 'utf8')),
  missionContent.balans.silnik.kafel_m,
);
const clear = { ...mission, start: { ...mission.start, pogoda: undefined } };
const ruleIds = (run: ReturnType<typeof runMissionRoute>) =>
  run.mission.result!.verdicts.map(({ ruleId, kind }) => `${ruleId}:${kind}`);

function text(key: string) {
  const value = key
    .split('.')
    .reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      pl,
    );
  expect(typeof value, key).toBe('string');
  return value as string;
}

describe('WRO-B-08 black-ice side mission', () => {
  it('is a valid weather mission on existing pavement POIs', () => {
    expect(mission).toMatchObject({
      miasto: 'wroclaw',
      poboczna: true,
      typ: 'pogoda',
      start: { pogoda: 'gololedz' },
      reguly_cwiczone: ['GDZIE-04', 'GDZIE-05', 'MAN-08'],
    });
    expect(missionEnvironment(world, mission).weather).toBe('ice');
    const rules = new Set(missionContent.przepisy.przepisy.map((r) => r.id));
    for (const rule of mission.reguly_cwiczone)
      expect(rules.has(rule)).toBe(true);
    for (const { typ, regula } of mission.zdarzenia_wymuszone)
      expect(eventRules[typ as keyof typeof eventRules]).toContain(regula);

    // Start, the side-street walk and the walkers' stretch are on the pavement.
    const sidewalkAt = (poi: string) =>
      world.zones.find((zone) =>
        contains(zone, boxCenter(world.pois.get(poi)!)),
      )?.kind;
    for (const poi of ['zebra-polnoc', 'rynek-foto-a7'])
      expect(sidewalkAt(poi), poi).toBe('sidewalk');
    for (const goal of mission.cele)
      if ('poi' in goal && goal.poi)
        expect(world.pois.has(goal.poi)).toBe(true);
    expect(
      world.trafficRoutes.find(({ id }) => id === 'piesi-oblodzony-chodnik'),
    ).toMatchObject({ kind: 'pedestrian', event_only: true });
  });

  it('teaches the safe interpretation in short Polish lines', () => {
    const keys = [
      mission.tytul,
      mission.opis!,
      ...mission.cele.map(({ opis }) => opis!),
      ...mission.zdarzenia_wymuszone.flatMap(({ komunikat }) =>
        komunikat ? [komunikat] : [],
      ),
      'trafficEvents.piesi_na_chodniku',
    ];
    const dialogues = missionContent.dialogi.dialogi.filter(({ id }) =>
      [mission.dialog_start, mission.dialog_koniec].includes(id),
    );
    expect(dialogues).toHaveLength(2);
    keys.push(...dialogues.flatMap(({ linie }) => linie.map((l) => l.tekst)));
    for (const key of keys)
      expect(text(key).length, key).toBeLessThanOrEqual(140);
    const all = keys.map(text).join(' ');
    // Pavement only as an exception, slowly, giving way; walking is best.
    expect(all).toMatch(/wyjątkowo/);
    expect(all).toMatch(/ustęp/);
    expect(all).toMatch(/prowadź rower/);
    expect(all).toMatch(/zostaw go w domu/);
  });

  it('allows the pavement on black ice but not in clear weather', () => {
    const icy = runMissionRoute(mission, route, undefined, true);
    expect(icy.mission.result).toMatchObject({ status: 'completed', stars: 3 });
    expect(icy.collision).toBe(false);
    expect(icy.fired).toEqual(['cwiczenie_trasy', 'piesi_na_chodniku']);
    expect(icy.seenAgents).toContain('piesi-oblodzony-chodnik');
    expect(ruleIds(icy)).not.toContain('GDZIE-04:minor');
    expect(ruleIds(icy)).toContain('GDZIE-05:good');

    const dry = runMissionRoute(clear, route, undefined, true);
    expect(ruleIds(dry)).toContain('GDZIE-04:minor');
    expect(dry.mission.result!.stars).toBeLessThan(3);
  });

  it('flags rushing past the walkers on the icy pavement', () => {
    const rushed = runMissionRoute(
      mission,
      route.map((point) => ({ ...point, maxInput: 1 })),
      undefined,
      true,
    );
    expect(ruleIds(rushed)).toContain('GDZIE-05:minor');
    expect(ruleIds(rushed)).not.toContain('GDZIE-04:minor');
    expect(rushed.mission.result!.stars).toBeLessThan(3);
  });

  it('brakes over a longer distance on ice (MAN-08)', () => {
    const { przyczepnosc } = missionContent.balans.silnik;
    const distance = (grip: number) =>
      stoppingDistance(60, world.metersPerPixel, grip, 0);
    expect(distance(przyczepnosc.ice)).toBeGreaterThan(
      distance(przyczepnosc.clear),
    );
  });
});
