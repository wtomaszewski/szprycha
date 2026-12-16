import { describe, expect, it } from 'vitest';
import { readContent } from '../../tools/content';
import { availableStreetEvents, readMaps } from '../../tools/maps';
import {
  eventRules,
  propIds,
  supportsForcedEvent,
  TrafficEvents,
} from '../../src/gameplay/TrafficEvents';
import {
  streetSite,
  streetEvents,
  type StreetEvent,
} from '../../src/gameplay/StreetSites';
import { RuleEngine } from '../../src/rules/RuleEngine';
import type { RiderState, Verdict } from '../../src/rules/types';

const content = await readContent();
const maps = await readMaps('.', content.balans.silnik.kafel_m);
const world = maps.get('krakow')!;
const sites = {
  roboty_drogowe: { x: 33, y: 52.5 },
  dorozka: { x: 57, y: 40.5 },
  ptaki_na_sciezce: { x: 60, y: 100.5 },
};

function setup(id: StreetEvent, seed = 24, random = false) {
  const rider: RiderState = {
    id: 'player',
    pos: { ...sites[id] },
    heading: 0,
    mode: 'riding',
    speed: 2,
    ageBand: '10to15',
    signal: 'none',
    helmet: { worn: true, fastened: true },
  };
  const events = new TrafficEvents(
    world,
    { startEventRoute: () => false },
    seed,
    (_, event) => Number(event === id),
    random
      ? { odstep_min_s: 1, odstep_max_s: 1, limit_na_misje: 1 }
      : undefined,
    [],
    true,
  );
  const engine = new RuleEngine(world, content);
  const verdicts: Verdict[] = [];
  engine.onVerdict((v) => {
    if (v.highlight?.agentId === id) verdicts.push(v);
  });
  const step = () => {
    events.step(rider);
    engine.step(
      rider,
      [],
      { time: 'day', weather: 'clear', visibilityLow: false },
      events.hazards,
    );
  };
  if (random) {
    for (let i = 0; i < 60; i++) step();
  } else
    events.force(
      { typ: id, przy: id, regula: eventRules[id][0] },
      { ...rider.pos, id, width: 0, height: 0 },
      rider,
    );
  const prop = events.props[propIds.indexOf(id)]!;
  return { events, rider, step, verdicts, prop };
}

describe('M14', () => {
  it.each(streetEvents)(
    'draws %s deterministically with mastery weights and a mission cap',
    (id) => {
      const run = () => {
        const { events, rider } = setup(id, 4321, true);
        expect(events.notice?.id).toBe(id);
        const start = events.props
          .filter((p) => p.active)
          .map(({ x, y, heading }) => [x, y, heading]);
        expect(start.length).toBeGreaterThan(0);
        for (let i = 0; i < 3700; i++) events.step(rider);
        expect(events.notice).toBeUndefined();
        expect(events.props.every((p) => !p.active)).toBe(true);
        return start;
      };
      expect(run()).toEqual(run());
    },
  );

  it('finds only the four mapped old towns and keeps birds off roadways', () => {
    expect(
      [...maps]
        .filter(([, w]) => availableStreetEvents(w).includes('dorozka'))
        .map(([name]) => name)
        .sort(),
    ).toEqual(['gdansk', 'krakow', 'warszawa', 'wroclaw']);
    expect(
      supportsForcedEvent('ptaki_na_sciezce', world, {
        id: 'road',
        ...sites.roboty_drogowe,
        width: 0,
        height: 0,
      }),
    ).toBe(false);
  });

  it('omits works without a detour, routes around the lane and restores the destination', () => {
    expect(availableStreetEvents(maps.get('wies')!)).not.toContain(
      'roboty_drogowe',
    );
    const { events, rider, step, verdicts } = setup('roboty_drogowe');
    const route = events.detour!;
    const goal = { x: 112, y: 52.5 };
    expect(route.closed.id).toBe('aleja-W');
    expect(route.route.map((edge) => edge.id)).toEqual([
      'debnik-N',
      'most-W',
      'aleja-S',
    ]);
    expect(route.waypoint({ x: 20, y: 52.5 })).toBeUndefined();
    expect(route.waypoint(goal)).toEqual(route.route[0]!.path.start);
    for (const edge of route.route) {
      for (const point of edge.path.points) {
        rider.pos = { ...point };
        step();
      }
    }
    expect(route.waypoint(goal)).toBeUndefined();
    expect(verdicts).toEqual([]);
    events.reset();
    expect(events.detour).toBeUndefined();
  });
  it('rejects the same roadworks site if the alternate lane is gated', () => {
    const location = { pos: sites.roboty_drogowe, heading: 0 };
    expect(streetSite('roboty_drogowe', world, location)?.type).toBe('works');
    const gate = { id: 'gate', x: 44, y: 71, width: 8, height: 2 };
    expect(
      streetSite('roboty_drogowe', world, location, [gate]),
    ).toBeUndefined();
  });

  it('stops redirecting after safely passing the narrowing', () => {
    const { events, rider, step, verdicts, prop } = setup('roboty_drogowe');
    rider.pos = { x: prop.x - 8, y: prop.y - 2.2 };
    expect(events.detour?.waypoint()).toBeDefined();
    for (let i = 0; i < 350; i++) {
      rider.pos.x += rider.speed / 60;
      step();
    }
    expect(events.detour?.waypoint()).toBeUndefined();
    expect(verdicts).toEqual([]);
  });

  it('warns once when approaching the barrier too fast', () => {
    const { rider, step, verdicts, prop } = setup('roboty_drogowe');
    rider.speed = 7;
    rider.pos = { x: prop.x - 5, y: prop.y };
    step();
    step();
    expect(verdicts.map((v) => [v.ruleId, v.kind])).toEqual([
      ['MAN-08', 'minor'],
    ]);
  });
  it('lets a slow rider wait for the flock to clear', () => {
    const { rider, step, verdicts, events } = setup('ptaki_na_sciezce');
    rider.pos.x += 4;
    for (let i = 0; i < 65; i++) step();
    expect(events.props.some((p) => p.active)).toBe(false);
    expect(verdicts).toEqual([]);
  });
  it('scatters the birds on contact and emits one major without a preceding minor', () => {
    const { rider, step, verdicts, events } = setup('ptaki_na_sciezce');
    rider.speed = 6;
    for (let i = 0; i < 80; i++) {
      rider.pos.x += 0.1;
      step();
    }
    expect(verdicts.map((v) => [v.ruleId, v.kind])).toEqual([
      ['MAN-08', 'major'],
    ]);
    expect(events.props.some((p) => p.active && p.y !== rider.pos.y)).toBe(
      true,
    );
  });
  it('lets the rider wait behind a moving carriage', () => {
    const { rider, step, verdicts, prop } = setup('dorozka');
    rider.speed = 1.5;
    for (let i = 0; i < 180; i++) {
      rider.pos.x += rider.speed / 60;
      step();
    }
    expect(prop.x - rider.pos.x).toBeCloseTo(8);
    expect(verdicts).toEqual([]);
  });
  it('keeps the horse behind a rider who stops ahead', () => {
    const { rider, step, verdicts, prop } = setup('dorozka');
    rider.pos.x = prop.x + 5;
    rider.speed = 0;
    for (let i = 0; i < 200; i++) step();
    expect(prop.x).toBeGreaterThan(sites.dorozka.x + 8);
    expect(rider.pos.x - prop.x).toBeGreaterThan(3);
    expect(verdicts).toEqual([]);
  });
  it.each([1.5, 2.4])(
    'measures clearance from the side of the carriage at %s m from its centre',
    (offset) => {
      const { rider, step, verdicts } = setup('dorozka');
      rider.pos.y -= offset;
      rider.speed = 5;
      for (let i = 0; i < 200; i++) {
        rider.pos.x += rider.speed / 60;
        step();
      }
      expect(verdicts.map((v) => [v.ruleId, v.kind])).toEqual(
        offset < 2 ? [['MAN-04', 'minor']] : [],
      );
    },
  );
});
