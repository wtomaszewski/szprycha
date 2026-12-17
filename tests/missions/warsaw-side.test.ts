import { expect, it } from 'vitest';
import { streetFrames, streetSprites } from '../../src/render/streetFrames';
import { contains, type Box } from '../../src/rules/world/WorldModel';
import { runMissionRoute } from './run-mission-route';
import type { Waypoint } from './warsaw-routes';

const fromKiosk: Waypoint[] = [
  { x: 1500, y: 974, walking: true },
  { x: 1480, y: 1008 },
  { x: 1130, y: 1008 },
  { x: 1130, y: 802, walking: false },
];

const lap: Waypoint[] = (
  [
    [1664, 1234],
    [1710, 1280],
    [1856, 1280],
    [2002, 1280],
    [2048, 1234],
    [2048, 1088],
    [2048, 942],
    [2002, 896],
    [1856, 896],
    [1710, 896],
    [1664, 942],
    [1664, 1104],
  ] as const
).map(([x, y]) => ({ x, y, coast: true, maxInput: 0.43 }));

const routes = {
  'WAW-B-01': [
    ...fromKiosk,
    { x: 1130, y: 548, wait: 4 },
    { x: 1130, y: 548, signal: 'right', until: 'signaled' },
    { x: 1130, y: 480, signal: 'right' },
    { x: 1450, y: 480, signal: 'right' },
    { x: 1968, y: 480 },
    { x: 1968, y: 548, walking: true },
    { x: 2208, y: 548 },
    { x: 2208, y: 350 },
    { x: 2580, y: 350, walking: false },
    { x: 3174, y: 350 },
    { x: 3174, y: 480, walking: true },
    { x: 3248, y: 480 },
    { x: 3358, y: 480, walking: false, mainRed: 'zamek-W' },
    { x: 3358, y: 480, mainGreen: 'zamek-W' },
    { x: 3587, y: 480 },
    { x: 3587, y: 555, walking: true },
    { x: 3500, y: 595 },
    { x: 2880, y: 642 },
    { x: 2880, y: 1016, maxInput: 0.5, walking: false },
    { x: 2880, y: 1268 },
  ],
  'WAW-B-02': [
    { x: 3260, y: 3180, wait: 4, maxInput: 0.25 },
    { x: 3260, y: 2960, walking: true },
    { x: 3260, y: 2764, walking: false, maxInput: 0.28 },
    { x: 3500, y: 2764, maxInput: 0.28 },
  ],
  'WAW-B-03': [
    { x: 870, y: 960 },
    { x: 870, y: 1008, walking: true },
    { x: 1480, y: 1008 },
    { x: 1554, y: 974 },
    ...fromKiosk,
    { x: 1130, y: 548, wait: 2 },
    { x: 1130, y: 245 },
    { x: 800, y: 230, walking: true },
  ],
  'WAW-B-04': [
    { x: 1980, y: 256, walking: true },
    { x: 2088, y: 256 },
    { x: 2208, y: 256 },
    { x: 2208, y: 554 },
    { x: 2208, y: 790 },
    { x: 1600, y: 790 },
    { x: 1600, y: 1008 },
    { x: 1518, y: 1008, wait: 7 },
    { x: 1518, y: 1192 },
    { x: 1600, y: 1410 },
    { x: 1600, y: 2528, walking: false },
  ],
  'WAW-B-05': [
    { x: 3358, y: 2006, mainRed: 'pod-palacem-W' },
    { x: 3358, y: 2006, mainGreen: 'pod-palacem-W' },
    { x: 3680, y: 2032, coast: true, maxInput: 0.45 },
    { x: 4250, y: 2032, wait: 18, maxInput: 0.42 },
    { x: 4610, y: 2032 },
  ],
  'WAW-B-06': [
    { x: 2880, y: 2024, maxInput: 0.31 },
    { x: 2944, y: 1984, maxInput: 0.25 },
    { x: 2944, y: 1632, walking: true },
    { x: 3024, y: 1632 },
  ],
  'WAW-B-07': [
    { x: 1606, y: 1120, wait: 4 },
    { x: 1670, y: 1120 },
    { x: 1666, y: 1170, coast: true },
    ...Array.from({ length: 4 }, () => lap).flat(),
    ...lap.slice(0, -1),
    { x: 1664, y: 996, signal: 'right', until: 'signaled' },
    { x: 1664, y: 1056, signal: 'right' },
    { x: 1584, y: 1056, signal: 'right' },
  ],
} satisfies Record<string, Waypoint[]>;

for (const [id, route] of Object.entries(routes)) {
  it(`completes ${id} without collisions or offences on the seeded Warsaw map`, () => {
    const { mission, fired, seenAgents, collision } = runMissionRoute(
      id,
      route,
    );
    const { definition, result } = mission;
    expect(definition.poboczna).toBe(true);
    expect(fired).toEqual(definition.zdarzenia_wymuszone.map(({ typ }) => typ));
    expect(collision).toBe(false);
    expect(result).toMatchObject({ status: 'completed', stars: 3 });
    expect(result!.verdicts.every(({ kind }) => kind === 'good')).toBe(true);
    const habits = result!.verdicts.map(({ ruleId }) => ruleId);
    if (id === 'WAW-B-01') {
      expect(seenAgents.has('auto-na-glownej')).toBe(true);
      expect(habits).toEqual(
        expect.arrayContaining(['GDZIE-01', 'ZNAK-STOP', 'SYG-01']),
      );
      expect(result!.elapsedSeconds + 30).toBeLessThan(definition.par_s);
      expect(definition.par_s).toBeLessThan(definition.limit_s!);
    }
    if (id === 'WAW-B-02') {
      expect(seenAgents.has('spacer-lazienki')).toBe(true);
      expect(result!.smoothBonus).toBeGreaterThan(0);
    }
    if (id === 'WAW-B-03') expect(habits).toContain('MSC-04');
    if (id === 'WAW-B-04') {
      expect(seenAgents.has('pieszy-bazar')).toBe(true);
      expect(habits.filter((rule) => rule === 'GDZIE-06')).toHaveLength(2);
    }
    if (id === 'WAW-B-05') {
      expect(seenAgents.has('pieszy-pod-palacem')).toBe(true);
      expect(habits).toEqual(
        expect.arrayContaining(['GDZIE-01', 'SYG-01', 'PIER-10']),
      );
      expect(definition.limit_s).toBeUndefined();
      expect(
        definition.cele
          .filter((goal) => goal.typ === 'oddaj')
          .map((goal) => goal.poi),
      ).toEqual(['stacja_centrum', 'stacja_wschod']);
    }
    if (id === 'WAW-B-06') {
      expect(seenAgents.has('widz-planetarium')).toBe(true);
      expect(result!.smoothBonus).toBeGreaterThan(0);
    }
    if (id === 'WAW-B-07') {
      expect(seenAgents.has('auto-na-rondzie')).toBe(true);
      expect(habits).toContain('PIER-08');
      expect(
        result!.verdicts.filter(({ ruleId }) => ruleId === 'MAN-01'),
      ).toMatchObject([
        { kind: 'good', evidence: { direction: 'right', signal: 'right' } },
      ]);
      expect(
        definition.cele.slice(1, -1).map((goal) => 'poi' in goal && goal.poi),
      ).toEqual(
        Array.from({ length: 5 }, () => [
          'rondo_poludnie',
          'rondo_wschod',
          'rondo_polnoc',
          'rondo_zachod',
        ]).flat(),
      );
    }
    if (definition.premia_czasowa === false)
      expect(result!.timeBonusEnabled).toBe(false);
  });
}

it('fails a delivery on red even with time to spare', () => {
  const route = routes['WAW-B-01'].filter((point) => !('mainGreen' in point));
  expect(runMissionRoute('WAW-B-01', route).mission.result).toMatchObject({
    status: 'failed',
    points: 0,
    timeBonus: 0,
    verdict: { ruleId: 'SYG-01', kind: 'major' },
  });
});

it('fails a night ride with the lights switched off after preparation', () => {
  const route: Waypoint[] = [
    { x: 870, y: 960 },
    { x: 870, y: 978, lights: false },
  ];
  expect(runMissionRoute('WAW-B-03', route).mission.result).toMatchObject({
    status: 'failed',
    points: 0,
    verdict: { ruleId: 'MSC-04', kind: 'minor' },
  });
});

function encloses(outer: Box, inner: Omit<Box, 'id'>) {
  return (
    contains(outer, inner) &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

for (const id of ['WAW-B-02', 'WAW-B-04', 'WAW-B-06'] as const) {
  it(`keeps the entire walking area outside bike-only infrastructure in ${id}`, () => {
    const { zones, mission, props, pedestrianPaths } = runMissionRoute(
      id,
      routes[id],
    );
    const { area } = mission.walkingZone!;
    const overlaps = zones.filter(
      (zone) =>
        (zone.kind === 'bike_path' ||
          zone.kind === 'bike_lane' ||
          zone.sharedSide === 'bike') &&
        area.x < zone.x + zone.width &&
        area.x + area.width > zone.x &&
        area.y < zone.y + zone.height &&
        area.y + area.height > zone.y,
    );
    expect(overlaps).toEqual([]);
    if (id === 'WAW-B-06') {
      expect(
        zones.some(
          (zone) =>
            zone.kind === 'shared_path' &&
            !zone.sharedSide &&
            encloses(zone, area),
        ),
      ).toBe(true);
      const viewer = pedestrianPaths.find(
        (route) => route.id === 'widz-planetarium',
      )!;
      expect(viewer.points.every((point) => contains(area, point))).toBe(true);
    }
    if (id === 'WAW-B-04') {
      expect(
        zones.some((zone) => zone.kind === 'sidewalk' && encloses(zone, area)),
      ).toBe(true);
      const fans = streetSprites.filter(
        ({ frame }) => frame === streetFrames.fans,
      );
      expect(fans).toHaveLength(2);
      for (const { index, width, height } of fans) {
        const fan = props[index]!;
        expect(fan.active).toBe(true);
        expect(
          encloses(area, {
            x: fan.x - width / 2,
            y: fan.y - height / 2,
            width,
            height,
          }),
        ).toBe(true);
      }
    }
  });

  it(`does not reward riding through the group in ${id}`, () => {
    const route = routes[id].map((point) => ({ ...point, walking: false }));
    expect(runMissionRoute(id, route).mission.result).toMatchObject({
      status: 'failed',
      ...(id !== 'WAW-B-04'
        ? { reason: 'jazda_w_tlumie' }
        : { verdict: { ruleId: 'GDZIE-04' } }),
      points: 0,
      stars: 0,
    });
  });
}

it('rejects mounting again inside the crowd after reaching the walking goal', () => {
  const route = [
    ...routes['WAW-B-04'].slice(0, 2),
    { x: 2088, y: 256, walking: false },
  ];
  expect(runMissionRoute('WAW-B-04', route).mission.result).toMatchObject({
    status: 'failed',
    reason: 'jazda_w_tlumie',
    points: 0,
  });
});

it('keeps all three stars for waiting past par at the station crossing', () => {
  const route = routes['WAW-B-05'].map((point) =>
    'wait' in point ? { ...point, wait: 155 } : point,
  );
  const { result, definition } = runMissionRoute('WAW-B-05', route).mission;
  expect(result!.elapsedSeconds).toBeGreaterThan(definition.par_s);
  expect(result).toMatchObject({ status: 'completed', stars: 3, timeBonus: 0 });
});

it.each([
  [
    'WAW-B-05',
    'SYG-01',
    routes['WAW-B-05'].filter((point) => !('mainGreen' in point)),
  ],
  [
    'WAW-B-05',
    'GDZIE-02',
    [...routes['WAW-B-05'].slice(0, 3), { x: 3570, y: 2032 }],
  ],
  [
    'WAW-B-05',
    'PIER-10',
    routes['WAW-B-05'].map((point) =>
      'wait' in point ? { ...point, wait: 3 } : point,
    ),
  ],
  ['WAW-B-06', 'MAN-08', [{ x: 2880, y: 2024, maxInput: 1 }]],
  ['WAW-B-07', 'PIER-08', [{ x: 1670, y: 1120 }]],
  [
    'WAW-B-07',
    'MAN-01',
    [
      ...routes['WAW-B-07'].slice(0, -3),
      { x: 1664, y: 1056 },
      { x: 1584, y: 1056 },
    ],
  ],
] as const)(
  'fails %s without reward on a %s violation',
  (id, ruleId, route) => {
    expect(runMissionRoute(id, route).mission.result).toMatchObject({
      status: 'failed',
      points: 0,
      stars: 0,
      verdict: { ruleId },
    });
  },
);
