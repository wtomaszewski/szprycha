import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { missionSchema } from '../../src/content/missions';
import { MissionChase, caughtUp } from '../../src/gameplay/MissionChase';
import { ReplayBuffer } from '../../src/gameplay/ReplayBuffer';
import { RuleEngine } from '../../src/rules/RuleEngine';
import {
  TICKS_PER_SECOND,
  type AgentState,
  type Verdict,
} from '../../src/rules/types';
import { WorldModel, contains } from '../../src/rules/world/WorldModel';
import { missionContent, runMissionRoute } from './run-mission-route';
import { routes } from './wroclaw-routes';

const id = 'WRO-A2-06';
const mission = missionContent.misje.find((m) => m.id === id)!;
const world = new WorldModel(
  JSON.parse(readFileSync('maps/wroclaw.tmj', 'utf8')),
  missionContent.balans.silnik.kafel_m,
);
const scale = world.metersPerPixel;
const day = { time: 'day', weather: 'clear', visibilityLow: false } as const;
const route = routes[id];
function start() {
  const goal = mission.cele[0]!;
  if (goal.typ !== 'dogon') throw new Error('Expected a chase');
  return new MissionChase(goal, world);
}

it('validates chase distances and forbids time pressure', () => {
  const goal = mission.cele[0];
  for (const change of [
    { cele: [{ ...goal, odleglosc_m: 0 }] },
    { premia_czasowa: undefined },
    { limit_s: 10, warunki_porazki: ['czas_minal'] },
  ])
    expect(missionSchema.safeParse({ ...mission, ...change }).success).toBe(
      false,
    );
  const target = { x: 0, y: 0 };
  expect(caughtUp({ x: 2.5, y: 0 }, 0, target, 2.5)).toBe(true);
  expect(caughtUp({ x: 2.51, y: 0 }, 0, target, 2.5)).toBe(false);
  expect(caughtUp(target, 1, target, 2.5)).toBe(false);
});

it('stops short of the bicycle light and yields to a pedestrian after green', () => {
  const chase = start();
  const player = { x: 3024 * scale, y: 2776 * scale };
  const crossing = world.crossings.find((c) => c.id === 'poludnie-przejazd')!;
  const line = crossing.x + crossing.width;
  for (let i = 0; i < 8 * TICKS_PER_SECOND; i++)
    chase.step(player, [], i / TICKS_PER_SECOND, day);
  expect(chase.rider.speed).toBe(0);
  expect(chase.rider.pos.x).toBeCloseTo(line + 1.2);
  const person: AgentState = {
    id: 'walker',
    kind: 'pedestrian',
    pos: { x: line, y: player.y },
    heading: 0,
    speed: 1,
  };
  chase.step(player, [person], 8, day);
  expect(chase.rider.speed).toBe(0);
  chase.step(player, [], 9, day);
  expect(chase.rider.speed).toBeCloseTo(3.8);
});

it('waits at a waypoint when lost and resumes once the player is in sight', () => {
  const chase = start();
  const player = { x: 3024 * scale, y: 2776 * scale };
  for (let i = 0; i < 150 * TICKS_PER_SECOND; i++)
    chase.step(player, [], i / TICKS_PER_SECOND, day);
  expect(chase.rider.speed).toBe(0);
  expect(chase.rider.pos.x / scale).toBeCloseTo(2128);
  player.x = chase.rider.pos.x + 5;
  chase.step(player, [], 150, day);
  expect(chase.rider.speed).toBeGreaterThan(0);
});

it('uses only cycle infrastructure, signals before turning and saves the turn in the five second replay', () => {
  const chase = start();
  const engine = new RuleEngine(world, missionContent);
  const errors: Verdict[] = [];
  engine.onVerdict((v) => {
    if (v.kind !== 'good') errors.push(v);
  });
  const buffer = new ReplayBuffer(1);
  const rider = { x: 0, y: 0, speed: 0, walking: false, heading: Math.PI };
  const actor = chase.rider;
  let signalled = false;
  for (let i = 0; i < 33 * TICKS_PER_SECOND; i++) {
    const at = i / TICKS_PER_SECOND;
    const player = { x: actor.pos.x + 5, y: actor.pos.y };
    chase.step(player, [], at, day);
    if (
      !world.zones.some(
        (z) => z.kind === 'bike_path' && contains(z, actor.pos),
      ) &&
      !world.crossings.some((c) => c.kind === 'bike' && contains(c, actor.pos))
    )
      throw new Error(`Off the cycle route at ${at}`);
    engine.step(
      {
        ...actor,
        mode: 'riding',
        helmet: { worn: true, fastened: true },
        ageBand: '10to15',
        signal: actor.maneuver === 'right' ? 'right' : 'none',
      },
      [],
      day,
    );
    if (
      actor.signalActive &&
      actor.maneuver === 'right' &&
      actor.heading === Math.PI
    )
      signalled = true;
    buffer.record(
      at,
      day,
      rider,
      { signal: null, looking: false, bell: false, lights: false },
      [actor],
    );
  }
  engine.finish();
  expect(errors).toEqual([]);
  expect(signalled).toBe(true);
  expect(buffer.durationMs).toBe(5000);
  expect(buffer.frame(0)?.actors[0]).toMatchObject({
    maneuver: 'right',
    signalActive: true,
  });
  expect(buffer.frameAt(5000)?.actors[0]).toMatchObject({
    heading: -Math.PI / 2,
    speed: 0,
  });
});

it('awards three stars without a time bonus and gives no advantage for red or sidewalk shortcuts', () => {
  const seededRide = () => runMissionRoute(id, route, undefined, false, 286);
  const legal = seededRide();
  expect(legal.fired).toEqual(['start_finalu']);
  expect(legal.mission.result).toMatchObject({
    status: 'completed',
    stars: 3,
    timeBonus: 0,
    timeBonusEnabled: false,
  });
  expect(legal.mission.chase?.rider.speed).toBe(0);
  expect(seededRide().mission.result).toEqual(legal.mission.result);
  const late = runMissionRoute(id, [{ x: 3024, y: 2776, wait: 150 }, ...route]);
  expect(late.mission.result).toMatchObject({ stars: 3, timeBonus: 0 });
  const red = runMissionRoute(id, [{ x: 2600, y: 2800 }]);
  const sidewalk = runMissionRoute(id, [
    route[0]!,
    { x: 2480, y: 2809, maxInput: 0.5 },
    ...route.slice(1),
  ]);
  for (const [run, ruleId, kind] of [
    [red, 'SYG-02', 'major'],
    [sidewalk, 'GDZIE-04', 'minor'],
  ] as const) {
    const result = run.mission.result!;
    expect(result, JSON.stringify(result)).toMatchObject({
      status: kind === 'major' ? 'failed' : 'completed',
      timeBonus: 0,
    });
    expect(result.verdicts).toContainEqual(
      expect.objectContaining({ ruleId, kind }),
    );
    expect(result.points).toBeLessThan(legal.mission.result!.points);
    expect(result.stars).toBeLessThan(3);
  }
});

it.each([
  [2796, 'MAN-04'],
  [2756, 'MAN-05'],
] as const)('checks clearance when passing Kuba at y=%i (%s)', (y, ruleId) => {
  const run = runMissionRoute(id, [
    route[0]!,
    { x: 2650, y, coast: true, maxInput: 0.5 },
    { x: 2170, y, coast: true },
    ...route.slice(1),
  ]);
  expect(run.mission.result?.verdicts).toContainEqual(
    expect.objectContaining({
      ruleId,
      kind: 'minor',
      highlight: { agentId: 'kuba' },
    }),
  );
});
