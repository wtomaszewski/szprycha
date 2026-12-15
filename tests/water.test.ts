import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  canRide,
  overlaps,
  stepRider,
  type Obstacle,
  type WaterEntry,
} from '../src/gameplay/bicycle';
import {
  advanceWater,
  fallTicks,
  planWaterFall,
  swimming,
} from '../src/gameplay/water';
import { MissionReplays } from '../src/gameplay/MissionReplays';
import { ReplayBuffer, REPLAY_CAPACITY } from '../src/gameplay/ReplayBuffer';
import { WorldModel } from '../src/rules/world/WorldModel';
import { validateRoute } from '../src/gameplay/procedural/validateRoute';
import { readContent } from '../tools/content';

const water: Obstacle = {
  x: 100,
  y: 0,
  width: 100,
  height: 300,
  kind: 'water',
};
const dry = { x: 91, y: 150 };
const entry: WaterEntry = { kind: 'fellInWater', x: 100, y: 150, heading: 0 };
const input = { x: 0, y: -1, scheme: 'classic', brake: false } as const;
const start = () => ({ ...dry, speed: 130, heading: 0, walking: false });

it('emits the open-bank contact and direction only when riding', () => {
  const rider = start();
  expect(stepRider(rider, input, [water], 300, 300)).toEqual(entry);
  expect(rider).toMatchObject({ ...dry, speed: 0 });
  expect(
    stepRider({ ...start(), walking: true }, input, [water], 300, 300),
  ).toBe(true);
  expect(canRide({ ...rider, x: 99 }, [water])).toBe(false);
  const rail: Obstacle = { ...water, width: 2, kind: 'wall' };
  for (const obstacles of [
    [water, rail],
    [rail, water],
  ]) {
    const stopped = start();
    expect(stepRider(stopped, input, obstacles, 300, 300)).toBe(true);
    expect(stopped.x).toBe(dry.x);
  }
});

it('projects onto the closest reachable bank across tile seams and keeps the bike off roads', () => {
  const strips = [
    { ...water, height: 160 },
    { ...water, y: 160, height: 140 },
  ];
  const road: Obstacle = { x: 40, y: 145, width: 60, height: 40, kind: 'wall' };
  const plan = () =>
    planWaterFall(
      { ...entry, heading: 0.5 },
      dry,
      strips,
      300,
      300,
      [road],
      false,
    )!;
  const { shore, splash, bike } = plan();
  expect(plan()).toEqual(plan());
  expect(splash.y).toBeGreaterThan(160);
  expect(shore).toEqual({ x: 89, y: splash.y });
  expect(bike.y).toBeLessThan(145);
  for (const box of [water, road])
    expect(overlaps(bike.x, bike.y, 15, box)).toBe(false);
  const stream = planWaterFall(
    entry,
    dry,
    [{ ...water, width: 32 }],
    300,
    300,
    [],
    false,
  )!;
  expect(stream.shore.x).toBeLessThan(100);
  expect(stream.bike.x).toBeLessThan(100);
});

it.each([false, true])(
  'archives a water moment independently of ring reuse (reduced=%s)',
  (reduced) => {
    const plan = planWaterFall(entry, dry, [water], 300, 300, [], reduced)!;
    const replay = new ReplayBuffer(0);
    const archive = new MissionReplays();
    let frame = { plan, tick: 0 };
    function record(tick: number, inWater: boolean) {
      replay.record(
        tick / 60,
        { time: 'day', weather: 'clear', visibilityLow: false },
        { ...start(), speed: 0, walking: true },
        { bell: false, signal: null, lights: false, looking: false },
        [],
        [],
        null,
        false,
        inWater ? frame : undefined,
      );
    }
    for (let i = 0; i < 60; i++) {
      record(i, true);
      frame = advanceWater(frame, true);
    }
    expect(frame.tick).toBe(60);
    expect(swimming(frame)).toBe(true);
    expect(swimming(advanceWater(frame, true))).toBe(false);
    expect(fallTicks(reduced)).toBe(reduced ? 90 : 216);
    for (let i = 60; i <= fallTicks(reduced); i++) {
      record(i, true);
      frame = advanceWater(frame, false);
    }
    archive.captureWater(replay, 0);
    for (let i = 0; i < REPLAY_CAPACITY; i++) record(300 + i, false);
    expect(replay.frame(0)?.water).toBeUndefined();
    const frames = archive.moments[0]!.frames;
    expect(frames[0]?.water?.plan).toEqual(plan);
    expect(frames[1]?.water?.tick).toBe(4);
    expect(frames.at(-1)?.water?.tick).toBe(fallTicks(reduced));
  },
);

const content = await readContent();
for (const name of readdirSync('maps').filter((file) =>
  file.endsWith('.tmj'),
)) {
  const map = JSON.parse(readFileSync('maps/' + name, 'utf8')) as {
    layers: {
      name: string;
      objects?: {
        name: string;
        properties?: { name: string; value: string }[];
      }[];
    }[];
  };
  const names = new Set(
    map.layers
      .find((l) => l.name === 'collisions')!
      .objects!.filter((o) =>
        o.properties?.some((p) => p.name === 'kind' && p.value === 'water'),
      )
      .map((o) => o.name),
  );
  if (['miasteczko.tmj', 'lodz.tmj'].includes(name)) continue;
  it(
    name +
      ' excludes water from route proofs, AI lanes, turns and scripted routes',
    () => {
      const world = new WorldModel(map, content.balans.silnik.kafel_m);
      const wet = world.walls.filter((box) => names.has(box.id));
      expect(wet.length).toBeGreaterThan(0);
      expect(wet).toHaveLength(names.size);
      for (const { path } of [
        ...world.laneGraph.edges,
        ...world.laneGraph.movements,
        ...world.trafficRoutes,
        ...world.raceRoutes.values(),
      ]) {
        expect(
          wet.some((box) => Number.isFinite(path.boxAhead(0, box, -1e-6))),
        ).toBe(false);
      }
      const poi = { ...wet[0]!, heading: 0 };
      for (const walking of [false, true])
        expect(
          validateRoute(world, content, [
            { poi, walking },
            { poi: { ...poi, x: poi.x + 2 }, walking },
          ]),
        ).toBeUndefined();
    },
  );
}
