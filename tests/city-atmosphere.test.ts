import type { Cameras, Scene } from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import type { Rider } from '../src/gameplay/bicycle';
import type { Weather } from '../src/rules/types';
import type { Blocks } from '../src/render/Blocks';
import { CityAtmosphere } from '../src/render/CityAtmosphere';
import { effectFrame } from '../src/render/effectFrames';

interface Fake {
  state: {
    visible: boolean;
    frame: number;
    width: number;
    height: number;
    tile: number[];
    alpha: number;
  };
  calls: (name: string) => unknown[][];
}

/** A chainable stand-in for Phaser game objects that records every call. */
function fakeObject(): Fake {
  const state = {
    visible: true,
    frame: -1,
    width: 1,
    height: 1,
    tile: [0, 0],
    alpha: 1,
  };
  const methods = new Map<string, ReturnType<typeof vi.fn>>();
  const calls = (name: string) => methods.get(name)?.mock.calls ?? [];
  const effects: Record<string, (...args: number[]) => void> = {
    setVisible: (visible) => (state.visible = Boolean(visible)),
    setFrame: (frame) => (state.frame = frame!),
    setSize: (width, height) => Object.assign(state, { width, height }),
    setTilePosition: (x, y) => (state.tile = [x!, y!]),
    setAlpha: (alpha) => (state.alpha = alpha!),
  };
  const object: Fake = new Proxy({} as Fake, {
    get(_, key) {
      if (key === 'state') return state;
      if (key === 'calls') return calls;
      if (key === 'visible' || key === 'width' || key === 'height')
        return state[key];
      if (typeof key !== 'string' || key === 'then') return undefined;
      let method = methods.get(key);
      if (!method) {
        method = vi.fn((...args: number[]) => {
          effects[key]?.(...args);
          return object;
        });
        methods.set(key, method);
      }
      return method;
    },
  });
  return object;
}

function setup() {
  const created: Fake[] = [];
  const make = () => {
    const object = fakeObject();
    created.push(object);
    return object;
  };
  const add = {
    tileSprite: vi.fn(make),
    image: vi.fn(make),
    graphics: vi.fn(make),
  };
  const atmosphere = new CityAtmosphere(
    { add } as unknown as Scene,
    { chimneys: [] } as unknown as Blocks,
    [],
    () => {},
  );
  // Constructor order: effect tile, fog, warnings, ground layer, ambient, trail.
  const precipitation = created[0]!;
  const puddles = created[3]!;
  const camera = {
    scrollX: 400,
    scrollY: 300,
    width: 640,
    height: 360,
    zoom: 2,
  } as unknown as Cameras.Scene2D.Camera;
  const rider = { x: 720, y: 480, heading: 0, speed: 0 } as Rider;
  const draw = (
    weather: Weather,
    at: number,
    options: Partial<{ lite: boolean; reduced: boolean; review: boolean }> = {},
  ) =>
    atmosphere.draw(
      camera,
      rider,
      at,
      false,
      weather,
      options.lite ?? false,
      options.reduced ?? false,
      false,
      options.review ?? false,
      false,
    );
  return { add, precipitation, puddles, draw };
}

describe('CityAtmosphere weather layers', () => {
  it.each([
    ['clear', false, false],
    ['fog', false, false],
    ['rain_heavy', true, true],
    ['snow', true, false],
    ['wind_strong', true, false],
    ['ice', false, true],
  ] as const)(
    '%s → effect tile %s, ground layer %s',
    (weather, tile, ground) => {
      const { precipitation, puddles, draw } = setup();
      draw(weather, 1);
      expect(precipitation.state.visible).toBe(tile);
      expect(puddles.state.visible).toBe(ground);
    },
  );

  it('uses the wind frame only for strong wind and sweeps it sideways', () => {
    const { precipitation, draw } = setup();
    draw('wind_strong', 1);
    expect(precipitation.state.frame).toBe(effectFrame.wind);
    const first = [...precipitation.state.tile];
    draw('wind_strong', 1 + 1 / 12);
    const second = [...precipitation.state.tile];
    expect(second[0]).not.toBe(first[0]);
    expect(Math.abs(second[0]! - first[0]!)).toBeGreaterThan(
      Math.abs(second[1]! - first[1]!),
    );
    draw('snow', 2);
    expect(precipitation.state.frame).toBe(effectFrame.snow);
    draw('wind_strong', 3);
    expect(precipitation.state.frame).toBe(effectFrame.wind);
  });

  it.each([
    ['reduced motion', { reduced: true }],
    ['lite mode', { lite: true }],
    ['a replay', { review: true }],
  ] as const)('keeps wind still and fainter with %s', (_, options) => {
    const { precipitation, draw } = setup();
    draw('wind_strong', 1);
    const alpha = precipitation.state.alpha;
    const still = setup();
    still.draw('wind_strong', 1, options);
    const tile = [...still.precipitation.state.tile];
    still.draw('wind_strong', 2.5, options);
    expect(still.precipitation.state.tile).toEqual(tile);
    expect(still.precipitation.state.alpha).toBeLessThan(alpha);
  });

  it('draws deterministic ice patches with a glint and no motion when reduced', () => {
    const calls = (weather: Weather, at: number, reduced = false) => {
      const { puddles, draw } = setup();
      draw(weather, at, { reduced });
      return {
        ellipses: puddles.calls('fillEllipse'),
        styles: puddles.calls('fillStyle'),
        rects: puddles.calls('fillRect'),
      };
    };
    const first = calls('ice', 1);
    expect(first.ellipses.length).toBeGreaterThan(0);
    // Each patch has a three-step white glint, readable without colour.
    expect(first.rects.length).toBe(1 + (first.ellipses.length / 2) * 3);
    expect(calls('ice', 1)).toEqual(first);
    const reducedA = calls('ice', 1, true);
    const reducedB = calls('ice', 1 + 5 / 12, true);
    expect(reducedB).toEqual(reducedA);
    expect(reducedA.ellipses).toEqual(first.ellipses);
    expect(calls('clear', 1).ellipses).toHaveLength(0);
  });

  it('creates no game objects while drawing', () => {
    const { add, draw } = setup();
    const created = () =>
      add.tileSprite.mock.calls.length +
      add.image.mock.calls.length +
      add.graphics.mock.calls.length;
    const before = created();
    for (const weather of ['wind_strong', 'ice', 'rain_heavy'] as const)
      for (let i = 0; i < 12; i++) draw(weather, i / 12);
    expect(created()).toBe(before);
  });
});
