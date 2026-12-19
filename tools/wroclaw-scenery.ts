import type { tiledMap } from './tiled-map.ts';
import { pergolaPosts } from '../src/render/LandmarkArt.ts';
import { wroclawViaducts } from './wroclaw-viaducts.ts';

export function wroclawScenery({
  rect,
}: Pick<ReturnType<typeof tiledMap>, 'rect'>) {
  const block = (
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    height: number,
    roof: string,
    wall: string,
    landmarkId?: string,
  ) =>
    rect(id, x, y, w, h, {
      height,
      roof,
      wall,
      ...(landmarkId && { landmarkId }),
    });
  const pergola = { x: 4902, y: 105, width: 296, height: 86 };
  const blocks = [
    block('oficyna-ostrow', 2240, 352, 256, 128, 2, 'tile', 'plaster'),
    block('dom-ostrow', 2256, 592, 224, 48, 1, 'tile', 'sand'),
    block('magazyn-bilet', 2256, 2368, 288, 96, 1, 'copper', 'brick'),
    block('magazyn-aleja', 2080, 2592, 448, 128, 1, 'copper', 'brick'),
    block(
      'ratusz-korpus',
      3072,
      2056,
      256,
      160,
      4,
      'tile',
      'brick',
      'ratusz-wroclawski',
    ),
    block(
      'ratusz-wieza',
      3092,
      2132,
      48,
      58,
      10,
      'copper',
      'brick',
      'ratusz-wroclawski',
    ),
    block(
      'ratusz-iglica',
      3110,
      2152,
      12,
      16,
      13,
      'copper',
      'brick',
      'ratusz-wroclawski',
    ),
    block('kosciol-nawa', 3648, 2092, 106, 102, 4, 'tile', 'brick'),
    block('kosciol-wieza-n', 3672, 2072, 32, 34, 10, 'copper', 'brick'),
    block('kosciol-wieza-s', 3716, 2072, 32, 34, 10, 'copper', 'brick'),
    block('mostek-pokutnic', 3704, 2082, 12, 9, 8, 'stone', 'brick'),
    block('uniwersytet', 2070, 1636, 354, 64, 4, 'tile', 'sand', 'uniwersytet'),
    block(
      'uniwersytet-wieza',
      2248,
      1650,
      45,
      35,
      8,
      'copper',
      'sand',
      'uniwersytet',
    ),
    block('katedra-nawa', 2864, 1152, 192, 144, 6, 'tile', 'brick', 'katedra'),
    block(
      'katedra-wieza-z',
      2874,
      1282,
      54,
      42,
      14,
      'tile',
      'brick',
      'katedra-wieza-z',
    ),
    block(
      'katedra-helm-z',
      2879,
      1285,
      44,
      36,
      16,
      'copper',
      'brick',
      'katedra-wieza-z',
    ),
    block(
      'katedra-wieza-w',
      2992,
      1282,
      54,
      42,
      14,
      'tile',
      'brick',
      'katedra-wieza-w',
    ),
    block(
      'katedra-helm-w',
      2997,
      1285,
      44,
      36,
      16,
      'copper',
      'brick',
      'katedra-wieza-w',
    ),
    block(
      'hala-stulecia-podstawa',
      4880,
      256,
      384,
      384,
      3,
      'stone',
      'concrete',
      'hala-stulecia',
    ),
    block(
      'hala-stulecia-pierscien',
      4908,
      284,
      328,
      328,
      5,
      'stone',
      'concrete',
      'hala-stulecia',
    ),
    block(
      'hala-stulecia-kopula',
      4944,
      320,
      256,
      256,
      8,
      'stone',
      'concrete',
      'hala-stulecia',
    ),
    block('iglica-cokol', 4810, 596, 22, 22, 2, 'stone', 'concrete', 'iglica'),
    block('iglica-maszt', 4817, 603, 8, 8, 18, 'felt', 'concrete', 'iglica'),
    block('afrykarium', 5072, 2516, 320, 192, 3, 'felt', 'glass', 'afrykarium'),
    block(
      'sky-tower-podstawa',
      2176,
      3120,
      336,
      216,
      4,
      'stone',
      'concrete',
      'sky-tower',
    ),
    block(
      'sky-tower-skrzydlo',
      2256,
      3132,
      248,
      196,
      12,
      'felt',
      'concrete',
      'sky-tower',
    ),
    block(
      'sky-tower-wieza',
      2304,
      3134,
      192,
      192,
      40,
      'felt',
      'glass',
      'sky-tower',
    ),
    block(
      'dworzec-glowny',
      3264,
      2632,
      640,
      160,
      3,
      'sand',
      'sand',
      'dworzec-glowny',
    ),
    ...[3274, 3444, 3740, 3850].map((x) =>
      block(`dworzec-wieza-${x}`, x, 2744, 42, 48, 5, 'copper', 'sand'),
    ),
    block('peron-zachodni', 3300, 2556, 220, 38, 1, 'felt', 'concrete'),
    block('peron-wschodni', 3624, 2556, 255, 38, 1, 'felt', 'concrete'),
    block(
      'stadion-wroclaw',
      320,
      336,
      448,
      352,
      6,
      'stone',
      'concrete',
      'stadion-wroclaw',
    ),
    block('kasa-stadionu', 1060, 586, 126, 54, 2, 'felt', 'concrete'),
    block('stacja-podmiejska', 1120, 2160, 174, 54, 2, 'tile', 'brick'),
    block('magazyn', 1170, 1568, 140, 68, 3, 'felt', 'brick'),
    ...Array.from({ length: 8 }, (_, i) =>
      block(
        `dom-zachod-${i + 1}`,
        260 + (i % 4) * 138,
        1952 + Math.floor(i / 4) * 115,
        82,
        62,
        i % 3 === 0 ? 2 : 1,
        i % 2 ? 'copper' : 'tile',
        'sand',
      ),
    ),
    ...Array.from({ length: 7 }, (_, i) =>
      block(
        `kamienica-rynek-${i + 1}`,
        2976 + i * 119,
        2232,
        // Leave the passage from Plac Solny open west of the town hall.
        i === 0 ? 64 : 90,
        102,
        3 + (i % 3),
        'tile',
        ['sand', 'brick', 'plaster'][i % 3]!,
      ),
    ),
    ...Array.from({ length: 4 }, (_, i) =>
      block(
        `kwiaciarnia-solny-${i + 1}`,
        2960 + i * 72,
        2400,
        48,
        34,
        1,
        i % 2 ? 'copper' : 'tile',
        'plaster',
      ),
    ),
  ];

  const props: ReturnType<typeof rect>[] = [];
  const prop = (kind: string, x: number, y: number) =>
    props.push(rect(`${kind}-${x}-${y}`, x, y, 0, 0, { kind }));
  for (const [y, from, to, step] of [
    [1496, 250, 5184, 170],
    [1862, 2860, 3820, 154],
    [2130, 2976, 3770, 144],
    [1352, 2754, 3140, 75],
    [3086, 1920, 4430, 200],
  ] as const)
    for (let x = from; x < to; x += step) {
      if ([960, 2720, 4608].some((road) => Math.abs(road - x) < 78)) continue;
      prop('lamp', x, y);
    }

  for (const [kind, x, y] of [
    ['bench', 3004, 1908],
    ['bike-rack', 3064, 1909],
    ['cafe', 3230, 1950],
    ['kiosk', 3312, 1921],
    ['bike-rack', 5084, 682],
    ['bench', 3374, 1920],
    ['bench', 3524, 2345],
    ['bin', 3024, 1908],
    ['tree', 3385, 1960],
    ['tree', 3554, 1938],
    ['tree', 3500, 2130],
    ['tree', 3685, 2152],
    ['tree', 2480, 1204],
    ['bench', 2775, 1335],
    ['bench', 3520, 1288],
    ['tree', 3422, 1243],
    ['tree', 3800, 1195],
    ['tree', 3765, 1325],
    ['tree', 3668, 1193],
    ['tree', 5260, 1960],
    ['tree', 5410, 2090],
    ['tree', 5412, 2460],
    ['tree', 5040, 2090],
    ['bench', 4908, 2188],
    ['bin', 4932, 2188],
    ['tree', 4870, 2385],
    ['tree', 4860, 2260],
    ['bench', 4992, 934],
    ['shelter', 3792, 2795],
    ['lamp', 3770, 2795],
    ['tree', 4110, 2770],
    ['bench', 4008, 2796],
    ['shelter', 1100, 2340],
    ['tree', 620, 845],
    ['tree', 400, 840],
    ['tree', 285, 1938],
    ['tree', 699, 2130],
    ['tree', 5372, 303],
    ['tree', 5484, 361],
    ['bench', 5414, 414],
    ['bin', 5439, 414],
    ['tree', 5474, 2632],
    ['tree', 5524, 2705],
    ['bench', 5450, 2696],
  ] as const)
    prop(kind, x, y);
  for (let i = 0; i < 28; i++) {
    prop(
      'tree',
      180 + (i % 9) * 69 + (i % 3) * 9,
      2670 + Math.floor(i / 9) * 74,
    );
  }

  const decorations = [
    rect('most-zachodni', 896, 1024, 128, 480, { kind: 'truss-bridge' }),
    rect('most-tumski', 2592, 1376, 64, 128, { kind: 'truss-bridge' }),
    rect('mostek-japonski', 5216, 2208, 64, 124, {
      kind: 'truss-bridge',
      color: 0xb13e53,
    }),
    rect('pergola-hali', pergola.x, pergola.y, pergola.width, pergola.height, {
      kind: 'centennial-pergola',
    }),
    rect('rabata-przy-hali', 5380, 357, 72, 39, { kind: 'planted-bed' }),
    rect('rabata-przy-afrykarium', 5426, 2642, 63, 34, { kind: 'planted-bed' }),
    rect('fontanna-multimedialna', 5026, 160, 0, 0, {
      kind: 'fountain',
      color: 0xff77a8,
    }),
    rect('fontanna-rynek', 3470, 2080, 0, 0, { kind: 'fountain' }),
    rect('stadion-swiatlo', 544, 674, 0, 0, { kind: 'neon', color: 0x73eff7 }),
    rect('stadion-swiatlo-zachod', 360, 658, 0, 0, {
      kind: 'neon',
      color: 0xff77a8,
      cycling: true,
    }),
    rect('stadion-swiatlo-wschod', 728, 658, 0, 0, {
      kind: 'neon',
      color: 0xa7f070,
      cycling: true,
    }),
    rect('pingwin-afrykarium', 5136, 2488, 0, 0, { kind: 'penguin' }),
    // Wyspa Słodowa (docs/05 §2): a small open-air stage and teenagers on the
    // grass, clear of the shared path and the footbridge.
    rect('scena-slodowa', 3460, 1160, 136, 76, { kind: 'open-air-stage' }),
    ...(
      [
        [3318, 1198],
        [3734, 1220],
        [3880, 1204],
        [3660, 1362],
      ] as const
    ).map(([x, y], variant) =>
      rect(`mlodziez-slodowa-${variant + 1}`, x, y, 0, 0, {
        kind: 'youth-group',
        variant,
      }),
    ),
  ];
  for (const y of [1498, 1628])
    for (const x of [490, 1312, 2320, 3130, 4072, 5020])
      decorations.push(
        rect(`schodki-${x}-${y}`, x, y, 0, 0, { kind: 'river-steps' }),
      );
  // Ostrów Tumski (docs/05 §2): at dusk the lamplighter leaves his bench and
  // lights the gas lamps along the cathedral pavement, then walks back.
  const lamplighter = {
    ...rect('latarnik-trasa', 2792, 1338, 0, 0, { kind: 'lamplighter' }),
    polyline: [
      { x: 0, y: 0 },
      { x: 358, y: 0 },
    ],
  };
  decorations.push(lamplighter);

  // Keep the original save IDs, including the first three campaign POIs.
  const collectibles: ReturnType<typeof rect>[] = [];
  function trail(
    district: string,
    x: number,
    y: number,
    dx: number,
    dy: number,
    questions: string[],
  ) {
    questions.forEach((question, i) => {
      const id = collectibles.length + 1;
      collectibles.push(
        rect(
          id === 1 ? 'dzwoneczek' : `krasnal-${id}`,
          x + i * dx,
          y + i * dy,
          0,
          0,
          { kind: 'gnome', district, variant: (id - 1) % 20, question },
        ),
      );
    });
  }
  // Start checks, pedestrians, the zebra and the cycle crossing at the market.
  trail('rynek', 3024, 2016, 80, 0, ['Q001', 'Q002', 'Q074']);
  trail('rynek', 3280, 1984, 98, 14, [
    'Q069',
    'Q007',
    'Q072',
    'Q012',
    'Q042',
    'Q044',
  ]);
  trail('rynek', 3776, 2136, 0, 0, ['Q043']);
  trail('rynek', 2976, 1912, 104, 8, ['Q010', 'Q011', 'Q041', 'Q032']);
  trail('rynek', 3392, 1904, 68, 0, ['Q045', 'Q013', 'Q035']);
  trail('rynek', 3608, 1952, 82, -12, ['Q008', 'Q039', 'Q038']);
  trail('rynek', 2976, 2464, 88, 0, ['Q033', 'Q041', 'Q044', 'Q072']);
  trail('rynek', 3320, 2350, 88, 0, [
    'Q042',
    'Q032',
    'Q011',
    'Q028',
    'Q043',
    'Q012',
  ]);
  // D-40, bridge lights, shared path to the island.
  trail('ostrow', 2624, 1296, 0, -80, [
    'Q014',
    'Q079',
    'Q025',
    'Q008',
    'Q006',
    'Q049',
  ]);
  trail('ostrow', 2416, 1240, 48, 0, ['Q079', 'Q014', 'Q005', 'Q075']);
  trail('slodowa', 3552, 1464, 0, -72, ['Q017', 'Q077']);
  trail('slodowa', 3300, 1272, 84, 0, [
    'Q072',
    'Q015',
    'Q068',
    'Q017',
    'Q077',
    'Q044',
    'Q099',
    'Q006',
  ]);
  // Both approaches to the roundabout and the crossing by the hall.
  trail('hala', 4256, 1536, 80, 0, ['Q035', 'Q039', 'Q082', 'Q036']);
  trail('hala', 4720, 1536, 88, 0, ['Q036', 'Q082']);
  trail('hala', 4896, 1616, 0, 0, ['Q035']);
  trail('hala', 4896, 1872, 0, 88, ['Q036', 'Q082', 'Q008']);
  trail('zoo', 4704, 2144, 80, 0, ['Q035', 'Q025', 'Q008', 'Q039']);
  trail('zoo', 4992, 2224, 0, 96, [
    'Q017',
    'Q077',
    'Q068',
    'Q099',
    'Q072',
    'Q015',
  ]);
  // Cycle crossing and station forecourt.
  trail('poludnie', 2624, 2672, 0, -96, [
    'Q035',
    'Q008',
    'Q015',
    'Q039',
    'Q038',
    'Q064',
    'Q042',
    'Q044',
    'Q025',
  ]);
  trail('poludnie', 2848, 2776, 96, 0, [
    'Q035',
    'Q027',
    'Q081',
    'Q010',
    'Q012',
  ]);
  trail('poludnie', 3160, 2680, 0, 0, ['Q011']);
  // The western riverside path, crossings and shared stretch.
  trail('zachod', 128, 1536, 122, 0, [
    'Q008',
    'Q015',
    'Q039',
    'Q038',
    'Q025',
    'Q068',
    'Q035',
  ]);
  trail('zachod', 1344, 1592, 78, 0, [
    'Q017',
    'Q077',
    'Q072',
    'Q068',
    'Q015',
    'Q099',
    'Q017',
    'Q077',
  ]);
  const viaducts = wroclawViaducts({ rect });
  return {
    blocks: [...blocks, ...viaducts.blocks],
    props,
    map_decorations: [...decorations, ...viaducts.decks],
    collectibles,
    pois: [
      ...collectibles
        .slice(0, 3)
        .map(({ name, x, y }) => rect(name, x, y, 0, 0)),
      rect('kwiaciarnia-solny', 3032, 2386, 0, 0),
      rect('latarnik', 2775, 1336, 0, 0),
      rect('wejscie-hala', 4930, 670, 0, 0),
      rect('afrykarium-wejscie', 5136, 2488, 0, 0),
      rect('dworzec-glowny', 3940, 2794, 0, 0),
      rect('stadion-wroclaw', 520, 864, 0, 0),
      rect('magazyn-gangu', 1220, 1640, 0, 0),
    ],
    collisions: [
      ...decorations
        .filter((o) =>
          o.properties.some(
            (p) => p.name === 'kind' && p.value === 'truss-bridge',
          ),
        )
        .flatMap(({ name, x, y, width, height }) => [
          rect(name + '-lewa', x - 4, y, 8, height, { kind: 'wall' }),
          rect(name + '-prawa', x + width - 4, y, 8, height, { kind: 'wall' }),
        ]),
      rect('bramka-obwodnica', 584, 3136, 22, 64, { kind: 'wall' }),
      ...pergolaPosts(pergola).map(({ x, y }, i) =>
        rect(`pergola-kolumna-${i + 1}`, x - 10, y - 10, 20, 20, {
          kind: 'wall',
        }),
      ),
    ],
  };
}
