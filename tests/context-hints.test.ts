import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readContent } from '../tools/content';
import { ContextHints } from '../src/gameplay/ContextHints';
import { stepRider } from '../src/gameplay/bicycle';
import { MissionScore } from '../src/progression/missionScore';
import { RuleEngine } from '../src/rules/RuleEngine';
import type { EnvState, RiderState, Verdict } from '../src/rules/types';
import { WorldModel } from '../src/rules/world/WorldModel';

const content = await readContent();
const { balans } = content;
const world = new WorldModel(
  JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
  balans.silnik.kafel_m,
);
const env: EnvState = { time: 'day', weather: 'clear', visibilityLow: false };
const few = { mastery: {} };
const many = { ...few, hints: 'many' as const };
const stop = world.getLane('stop-S')!;
const equal = world.getLane('kamienice-W')!;
const main = world.getLane('stop-W')!;
const hints = (exam = false) => new ContextHints(world, balans, exam);

function approach(lane = stop, distance = 12, speed = 4): RiderState {
  const pos = { x: 0, y: 0 };
  return {
    id: 'player',
    heading: lane.path.place(lane.length - distance, pos),
    pos,
    speed,
    ageBand: '10to15',
    signal: 'none',
    mode: 'riding',
    helmet: { worn: true, fastened: true },
  };
}

it('bounds the ETA by speed, distance and current approach, including a bend', () => {
  const h = hints();
  const cue = (distance: number, speed = 4) =>
    h.update(approach(stop, distance, speed), stop, 0, env, many);
  expect(cue(16.1)).toBeUndefined();
  expect(cue(16)).toBe('ZNAK-STOP');
  expect(cue(8)).toBe('ZNAK-STOP');
  expect(cue(7.9)).toBeUndefined();
  expect(cue(12, 2)).toBeUndefined();
  expect(cue(12)).toBe('ZNAK-STOP');
  expect(h.update(approach(), undefined, 1, env, many)).toBeUndefined();
  expect(
    h.update({ ...approach(), mode: 'walking_bike' }, stop, 1, env, many),
  ).toBeUndefined();
  const bend = world.getLane('rondo-E-E')!;
  expect(
    h.update(approach(bend, bend.length - 5), bend, 1, env, many),
  ).toBeUndefined();
  expect(h.update(approach(bend), bend, 2, env, many)).toBe('PIER-08');
  expect(h.update(approach(equal), equal, 3, env, many)).toBe('PIER-01');
  expect(
    h.update(
      approach(),
      stop,
      4,
      { ...env, officerOrders: { [stop.id]: 'go' } },
      many,
    ),
  ).toBeUndefined();
});

it('uses the navigation waypoint and a legal exit, then gives priority to yielding', () => {
  const h = hints();
  const left = { x: main.end.x + 3, y: main.end.y - 20 };
  const straight = { x: main.end.x + 30, y: main.end.y };
  const rider = approach(main);
  expect(h.update(rider, main, 0, env, many)).toBeUndefined();
  expect(h.update(rider, main, 0, env, many, straight)).toBeUndefined();
  expect(h.update(rider, main, 0, env, many, left)).toBe('MAN-01');
  expect(
    h.update({ ...rider, signal: 'left' }, main, 0, env, many, left),
  ).toBeUndefined();
  const goal = { x: equal.end.x + 3, y: equal.end.y + 30 };
  expect(h.update(approach(equal, 16), equal, 1, env, many, goal)).toBe(
    'MAN-01',
  );
  expect(h.update(approach(equal, 12), equal, 2, env, many, goal)).toBe(
    'PIER-01',
  );
  expect(h.update(approach(equal, 11, 3), equal, 2.3, env, many, goal)).toBe(
    'PIER-01',
  );
});

it('prompts during a curbside stop and clears on a glance, timeout or departure', () => {
  const rider = approach(main, 12, 0);
  const h = hints();
  const update = (at: number) => h.update(rider, main, at, env, many);
  expect(update(0)).toBeUndefined();
  expect(update(1)).toBeUndefined();
  rider.pos.y += main.width / 3;
  expect(update(2)).toBeUndefined();
  expect(update(2.4)).toBe('MAN-07');
  rider.shoulderCheck = { lastLeftAt: 2.5 };
  expect(update(2.5)).toBeUndefined();
  expect(update(6)).toBeUndefined();
  rider.speed = 1;
  update(7);
  rider.speed = 0;
  update(8);
  expect(update(9)).toBe('MAN-07');
  rider.speed = 1;
  expect(update(9.1)).toBeUndefined();
});

it('respects prior outcomes including zero mastery, the bronze threshold, finish and exam', () => {
  const prior = (value: number) => ({
    mastery: { 'ZNAK-STOP': { value, goodToday: 0 } },
  });
  const bronze = balans.mastery.progi_odznak.braz;
  const h = hints();
  expect(h.update(approach(), stop, 0, env, prior(0))).toBeUndefined();
  h.record('ZNAK-STOP');
  expect(h.update(approach(), stop, 0, env, few)).toBeUndefined();
  expect(
    h.update(approach(), stop, 0, env, { ...many, ...prior(bronze - 1) }),
  ).toBe('ZNAK-STOP');
  expect(
    h.update(approach(), stop, 0, env, { ...many, ...prior(bronze) }),
  ).toBeUndefined();
  expect(
    h.update(approach(), stop, 0, env, { ...few, hints: 'finish' }),
  ).toBeUndefined();
  expect(hints(true).update(approach(), stop, 0, env, many)).toBeUndefined();
});

it('keeps the first hint for the whole encounter and repeats deterministically only on many', () => {
  function run(profile: typeof few) {
    const h = hints();
    return [stop, stop, undefined, stop].map((lane, i) =>
      h.update(approach(), lane, i, env, profile),
    );
  }
  expect(run(few)).toEqual(['ZNAK-STOP', 'ZNAK-STOP', undefined, undefined]);
  expect(run(few)).toEqual(run(few));
  expect(run(many)).toEqual(['ZNAK-STOP', 'ZNAK-STOP', undefined, 'ZNAK-STOP']);
});

it('preserves actual rule evidence and points for identical controls', () => {
  function replay(enabled: boolean) {
    const h = hints();
    const engine = new RuleEngine(world, content);
    const score = new MissionScore(balans);
    const verdicts: Verdict[] = [];
    const m = world.metersPerPixel;
    const rider = approach(stop, 21, 0);
    const bike = {
      x: rider.pos.x / m,
      y: rider.pos.y / m,
      speed: 0,
      walking: false,
      heading: rider.heading,
    };
    engine.onVerdict((v) => {
      verdicts.push(v);
      score.receive(v.kind);
    });
    let prompted = false;
    for (let i = 0; i < 270; i++) {
      stepRider(
        bike,
        { x: 0, y: -1, scheme: 'classic', brake: false },
        [],
        world.width / m,
        world.height / m,
      );
      rider.pos.x = bike.x * m;
      rider.pos.y = bike.y * m;
      rider.speed = bike.speed * m;
      engine.step(rider, [], env);
      if (
        enabled &&
        h.update(rider, engine.zones.lane, engine.at, env, many) === 'ZNAK-STOP'
      )
        prompted = true;
    }
    expect(prompted).toBe(enabled);
    expect(verdicts.some((v) => v.ruleId === 'ZNAK-STOP')).toBe(true);
    expect(score.points).not.toBe(0);
    return { verdicts, points: score.points };
  }
  expect(replay(true)).toEqual(replay(false));
});
