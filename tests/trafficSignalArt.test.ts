import type { GameObjects } from 'phaser';
import { describe, expect, it } from 'vitest';
import { symbols } from '../tools/signal-symbols';
import {
  drawCrossingSignal,
  drawLaneSignal,
} from '../src/render/TrafficSignalArt';

function recording() {
  let fill = 0;
  let stroke = 0;
  const lenses: [number, number, number, number][] = [];
  const lines: [number, number, number, number, number][] = [];
  const boxes: number[][] = [];
  const graphics = {
    fillStyle(color: number) {
      fill = color;
      return this;
    },
    fillRect(...rect: number[]) {
      boxes.push([...rect, fill]);
      return this;
    },
    fillCircle(x: number, y: number, radius: number) {
      lenses.push([x, y, radius, fill]);
      return this;
    },
    lineStyle(_width: number, color: number) {
      stroke = color;
      return this;
    },
    lineBetween(x: number, y: number, toX: number, toY: number) {
      lines.push([x, y, toX, toY, stroke]);
      return this;
    },
    strokeCircle(x: number, y: number, radius: number) {
      lenses.push([x, y, radius, stroke]);
      return this;
    },
  };
  return {
    art: graphics as unknown as GameObjects.Graphics,
    lenses,
    lines,
    boxes,
  };
}

describe('traffic signal artwork', () => {
  it.each([
    ['red', 0, 0xf04a4b],
    ['yellow', 1, 0xfeae34],
    ['green', 2, 0xa7f070],
    ['arrow', 0, 0xf04a4b],
    ['off', -1, 0],
  ] as const)('draws the S-1 lamps for %s', (phase, active, color) => {
    const { art, lenses } = recording();
    drawLaneSignal(art, 0, 0, phase, 'S-1');
    expect(lenses).toEqual(
      [-7, 0, 7].map((y, i) =>
        i === active ? [0, y, 3.5, color] : [0, y, 2.5, 0x333c57],
      ),
    );
  });

  it('lights red and yellow together on S-1', () => {
    const { art, lenses } = recording();
    drawLaneSignal(art, 0, 0, 'red-yellow', 'S-1');
    expect(lenses).toEqual([
      [0, -7, 3.5, 0xf04a4b],
      [0, 0, 3.5, 0xfeae34],
      [0, 7, 2.5, 0x333c57],
    ]);
  });

  it.each([
    [0, false, 0xa7f070],
    [0.25, false, 0x566c86],
    [0.5, false, 0xa7f070],
    [0.25, true, 0xa7f070],
  ] as const)(
    'draws flashing green at %ss with reduced effects %s',
    (lightAt, reducedEffects, color) => {
      const { art, lenses, lines } = recording();
      drawCrossingSignal(
        art,
        0,
        0,
        'flashing-green',
        true,
        lightAt,
        reducedEffects,
      );
      expect(lenses).toEqual([[0, -3, 2, color]]);
      expect(lines).toHaveLength(5);
      expect(lines.map((line) => line[4])).toEqual(Array(5).fill(color));
    },
  );

  it.each(['left', 'right'] as const)(
    'lights the %s S-2 arrow only in its phase',
    (kind) => {
      const { art, lines, lenses } = recording();
      for (const phase of [
        'red',
        'red-yellow',
        'yellow',
        'green',
        'off',
      ] as const)
        drawLaneSignal(art, 0, 0, phase, kind);
      expect(lines).toEqual([]);
      expect(lenses).toEqual([]);

      drawLaneSignal(art, 0, 0, 'arrow', kind);
      const tip = kind === 'left' ? -4 : 4;
      expect(lines).toEqual([
        [-tip, 0, tip, 0, 0xa7f070],
        [tip, 0, 0, -4, 0xa7f070],
        [tip, 0, 0, 4, 0xa7f070],
      ]);
    },
  );

  it.each([false, true])(
    'distinguishes closed, open and dark heads at crossings (pedestrian: %s)',
    (pedestrian) => {
      const closed = recording();
      drawCrossingSignal(closed.art, 0, 0, 'red', pedestrian, 0, false);
      expect(closed.lines[0]).toEqual([-5, -6, 5, -6, 0xf04a4b]);
      expect(closed.lenses.every((lens) => lens[3] === 0xf04a4b)).toBe(true);

      const open = recording();
      drawCrossingSignal(open.art, 0, 0, 'green', pedestrian, 0, false);
      expect(open.lines).toHaveLength(closed.lines.length - 1);
      expect(open.lenses.every((lens) => lens[3] === 0xa7f070)).toBe(true);

      const dark = recording();
      drawCrossingSignal(dark.art, 0, 0, 'off', pedestrian, 0, false);
      expect(dark.lines).toEqual([]);
      expect(dark.lenses).toEqual([]);
    },
  );
});

describe('optional signal symbols', () => {
  it.each([
    ['red', [[-2, -11, 4, 2]]],
    [
      'yellow',
      [
        [-1, -3, 2, 3],
        [-1, 1, 2, 1],
      ],
    ],
    [
      'red-yellow',
      [
        [-2, -11, 4, 2],
        [-1, -3, 2, 3],
        [-1, 1, 2, 1],
      ],
    ],
    [
      'green',
      [
        [-3, 6, 6, 2],
        [-3, 12, 6, 2],
        [-4, 8, 2, 4],
        [2, 8, 2, 4],
      ],
    ],
    ['arrow', [[-2, -11, 4, 2]]],
    ['off', []],
  ] as const)('marks only lit S-1 lenses for %s', (phase, marks) => {
    for (const enabled of [false, true]) {
      const { art, boxes } = recording();
      drawLaneSignal(art, 0, 0, phase, 'S-1', enabled);
      if (enabled && phase === 'green')
        expect(boxes.slice(2).every((rect) => rect[4] === 0xa7f070)).toBe(true);
      expect(boxes.slice(2).map((rect) => rect.slice(0, 4))).toEqual(
        enabled ? marks : [],
      );
    }
  });
  it.each(['left', 'right'] as const)(
    'keeps the direction of the %s arrow',
    (direction) => {
      for (const enabled of [false, true]) {
        const { art, boxes, lines } = recording();
        drawLaneSignal(art, 0, 0, 'arrow', direction, enabled);
        if (enabled)
          expect(boxes.at(-1)?.[0]).toBe(direction === 'left' ? -2 : 0);
        else expect(lines[0]?.[2]).toBe(direction === 'left' ? -4 : 4);
      }
    },
  );
  it.each([
    ['off', 0],
    ['red', 1],
    ['green', 4],
    ['flashing-green', 6],
  ] as const)(
    'distinguishes %s for pedestrians and cyclists',
    (phase, count) => {
      for (const pedestrian of [true, false])
        for (const enabled of [true, false]) {
          const { art, boxes } = recording();
          drawCrossingSignal(art, 0, 0, phase, pedestrian, 0, true, enabled);
          expect(boxes.filter((rect) => rect[4] === 0xf4f4f4)).toHaveLength(
            enabled ? count : 0,
          );
        }
    },
  );
});

it.each([1, 2, 4, 8, 16])(
  'keeps distinct signal silhouettes at texture scale %i',
  (scale) => {
    function mask(symbol: keyof typeof symbols) {
      const rows = Array.from({ length: 10 * scale }, () =>
        Array<string>(10 * scale).fill('.'),
      );
      for (const [x, y, w, h] of symbols[symbol]) {
        for (let row = (5 + y) * scale; row < (5 + y + h) * scale; row++)
          rows[row]!.fill('#', (5 + x) * scale, (5 + x + w) * scale);
      }
      return rows.map((row) => row.join(''));
    }
    const phases = ['red', 'yellow', 'green', 'flashing-green'] as const;
    expect(new Set(phases.map((phase) => mask(phase).join(''))).size).toBe(
      phases.length,
    );
    for (const symbol of ['green', 'flashing-green', 'boldRing'] as const) {
      const rows = mask(symbol);
      for (let i = 3 * scale; i < 7 * scale; i++) {
        expect(rows[i]!.slice(3 * scale - 1, 7 * scale + 1)).toBe(
          '#' + '.'.repeat(4 * scale) + '#',
        );
        expect(rows[3 * scale - 1]![i]).toBe('#');
        expect(rows[7 * scale]![i]).toBe('#');
      }
    }
  },
);
