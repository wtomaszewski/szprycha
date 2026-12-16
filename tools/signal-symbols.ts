// Pixel rectangles relative to the centre of a lamp, shared by Phaser and Canvas.
type Rect = readonly [number, number, number, number];
const ring: readonly Rect[] = [
  [-2, -2, 4, 1],
  [-2, 1, 4, 1],
  [-2, -1, 1, 2],
  [1, -1, 1, 2],
];
export const symbols = {
  red: [[-2, -1, 4, 2]],
  yellow: [
    [-1, -3, 2, 3],
    [-1, 1, 2, 1],
  ],
  green: ring,
  boldRing: [
    [-3, -3, 6, 2],
    [-3, 1, 6, 2],
    [-3, -1, 2, 2],
    [1, -1, 2, 2],
  ],
  'flashing-green': [...ring, [-4, -1, 1, 2], [3, -1, 1, 2]],
  left: [
    [-3, -1, 6, 2],
    [-2, -2, 1, 4],
    [-1, -3, 1, 2],
    [-1, 1, 1, 2],
  ],
  right: [
    [-3, -1, 6, 2],
    [1, -2, 1, 4],
    [0, -3, 1, 2],
    [0, 1, 1, 2],
  ],
} as const satisfies Record<string, readonly Rect[]>;
