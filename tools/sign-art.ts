import { Tile } from './sprite-art.ts';

// Every colour comes from assets/palette.hex.
const paper = 0xf4f4f4;
const red = 0xe43b44;
const amber = 0xfeae34;
const lamp = 0xffcd75;
const green = 0x38b764;
const blue = 0x3b5dc9;
const ink = 0x1a1c2c;
const road = 0x566c86;
const wine = 0xb13e53;

export const signSize = 64;
/** The plate hangs right under the sign in combined quiz pictures. */
export const plateHeight: Readonly<Record<string, number>> = { 'T-22': 30 };

type Point = readonly [number, number];

function fill(
  tile: Tile,
  inside: (x: number, y: number) => boolean,
  color: number,
) {
  for (let y = 0; y < tile.image.height; y++)
    for (let x = 0; x < tile.image.width; x++)
      if (inside(x, y)) tile.rect(x, y, 1, 1, color);
}

function polygon(tile: Tile, points: readonly Point[], color: number) {
  fill(
    tile,
    (x, y) => {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]!;
        const [xj, yj] = points[j]!;
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      return inside;
    },
    color,
  );
}

function segment(
  tile: Tile,
  [ax, ay]: Point,
  [bx, by]: Point,
  radius: number,
  color: number,
) {
  const length = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
  fill(
    tile,
    (x, y) => {
      const t = Math.max(
        0,
        Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length),
      );
      return (
        Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= radius
      );
    },
    color,
  );
}

function path(
  tile: Tile,
  points: readonly Point[],
  radius: number,
  color: number,
) {
  for (let i = 1; i < points.length; i++)
    segment(tile, points[i - 1]!, points[i]!, radius, color);
}

function disc(tile: Tile, x: number, y: number, radius: number, color: number) {
  for (let row = -radius; row <= radius; row++) {
    const half = Math.floor(Math.sqrt(radius ** 2 - row ** 2));
    tile.rect(x - half, y + row, 2 * half + 1, 1, color);
  }
}

function ring(
  tile: Tile,
  x: number,
  y: number,
  radius: number,
  width: number,
  color: number,
) {
  fill(
    tile,
    (px, py) => Math.abs(Math.hypot(px - x, py - y) - radius) <= width / 2,
    color,
  );
}

function triangle(
  tile: Tile,
  tip: number,
  base: number,
  half: number,
  color: number,
) {
  const step = Math.sign(base - tip);
  for (let y = tip; y !== base + step; y += step) {
    const width = Math.round((half * (y - tip)) / (base - tip));
    tile.rect(32 - width, y, width * 2 + 1, 1, color);
  }
}

function diamond(tile: Tile, radius: number, color: number) {
  for (let y = -radius; y <= radius; y++) {
    const half = radius - Math.abs(y);
    tile.rect(32 - half, 32 + y, 2 * half + 1, 1, color);
  }
}

/** Arrow head pointing from `from` towards `tip`. */
function head(
  tile: Tile,
  from: Point,
  tip: Point,
  half: number,
  color: number,
) {
  const length = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
  const [nx, ny] = [-(tip[1] - from[1]) / length, (tip[0] - from[0]) / length];
  polygon(
    tile,
    [
      tip,
      [from[0] + nx * half, from[1] + ny * half],
      [from[0] - nx * half, from[1] - ny * half],
    ],
    color,
  );
}

function strike(tile: Tile, from: Point, to: Point, width: number) {
  segment(tile, from, to, width / 2 + 2, paper);
  segment(tile, from, to, width / 2, red);
}

function bicycle(
  tile: Tile,
  y: number,
  color: number,
  background: number,
  size = 1,
  x = 32,
) {
  const at = (dx: number) => x + Math.round(dx * size);
  const row = (dy: number) => y + Math.round(dy * size);
  const wheel = Math.round(7 * size);
  for (const dx of [-12, 12]) {
    disc(tile, at(dx), row(4), wheel, color);
    disc(
      tile,
      at(dx),
      row(4),
      Math.min(Math.round(5 * size), wheel - 1),
      background,
    );
  }
  const line = (fromX: number, dy: number, toX: number, toY: number) =>
    tile.line(at(fromX), row(dy), at(toX), row(toY), color, size >= 1 ? 2 : 1);
  line(-12, 4, -5, -6);
  line(-5, -6, 2, 4);
  line(2, 4, -12, 4);
  line(2, 4, 8, -5);
  line(8, -9, 12, 4);
  line(8, -9, 12, -9);
  line(-8, -7, -3, -7);
}

/** Walking figure, `top` is the top of the head, height ≈ 26 × size. */
function walker(
  tile: Tile,
  x: number,
  top: number,
  color: number,
  size = 1,
  facing = 1,
) {
  const p = (dx: number, dy: number): Point => [
    x + dx * size * facing,
    top + dy * size,
  ];
  const limb = Math.max(1.2, 1.6 * size);
  fill(
    tile,
    (px, py) => Math.hypot(px - p(1, 3)[0], py - p(1, 3)[1]) <= 3 * size,
    color,
  );
  segment(tile, p(0, 7), p(-1, 16), limb + 0.4, color);
  path(tile, [p(0, 8), p(-4, 12), p(-5, 16)], limb, color);
  path(tile, [p(0, 8), p(4, 11), p(6, 14)], limb, color);
  path(tile, [p(-1, 16), p(-5, 21), p(-8, 25)], limb, color);
  path(tile, [p(-1, 16), p(3, 20), p(5, 25)], limb, color);
}

const glyphs: Record<string, string> = {
  S: '111100111001111',
  T: '111010010010010',
  O: '111101101101111',
  P: '110101110100100',
  N: '110101101101101',
  I: '111010010010111',
  E: '111100110100111',
  Ę: '111100110100111001',
  D: '110101101101110',
  Y: '101101010010010',
  C: '111100100100111',
  Z: '111001010100111',
  A: '010101111101101',
  R: '110101110101101',
  F: '111100110100100',
  G: '111100101101111',
  W: '101101101111101',
  '0': '111101101101111',
  '3': '111001011001111',
  ' ': '000000000000000',
};

function lettering(
  tile: Tile,
  label: string,
  top: number,
  size: number,
  color: number,
) {
  const left = Math.floor((64 - (4 * label.length - 1) * size) / 2);
  for (const [index, char] of [...label].entries()) {
    for (const [pixel, value] of [...glyphs[char]!].entries())
      if (value === '1')
        tile.rect(
          left + (4 * index + (pixel % 3)) * size,
          top + Math.floor(pixel / 3) * size,
          size,
          size,
          color,
        );
  }
}

function child(tile: Tile, x: number, y: number, facing: number) {
  disc(tile, x, y, 2, ink);
  tile.line(x, y + 3, x, y + 10, ink, 2);
  tile.line(x, y + 5, x + 4 * facing, y + 7, ink, 2);
  tile.line(x, y + 10, x - 3, y + 15, ink, 2);
  tile.line(x, y + 10, x + 3, y + 15, ink, 2);
}

function signalHousing(tile: Tile) {
  tile.rect(21, 3, 22, 58, road);
  tile.rect(23, 5, 18, 54, ink);
}

// Sign plates shared by the categories of the regulation.
function warning(tile: Tile) {
  triangle(tile, 4, 54, 29, red);
  triangle(tile, 13, 49, 21, amber);
}

function prohibition(tile: Tile) {
  disc(tile, 32, 32, 27, red);
  disc(tile, 32, 32, 21, paper);
}

function mandatory(tile: Tile) {
  disc(tile, 32, 32, 27, paper);
  disc(tile, 32, 32, 25, blue);
}

function information(tile: Tile) {
  tile.rect(5, 5, 54, 54, paper);
  tile.rect(7, 7, 50, 50, blue);
}

function asphalt(tile: Tile) {
  tile.rect(4, 4, 56, 56, road);
}

function curve(tile: Tile, side: number) {
  const x = (dx: number) => 32 + dx * side;
  path(
    tile,
    [
      [x(-4), 47],
      [x(-4), 36],
      [x(-3), 32],
      [x(0), 29],
      [x(4), 28],
    ],
    2,
    ink,
  );
  head(tile, [x(3), 28], [x(12), 28], 5, ink);
}

function turnArrow(tile: Tile, side: number) {
  const x = (dx: number) => 32 + dx * side;
  path(
    tile,
    [
      [x(-6), 48],
      [x(-6), 26],
      [x(4), 26],
    ],
    3,
    paper,
  );
  head(tile, [x(3), 26], [x(17), 26], 9, paper);
}

function roundabout(
  tile: Tile,
  x: number,
  y: number,
  radius: number,
  color: number,
) {
  ring(tile, x, y, radius, radius / 4, color);
  for (let i = 0; i < 3; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 3;
    const [cx, cy] = [
      x + radius * Math.cos(angle),
      y + radius * Math.sin(angle),
    ];
    // Seen from above the traffic circles counter-clockwise.
    const [tx, ty] = [Math.sin(angle), -Math.cos(angle)];
    head(
      tile,
      [cx - tx, cy - ty],
      [cx + tx * radius * 0.45, cy + ty * radius * 0.45],
      radius * 0.4,
      color,
    );
  }
}

function tram(
  tile: Tile,
  x: number,
  y: number,
  color: number,
  background: number,
) {
  // Side view, `y` is the rail level.
  tile.rect(x - 15, y - 15, 30, 12, color);
  tile.rect(x - 12, y - 13, 24, 4, background);
  for (const dx of [-5, 1, 7]) tile.rect(x + dx, y - 13, 1, 4, color);
  path(
    tile,
    [
      [x - 4, y - 16],
      [x + 1, y - 21],
      [x + 5, y - 17],
    ],
    0.8,
    color,
  );
  tile.rect(x - 5, y - 22, 11, 1, color);
  for (const dx of [-9, 9]) disc(tile, x + dx, y - 2, 2, color);
}

function bus(
  tile: Tile,
  x: number,
  y: number,
  color: number,
  background: number,
) {
  // Front view, `y` is the road level.
  tile.rect(x - 11, y - 22, 22, 19, color);
  tile.rect(x - 9, y - 20, 18, 8, background);
  tile.rect(x - 8, y - 8, 3, 2, background);
  tile.rect(x + 5, y - 8, 3, 2, background);
  tile.rect(x - 10, y - 3, 4, 3, color);
  tile.rect(x + 6, y - 3, 4, 3, color);
}

function town(tile: Tile) {
  tile.rect(2, 14, 60, 36, paper);
  tile.rect(4, 16, 56, 32, blue);
  // House.
  polygon(
    tile,
    [
      [37, 31],
      [46, 21],
      [55, 31],
    ],
    paper,
  );
  tile.rect(39, 31, 14, 11, paper);
  tile.rect(44, 35, 4, 7, blue);
  // Pedestrian and ball.
  walker(tile, 28, 18, paper, 0.9);
  disc(tile, 34, 41, 2, paper);
  // Car.
  tile.rect(7, 36, 15, 5, paper);
  tile.rect(10, 32, 8, 5, paper);
  tile.rect(11, 33, 6, 3, blue);
  for (const x of [10, 19]) disc(tile, x, 42, 2, paper);
}

function internalRoad(tile: Tile) {
  tile.rect(2, 18, 60, 28, ink);
  tile.rect(3, 19, 58, 26, paper);
  lettering(tile, 'DROGA', 23, 2, ink);
  lettering(tile, 'WEWNĘTRZNA', 36, 1, ink);
}

function pedestrianCrossing(tile: Tile, x: number, top: number, size: number) {
  for (let i = 0; i < 4; i++)
    tile.rect(
      Math.round(x + (i * 4.5 - 8) * size),
      Math.round(top + 21 * size),
      Math.round(2.5 * size),
      Math.round(3 * size),
      ink,
    );
  walker(tile, x, top, ink, size * 0.8);
}

const designs: Record<string, (tile: Tile) => void> = {
  'A-1': (tile) => {
    warning(tile);
    curve(tile, 1);
  },
  'A-2': (tile) => {
    warning(tile);
    curve(tile, -1);
  },
  'A-5': (tile) => {
    warning(tile);
    tile.rect(30, 22, 5, 26, ink);
    tile.rect(21, 34, 23, 5, ink);
  },
  'A-6a': (tile) => {
    warning(tile);
    tile.rect(27, 22, 11, 26, ink);
    tile.rect(22, 35, 21, 3, ink);
  },
  'A-7': (tile) => {
    triangle(tile, 57, 8, 29, red);
    triangle(tile, 48, 13, 21, amber);
  },
  'A-8': (tile) => {
    warning(tile);
    roundabout(tile, 32, 36, 10, ink);
  },
  'A-9': (tile) => {
    warning(tile);
    tile.rect(20, 33, 25, 3, ink);
    tile.rect(20, 40, 25, 3, ink);
    for (const x of [22, 28, 34, 40]) tile.rect(x, 29, 3, 18, ink);
  },
  'A-10': (tile) => {
    warning(tile);
    tile.rect(20, 37, 18, 6, ink);
    tile.rect(33, 29, 9, 14, ink);
    tile.rect(35, 31, 5, 4, amber);
    tile.rect(23, 32, 3, 5, ink);
    tile.rect(18, 43, 25, 2, ink);
    for (const x of [23, 31, 39]) disc(tile, x, 46, 2, ink);
  },
  'A-11a': (tile) => {
    warning(tile);
    tile.rect(17, 44, 31, 3, ink);
    fill(
      tile,
      (x, y) => y < 44 && Math.hypot((x - 32) / 9, (y - 44) / 6) <= 1,
      ink,
    );
  },
  'A-14': (tile) => {
    warning(tile);
    // Worker with a shovel next to a heap of soil.
    walker(tile, 28, 22, ink, 0.85, -1);
    segment(tile, [33, 30], [40, 43], 1, ink);
    polygon(
      tile,
      [
        [38, 45],
        [42, 41],
        [45, 46],
      ],
      ink,
    );
    polygon(
      tile,
      [
        [17, 48],
        [21, 41],
        [26, 48],
      ],
      ink,
    );
  },
  'A-16': (tile) => {
    warning(tile);
    pedestrianCrossing(tile, 32, 23, 1);
  },
  'A-17': (tile) => {
    triangle(tile, 4, 54, 29, red);
    triangle(tile, 13, 49, 21, amber);
    child(tile, 27, 27, 1);
    child(tile, 37, 31, -1);
  },
  'A-21': (tile) => {
    warning(tile);
    tram(tile, 32, 46, ink, amber);
  },
  'A-24': (tile) => {
    warning(tile);
    bicycle(tile, 38, ink, amber, 0.7);
  },
  'A-29': (tile) => {
    warning(tile);
    tile.rect(27, 22, 11, 26, ink);
    disc(tile, 32, 27, 3, red);
    disc(tile, 32, 35, 3, lamp);
    disc(tile, 32, 43, 3, green);
  },
  'A-30': (tile) => {
    warning(tile);
    polygon(
      tile,
      [
        [29, 23],
        [36, 23],
        [34, 40],
        [31, 40],
      ],
      ink,
    );
    disc(tile, 32, 45, 2, ink);
  },
  'B-1': prohibition,
  'B-2': (tile) => {
    disc(tile, 32, 32, 27, red);
    tile.rect(12, 27, 41, 11, paper);
  },
  'B-9': (tile) => {
    prohibition(tile);
    bicycle(tile, 32, ink, paper);
  },
  'B-20': (tile) => {
    for (const [radius, color] of [
      [27, paper],
      [24, red],
      [19, wine],
    ] as const)
      for (let y = -radius; y <= radius; y++) {
        const half = Math.min(
          radius,
          Math.floor(radius * Math.SQRT2) - Math.abs(y),
        );
        tile.rect(32 - half, 32 + y, 2 * half + 1, 1, color);
      }
    lettering(tile, 'STOP', 27, 2, paper);
  },
  'B-33': (tile) => {
    prohibition(tile);
    lettering(tile, '30', 25, 3, ink);
  },
  'B-43': (tile) => {
    tile.rect(6, 3, 52, 58, ink);
    tile.rect(7, 4, 50, 56, paper);
    lettering(tile, 'STREFA', 8, 2, ink);
    disc(tile, 32, 39, 17, red);
    disc(tile, 32, 39, 13, paper);
    lettering(tile, '30', 34, 2, ink);
  },
  'C-2': (tile) => {
    mandatory(tile);
    turnArrow(tile, 1);
  },
  'C-4': (tile) => {
    mandatory(tile);
    turnArrow(tile, -1);
  },
  'C-5': (tile) => {
    mandatory(tile);
    tile.rect(29, 28, 7, 21, paper);
    head(tile, [32, 30], [32, 13], 10, paper);
  },
  'C-9': (tile) => {
    mandatory(tile);
    segment(tile, [20, 20], [37, 37], 3, paper);
    head(tile, [35, 35], [47, 47], 9, paper);
  },
  'C-12': (tile) => {
    mandatory(tile);
    roundabout(tile, 32, 32, 14, paper);
  },
  'C-13': (tile) => {
    mandatory(tile);
    bicycle(tile, 32, paper, blue);
  },
  'C-13a': (tile) => {
    mandatory(tile);
    bicycle(tile, 32, paper, blue);
    segment(tile, [13, 51], [51, 13], 2.5, red);
  },
  'C-16': (tile) => {
    mandatory(tile);
    walker(tile, 33, 16, paper, 1.25);
  },
  'C-13/C-16': (tile) => {
    disc(tile, 32, 32, 27, paper);
    disc(tile, 32, 32, 25, blue);
    bicycle(tile, 20, paper, blue, 0.65);
    tile.rect(8, 30, 49, 3, paper);
    disc(tile, 32, 38, 3, paper);
    tile.line(32, 41, 31, 48, paper, 3);
    tile.line(33, 42, 37, 46, paper, 2);
    tile.line(31, 48, 27, 53, paper, 2);
    tile.line(31, 48, 34, 53, paper, 2);
  },
  'D-15': (tile) => {
    information(tile);
    tile.rect(15, 13, 34, 38, paper);
    bus(tile, 32, 45, ink, paper);
  },
  'D-1': (tile) => {
    diamond(tile, 29, ink);
    diamond(tile, 28, paper);
    diamond(tile, 21, amber);
  },
  'D-2': (tile) => {
    diamond(tile, 29, ink);
    diamond(tile, 28, paper);
    diamond(tile, 21, amber);
    fill(
      tile,
      (x, y) =>
        Math.abs(x - 32) + Math.abs(y - 32) <= 27 &&
        Math.abs(((x + 64 - y) % 9) - 4) <= 0.5,
      ink,
    );
  },
  'D-3': (tile) => {
    tile.rect(12, 3, 40, 58, paper);
    tile.rect(14, 5, 36, 54, blue);
    tile.rect(29, 26, 7, 27, paper);
    head(tile, [32, 28], [32, 10], 11, paper);
  },
  'D-6': (tile) => {
    information(tile);
    triangle(tile, 11, 53, 22, paper);
    pedestrianCrossing(tile, 32, 26, 0.85);
  },
  'D-6a': (tile) => {
    information(tile);
    triangle(tile, 11, 53, 22, paper);
    bicycle(tile, 42, ink, paper, 0.6);
  },
  'D-6b': (tile) => {
    tile.rect(1, 13, 62, 38, paper);
    tile.rect(3, 15, 58, 34, blue);
    for (const x of [17, 47]) {
      for (let y = 17; y <= 47; y++) {
        const half = Math.round((13 * (y - 17)) / 30);
        tile.rect(x - half, y, 2 * half + 1, 1, paper);
      }
    }
    walker(tile, 17, 29, ink, 0.6);
    bicycle(tile, 41, ink, paper, 0.38, 47);
  },
  'D-17': (tile) => {
    information(tile);
    tile.rect(15, 13, 34, 38, paper);
    tram(tile, 32, 44, ink, paper);
  },
  'D-40': town,
  'D-41': (tile) => {
    town(tile);
    strike(tile, [4, 48], [60, 16], 4);
  },
  'D-46': internalRoad,
  'D-47': (tile) => {
    internalRoad(tile);
    segment(tile, [4, 44], [60, 20], 1, red);
  },
  'T-22': (tile) => {
    tile.rect(4, 0, 56, 30, paper);
    tile.rect(5, 1, 54, 28, ink);
    tile.rect(6, 2, 52, 26, paper);
    lettering(tile, 'NIE DOTYCZY', 4, 1, ink);
    bicycle(tile, 19, ink, paper, 0.6);
  },
  'G-1a': (tile) => {
    tile.rect(23, 2, 18, 60, ink);
    tile.rect(24, 3, 16, 58, paper);
    for (const y of [12, 28, 44])
      fill(
        tile,
        (x, py) => x >= 24 && x < 40 && Math.abs(py - y + (x - 32) * 0.6) <= 3,
        red,
      );
  },
  'G-3': (tile) => {
    const arms: readonly (readonly [Point, Point])[] = [
      [
        [6, 16],
        [58, 48],
      ],
      [
        [58, 16],
        [6, 48],
      ],
    ];
    // White arms with a red border, drawn in layers so the crossing stays white.
    for (const [radius, color] of [
      [6, ink],
      [5, red],
      [3, paper],
    ] as const)
      for (const [from, to] of arms) segment(tile, from, to, radius, color);
  },
  'P-10': (tile) => {
    asphalt(tile);
    for (const x of [8, 20, 32, 44]) tile.rect(x, 10, 7, 44, paper);
  },
  'P-11': (tile) => {
    asphalt(tile);
    tile.rect(4, 12, 56, 40, red);
    for (const y of [12, 49])
      for (let x = 6; x < 60; x += 7) tile.rect(x, y, 4, 3, paper);
  },
  'P-12': (tile) => {
    asphalt(tile);
    tile.rect(4, 26, 56, 9, paper);
    tile.rect(30, 40, 4, 20, paper);
  },
  'P-13': (tile) => {
    asphalt(tile);
    // The tips point at the rider who has to give way.
    for (let x = 10; x < 56; x += 11)
      polygon(
        tile,
        [
          [x - 4, 26],
          [x + 4, 26],
          [x, 38],
        ],
        paper,
      );
  },
  'P-23': (tile) => {
    asphalt(tile);
    bicycle(tile, 32, paper, road, 1.2);
  },
  'S-1': (tile) => {
    signalHousing(tile);
    disc(tile, 32, 14, 7, road);
    disc(tile, 32, 32, 7, amber);
    disc(tile, 32, 50, 7, road);
  },
  'S-2': (tile) => {
    signalHousing(tile);
    disc(tile, 32, 14, 7, red);
    disc(tile, 32, 32, 7, road);
    disc(tile, 32, 50, 7, road);
    tile.rect(43, 41, 20, 18, road);
    tile.rect(43, 43, 18, 14, ink);
    tile.line(45, 50, 57, 50, green, 2);
    tile.line(52, 46, 57, 50, green, 2);
    tile.line(57, 50, 52, 54, green, 2);
  },
  'S-6': (tile) => {
    tile.rect(16, 3, 32, 58, road);
    tile.rect(18, 5, 28, 54, ink);
    for (const [y, color] of [
      [15, red],
      [32, road],
      [49, road],
    ] as const)
      bicycle(tile, y, color, ink, 0.6);
  },
  'S-7': (tile) => {
    tile.rect(16, 6, 32, 52, road);
    tile.rect(18, 8, 28, 48, ink);
    // Red lit: pedestrian and bicycle together, green unlit below.
    walker(tile, 26, 10, red, 0.6);
    bicycle(tile, 20, red, ink, 0.35, 38);
    walker(tile, 26, 34, road, 0.6);
    bicycle(tile, 44, road, ink, 0.35, 38);
  },
};

export function signArt() {
  return Object.entries(designs).map(([code, draw]) => {
    const tile = new Tile(signSize, plateHeight[code] ?? signSize);
    draw(tile);
    return [code, tile.image] as const;
  });
}
