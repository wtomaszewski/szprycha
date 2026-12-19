import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { MissionDefinition } from '../src/content/missions';
import {
  lamplighterAt,
  lamplighterPace,
  lamplighterRoute,
  planLamplighter,
  unlitLamps,
} from '../src/gameplay/lamplighter';
import { duskStartsAt } from '../src/gameplay/missionEnvironment';
import { WorldModel } from '../src/rules/world/WorldModel';

type TiledObject = {
  name: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  polyline?: { x: number; y: number }[];
  properties?: { name: string; value: unknown }[];
};
type TiledMap = {
  layers: { name: string; objects?: TiledObject[] }[];
};

const route = [
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
];
// Deliberately out of route order, plus one lamp too far away.
const lamps = [
  { x: 110, y: 60 },
  { x: 40, y: 10 },
  { x: 300, y: 300 },
  { x: 90, y: -12 },
];

describe('lamplighter schedule', () => {
  const plan = planLamplighter(route, lamps);

  it('lights only the lamps beside his route, in walking order', () => {
    expect(plan.stops.map(({ lamp }) => lamp)).toEqual([1, 3, 0]);
    expect(plan.stops.map(({ along }) => along)).toEqual([40, 90, 160]);
    for (const [i, stop] of plan.stops.entries()) {
      expect(stop.lit - stop.arrive).toBe(lamplighterPace.light);
      if (i) expect(stop.arrive).toBeGreaterThan(plan.stops[i - 1]!.lit);
    }
    expect(plan.back).toBe(plan.stops.at(-1)!.lit);
    expect(plan.home).toBeCloseTo(plan.back + 160 / lamplighterPace.speed);
  });

  it('lights them one after another as time passes after dusk', () => {
    const dark = new Set<number>();
    const order: number[] = [];
    let previous = 0;
    for (let t = 0; t <= plan.home + 5; t += 0.05) {
      const { lit } = lamplighterAt(plan, t);
      expect(lit - previous).toBeGreaterThanOrEqual(0);
      expect(lit - previous).toBeLessThanOrEqual(1);
      if (lit > previous) {
        unlitLamps(plan, previous, dark);
        const before = new Set(dark);
        unlitLamps(plan, lit, dark);
        order.push(...[...before].filter((lamp) => !dark.has(lamp)));
      }
      previous = lit;
    }
    expect(order).toEqual([1, 3, 0]);
    // The far lamp is never his: it keeps working as before.
    expect(unlitLamps(plan, 0, dark).has(2)).toBe(false);
  });

  it('waits at the start before dusk and walks back home afterwards', () => {
    const before = lamplighterAt(plan, undefined);
    expect(before).toMatchObject({ x: 0, y: 0, pose: 'idle', lit: 0 });
    expect(unlitLamps(plan, before.lit, new Set())).toEqual(new Set([1, 3, 0]));
    const lighting = lamplighterAt(plan, plan.stops[1]!.arrive + 0.5);
    expect(lighting).toMatchObject({ x: 90, y: 0, pose: 'light', lit: 1 });
    const walking = lamplighterAt(
      plan,
      (plan.stops[0]!.lit + plan.stops[1]!.arrive) / 2,
    );
    expect(walking.pose).toBe('walk');
    expect(walking.x).toBeGreaterThan(40);
    expect(walking.x).toBeLessThan(90);
    const returning = lamplighterAt(plan, (plan.back + plan.home) / 2);
    expect(returning.pose).toBe('walk');
    expect(Math.cos(returning.heading)).toBeLessThan(-0.99);
    const home = lamplighterAt(plan, plan.home + 1);
    expect(home).toMatchObject({ x: 0, y: 0, pose: 'idle', lit: 3 });
  });

  it('is deterministic: the same time gives the same state', () => {
    for (const t of [0, 3.3, 7.25, 12, 30]) {
      expect(lamplighterAt(plan, t)).toEqual(lamplighterAt(plan, t));
      expect(planLamplighter(route, lamps)).toEqual(plan);
    }
    expect(readFileSync('src/gameplay/lamplighter.ts', 'utf8')).not.toMatch(
      /Math\.random|Date\.now|performance\.now|from 'phaser'/,
    );
  });

  it('starts at dusk: free-ride dusk time, or at once for evening missions', () => {
    const world = { duskAt: 90, duskInFreeRideOnly: true } as WorldModel;
    const mission = (start: object) => ({ start }) as MissionDefinition;
    expect(duskStartsAt(world, undefined)).toBe(90);
    expect(duskStartsAt(world, mission({ zmrok: true }))).toBe(0);
    expect(duskStartsAt(world, mission({ noc: true }))).toBe(0);
    expect(duskStartsAt(world, mission({}))).toBe(Infinity);
  });
});

describe('Ostrów Tumski lamplighter on the Wrocław map', () => {
  const map = JSON.parse(readFileSync('maps/wroclaw.tmj', 'utf8')) as TiledMap;
  const objects = (name: string) =>
    map.layers.find((layer) => layer.name === name)?.objects ?? [];
  const kind = (o: TiledObject) =>
    o.properties?.find(({ name }) => name === 'kind')?.value;
  const path = lamplighterRoute(objects('map_decorations'))!;
  const lamps = objects('props').filter((o) => kind(o) === 'lamp');

  it('walks the cathedral pavement and lights its five gas lamps west to east', () => {
    expect(path).toBeDefined();
    const pavement = objects('zones').find((z) => z.name === 'chodnik-ostrow')!;
    for (const { x, y } of path) {
      expect(x).toBeGreaterThanOrEqual(pavement.x);
      expect(x).toBeLessThanOrEqual(pavement.x + pavement.width!);
      expect(y).toBeGreaterThanOrEqual(pavement.y);
      expect(y).toBeLessThanOrEqual(pavement.y + pavement.height!);
    }
    const plan = planLamplighter(path, lamps);
    expect(plan.stops.map(({ lamp }) => lamps[lamp]!.name)).toEqual([
      'lamp-2829-1352',
      'lamp-2904-1352',
      'lamp-2979-1352',
      'lamp-3054-1352',
      'lamp-3129-1352',
    ]);
    // Every other lamp in Wrocław lights at dusk as before.
    expect(lamps.length - plan.stops.length).toBeGreaterThan(50);
    // He starts by the bench where missions meet him.
    const meeting = objects('pois').find((p) => p.name === 'latarnik')!;
    expect(
      Math.hypot(path[0]!.x - meeting.x, path[0]!.y - meeting.y),
    ).toBeLessThan(24);
  });

  it('stays out of the WorldModel used by detectors and traffic', () => {
    const without = {
      ...map,
      layers: map.layers.map((layer) =>
        layer.name === 'map_decorations'
          ? {
              ...layer,
              objects: layer.objects!.filter((o) => kind(o) !== 'lamplighter'),
            }
          : layer,
      ),
    };
    const snapshot = (world: WorldModel) =>
      JSON.stringify({
        walls: world.walls,
        zones: world.zones.map(({ id }) => id),
        crossings: world.crossings.map(({ id }) => id),
        lanes: world.lanes.map(({ id }) => id),
        routes: world.trafficRoutes.map(({ id }) => id),
        spawns: world.pedestrianSpawns,
        pois: [...world.pois.keys()],
        triggers: world.triggers,
      });
    expect(snapshot(new WorldModel(map as never, 1.5))).toBe(
      snapshot(new WorldModel(without as never, 1.5)),
    );
  });
});
