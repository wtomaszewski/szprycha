import { balanceSchema } from '../../src/content/schemas';
import { TICKS_PER_SECOND } from '../../src/rules/types';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  eventIds,
  eventRules,
  TrafficEvents,
  type TrafficEventId,
} from '../../src/gameplay/TrafficEvents';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import { IntersectionManager } from '../../src/rules/priority/IntersectionManager';
import { RuleEngine } from '../../src/rules/RuleEngine';
import type { EnvState, RiderState } from '../../src/rules/types';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { TrafficParticipants } from '../../src/sim/TrafficParticipants';
import { eventText } from '../../src/ui/TrafficEventNotice';
import { readContent } from '../../tools/content';

const content = await readContent();
const { balans } = content;
const world = new WorldModel(
  JSON.parse(await readFile('maps/miasteczko.tmj', 'utf8')),
  content.balans.silnik.kafel_m,
);
const env: EnvState = { time: 'day', weather: 'clear', visibilityLow: false };
const rider = (x: number, y: number, speed = 0): RiderState => ({
  id: 'player',
  pos: { x: x * world.metersPerPixel, y: y * world.metersPerPixel },
  helmet: { worn: true, fastened: true },
  heading: 0,
  speed,
  mode: 'riding',
  ageBand: '10to15',
  signal: 'none',
});
const setup = (
  seed = 24,
  random = false,
  weight?: ConstructorParameters<typeof TrafficEvents>[3],
) => {
  const manager = new IntersectionManager(world);
  const traffic = new TrafficParticipants(
    world,
    manager,
    content.balans.silnik,
    seed,
    'mission-only',
  );
  const events = new TrafficEvents(
    world,
    traffic,
    seed,
    weight,
    random ? balans.zdarzenia_losowe : undefined,
  );
  const rules = new RuleEngine(world, content, manager);
  return { traffic, events, rules };
};
function force(events: TrafficEvents, id: TrafficEventId, player: RiderState) {
  events.force(
    { typ: id, przy: 'site', regula: eventRules[id][0] },
    { id: 'site', ...player.pos, width: 0, height: 0 },
    player,
  );
}

describe('traffic encounters', () => {
  it.each([
    ['WAW-A3-06', 'O wygranej decydują punkty za bezpieczną jazdę.'],
    ['WRO-A2-06', 'Zachowaj odstęp i sygnalizuj manewry ręką.'],
  ])('shows the correct start_finalu notice in %s', (id, text) => {
    const mission = content.misje.find((m) => m.id === id)!;
    const event = mission.zdarzenia_wymuszone.find(
      (e) => e.typ === 'start_finalu',
    )!;
    const { events } = setup();
    const player = rider(900, 1370);
    events.force(
      event,
      { id: event.przy, ...player.pos, width: 0, height: 0 },
      player,
    );
    expect(eventText(events.notice)).toBe(text);
  });

  it.each(eventIds)('%s refers only to existing rules', (id) => {
    const known = new Set(content.przepisy.przepisy.map(({ id }) => id));
    expect(eventRules[id].length).toBeGreaterThan(0);
    for (const rule of eventRules[id]) expect(known.has(rule)).toBe(true);
  });

  it.each([
    ['pojazd_uprzywilejowany', 900, 1370, 'emergency'],
    ['pieszy_na_pasach', 750, 600, 'pedestrian'],
    ['tramwaj_bez_wysepki', 1200, 720, 'tram'],
  ] as const)(
    'runs the M3b behavior for %s with ambient traffic disabled',
    (id, x, y, kind) => {
      const { events, traffic } = setup();
      const player = rider(x, y);
      force(events, id, player);
      expect(events.notice?.source).toBe('forced');
      const agent = traffic.routed.find(
        (agent) => agent.kind === kind && agent.active,
      )!;
      expect(agent).toBeDefined();
      expect(traffic.road.agents).toHaveLength(0);
      let tookPart = false;
      for (let tick = 0; tick < 420; tick++) {
        events.step(player);
        traffic.step(env, player);
        tookPart ||= Boolean(
          agent.crossingId ||
          agent.stopId ||
          (agent.signalActive && agent.speed > 0),
        );
      }
      expect(tookPart).toBe(true);
    },
  );

  it('rolls a ball into the rider’s path and detects unsafe approach just once', () => {
    const { events, rules } = setup();
    const player = rider(760, 660, 7);
    force(events, 'pilka_na_jezdni', player);
    const ball = events.props[0]!;
    const start = ball.y;
    for (let tick = 0; tick < 80; tick++) events.step(player);
    expect(ball.y).not.toBe(start);
    player.pos.x = ball.x - 3;
    player.pos.y = ball.y;
    rules.step(player, [], env, events.hazards);
    rules.step(player, [], env, events.hazards);
    expect(
      rules.recent.filter(({ ruleId }) => ruleId === 'MAN-08'),
    ).toHaveLength(1);
    expect(
      rules.recent.find(({ ruleId }) => ruleId === 'MAN-08')?.highlight
        ?.agentId,
    ).toBe('event-ball');
  });

  it('opens and closes a mapped parked car door', () => {
    const { events } = setup();
    const player = rider(968, 1350);
    force(events, 'drzwi_auta', player);
    const door = events.props[1]!;
    const closed = door.heading;
    for (let tick = 0; tick < 31; tick++) events.step(player);
    expect(door.heading - closed).toBeCloseTo(Math.PI / 2);
    for (let tick = 0; tick < 360; tick++) events.step(player);
    expect(door.active).toBe(false);
  });

  it('excludes incoming calls from random encounters and mission scripts', () => {
    expect(eventIds).not.toContain('telefon_dzwoni');
    for (const mission of content.misje)
      expect(mission.zdarzenia_wymuszone ?? []).not.toContainEqual(
        expect.objectContaining({ typ: 'telefon_dzwoni' }),
      );
  });

  it('declines the lift automatically without taking a passenger', () => {
    const { events } = setup();
    const player = rider(688, 896);
    force(events, 'kolega_podwozka', player);
    expect(events.notice?.id).toBe('kolega_podwozka');
    for (let tick = 0; tick < 360; tick++) events.step(player);
    expect(events.notice).toBeUndefined();
    expect(player.passenger).toBeFalsy();
  });

  it('isolates the wrong-way cyclist from ordinary routes and brakes before the rider', () => {
    const { events, traffic } = setup();
    const player = rider(760, 660);
    expect(events.wrongWayCyclist).toBeUndefined();
    force(events, 'rowerzysta_pod_prad', player);
    let closest = Infinity;
    for (let tick = 0; tick < 350; tick++) {
      events.step(player);
      const cyclist = events.wrongWayCyclist!;
      expect(Math.cos(cyclist.heading)).toBeLessThan(-0.99);
      closest = Math.min(closest, cyclist.pos.x - player.pos.x);
    }
    expect(closest).toBeCloseTo(0.9);
    expect(events.wrongWayCyclist?.speed).toBeCloseTo(0);
    expect(traffic.routed.some(({ active }) => active)).toBe(false);
    for (let tick = 0; tick < 20; tick++) events.step(player);
    expect(events.wrongWayCyclist).toBeUndefined();
  });

  it('uses its seed and accepts an M5 weight indexed by ruleIds', () => {
    const draws = (
      seed: number,
      weight?: ConstructorParameters<typeof TrafficEvents>[3],
    ) => {
      const { events } = setup(seed, true, weight);
      const player = rider(688, 896, 3);
      const sequence: string[] = [];
      let previous;
      for (let tick = 0; tick < 60 * 360; tick++) {
        events.step(player);
        const notice = events.notice;
        if (notice && notice !== previous) sequence.push(notice.id);
        previous = notice;
      }
      return sequence;
    };
    expect(draws(24)).toEqual(draws(24));
    const sequences = [24, 1000, 1700, 2100].map((seed) => draws(seed));
    expect(sequences.flat()).not.toContain('telefon_dzwoni');
    expect(
      new Set(sequences.map((sequence) => sequence.join(','))).size,
    ).toBeGreaterThan(1);
    const weighted = draws(24, (ids) => Number(ids.includes('MAN-10')));
    expect(weighted.length).toBeGreaterThan(2);
    expect(new Set(weighted)).toEqual(new Set(['kolega_podwozka']));
  });

  it('starts the tutorial’s forced event on every new attempt despite zero weights and disabled random traffic', () => {
    const { events } = setup(0, false, () => 0);
    const definition = content.misje.find(({ id }) => id === 'WAW-T-01')!;
    const player = rider(424, 1199);
    for (let attempt = 0; attempt < 2; attempt++) {
      events.reset();
      const mission = new MissionSystem(definition, world, balans);
      const step = () =>
        mission.step(player.pos, [], (event, area) =>
          events.force(event, area, player),
        );
      expect(step()?.events).toEqual(definition.zdarzenia_wymuszone);
      expect(events.notice).toMatchObject({
        id: 'cwiczenie_stop',
        source: 'forced',
      });
      expect(step()?.events).toBeUndefined();
    }
  });

  it('keeps a blocked forced event pending and starts it when the site clears', () => {
    let clear = false;
    const events = new TrafficEvents(
      world,
      { startEventRoute: () => clear },
      0,
      () => 0,
    );
    const player = rider(900, 1370);
    force(events, 'pojazd_uprzywilejowany', player);
    expect(events.hasPendingForced).toBe(true);
    expect(events.notice).toBeUndefined();
    clear = true;
    events.step(player);
    expect(events.notice?.id).toBe('pojazd_uprzywilejowany');
    expect(events.hasPendingForced).toBe(true);
    for (let tick = 0; tick < 60; tick++) events.step(player);
    expect(events.hasPendingForced).toBe(false);
  });

  it('keeps both prompts when a mission triggers two encounters at once', () => {
    const { events } = setup();
    const player = rider(688, 896);
    force(events, 'kontrola_swiatel', player);
    force(events, 'kolega_podwozka', player);
    expect(events.notice?.id).toBe('kontrola_swiatel');
    expect(events.hasPendingForced).toBe(true);
    for (let tick = 0; tick < 360; tick++) events.step(player);
    expect(events.notice?.id).toBe('kolega_podwozka');
  });

  it('guides riders to outstanding event waypoints before letting the mission finish', () => {
    const { events } = setup();
    const definition = content.misje[0]!;
    const event = {
      typ: 'kolega_podwozka',
      przy: 'workshop',
      regula: 'MAN-10',
    };
    const mission = new MissionSystem(
      {
        ...definition,
        cele: [{ typ: 'dojedz', poi: 'tutorial_meta' }],
        zdarzenia_wymuszone: [event],
      },
      world,
      balans,
    );
    const player = rider(424, 1525);
    const step = () =>
      mission.step(
        player.pos,
        [],
        (entry, area) => events.force(entry, area, player),
        () => events.hasPendingForced,
      );
    step();
    expect(mission.result).toBeUndefined();
    expect(mission.target).toMatchObject({
      area: { id: 'workshop' },
      eventWaypoint: true,
    });
    player.pos = rider(688, 896).pos;
    expect(step()?.events).toEqual([event]);
    expect(events.notice?.id).toBe('kolega_podwozka');
    player.pos = rider(424, 1525).pos;
    step();
    expect(mission.result).toBeUndefined();
    for (let tick = 0; tick < 60; tick++) events.step(player);
    step();
    expect(mission.result?.status).toBe('completed');
  });
});

it('schedules the first and later draws on simulation ticks, caps successful draws and resets on retry', () => {
  const schedule = balans.zdarzenia_losowe;
  const { traffic } = setup();
  const events = new TrafficEvents(
    world,
    traffic,
    123,
    (_, id) => Number(id === 'kolega_podwozka'),
    schedule,
    [],
    true,
  );
  const player = rider(688, 896, 3);
  const run = () => {
    const starts: number[] = [];
    let previous;
    for (
      let tick = 1;
      tick <=
      TICKS_PER_SECOND * schedule.odstep_max_s * (schedule.limit_na_misje + 2);
      tick++
    ) {
      events.step(player);
      if (events.notice && previous !== events.notice) starts.push(tick);
      previous = events.notice;
    }
    return starts;
  };
  const starts = run();
  expect(starts).toHaveLength(schedule.limit_na_misje);
  for (const [i, tick] of starts.entries()) {
    const interval = (tick - (starts[i - 1] ?? 0)) / TICKS_PER_SECOND;
    expect(interval).toBeGreaterThanOrEqual(60);
    expect(interval).toBeLessThanOrEqual(90);
  }
  force(events, 'cwiczenie_stop', player);
  expect(events.notice?.source).toBe('forced');
  events.reset();
  expect(run()).toEqual(starts);
});

it('validates the interval and allows disabling random events per mission', () => {
  const config = balanceSchema.shape.zdarzenia_losowe;
  for (const invalid of [
    { odstep_min_s: 59 },
    { odstep_max_s: 91 },
    { odstep_min_s: 83, odstep_max_s: 70 },
    { limit_na_misje: -1 },
    { limit_na_misje: 1.5 },
  ])
    expect(
      config.safeParse({ ...balans.zdarzenia_losowe, ...invalid }).success,
    ).toBe(false);
  expect(
    config.safeParse({ ...balans.zdarzenia_losowe, limit_na_misje: 0 }).success,
  ).toBe(true);
});
