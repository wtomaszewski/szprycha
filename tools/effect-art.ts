import { PNG } from 'pngjs';
import { artHash } from '../src/render/artFrames.ts';
import { EFFECT_TILE, effectFrame } from '../src/render/effectFrames.ts';

export function effectArt() {
  const width = EFFECT_TILE * Object.keys(effectFrame).length;
  const sheet = new PNG({ width, height: EFFECT_TILE });

  const dot = (
    frame: number,
    x: number,
    y: number,
    color: number,
    alpha: number,
  ) => {
    const offset = (y * width + frame * EFFECT_TILE + x) * 4;
    sheet.data[offset] = (color >> 16) & 255;
    sheet.data[offset + 1] = (color >> 8) & 255;
    sheet.data[offset + 2] = color & 255;
    sheet.data[offset + 3] = Math.round(alpha * 255);
  };

  const bands = (strength: number) => Math.ceil(Math.max(0, strength) * 7) / 7;

  for (let y = 0; y < EFFECT_TILE; y++)
    for (let x = 0; x < EFFECT_TILE; x++) {
      const dx = x - 64;
      const dy = y - 64;
      const radius = Math.hypot(dx, dy);
      if (radius <= 60) {
        dot(effectFrame.lamp, x, y, 0xffcd75, bands(1 - radius / 60) * 0.39);
      }
      const neon = 1 - Math.hypot(dx / 48, dy / 31);
      if (neon > 0) {
        const tube = Math.abs(dx) < 15 && (dy === -2 || dy === 2);
        dot(
          effectFrame.neon,
          x,
          y,
          tube ? 0x73eff7 : 0xff77a8,
          tube ? 0.95 : bands(neon) * 0.27,
        );
      }
      const fog = Math.hypot(dx, dy) / 64;
      dot(
        effectFrame.fog,
        x,
        y,
        0xc0cbdc,
        0.07 + 0.68 * bands(Math.min(1, fog ** 1.6)),
      );
      const bike = x / 120;
      const bikeWidth = 2 + 21 * bike;
      if (bike < 1 && Math.abs(dy) <= bikeWidth) {
        const strength = (1 - bike) * (1 - (0.65 * Math.abs(dy)) / bikeWidth);
        dot(effectFrame.bike, x, y, 0xf4f4f4, bands(strength) * 0.43);
      }
      const car = x / 120;
      const carWidth = 3 + 19 * car;
      const side = Math.abs(Math.abs(dy) - (9 + 4 * car));
      if (car < 1 && side <= carWidth) {
        const strength = (1 - car) * (1 - (0.7 * side) / carWidth);
        dot(effectFrame.car, x, y, 0xf0dca8, bands(strength) * 0.36);
      }
    }
  for (let i = 0; i < 24; i++) {
    const n = artHash(i, 32, 42);
    const x = n & 127;
    const y = (n >>> 9) & 127;
    for (let step = 0; step < 5 + ((n >>> 27) % 7); step++)
      dot(
        effectFrame.rain,
        (x + (step >> 1)) & 127,
        (y + step) & 127,
        0x94b0c2,
        0.24 + step * 0.024,
      );
  }

  for (let i = 0; i < 36; i++) {
    const n = artHash(i, 51, 87);
    const x = n & 127;
    const y = (n >>> 9) & 127;
    dot(effectFrame.snow, x, y, 0xf4f4f4, 0.72);
    if (i % 3 === 0) {
      dot(effectFrame.snow, (x + 1) & 127, y, 0xc0cbdc, 0.55);
      dot(effectFrame.snow, x, (y + 1) & 127, 0xf4f4f4, 0.6);
    }
  }

  // Strong wind: horizontal gust streaks with a few blown leaves and grains of
  // sand. Every mark wraps at the tile edge, so the pattern scrolls seamlessly.
  for (let i = 0; i < 22; i++) {
    const n = artHash(i, 73, 327);
    const x = n & 127;
    const y = (n >>> 9) & 127;
    const length = 9 + ((n >>> 18) % 14);
    for (let step = 0; step < length; step++)
      dot(
        effectFrame.wind,
        (x + step) & 127,
        y,
        i % 3 ? 0xc0cbdc : 0xf4f4f4,
        0.18 + (0.42 * step) / length,
      );
  }
  for (let i = 0; i < 7; i++) {
    const n = artHash(i, 91, 327);
    const x = n & 127;
    const y = (n >>> 9) & 127;
    const leaf = i % 2 ? 0x8b6d5c : 0x3e8948;
    dot(effectFrame.wind, x, y, leaf, 0.9);
    dot(effectFrame.wind, (x + 1) & 127, y, leaf, 0.9);
    dot(effectFrame.wind, (x + 1) & 127, (y + 1) & 127, leaf, 0.75);
  }
  for (let i = 0; i < 18; i++) {
    const n = artHash(i, 17, 327);
    dot(effectFrame.wind, n & 127, (n >>> 9) & 127, 0xe8c39e, 0.7);
  }

  return sheet;
}
