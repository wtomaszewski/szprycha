import {
  roadSignalTiming,
  sideArrowTiming,
  parallelCrossingTiming,
  transversePedestrianTiming,
  trainingPhaseOffset,
} from './signal-timing.ts';
import { tiledMap } from './tiled-map.ts';
import { tileTerrain, type Surface } from './tile-terrain.ts';
import { tiles } from '../src/render/artFrames.ts';
import { otherSide, sides } from '../src/rules/world/LaneGraph.ts';
import { sideVector, type Side } from '../src/rules/world/WorldModel.ts';

const columns = [12, 38, 64];
const rows = [16, 40];
const width = 80,
  height = 60;
// Four merge points replace the south-east equal junction. Keep the
// existing 96 px approach lanes, with a narrower single circulating lane.
const ring = { x: 2144, y: 1376, radius: 144, half: 64, edge: 224 };
const inset = ring.radius + ring.half - 96;
const surfaces: Surface[] = [],
  markings: number[] = [];
for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++) {
    if (
      Math.abs(x * 32 + 16 - ring.x) < ring.edge &&
      Math.abs(y * 32 + 16 - ring.y) < ring.edge
    ) {
      surfaces.push('asphalt');
      markings.push(0);
      continue;
    }
    // The school street splits into a signed alley and a two-way cycle bypass.
    if (x >= 18 && x < 38 && y >= 1 && y < 6) {
      const fork = x < 22 || x >= 34;
      surfaces.push(y >= 4 ? 'bike' : fork || y < 3 ? 'cobble' : 'grass');
      markings.push(0);
      continue;
    }
    if (x < 12 && y >= 40 && y < 46) {
      surfaces.push(y === 40 ? 'bike' : 'asphalt');
      markings.push(y === 41 ? tiles.solidHorizontal : 0);
      continue;
    }
    if (x === 44 && y >= 48) {
      surfaces.push('gravel');
      markings.push(0);
      continue;
    }
    const vertical = columns.some((a) => x >= a && x < a + 6);
    const horizontal = rows.some((a) => y >= a && y < a + 6);
    const sidewalk =
      (x === 45 && y >= 48) ||
      [11, 18, 37, 44, 63, 70].includes(x) ||
      [15, 22, 39, 46].includes(y) ||
      (y === 47 && x >= 46 && x < 62);
    const cycleway = x === 19 && y >= 22 && y < 40;
    const aidYard = x >= 20 && x < 34 && y >= 56 && y < 59;
    // #329: paved forecourt between the street sidewalk and the south school door.
    const schoolYard = x >= 26 && x < 30 && y >= 47 && y < 50;
    const workshopYard = x >= 55 && x < 61 && y >= 27 && y < 34;
    const gravelYard = x >= 22 && x < 25 && y >= 27 && y < 29;
    const shared = x >= 20 && x < 37 && y >= 12 && y < 14;
    const residential = x >= 45 && x < 63 && y >= 2 && y < 5;
    const internal = x >= 34 && x < 36 && y >= 47;
    surfaces.push(
      residential || internal
        ? 'cobble'
        : shared
          ? 'sidewalk'
          : vertical || horizontal
            ? 'asphalt'
            : cycleway
              ? 'bike'
              : workshopYard || aidYard
                ? 'cobble'
                : gravelYard
                  ? 'gravel'
                  : sidewalk || schoolYard
                    ? 'sidewalk'
                    : 'grass',
    );
    const nearJunction = vertical
      ? rows.some((row) => y === row - 1 || y === row + 6)
      : columns.some((col) => x === col - 1 || x === col + 6);
    markings.push(
      vertical && !horizontal && [15, 41, 67].includes(x)
        ? nearJunction
          ? tiles.solidVertical
          : tiles.dashVertical
        : horizontal && !vertical && [19, 43].includes(y)
          ? nearJunction
            ? tiles.solidHorizontal
            : tiles.dashHorizontal
          : 0,
    );
  }
const { rect, polyline, objectLayer, write } = tiledMap(width, height);
const blocks = [
  rect('workshop', 640, 768, 160, 96, {
    height: 2,
    roof: 'felt',
    wall: 'concrete',
    landmarkId: 'workshop',
  }),
  rect('school', 736, 192, 256, 160, { height: 4, roof: 'tile', wall: 'sand' }),
  rect('block-west', 160, 800, 160, 256, {
    height: 7,
    roof: 'felt',
    wall: 'plaster',
  }),
  rect('block-north', 64, 192, 224, 192, {
    height: 5,
    roof: 'roof',
    wall: 'wall',
  }),
  rect('tower', 1600, 800, 128, 160, {
    height: 14,
    roof: 'roof',
    wall: 'wall',
  }),
  rect('block-east', 1792, 192, 160, 256, {
    height: 8,
    roof: 'roof',
    wall: 'wall',
  }),
  rect('south-school', 736, 1600, 256, 160, {
    height: 3,
    roof: 'roof',
    wall: 'wall',
  }),
  rect('south-east', 1696, 1600, 256, 128, {
    height: 5,
    roof: 'roof',
    wall: 'wall',
  }),
];
for (const [size, floors] of [
  [192, 4],
  [128, 10],
  [80, 18],
  [40, 26],
  [8, 32],
]) {
  blocks.push(
    rect(
      'palace-tier-' + floors,
      928 - size! / 2,
      1024 - size! / 2,
      size!,
      size!,
      {
        height: floors!,
        roof: 'roof',
        wall: 'wall',
        landmarkId: 'palace-test',
      },
    ),
  );
}
// Curbs leave wide lowered sections at each crossing. Raised curbs slow riding; lowered sections have no resistance.
const curbs = [];
for (const x of [384, 576, 1216, 1408, 2048, 2240])
  for (const [a, b] of [
    [32, 448],
    [768, 1184],
    [1568, 1888],
  ]) {
    if (x === 1408 && a === 1568) continue; // flush with the shoulder
    const schoolEntrance = a === 32 && (x === 576 || x === 1216);
    const start = schoolEntrance
      ? 192
      : x >= 2048 && a === 1568
        ? ring.y + ring.edge
        : a!;
    const end = x >= 2048 && b === 1184 ? ring.y - ring.edge : b!;
    const gap =
      a === 32
        ? x === 1216
          ? [384, 448]
          : x === 1408 || x === 2048
            ? [64, 160]
            : undefined
        : undefined;
    const curb = (from: number, to: number) =>
      curbs.push(rect('curb', x - 3, from, 6, to - from, { kind: 'curb' }));
    if (gap) {
      curb(start, gap[0]!);
      if (gap[1]! < end) curb(gap[1]!, end);
    } else curb(start, end);
  }
for (const y of [512, 704, 1280, 1472])
  for (const [a, b] of [
    [32, 320],
    [640, 1152],
    [1472, 1984],
    [y <= 704 ? 2392 : 2352, 2528],
  ]) {
    const start = y >= 1280 && a === 2352 ? ring.x + ring.edge : a!;
    const end = y >= 1280 && b === 1984 ? ring.x - ring.edge : b!;
    if (y === 1472 && a === 640)
      curbs.push(rect('curb', start, y - 3, 1088 - start, 6, { kind: 'curb' }));
    else
      curbs.push(rect('curb', start, y - 3, end - start, 6, { kind: 'curb' }));
  }
objectLayer('blocks', blocks);
for (let strip = -5; strip <= 5; strip++) {
  const dy = strip * 16;
  const half = Math.floor(Math.sqrt(88 ** 2 - dy ** 2));
  curbs.push(
    rect(`rondo-wyspa-${strip}`, ring.x - half, ring.y + dy - 8, 2 * half, 16, {
      kind: 'wall',
    }),
  );
}
objectLayer('collisions', curbs);
objectLayer('spawns', [
  rect('player', 512, 1024, 0, 0),
  rect('cyclist-roadway', 432, 0, 0, 0, {
    kind: 'roadway_cyclist',
    lane: 'equal-N',
  }),
]);
const pois = [rect('workshop', 688, 896, 0, 0)];
objectLayer('pois', pois);
objectLayer('traffic_islands', [
  rect('rondo-wyspa', ring.x - 93, ring.y - 93, 186, 186, {
    road_radius: ring.edge,
    corner_radius: 76,
  }),
]);
const zones = [
  rect(
    'rondo',
    ring.x - ring.edge,
    ring.y - ring.edge,
    ring.edge * 2,
    ring.edge * 2,
    { kind: 'roadway' },
  ),
  rect('aid-yard', 640, 1792, 448, 96, { kind: 'park_path' }),
  rect('school-yard', 832, 1504, 128, 96, { kind: 'sidewalk', width_m: 3 }),
  rect('school-alley', 704, 32, 384, 64, { kind: 'no_bikes' }),
  rect('school-bypass', 576, 128, 640, 64, { kind: 'bike_path' }),
  rect('school-fork-west', 576, 32, 128, 96, { kind: 'roadway' }),
  rect('school-fork-east', 1088, 32, 128, 96, { kind: 'roadway' }),
  rect('one-way', 0, 1280, 384, 192, { kind: 'roadway', direction: 'E' }),
  rect('contraflow', 0, 1280, 384, 32, { kind: 'bike_lane', direction: 'W' }),
  rect('south-shoulder', 1408, 1536, 32, 384, {
    kind: 'shoulder',
    direction: 'N',
    shoulderUsable: true,
  }),
  rect('south-footpath', 1440, 1536, 32, 384, {
    kind: 'sidewalk',
    width_m: 1.5,
  }),
  rect('school-path', 640, 384, 544, 64, { kind: 'shared_path' }),
  rect('residential', 1440, 64, 576, 96, {
    kind: 'living_zone',
    speedLimit: 20,
  }),
  ...columns.map((x) =>
    rect(`road-ns-${x}`, x * 32, 0, 192, 1920, { kind: 'roadway' }),
  ),
  ...rows.map((y) =>
    rect(`road-ew-${y}`, 0, y * 32, 2560, 192, { kind: 'roadway' }),
  ),
  ...columns.flatMap((x) =>
    [x - 1, x + 6].map((side) =>
      rect(`sidewalk-ns-${side}`, side * 32, 0, 32, side === 44 ? 1536 : 1920, {
        kind: 'sidewalk',
        width_m: 1.5,
        speedLimit: 50,
      }),
    ),
  ),
  ...rows.flatMap((y) =>
    [y - 1, y + 6].map((side) =>
      rect(`sidewalk-ew-${side}`, 0, side * 32, 2560, 32, {
        kind: 'sidewalk',
        width_m: 1.5,
        speedLimit: 50,
      }),
    ),
  ),
  rect('sidewalk-wide', 1472, 1472, 448, 64, {
    kind: 'sidewalk',
    width_m: 3,
    speedLimit: 60,
  }),
  rect('ddr-west-north', 608, 0, 32, 512, {
    kind: 'bike_path',
    direction: 'N',
  }),
  rect('ddr-west-south', 608, 1472, 32, 448, {
    kind: 'bike_path',
    direction: 'N',
  }),
  rect('bike-lane-top', 0, 520, 2560, 22, {
    kind: 'bike_lane',
    direction: 'W',
  }),
  rect('ddr-west', 608, 704, 32, 576, { kind: 'bike_path', direction: 'N' }),
];
const intersections = [];
const lanes = [];
function sign(
  code: string,
  affects: string,
  facing: Side,
  x: number,
  y: number,
) {
  return rect(`${affects}-${facing}-${code}`, x, y, 0, 0, {
    code,
    affects,
    facing,
  });
}
const signs = [
  sign('B-9', 'school-alley', 'W', 712, 104),
  rect('school-alley-E-B-9', 1080, 20, 0, 0, {
    code: 'B-9',
    affects: 'school-alley',
    facing: 'E',
    displayOnly: true,
  }),
  sign('C-13', 'school-bypass', 'W', 668, 190),
  sign('C-13', 'school-bypass', 'E', 1120, 116),
  sign('D-3', 'one-way', 'W', 32, 1484),
  rect('one-way-E-B-2', 312, 1264, 0, 0, {
    code: 'B-2',
    affects: 'one-way',
    facing: 'E',
    exceptBicycles: true,
  }),
  sign('C-13/C-16', 'school-path', 'W', 664, 454),
  sign('C-13/C-16', 'school-path', 'E', 1160, 378),
  sign('D-40', 'residential', 'W', 1460, 172),
  sign('D-41', 'residential', 'E', 1460, 52),
  sign('D-40', 'residential', 'E', 1996, 52),
  sign('D-41', 'residential', 'W', 1996, 172),
  sign('D-46', 'training-driveway', 'N', 1060, 1518),
  sign('D-47', 'training-driveway', 'S', 1178, 1518),
];
const signals = [];
const names = [
  ['equal', 'yield', 'lights'],
  ['stop', 'south-central', 'south-east'],
];
for (const [row, rowTile] of rows.entries()) {
  for (const [column, columnTile] of columns.entries()) {
    const x = columnTile * 32;
    const y = rowTile * 32;
    const name = names[row]![column]!;
    if (name === 'south-east') continue;
    const controlled = name === 'yield' || name === 'stop';
    const kind = controlled
      ? 'priority'
      : name === 'lights'
        ? 'signals'
        : 'equal';
    intersections.push(rect(name, x, y, 192, 192, { kind }));
    // Oriented centre lines end at the stop line of the right-hand traffic lane.
    const approaches = [
      {
        side: 'N',
        x: x + 48,
        y,
        dx: 0,
        dy: 1,
        length: row === 0 ? y : 576,
        upstream: names[row - 1]?.[column],
      },
      {
        side: 'E',
        x: x + 192,
        y: y + 48,
        dx: -1,
        dy: 0,
        length: columns[column + 1] === undefined ? width * 32 - x - 192 : 640,
        upstream: names[row]?.[column + 1],
      },
      {
        side: 'S',
        x: x + 144,
        y: y + 192,
        dx: 0,
        dy: -1,
        length: row === 1 ? height * 32 - y - 192 : 576,
        upstream: names[row + 1]?.[column],
      },
      {
        side: 'W',
        x,
        y: y + 144,
        dx: 1,
        dy: 0,
        length: column === 0 ? x : 640,
        upstream: names[row]?.[column - 1],
      },
    ] as const;
    for (const {
      side,
      x: endX,
      y: endY,
      dx,
      dy,
      length,
      upstream,
    } of approaches) {
      const id = `${name}-${side}`;
      const fromRing = upstream === 'south-east';
      const distance = fromRing ? length - inset : length;
      const vertical = dx === 0;
      const priorityClass = controlled
        ? vertical
          ? 'minor'
          : 'main'
        : kind === 'signals'
          ? 'signal'
          : 'equal';
      lanes.push({
        ...rect(id, endX - dx * distance, endY - dy * distance, 0, 0, {
          intersection: name,
          side,
          priorityClass,
          type: 'car',
          // Only cyclists may leave the STOP junction to the west.
          turns:
            name === 'stop'
              ? {
                  N: 'straight,left',
                  E: 'left,right',
                  S: 'straight,right',
                  W: 'straight,left,right',
                }[side]
              : 'straight,left,right',
          ...(id === 'south-central-S' && {
            parallelShoulder: 'south-shoulder',
          }),
          ...(upstream
            ? {
                from: fromRing
                  ? `rondo-${otherSide(side, 2)}-${otherSide(side, 2)}`
                  : `${upstream}-${{ N: 'S', E: 'W', S: 'N', W: 'E' }[side]}`,
              }
            : {}),
          width_px: 96,
          speedLimit:
            row === 1 && side === 'E' && name === 'south-central' ? 60 : 50,
          ...(name === 'equal' && side === 'S'
            ? { parallelBikeInfra: 'ddr-west' }
            : {}),
        }),
        polyline: [
          { x: 0, y: 0 },
          { x: dx * distance, y: dy * distance },
        ],
      });
      if (!upstream && id !== 'stop-W') {
        // Outgoing lanes at the map boundary have no next approach.
        const exitX = dx === 0 ? 2 * (x + 96) - endX : endX;
        const exitY = dy === 0 ? 2 * (y + 96) - endY : endY;
        lanes.push({
          ...rect(`${id}-out`, exitX, exitY, 0, 0, {
            role: 'exit',
            intersection: name,
            side,
            speedLimit: 50,
          }),
          polyline: [
            { x: 0, y: 0 },
            { x: -dx * length, y: -dy * length },
          ],
        });
      }
      const signX = endX - 60 * dy - 20 * dx;
      const signY = endY + 60 * dx - 20 * dy;
      if (controlled) {
        const code = vertical ? (name === 'stop' ? 'B-20' : 'A-7') : 'D-1';
        signs.push(
          rect(`${id}-${code}`, signX, signY, 0, 0, {
            code,
            affects: id,
            facing: side,
          }),
        );
      }
      if (kind === 'signals') {
        const group = vertical ? 'NS' : 'EW';
        signals.push(
          rect(`${id}-S-1`, signX, signY, 0, 0, {
            code: 'S-1',
            affects: id,
            group,
            ...roadSignalTiming(!vertical, trainingPhaseOffset),
          }),
        );
        if (side === 'S')
          signals.push(
            rect(`${id}-S-2`, signX + 20, signY, 0, 0, {
              code: 'S-2',
              affects: id,
              group,
              ...sideArrowTiming,
              direction: 'right',
            }),
          );
      }
    }
  }
}
type Point = [number, number];
// Same counterclockwise ring and beveled corners as Hala Stulecia.
for (const radial of sides) {
  const { x: dx, y: dy } = sideVector[radial];
  const cx = ring.x + dx * ring.radius;
  const cy = ring.y + dy * ring.radius;
  const intersection = `rondo-${radial}`;
  intersections.push(
    rect(
      intersection,
      cx - ring.half,
      cy - ring.half,
      2 * ring.half,
      2 * ring.half,
      { kind: 'roundabout' },
    ),
  );
  const point = (along: number, right: number): Point => [
    cx + dx * along + dy * right,
    cy + dy * along - dx * right,
  ];
  const boundary = { N: 704, E: 2560, S: 1920, W: 1408 }[radial];
  const distance = dx ? (boundary - cx) * dx : (boundary - cy) * dy;
  const from = { N: 'lights-S', W: 'south-central-E', E: '', S: '' }[radial];
  const id = `${intersection}-${radial}`;
  lanes.push(
    polyline(id, [point(distance, 48), point(ring.half, 48)], {
      type: 'car',
      intersection,
      side: radial,
      priorityClass: 'roundabout_in',
      turns: 'right',
      width_px: 96,
      speedLimit: 18,
      ...(from && { from }),
    }),
  );
  if (!from)
    lanes.push(
      polyline(`${id}-out`, [point(ring.half, -48), point(distance, -48)], {
        role: 'exit',
        intersection,
        side: radial,
        speedLimit: 30,
      }),
    );
  signs.push(
    sign('A-7', id, radial, ...point(ring.half + 22, 108)),
    sign('C-12', id, radial, ...point(ring.half + 62, 108)),
  );

  const previous = otherSide(radial, 1);
  const reach = ring.radius + 32;
  lanes.push(
    polyline(
      `${intersection}-${previous}`,
      [
        point(ring.half - ring.radius, -reach),
        point(32 - 30, -reach),
        point(32, 30 - reach),
        point(32, -ring.half),
      ],
      {
        type: 'car',
        intersection,
        side: previous,
        from: `rondo-${previous}-${radial}`,
        priorityClass: 'roundabout_ring',
        turns: 'straight,right',
        width_px: 64,
        speedLimit: 18,
      },
    ),
  );
}
const bikeLaneCrossings = columns.map((column, index) =>
  rect(`cycle-lane-${names[0]![index]}`, column * 32, 520, 192, 22, {
    kind: 'bike',
    axis: 'x',
  }),
);
const crossings = [
  rect('zebra-west', 640, 512, 32, 192, {
    kind: 'pedestrian',
    axis: 'y',
    trafficGroup: 'crossings-west',
  }),
  rect('zebra-lights', 2344, 512, 32, 192, { kind: 'pedestrian', axis: 'y' }),
  rect('ddr-crossing', 608, 512, 32, 192, {
    kind: 'bike',
    axis: 'y',
    trafficGroup: 'crossings-west',
  }),
  rect('ddr-crossing-south', 608, 1280, 32, 192, { kind: 'bike', axis: 'y' }),
  rect('cycle-lane-zebra', 608, 520, 64, 22, { kind: 'bike', axis: 'x' }),
  rect('cycle-lane-lights-zebra', 2344, 520, 32, 22, {
    kind: 'bike',
    axis: 'x',
  }),
  ...bikeLaneCrossings,
];
const tramPoints: [number, number][] = [
  [0, 608],
  [384, 608],
  [576, 608],
  // Leave room for the front of the 15 m tram before the next junction.
  [1040, 608],
  [1216, 608],
  [1408, 608],
  [2048, 608],
  [2240, 608],
  [2560, 608],
];
const emergencyPoints: [number, number][] = [
  [0, 1396],
  [384, 1396],
  [576, 1396],
  [1216, 1396],
  // Turn south before the narrow ring. Leave space on the right
  // for cars to pull over along both streets.
  [1260, 1396],
  [1292, 1428],
  [1292, 1472],
  [1292, 1920],
];
for (const [index, vertex] of [1, 4, 6].entries()) {
  const name = names[0]![index]!;
  const lane = `tram-${name}-W`;
  lanes.push(
    polyline(lane, [tramPoints[vertex - 1]!, tramPoints[vertex]!], {
      intersection: name,
      side: 'W',
      type: 'tram',
      width_px: 52,
      speedLimit: 35,
      priorityClass: ['equal', 'main', 'signal'][index]!,
    }),
  );
  if (name === 'lights') {
    signals.push(
      rect('tram-signal', 2028, 608, 0, 0, {
        code: 'S-1',
        affects: lane,
        group: 'EW',
        ...roadSignalTiming(true, trainingPhaseOffset),
      }),
    );
  }
}
objectLayer('traffic_routes', [
  polyline(
    'pedestrian-school',
    [
      [688, 416],
      [1152, 416],
    ],
    { kind: 'pedestrian', speed: 1.2 },
  ),
  polyline(
    'pedestrian-residential',
    [
      [1490, 136],
      [1930, 86],
    ],
    { kind: 'pedestrian', speed: 1.35 },
  ),
  polyline(
    'pedestrian-driveway',
    [
      [1024, 1488],
      [1180, 1488],
    ],
    { kind: 'pedestrian', speed: 1.1 },
  ),
  polyline(
    'pedestrian-zebra',
    [
      [656, 721],
      [656, 494],
    ],
    { kind: 'pedestrian', speed: 1.45 },
  ),
  polyline(
    'pedestrian-lights',
    [
      [2360, 721],
      [2360, 495],
    ],
    { kind: 'pedestrian', speed: 1.5 },
  ),
  polyline(
    'pedestrian-sidewalk',
    [
      [1540, 1516],
      [1900, 1516],
    ],
    { kind: 'pedestrian', speed: 1.1 },
  ),
  polyline(
    'cyclist-ddr',
    [
      [624, 1920],
      [624, 0],
    ],
    { kind: 'cyclist', speed: 4.5 },
  ),
  polyline(
    'cyclist-bike-lane',
    [
      // Keep clear of the rear overhang of cars turning left across the tram tracks.
      [2560, 525],
      [0, 525],
    ],
    { kind: 'cyclist', speed: 4.2 },
  ),
  polyline('tram-1', tramPoints, { kind: 'tram', speed: 7, repeat_s: 6 }),
  polyline(
    'tram-passenger',
    [
      [1040, 639],
      [1040, 720],
    ],
    { kind: 'passenger', speed: 1.1 },
  ),
  polyline('emergency-1', emergencyPoints, {
    kind: 'emergency',
    speed: 9,
    start_s: 4,
    // Stagger passes against the queues created by the westbound turn ban.
    repeat_s: 46,
  }),
]);
objectLayer('traffic_controls', [
  ...[1, 4, 6].map((vertex, index) =>
    rect(`tram-control-${index}`, 0, 0, 0, 0, {
      kind: 'junction',
      route: 'tram-1',
      vertex,
      exit: vertex + 1,
      lane: `tram-${names[0]![index]}-W`,
    }),
  ),
  ...(
    [
      [1, 2, 'stop-W'],
      [3, 6, 'south-central-W'],
    ] as const
  ).map(([vertex, exit, lane], index) =>
    rect(`emergency-control-${index}`, 0, 0, 0, 0, {
      kind: 'junction',
      route: 'emergency-1',
      vertex,
      exit,
      lane,
    }),
  ),
  rect('stop-without-island', 1016, 634, 48, 70, {
    kind: 'stop',
    route: 'tram-1',
    vertex: 3,
    passenger: 'tram-passenger',
  }),
]);
objectLayer('crossing_signals', [
  rect('pedestrian-signal', 2378, 719, 0, 0, {
    crossing: 'zebra-lights',
    ...transversePedestrianTiming(trainingPhaseOffset),
  }),
  rect('bike-signal', 2244, 514, 0, 0, {
    crossing: 'cycle-lane-lights',
    ...parallelCrossingTiming(trainingPhaseOffset),
  }),
]);
objectLayer('zones', zones);
objectLayer('lanes', lanes);
objectLayer('intersections', intersections);
objectLayer('signs', signs);
objectLayer('signals', signals);
crossings.push(
  // Leave a full car length between the barriers and the yield line.
  rect('rail-crossing', 2048, 1728, 192, 48, {
    kind: 'rail',
    axis: 'y',
    open_s: 12,
    lowering_s: 2,
    closed_s: 5,
    raising_s: 2,
  }),
);
objectLayer('crossings', crossings);
const props: ReturnType<typeof rect>[] = [];
objectLayer('props', props);
pois.push(rect('training-first-aid', 736, 1792, 256, 96));
// #329: the quiz opens at the south school door after a stop or on foot.
pois.push(rect('school-quiz', 864, 1568, 64, 32));
objectLayer('triggers', [
  rect('training-aid-approach', 640, 1792, 448, 96),
  rect('school-entrance', 832, 1504, 128, 96),
  rect('school-approach', 800, 1280, 192, 224),
]);
for (const name of ['districts', 'collectibles']) objectLayer(name, []);
objectLayer('driveways', [
  rect('training-driveway', 1088, 1450, 64, 470, { direction: 'N' }),
  rect('school-exit', 1152, 384, 96, 64, { direction: 'E' }),
  rect('residential-west', 1376, 64, 96, 96, { direction: 'W' }),
  rect('residential-east', 1984, 64, 96, 96, { direction: 'E' }),
]);
objectLayer('parked_cars', [rect('parked-training', 940, 1284, 56, 24)]);
pois.push(
  rect('tutorial_start', 424, 928, 0, 0, { heading: Math.PI / 2 }),
  rect('tutorial_jazda', 409, 1050, 30, 30),
  rect('tutorial_przed_stop', 409, 1184, 30, 30, { heading: Math.PI / 2 }),
  rect('tutorial_meta', 409, 1510, 30, 30),
);
pois.push(
  rect('garaz_start', 1790, 956, 0, 0, { heading: Math.PI / 2 }),
  rect('garaz_objazd', 1763, 1030, 62, 55),
  rect('garaz_meta', 1883, 1023, 56, 63),
);
blocks.push(
  rect('garaz-kazika', 1760, 768, 192, 96, { height: 2, tint: 0x8dc6ad }),
);
// Pin flocks to their trees so adding a tree elsewhere cannot move them.
for (const [x, y, pigeons = false] of [
  [ring.x, ring.y],
  [331, 742],
  [718, 723, true],
  [815, 780],
  [296, 1062],
  [155, 765, true],
  [708, 472],
  [765, 463],
  [1000, 742, true],
  [1740, 940],
  [2000, 449],
  [1450, 1534, true],
] as const)
  props.push(
    rect(`prop-tree-${x}-${y}`, x, y, 0, 0, { kind: 'tree', turn: 0, pigeons }),
  );
for (const [kind, x, y, turn = 0] of [
  ['lamp', 691, 707],
  ['lamp', 590, 485, 2],
  ['lamp', 579, 787, 2],
  ['lamp', 326, 713],
  ['lamp', 1379, 707],
  ['lamp', 2264, 479, 2],
  ['bench', 758, 737],
  ['bench', 699, 948, 1],
  ['bin', 790, 738],
  ['bin', 689, 971],
  ['bollard', 717, 699],
  ['bollard', 717, 710],
  ['shelter', 1050, 719],
  ['lamp', 1020, 719],
  ['bin', 1080, 720],
  ['bike-rack', 647, 724],
  ['cafe', 663, 950],
  ['kiosk', 709, 974],
] as const)
  props.push(rect(`prop-${kind}-${x}-${y}`, x, y, 0, 0, { kind, turn }));
// "Aleja znaków": educational boards for album signs with no real road
// situation in the game, display data only (never in `signs`). Each object is
// the foot of a board's legs on the sidewalks around block-west, next to the
// tutorial start; the board rises above it. A header board opens and closes
// the walk east along y = 22, south along x = 11 (boards lean over the lawn,
// away from the kerb) and west along y = 39 (boards over the lawn), in album
// group order A, B, C, D, T, P, S. Gaps keep the lamp, the corner tree and
// the B-2/B-20 signs clear. The sidewalk on y = 22 is the board's full height,
// so those boards cannot move further from the roadway.
const alley = [
  'A-1',
  'A-2',
  'A-5',
  'A-6a',
  'A-8',
  'A-14',
  'A-16',
  'A-21',
  'A-24',
  'A-29',
  'A-30',
  'B-33',
  'B-43',
  'C-2',
  'C-4',
  'C-5',
  'C-9',
  'C-13a',
  'C-16',
  'D-2',
  'D-6b',
  'T-22',
  'P-10',
  'P-11',
  'P-12',
  'P-13',
  'S-6',
  'S-7',
];
const alleySpots = [
  ...Array.from({ length: 8 }, (_, i) => [60 + i * 32, 23 * 32 - 1]),
  ...Array.from({ length: 13 }, (_, i) => [11 * 32 + 4, 802 + i * 36]),
  ...Array.from({ length: 7 }, (_, i) => [276 - i * 34, 39 * 32 + 4]),
];
objectLayer('exhibits', [
  rect('aleja-poczatek', 22, 23 * 32 - 1, 0, 0, { header: true }),
  ...alley.map((code, i) => {
    const [x, y] = alleySpots[i]!;
    return rect(`aleja-${code}`, x!, y!, 0, 0, { code });
  }),
  rect('aleja-koniec', 24, 39 * 32 + 4, 0, 0, { header: true }),
]);
await write(
  'miasteczko',
  14,
  tileTerrain(width, height, surfaces),
  markings,
  { duskAt: 90 },
  'compact',
);
