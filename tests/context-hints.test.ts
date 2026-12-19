import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readContent } from '../tools/content';
import { ContextHints } from '../src/gameplay/ContextHints';
import { stepRider } from '../src/gameplay/bicycle';
import { MissionScore } from '../src/progression/missionScore';
import { RuleEngine } from '../src/rules/RuleEngine';
import type { EnvState, RiderState, Verdict } from '../src/rules/types';
import { WorldModel } from '../src/rules/world/WorldModel';
import { VisibilityDetector } from '../src/rules/detectors/MSC-04';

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
const hints = (exam = false, graceUntil = () => -Infinity) =>
  new ContextHints(world, balans, exam, graceUntil);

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

const ahead = (
  x: number,
  y: number,
  heading: number,
  speed = 3,
  mode: RiderState['mode'] = 'riding',
): RiderState => ({ ...approach(), pos: { x, y }, heading, speed, mode });
const north = -Math.PI / 2;
const degrees = (value: number) => (value * Math.PI) / 180;

/** The dismount cue needs the course to hold for a moment. */
function held(
  h: ContextHints,
  rider: RiderState,
  at: number,
  profile: Parameters<ContextHints['update']>[4] = many,
) {
  h.update(rider, undefined, at, env, profile);
  return h.update(rider, undefined, at + 0.25, env, profile);
}

it('pulses and prompts dismounting before a pedestrian crossing on the course', () => {
  // zebra-most: x 102–105 m, y 18–24 m, crossed along y.
  const h = hints();
  expect(h.update(ahead(103.5, 30, north), undefined, 0, env, many)).toBe(
    undefined,
  );
  expect(h.cues.dismount).toBe(false);
  expect(h.update(ahead(103.5, 29.8, north), undefined, 0.2, env, many)).toBe(
    undefined,
  );
  expect(h.update(ahead(103.5, 29.6, north), undefined, 0.25, env, many)).toBe(
    'GDZIE-06',
  );
  expect(h.cues).toEqual({ lights: false, dismount: true });
  // Within 30° of the crossing's axis still leads onto the stripes.
  expect(held(hints(), ahead(101, 30, degrees(-70)), 0)).toBe('GDZIE-06');
  // Beyond four seconds of riding, beside the stripes or riding along the road.
  for (const rider of [
    ahead(103.5, 40, north),
    ahead(108, 30, north),
    ahead(95, 21, 0),
  ]) {
    expect(held(h, rider, 1)).toBeUndefined();
    expect(h.cues.dismount).toBe(false);
  }
  // A stop right in front still needs the button; on the stripes it is too late.
  held(h, ahead(103.5, 26, north, 0), 2);
  expect(h.cues.dismount).toBe(true);
  held(h, ahead(103.5, 22, north), 3);
  expect(h.cues.dismount).toBe(false);
});

it('ignores a course that only grazes the side of a zebra or crosses it diagonally', () => {
  // Roundabout exit to the west: the ray meets the side of zebra-bazar
  // (x 70.1–72.2 m, y 48–54 m) while the rider legally follows the road.
  for (const [x, y, course] of [
    [78, 45, 130],
    [76, 46, 120],
    [76, 47, 125],
    [77, 46, 115],
  ] as const) {
    const h = hints();
    expect(held(h, ahead(x, y, degrees(course), 5), 0)).toBeUndefined();
    expect(h.cues.dismount).toBe(false);
  }
  // 45° towards zebra-most enters through a stripe end but not along it.
  const diagonal = hints();
  expect(held(diagonal, ahead(100, 28, degrees(-45)), 0)).toBeUndefined();
  expect(diagonal.cues.dismount).toBe(false);
  // Side entry: riding along the road straight into the zebra's long side.
  const side = hints();
  expect(held(side, ahead(99, 21, 0), 0)).toBeUndefined();
  expect(side.cues.dismount).toBe(false);
});

it('does not flash the dismount cue while the heading sweeps past the crossing', () => {
  const h = hints();
  for (const [i, course] of [-120, -90, -60].entries())
    h.update(ahead(103.5, 30, degrees(course)), undefined, i * 0.1, env, many);
  expect(h.cues.dismount).toBe(false);
});

it('does not cue dismounting when walking, at a bike crossing, or in an exam', () => {
  const h = hints();
  expect(
    held(h, ahead(103.5, 30, north, 1, 'walking_bike'), 0),
  ).toBeUndefined();
  expect(h.cues.dismount).toBe(false);
  // przejazd-przy-moscie: a bike crossing at x 159–165 m, crossed along x.
  expect(held(h, ahead(152, 16, 0), 1)).toBeUndefined();
  expect(h.cues.dismount).toBe(false);
  const exam = hints(true);
  expect(held(exam, ahead(103.5, 30, north), 0)).toBeUndefined();
  expect(exam.cues.dismount).toBe(false);
  const finish = hints();
  expect(
    held(finish, ahead(103.5, 30, north), 0, { ...few, hints: 'finish' }),
  ).toBeUndefined();
  expect(finish.cues.dismount).toBe(false);
});

it('does not cue dismounting on a bike crossing beside the zebra', () => {
  const data = JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')) as {
    layers: { name: string; objects?: Record<string, unknown>[] }[];
  };
  const m = balans.silnik.kafel_m / 32;
  data.layers
    .find(({ name }) => name === 'crossings')!
    .objects!.push({
      name: 'test-przejazd-obok',
      x: 105 / m,
      y: 18 / m,
      width: 2 / m,
      height: 6 / m,
      properties: [
        { name: 'kind', value: 'bike' },
        { name: 'axis', value: 'y' },
      ],
    });
  const side = new WorldModel(data, balans.silnik.kafel_m);
  const h = new ContextHints(side, balans, false, () => -Infinity);
  expect(held(h, ahead(106, 30, north), 0)).toBeUndefined();
  expect(h.cues.dismount).toBe(false);
  expect(held(h, ahead(103.5, 30, north), 1)).toBe('GDZIE-06');
});

it('shows the dismount hint on first encounters only but keeps the pulse', () => {
  const h = hints();
  const rider = ahead(103.5, 30, north);
  expect(held(h, rider, 0, few)).toBe('GDZIE-06');
  expect(h.update(rider, undefined, 0.3, env, few)).toBe('GDZIE-06');
  h.update(ahead(103.5, 60, north), undefined, 1, env, few);
  expect(held(h, rider, 2, few)).toBeUndefined();
  expect(h.cues.dismount).toBe(true);
  const bronze = balans.mastery.progi_odznak.braz;
  expect(
    held(hints(), rider, 0, {
      ...many,
      mastery: { 'GDZIE-06': { value: bronze, goodToday: 0 } },
    }),
  ).toBeUndefined();
});

it('prompts for lights in the MSC-04 reaction window of the rule engine', () => {
  const grace = balans.silnik.swiatla_okno_reakcji_s;
  const off = { ...ahead(30, 60, 0), lights: { front: false, rear: false } };
  const on = { ...off, lights: { front: true, rear: true } };
  const dusk: EnvState = { ...env, time: 'dusk' };
  const fog: EnvState = { ...env, weather: 'fog' };
  /** Hints paired with the detector, as City pairs them with RuleEngine. */
  function paired(exam = false) {
    const detector = new VisibilityDetector(grace);
    const h = hints(exam, () => detector.graceUntil);
    return (
      rider: RiderState,
      at: number,
      conditions: EnvState,
      profile: Parameters<ContextHints['update']>[4] = many,
    ) => {
      detector.evaluate(rider, at, conditions);
      return { hint: h.update(rider, undefined, at, conditions, profile), h };
    };
  }

  // Already dark at the start: the rule applies at once, the button still pulses.
  const dark = paired()(off, 0, dusk);
  expect(dark.hint).toBeUndefined();
  expect(dark.h.cues.lights).toBe(true);

  for (const changed of [dusk, fog]) {
    const step = paired();
    expect(step(off, 0, env).h.cues.lights).toBe(false);
    const first = step(off, 10, changed);
    expect(first.hint).toBe('MSC-04');
    expect(first.h.cues.lights).toBe(true);
    expect(step(off, 10 + grace - 0.1, changed).hint).toBe('MSC-04');
    const lit = step(on, 10 + grace - 0.05, changed);
    expect(lit.hint).toBeUndefined();
    expect(lit.h.cues.lights).toBe(false);
    const late = step(off, 10 + grace, changed);
    expect(late.hint).toBeUndefined();
    expect(late.h.cues.lights).toBe(true);
  }

  // Walking through the window, the hint follows once after mounting.
  const walking = paired();
  walking(off, 0, env);
  expect(walking({ ...off, mode: 'walking_bike' }, 1, dusk).hint).toBe(
    undefined,
  );
  expect(walking(off, 1 + grace + 1, dusk).hint).toBe('MSC-04');
  expect(walking(off, 1 + 2 * grace, dusk).hint).toBeUndefined();

  const recorded = paired();
  recorded(off, 0, env, few);
  recorded(off, 0.5, env, few).h.record('MSC-04');
  const seen = recorded(off, 1, dusk, few);
  expect(seen.hint).toBeUndefined();
  expect(seen.h.cues.lights).toBe(true);
  const exam = paired(true);
  exam(off, 0, env);
  const examined = exam(off, 1, dusk);
  expect(examined.hint).toBeUndefined();
  expect(examined.h.cues.lights).toBe(false);
});

it('shows the lights hint after a lane hint that covered the whole window', () => {
  const grace = balans.silnik.swiatla_okno_reakcji_s;
  const h = hints(false, () => 10 + grace);
  const lights = { front: false, rear: false };
  const dusk: EnvState = { ...env, time: 'dusk' };
  // The STOP approach takes the whole window.
  expect(h.update({ ...approach(), lights }, stop, 10, dusk, many)).toBe(
    'ZNAK-STOP',
  );
  expect(
    h.update({ ...approach(), lights }, stop, 10 + grace - 0.1, dusk, many),
  ).toBe('ZNAK-STOP');
  const after = { ...ahead(30, 60, 0), lights };
  expect(h.update(after, undefined, 10 + grace + 1, dusk, many)).toBe('MSC-04');
  expect(
    h.update(after, undefined, 10 + 2 * grace, dusk, many),
  ).toBeUndefined();
});
