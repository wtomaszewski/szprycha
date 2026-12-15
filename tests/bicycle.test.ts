import { WorldModel } from '../src/rules/world/WorldModel';
import { expect, it } from 'vitest';
import {
  canRide,
  stepRider,
  type Rider,
  type Obstacle,
} from '../src/gameplay/bicycle';
const start = (): Rider => ({
  x: 100,
  y: 100,
  speed: 0,
  heading: 0,
  walking: false,
});
const drive = { x: 0, y: -1, brake: false, scheme: 'classic' as const };
it('accelerates, steers, and brakes to a stop', () => {
  const r = start();
  for (let i = 0; i < 120; i++) stepRider(r, drive, [], 1000, 1000);
  expect(r.speed).toBeCloseTo(140);
  expect(r.x).toBeGreaterThan(200);
  stepRider(r, { ...drive, x: 1 }, [], 1000, 1000);
  expect(r.heading).toBeGreaterThan(0);
  for (let i = 0; i < 60; i++)
    stepRider(r, { ...drive, brake: true }, [], 1000, 1000);
  expect(r.speed).toBe(0);
});
it('curbs slow riding but stay traversable; lowered sections are smooth', () => {
  const curb: Obstacle = { x: 140, y: 0, width: 6, height: 300, kind: 'curb' };
  const r = start(),
    smooth = start();
  r.speed = smooth.speed = 100;
  for (let i = 0; i < 60; i++) {
    stepRider(r, drive, [curb], 1000, 1000);
    stepRider(smooth, drive, [], 1000, 1000);
  }
  expect(r.x).toBeGreaterThan(155);
  expect(r.speed).toBeGreaterThan(0);
  expect(r.speed).toBeLessThan(smooth.speed);
  expect(r.x).toBeLessThan(smooth.x);
  const walker = { ...start(), walking: true };
  for (let i = 0; i < 180; i++) stepRider(walker, drive, [curb], 1000, 1000);
  expect(walker.x).toBeGreaterThan(155);
  expect(walker.speed).toBe(32);
});
it('walls block both walking and riding; can mount on a curb', () => {
  const wall: Obstacle = { x: 140, y: 0, width: 20, height: 300, kind: 'wall' };
  const r = start();
  r.walking = true;
  for (let i = 0; i < 200; i++) stepRider(r, drive, [wall], 1000, 1000);
  expect(r.x).toBeLessThanOrEqual(131);
  expect(canRide({ ...r, x: 145 }, [{ ...wall, kind: 'curb' }])).toBe(true);
});
it('simple controls turn toward screen direction and repeat deterministically', () => {
  const a = start(),
    b = start();
  const input = { x: 0, y: 1, brake: false, scheme: 'simple' as const };
  for (let i = 0; i < 90; i++) {
    stepRider(a, input, [], 1000, 1000);
    stepRider(b, input, [], 1000, 1000);
  }
  expect(a).toEqual(b);
  expect(a.y).toBeGreaterThan(150);
  expect(a.heading).toBeCloseTo(Math.PI / 2);
});

it('can turn away after hitting a wall in classic mode', () => {
  const r = start();
  for (let i = 0; i < 60; i++)
    stepRider(r, { ...drive, x: 1, y: 0 }, [], 1000, 1000);
  expect(r.speed).toBe(0);
  expect(r.heading).toBeCloseTo(2.4);
});

const east: Obstacle = { kind: 'wall', x: 209, y: 0, width: 20, height: 500 };
const south: Obstacle = { kind: 'wall', x: 0, y: 209, width: 500, height: 20 };
const contact = (): Rider => ({ ...start(), x: 200, y: 200 });
for (const scheme of ['simple', 'classic'] as const) {
  const forward = {
    ...drive,
    scheme,
    ...(scheme === 'simple' ? { x: 1, y: 0 } : {}),
  };
  const diagonal = scheme === 'simple' ? { ...forward, y: 1 } : forward;
  it(scheme + ' projects a 45 degree impact onto the wall', () => {
    const r = { ...contact(), heading: Math.PI / 4, speed: 150 };
    expect(stepRider(r, diagonal, [east], 500, 500)).toBe(true);
    expect(r.x).toBeCloseTo(200);
    expect(r.y).toBeCloseTo(200 + (150 / 60) * Math.SQRT1_2);
    expect(r.speed).toBeCloseTo(150 * Math.SQRT1_2);
    expect(canRide(r, [east])).toBe(true);
  });
  it(scheme + ' bounces 1.5 m and stops on a direct impact', () => {
    const r = { ...contact(), speed: 100 };
    expect(stepRider(r, forward, [east], 500, 500)).toBe(true);
    expect(r.impact).toBe('bounce');
    expect(r.x).toBe(200);
    for (let i = 0; i < 18; i++) {
      const before = r.x;
      stepRider(r, forward, [east], 500, 500);
      expect(before - r.x).toBeGreaterThan(0);
      expect(before - r.x).toBeLessThan(4);
    }
    expect(Math.abs(r.heading)).toBeCloseTo(Math.PI / 6);
    expect(r.x).toBeCloseTo(168);
    for (let i = 0; i < 24; i++) stepRider(r, forward, [east], 500, 500);
    expect(r.x).toBeCloseTo(168);
    expect(r.speed).toBe(0);
    for (let i = 0; i < 120; i++) {
      stepRider(r, forward, [east], 500, 500);
      expect(r.x).toBeLessThan(180);
    }
    expect(r.y).not.toBe(200);
  });
  it(scheme + ' leaves a two-wall corner within three seconds', () => {
    const r = { ...contact(), heading: Math.PI / 4 };
    for (let i = 0; i < 180; i++) {
      stepRider(r, diagonal, [east, south], 500, 500);
      if (r.impact === 'rescue') break;
    }
    expect(r.impact).toBe('rescue');
    expect(r.x).toBeLessThan(200);
    expect(r.y).toBeLessThan(200);
    expect(canRide(r, [east, south])).toBe(true);
  });
  it(scheme + ' rescues deterministically after one continuous second', () => {
    function run() {
      const r = contact();
      for (let i = 0; i < 59; i++) stepRider(r, forward, [east], 500, 500);
      expect(r.x).toBe(200);
      stepRider(r, forward, [east], 500, 500);
      expect(r.impact).toBe('rescue');
      expect(Math.cos(r.heading)).toBeCloseTo(1);
      expect(r.x).toBeLessThan(190);
      return r;
    }
    expect(run()).toEqual(run());
  });
}

function recoveryWorld(rail = false) {
  const area = {
    name: 'path',
    x: 0,
    y: 0,
    width: 125,
    height: 500,
    properties: [{ name: 'kind', value: 'bike_path' }],
  };
  const crossing = {
    ...area,
    name: 'rail',
    x: 183,
    width: 1,
    properties: [
      { name: 'kind', value: 'rail' },
      { name: 'axis', value: 'x' },
    ],
  };
  return new WorldModel(
    {
      tilewidth: 32,
      tileheight: 32,
      width: 16,
      height: 16,
      layers: [
        { name: 'zones', objects: [area] },
        { name: 'crossings', objects: rail ? [crossing] : [] },
      ],
    },
    1.5,
  );
}
it('finds the nearest path within five metres and avoids approaching traffic', () => {
  const world = recoveryWorld();
  const r = { ...contact(), blockedSeconds: 59 / 60 };
  const safe = { ...r };
  stepRider(safe, drive, [east], 500, 500, 1 / 60, { world });
  expect(safe.x).toBeLessThan(125);
  expect(safe.x).toBeGreaterThan(123);
  expect(safe.impact).toBe('rescue');
  stepRider(r, drive, [east], 500, 500, 1 / 60, {
    world,
    agents: [
      {
        id: 'bus',
        kind: 'bus',
        speed: 8,
        pos: { x: 5.8, y: -3 },
        heading: Math.PI / 2,
      },
    ],
  });
  expect(r.x).toBe(200);
});
it('neither a bounce nor a rescue can skip a one-pixel rail crossing', () => {
  const world = recoveryWorld(true);
  const r = { ...contact(), speed: 100 };
  for (let i = 0; i < 125; i++) {
    stepRider(r, drive, [east], 500, 500, 1 / 60, { world });
    expect(r.impact).toBeUndefined();
    expect(r.x).toBe(200);
  }
});

it('allows steering and braking while acceleration is suppressed', () => {
  const r = { ...contact(), speed: 100 };
  for (let i = 0; i < 19; i++) stepRider(r, drive, [east], 500, 500);
  const angle = r.heading;
  for (let i = 0; i < 24; i++)
    stepRider(r, { ...drive, x: 1, brake: i < 5 }, [east], 500, 500);
  expect(r.speed).toBe(0);
  expect(r.heading - angle).toBeCloseTo(2.4 * 0.4);
});
it.each(['wall', 'water'] as const)(
  'cannot rescue across a closed gate or water (%s)',
  (kind) => {
    const r = { ...contact(), blockedSeconds: 59 / 60 };
    const barrier = { ...east, x: 155, width: 1, kind };
    stepRider(r, drive, [east, barrier], 500, 500, 1 / 60, {
      world: recoveryWorld(),
    });
    expect(r.x).toBe(200);
    expect(r.impact).toBeUndefined();
  },
);
it('falls into open water even at 45 degrees and clears wall contact', () => {
  const r = {
    ...contact(),
    heading: Math.PI / 4,
    speed: 130,
    blockedSeconds: 0.9,
  };
  expect(
    stepRider(r, drive, [{ ...east, kind: 'water' }], 500, 500),
  ).toMatchObject({ kind: 'fellInWater' });
  expect(r.blockedSeconds).toBe(0);
  expect(r.lastBounce).toBeUndefined();
});
