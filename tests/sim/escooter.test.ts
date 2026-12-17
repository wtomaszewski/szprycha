import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  createTrafficObstacles,
  placeTrafficObstacles,
} from '../../src/gameplay/trafficObstacles';
import { IntersectionManager } from '../../src/rules/priority/IntersectionManager';
import { TICKS_PER_SECOND, type EnvState } from '../../src/rules/types';
import { contains, WorldModel } from '../../src/rules/world/WorldModel';
import { TrafficParticipants } from '../../src/sim/TrafficParticipants';
import { readContent } from '../../tools/content';

const settings = (await readContent()).balans.silnik;
const day: EnvState = { time: 'day', weather: 'clear', visibilityLow: false };

function simulate(
  city: string,
  seed: number,
  time: EnvState['time'] = 'day',
  speed?: number,
) {
  const world = new WorldModel(
    JSON.parse(readFileSync('maps/' + city + '.tmj', 'utf8')),
    settings.kafel_m,
  );
  if (speed)
    for (const route of world.trafficRoutes)
      if (route.kind === 'cyclist') route.speed = speed;
  const traffic = new TrafficParticipants(
    world,
    new IntersectionManager(world),
    settings,
    seed,
    'ambient',
    time,
  );
  return { world, traffic };
}

it('shares the existing slot by district and time, and replays the same seeded trips on reset', () => {
  const { world, traffic } = simulate('warszawa', 1403);
  const agent = traffic.routed.find((a) => a.id === 'rowerzysta-bulwary')!;
  expect(traffic.routed).toHaveLength(world.trafficRoutes.length);
  expect(agent).toMatchObject({
    kind: 'escooter',
    active: true,
    bikeInfrastructure: true,
  });
  expect(traffic.routed.find((a) => a.id === 'rowerzysta-most')?.kind).toBe(
    'cyclist',
  );
  const ride = () => {
    const trace = [];
    for (let i = 0; i < 85 * TICKS_PER_SECOND; i++) {
      traffic.step(day);
      if (i % TICKS_PER_SECOND === 0) trace.push(structuredClone(agent));
    }
    return trace;
  };
  const trace = ride();
  expect(agent.trips).toBe(1);
  traffic.reset(1);
  expect(agent.kind).toBe('cyclist');
  traffic.reset();
  expect(ride()).toEqual(trace);
  // Same route ID and seed, different spawn district.
  expect(
    simulate('wroclaw', 1403).traffic.routed.find((a) => a.id === agent.id)
      ?.kind,
  ).toBe('cyclist');
  expect(
    simulate('warszawa', 1403, 'night').traffic.routed.find(
      (a) => a.id === agent.id,
    )?.kind,
  ).toBe('cyclist');
});

it('caps a fast route at 20 km/h, stays on the DDR and changes body only between trips', () => {
  const { world, traffic } = simulate('warszawa', 1403, 'day', 9);
  const agent = traffic.routed.find((a) => a.kind === 'escooter')!;
  const obstacles = createTrafficObstacles(agent, world.metersPerPixel);
  const { width, height } = obstacles[0]!;
  const ddr = world.zones.find((z) => z.id === 'ddr-bulwary')!;
  const sidewalks = world.zones.filter((z) => z.kind === 'sidewalk');
  let peak = 0;
  const dusk = { ...day, time: 'dusk' as const };
  for (let tick = 0; tick < 45 * TICKS_PER_SECOND; tick++) {
    traffic.step(dusk);
    if (agent.trips) break;
    peak = Math.max(peak, agent.speed);
    if (
      agent.kind !== 'escooter' ||
      !contains(ddr, agent.pos) ||
      sidewalks.some((z) => contains(z, agent.pos))
    )
      throw new Error('Scooter left the bike path at tick ' + tick);
  }
  expect(peak * 3.6).toBeCloseTo(20);
  expect(agent.trips).toBe(1);
  expect(agent.kind).toBe('cyclist');
  for (let i = 0; i < 3 * TICKS_PER_SECOND; i++) traffic.step(dusk);
  placeTrafficObstacles(obstacles, agent, world.metersPerPixel);
  expect(obstacles[0]!.width).toBeGreaterThan(width);
  expect(obstacles[0]!.height).toBeGreaterThan(height);
});

it('accelerates and brakes faster than a bike and stops short of the player', () => {
  function approach(seed: number) {
    const { traffic } = simulate('warszawa', seed);
    const agent = traffic.routed.find((a) => a.id === 'rowerzysta-bulwary')!;
    traffic.step(day);
    const acceleration = agent.speed * TICKS_PER_SECOND;
    for (let i = 1; i < 2 * TICKS_PER_SECOND; i++) traffic.step(day);
    const cruise = agent.speed;
    const player = {
      id: 'player',
      pos: { x: agent.pos.x, y: agent.pos.y - 2.5 },
      heading: agent.heading,
      speed: 0,
      mode: 'riding',
      signal: 'none',
      helmet: { worn: true, fastened: true },
      ageBand: '10to15',
    } as const;
    traffic.step(day, player);
    const braking = (cruise - agent.speed) * TICKS_PER_SECOND;
    for (let i = 0; i < TICKS_PER_SECOND; i++) traffic.step(day, player);
    expect(agent.intent).toBe('protective');
    expect(agent.speed).toBe(0);
    expect(agent.pos.y).toBeGreaterThan(player.pos.y + 1.5);
    return { kind: agent.kind, acceleration, braking };
  }
  const scooter = approach(1403);
  const bike = approach(1);
  expect(scooter.kind).toBe('escooter');
  expect(bike.kind).toBe('cyclist');
  expect(scooter.acceleration).toBeGreaterThan(bike.acceleration);
  expect(scooter.braking).toBeGreaterThan(bike.braking);
});
