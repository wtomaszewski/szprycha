import { expect, it, vi } from 'vitest';
import type { GameObjects } from 'phaser';
import { TireTrail } from '../src/render/TireTrail';

it('fades behind the wheel and clears immediately on reduced motion, lite, walking or rewind', () => {
  const art = {
    clear: vi.fn(),
    fillStyle: vi.fn().mockReturnThis(),
    fillRect: vi.fn(),
  };
  const trail = new TireTrail(art as unknown as GameObjects.Graphics, 'ice');
  const rider = { x: 100, y: 20, speed: 80, heading: 0, walking: false };
  trail.draw(rider, 1, false, false);
  expect(art.fillRect).toHaveBeenCalledWith(88, 19, 3, 3);
  trail.draw({ ...rider, speed: 0 }, 1.2, false, false);
  expect(art.fillStyle.mock.calls[1]![1]).toBeLessThan(
    art.fillStyle.mock.calls[0]![1],
  );
  art.fillRect.mockClear();
  trail.draw({ ...rider, speed: 0 }, 1.5, false, false);
  expect(art.fillRect).not.toHaveBeenCalled();
  for (const [reduced, lite, walking, at] of [
    [true, false, false, 3],
    [false, true, false, 3],
    [false, false, true, 3],
    [false, false, false, 1],
  ] as const) {
    trail.draw(rider, 2.9, false, false);
    art.clear.mockClear();
    art.fillRect.mockClear();
    trail.draw({ ...rider, walking }, at, reduced, lite);
    expect(art.clear).toHaveBeenCalledOnce();
    expect(art.fillRect).not.toHaveBeenCalled();
  }
});
