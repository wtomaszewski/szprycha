import { describe, expect, it } from 'vitest';
import { artGrid, mipLevel, spriteScale } from '../src/render/handlebar/grid';

describe('handlebar art grid', () => {
  it.each([
    [1280, 720, 1, 640, 320],
    [1440, 900, 2, 576, 360],
    [390, 844, 3, 585, 390],
    [1536, 864, 1.25, 640, 384],
  ])(
    'uses the physical resolution at %i × %i with DPR %f',
    (width, height, dpr, full, lite) => {
      for (const reduced of [false, true]) {
        const { w, h, scale } = artGrid(width, height, dpr, reduced);
        expect(w).toBe(reduced ? lite : full);
        expect(w).toBeGreaterThanOrEqual(reduced ? 320 : 480);
        expect(w).toBeLessThanOrEqual(reduced ? 400 : 720);
        expect(Number.isInteger(scale)).toBe(true);
        expect(scale).toBeGreaterThanOrEqual(2);
        expect(w * scale).toBe(width * dpr);
        expect(h * scale).toBe(height * dpr);
      }
    },
  );
  it('centres remainders in physical pixels and keeps a minimum zoom on small displays', () => {
    for (const lite of [true, false]) {
      const { w, h, scale, left, top } = artGrid(1441, 901, 2, lite);
      expect(left * 2).toBe(Math.floor((2882 - w * scale) / 2));
      expect(top * 2).toBe(Math.floor((1802 - h * scale) / 2));
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(artGrid(390, 844, 1, lite)).toMatchObject({
        w: 195,
        h: 422,
        scale: 2,
      });
    }
  });
});

describe('texture and sprite sampling', () => {
  it('chooses a coarser mip as the projected footprint grows and clamps both ends', () => {
    expect([0.1, 1, 1.5, 2, 4, 8, 32].map((step) => mipLevel(step, 3))).toEqual(
      [0, 0, 1, 1, 2, 3, 3],
    );
  });
  it('selects a nearby native sprite size with bounded cache growth', () => {
    expect([0.2, 1.1, 1.9, 3.8, 7, 15, 100].map(spriteScale)).toEqual([
      1, 1, 2, 4, 8, 16, 16,
    ]);
  });
});
