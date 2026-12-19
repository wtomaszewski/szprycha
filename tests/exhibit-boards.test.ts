import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { exhibitColours } from '../src/render/exhibitBoardArt';
import { nightShade } from '../src/render/effectFrames';

type Rgb = readonly [number, number, number];

const rgb = (hex: string | number): Rgb => {
  const value =
    typeof hex === 'number' ? hex : Number.parseInt(hex.slice(1, 7), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

function luminance(colour: Rgb) {
  const [r, g, b] = colour.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(first: Rgb, second: Rgb) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The top view's night: a navy multiply blended over the whole scene. */
const topNight =
  (alpha: number) =>
  (colour: Rgb): Rgb => {
    const shade = rgb(nightShade.colour);
    return colour.map(
      (value, i) => value * (1 - alpha) + ((value * shade[i]!) / 255) * alpha,
    ) as unknown as Rgb;
  };

/** The handlebar view's night: a translucent navy layer over the frame. */
const handlebarNight = (colour: Rgb): Rgb => {
  const shade = rgb(nightShade.handlebar);
  const alpha = Number.parseInt(nightShade.handlebar.slice(7, 9), 16) / 255;
  return colour.map(
    (value, i) => value * (1 - alpha) + shade[i]! * alpha,
  ) as unknown as Rgb;
};

const lighting = {
  day: (colour: Rgb) => colour,
  'top view at night': topNight(nightShade.alpha),
  'top view at night with fewer effects': topNight(nightShade.reducedAlpha),
  'handlebar view at night': handlebarNight,
} as const;

describe('Aleja znaków boards (#317)', () => {
  // The code on the band is what the player matches with the Album.
  test.each([
    ['day', 7],
    ['top view at night', 4.4],
    ['top view at night with fewer effects', 6],
    ['handlebar view at night', 3],
  ] as const)('the code stays legible: %s', (light, minimum) => {
    const shade = lighting[light];
    expect(
      contrast(
        shade(rgb(exhibitColours.lettering)),
        shade(rgb(exhibitColours.band)),
      ),
    ).toBeGreaterThanOrEqual(minimum);
  });

  test.each([
    ['day', 7],
    ['top view at night', 3.5],
    ['handlebar view at night', 2.8],
  ] as const)('the header title stays legible: %s', (light, minimum) => {
    const shade = lighting[light];
    expect(
      contrast(
        shade(rgb(exhibitColours.title)),
        shade(rgb(exhibitColours.paper)),
      ),
    ).toBeGreaterThanOrEqual(minimum);
  });

  test('uses only colours of the project palette', () => {
    const palette = readFileSync('assets/palette.hex', 'utf8')
      .split(/\s+/)
      .filter(Boolean);
    for (const colour of Object.values(exhibitColours))
      expect(palette, colour).toContain(colour);
  });
});
