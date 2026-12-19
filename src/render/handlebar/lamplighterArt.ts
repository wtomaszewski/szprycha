import type { LamplighterPose } from '../../gameplay/lamplighter';
import { surface } from './art';

/**
 * The Ostrów lamplighter seen from the saddle (#336): cap, long coat and the
 * lighting pole, raised with a small flame while he lights a lamp.
 * 16 × 40 art pixels for a 0.8 × 2 m billboard.
 */
export function lamplighterSprite(scale: number, pose: LamplighterPose) {
  const c = surface(16 * scale, 40 * scale);
  c.scale(scale, scale);
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const raised = pose === 'light';
  // Pole: carried over the shoulder, or held straight up to the lamp.
  if (raised) {
    box('#5a3a2e', 12, 0, 1, 24);
    box('#ffcd75', 11, 0, 3, 2);
    box('#ef7d57', 12, 1, 1, 1);
  } else for (let i = 0; i < 10; i++) box('#5a3a2e', 4 + i, 4 + 2 * i, 1, 2);
  box('#1a1c2c', 5, 6, 6, 2);
  box('#333c57', 6, 4, 4, 2);
  box('#e8c39e', 6, 8, 4, 4);
  box('#1a1c2c', 5, 12, 6, 1);
  box('#29366f', 4, 13, 8, 17);
  box('#3b5dc9', 5, 14, 1, 15);
  box('#ffcd75', 7, 16, 1, 1);
  box('#ffcd75', 7, 20, 1, 1);
  // Arms: one reaching up to the pole while lighting.
  box('#29366f', 12, raised ? 12 : 14, 2, raised ? 8 : 10);
  box('#29366f', 2, 14, 2, 10);
  box('#e8c39e', 12, raised ? 11 : 24, 2, 2);
  box('#e8c39e', 2, 24, 2, 2);
  const step = pose === 'walk' ? 1 : 0;
  box('#1a1c2c', 5, 30, 2, 9 - step);
  box('#1a1c2c', 9, 30, 2, 9 + step - 1);
  box('#5a3a2e', 4, 39 - step, 3, 1);
  box('#5a3a2e', 9, 38 + step, 3, 1);
  return c.canvas;
}
