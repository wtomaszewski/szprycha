import { beforeEach, expect, it, vi } from 'vitest';

const audio = vi.hoisted(() => ({
  effectsAudible: true,
  play: vi.fn(),
  updateSiren: vi.fn(),
}));
vi.mock('../../src/audio/GameAudio', () => ({ audio }));

import { CitySound } from '../../src/audio/CitySound';
import type { Rider } from '../../src/gameplay/bicycle';
import type { EnvState } from '../../src/rules/types';
import type { WorldModel } from '../../src/rules/world/WorldModel';

const world = { zones: [], crossings: [] } as unknown as WorldModel;
const rider = { x: 0, y: 0, speed: 0, walking: false } as unknown as Rider;
const env = {} as EnvState;
const position = { x: 0, y: 0 };

function sound() {
  return new CitySound(world, [], { equipped: {} as never });
}

function scan(city: CitySound, at: number, escooter: number) {
  city.scan(at, rider, position, env, false, false, escooter);
}

function escooterCalls() {
  return audio.play.mock.calls.filter(([effect]) => effect === 'escooter');
}

beforeEach(() => {
  audio.effectsAudible = true;
  audio.play.mockClear();
});

it('plays the e-scooter hum only within range', () => {
  const city = sound();
  scan(city, 1, 200);
  scan(city, 2, Infinity);
  expect(escooterCalls()).toHaveLength(0);
  scan(city, 3, 40);
  expect(escooterCalls()).toHaveLength(1);
});

it('rate-limits the hum to once every 1.2 s', () => {
  const city = sound();
  scan(city, 1, 40);
  scan(city, 1.5, 40);
  scan(city, 2.1, 40);
  expect(escooterCalls()).toHaveLength(1);
  scan(city, 2.3, 40);
  expect(escooterCalls()).toHaveLength(2);
});

it('gets quieter with distance', () => {
  const city = sound();
  scan(city, 1, 20);
  scan(city, 3, 120);
  const [near, far] = escooterCalls().map(([, volume]) => volume as number);
  expect(near).toBeGreaterThan(far!);
  expect(far).toBeGreaterThan(0);
  expect(near).toBeLessThanOrEqual(0.55);
});

it('clears the rate limit on reset', () => {
  const city = sound();
  scan(city, 5, 40);
  city.reset();
  scan(city, 0.5, 40);
  expect(escooterCalls()).toHaveLength(2);
});

it('stays silent when effects are muted', () => {
  audio.effectsAudible = false;
  const city = sound();
  scan(city, 1, 10);
  expect(audio.play).not.toHaveBeenCalled();
});
