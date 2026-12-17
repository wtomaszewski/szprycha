import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { missionSchema } from '../../src/content/missions';
import { MissionRace } from '../../src/gameplay/MissionRace';
import { MissionReplays } from '../../src/gameplay/MissionReplays';
import { ReplayBuffer } from '../../src/gameplay/ReplayBuffer';
import { TICKS_PER_SECOND as hz } from '../../src/rules/types';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { missionContent, runMissionRoute } from './run-mission-route';
import { campaignRoutes } from './warsaw-campaign-routes';
import { warsawRoutes } from './warsaw-routes';
import { routes } from './wroclaw-routes';

const races = [
  ['WAW-A1-04', warsawRoutes['WAW-A1-04'].legal, 'korek'],
  ['WAW-A3-06', campaignRoutes['WAW-A3-06'], 'ola'],
  ['WRO-A3-04', routes['WRO-A3-04'], 'nawrot'],
] as const;

function setup(id: string) {
  const definition = missionContent.misje.find((m) => m.id === id)!;
  const { trasa_rywala, konsekwencja } = definition.wyscig!;
  const world = new WorldModel(
    JSON.parse(readFileSync(`maps/${definition.miasto}.tmj`, 'utf8')),
    missionContent.balans.silnik.kafel_m,
  );
  const route = world.raceRoutes.get(trasa_rywala)!;
  const race = new MissionRace(trasa_rywala, definition, world, missionContent);
  return { definition, race, route, konsekwencja };
}

it.each(races)(
  '%s delays only Turbo, once, at the signed shortcut',
  (id, legal, type) => {
    const { race, route, konsekwencja: data } = setup(id);
    const expectedTicks =
      Math.ceil((route.path.length * hz) / route.speed) + data.kara_s * hz;
    let start = 0;
    let stopped = 0;
    let activeTicks = 0;
    let turned = false;
    let walked = false;
    let ticks = 0;
    while (race.opponentScore === undefined && ticks < expectedTicks + 1) {
      const before = race.distanceTravelled;
      const heading = race.rider.heading;
      race.step();
      ticks++;
      if (!race.activeConsequence) continue;
      activeTicks++;
      if (!start) {
        start = ticks;
        expect(race.activeConsequence).toBe(type);
        expect(race.opponentVerdicts.at(-1)?.highlight?.signId).toBe(data.przy);
        expect(before).toBeCloseTo(((ticks - 1) * route.speed) / hz);
      }
      if (!race.rider.speed) stopped++;
      if (race.rider.mode === 'walking_bike') walked = true;
      if (Math.cos(race.rider.heading - heading) < -0.99) turned = true;
    }
    expect(start).toBeGreaterThan(0);
    const segment = route.path.segments[data.do_punktu - 2]!;
    const end = Math.ceil(
      ((segment.offset + segment.length) * hz) / route.speed,
    );
    expect(activeTicks).toBe(end - start + data.kara_s * hz);
    expect(stopped).toBe(data.postoj_s * hz);
    expect(walked).toBe(type !== 'korek');
    expect(turned).toBe(type === 'nawrot');
    expect(ticks).toBe(expectedTicks);
    expect(race.activeConsequence).toBeUndefined();
    const violations = race.opponentVerdicts.filter(
      (v) => v.highlight?.signId === data.przy,
    );
    expect(violations).toHaveLength(1);
    const balance = missionContent.balans.misja;
    const points =
      violations[0]!.kind === 'major' ? balance.kara_major : balance.kara_minor;
    expect(race.penalty).toEqual({ type, points });

    // Repeat with the player's full route, traffic events and scoring enabled.
    const { mission, collision } = runMissionRoute(id, legal);
    expect(collision).toBe(false);
    expect(mission.race?.opponentVerdicts).toEqual(race.opponentVerdicts);
    expect(mission.result).toMatchObject({
      status: 'completed',
      rivalPenalty: race.penalty,
      penaltyPoints: 0,
      opponentScore: race.opponentScore,
    });
    expect(mission.result!.points).toBeGreaterThan(race.opponentScore!);
  },
);

it('keeps the stop and walking poses in the five-second clip after the buffer wraps', () => {
  const { definition, race, konsekwencja } = setup('WAW-A3-06');
  const buffer = new ReplayBuffer(0);
  const clips = new MissionReplays();
  let tick = 0;
  function advance() {
    race.step();
    buffer.record(
      ++tick / hz,
      { time: 'day', weather: 'clear', visibilityLow: false },
      { x: 0, y: 0, speed: 0, walking: false, heading: 0 },
      { signal: null, lights: false, looking: false, bell: false },
      [],
      [],
      null,
      false,
      undefined,
      race,
    );
  }
  const finish = definition.limit_s! * hz;
  while (!race.penalty && tick < finish) advance();
  for (let i = 0; i < konsekwencja.postoj_s * hz + 15; i++) advance();
  expect(buffer.durationMs).toBe(5000);
  expect(buffer.frameAt(0)!.rival?.consequence).toBeUndefined();
  const still = buffer.frameAt(1000)!.rival!;
  expect(still).toMatchObject({ consequence: 'ola', walking: true });
  expect(buffer.frameAt(4000)!.rival).toEqual(still);
  expect(buffer.frameAt(5000)!.rival!.y).toBeGreaterThan(still.y);
  clips.captureWater(buffer, tick / hz);
  const saved = structuredClone(clips.moments[0]!.frames);
  while (race.opponentScore === undefined && tick < finish) advance();
  expect(race.opponentScore).toBeDefined();
  expect(clips.moments[0]!.frames).toEqual(saved);
});

it('rejects invalid race penalties in the mission schema', () => {
  const { definition, konsekwencja } = setup('WAW-A1-04');
  for (const invalid of [
    { kara_s: 0 },
    { postoj_s: konsekwencja.kara_s },
    { typ: 'other' },
    { do_punktu: 1 },
  ]) {
    expect(
      missionSchema.safeParse({
        ...definition,
        wyscig: {
          ...definition.wyscig,
          konsekwencja: { ...konsekwencja, ...invalid },
        },
      }).success,
    ).toBe(false);
  }
});
