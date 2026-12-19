import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readContent } from '../../tools/content';
import { ContextHints } from '../../src/gameplay/ContextHints';
import { missionTime } from '../../src/gameplay/missionEnvironment';
import { RuleEngine } from '../../src/rules/RuleEngine';
import {
  TICKS_PER_SECOND,
  type EnvState,
  type RiderState,
  type Verdict,
} from '../../src/rules/types';
import { WorldModel } from '../../src/rules/world/WorldModel';

const content = await readContent();
const grace = content.balans.silnik.swiatla_okno_reakcji_s;
const world = new WorldModel(
  JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
  content.balans.silnik.kafel_m,
);
const rider = (front = false): RiderState => ({
  id: 'player',
  pos: { x: 30, y: 60 },
  heading: 0,
  speed: 3,
  ageBand: '10to15',
  signal: 'none',
  mode: 'riding',
  helmet: { worn: true, fastened: true },
  lights: { front, rear: front },
});
const lightVerdicts = (verdicts: Verdict[]) =>
  verdicts
    .filter(({ ruleId }) => ['MSC-04', 'WYP-04', 'WYP-05'].includes(ruleId))
    .map(({ ruleId, kind, at }) => ({ ruleId, kind, at }));

it('keeps the MSC-04 reaction window across a checkpoint restart', () => {
  const env: EnvState = { time: 'day', weather: 'clear', visibilityLow: false };
  let engine = new RuleEngine(world, content);
  const verdicts: Verdict[] = [];
  const listen = () => engine.onVerdict((verdict) => verdicts.push(verdict));
  let stop = listen();
  const player = rider();
  for (let tick = 0; tick < 7 * TICKS_PER_SECOND; tick++) {
    if (engine.at >= 1) env.time = 'dusk';
    if (tick === 2 * TICKS_PER_SECOND) {
      stop();
      engine = engine.afterCheckpoint();
      stop = listen();
      expect(engine.lightsGraceUntil).toBeCloseTo(1 + grace, 1);
    }
    engine.step(player, [], env);
  }
  stop();
  expect(lightVerdicts(verdicts)).toEqual([
    { ruleId: 'MSC-04', kind: 'minor', at: expect.closeTo(1 + grace, 1) },
  ]);
});

it('a checkpoint after dark without a window still penalizes at once', () => {
  const env: EnvState = {
    time: 'dusk',
    weather: 'clear',
    visibilityLow: false,
  };
  let engine = new RuleEngine(world, content);
  engine.step({ ...rider(), mode: 'walking_bike' }, [], env);
  engine = engine.afterCheckpoint();
  const verdicts: Verdict[] = [];
  engine.onVerdict((verdict) => verdicts.push(verdict));
  engine.step(rider(), [], env);
  expect(lightVerdicts(verdicts)).toEqual([
    { ruleId: 'MSC-04', kind: 'minor', at: expect.closeTo(1 / 60, 3) },
  ]);
});

// Free ride in Warsaw: dusk falls at the map's dusk_at_s through missionTime,
// exactly as City advances the environment before each rule step.
function freeRideAtDusk(lightsOnAfter = Infinity) {
  const engine = new RuleEngine(world, content);
  const hints = new ContextHints(
    world,
    content.balans,
    false,
    () => engine.lightsGraceUntil,
  );
  const verdicts: Verdict[] = [];
  engine.onVerdict((verdict) => {
    verdicts.push(verdict);
    hints.record(verdict.ruleId);
  });
  const env: EnvState = {
    time: missionTime(world, undefined, 0),
    weather: 'clear',
    visibilityLow: false,
  };
  const shown: number[] = [];
  let cueAt: number | undefined;
  const end = world.duskAt + grace + 1;
  while (engine.at < end) {
    const player = rider(engine.at >= lightsOnAfter);
    env.time = missionTime(world, undefined, engine.at + 1 / TICKS_PER_SECOND);
    engine.step(player, [], env);
    if (hints.update(player, undefined, engine.at, env, { mastery: {} }))
      shown.push(engine.at);
    if (hints.cues.lights) cueAt ??= engine.at;
  }
  return { verdicts: lightVerdicts(verdicts), shown, cueAt };
}

it('gives the window at the real free-ride dusk and agrees with the hint', () => {
  expect(world.duskAt).toBeGreaterThan(0);
  expect(world.duskAt).toBeLessThan(Infinity);
  const late = freeRideAtDusk();
  expect(late.verdicts).toEqual([
    {
      ruleId: 'MSC-04',
      kind: 'minor',
      at: expect.closeTo(world.duskAt + grace, 1),
    },
  ]);
  expect(late.cueAt).toBeCloseTo(world.duskAt, 1);
  expect(late.shown[0]).toBeCloseTo(world.duskAt, 1);
  expect(late.shown.at(-1)).toBeLessThan(world.duskAt + grace);

  const reacted = freeRideAtDusk(world.duskAt + grace / 2);
  expect(reacted.verdicts).toEqual([
    {
      ruleId: 'MSC-04',
      kind: 'good',
      at: expect.closeTo(world.duskAt + grace / 2, 1),
    },
  ]);
});
