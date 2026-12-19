import type { tiledMap } from './tiled-map.ts';

const east = 0;
const west = Math.PI;
const north = -Math.PI / 2;
const south = Math.PI / 2;

export function wroclawMissionSites({
  rect,
  polyline,
}: ReturnType<typeof tiledMap>) {
  const points: [string, number, number, number, number?][] = [
    ['rynek-start', 2912, 2016, east],
    ['rynek-polnoc', 3504, 1880, north],
    ['zebra-poludnie', 3448, 1864, north],
    ['zebra-polnoc', 3448, 1658, north],
    ['rynek-parkowanie', 3092, 2348, south],
    ['rynek-zachodni', 2624, 1872, north],
    ['poludnie-ola', 2688, 2774, south],
    ['poludnie-ola-za', 2688, 3008, south],
    ['pod-ratuszem', 3024, 1912, east],
    ['most-tumski-poludnie', 2624, 1572, north],
    ['most-tumski-srodek', 2624, 1072, north],
    ['most-tumski-polnoc', 2624, 864, north],
    ['ostrow-przed', 2624, 1336, east],
    ['wro-podworze-ostrow', 2112, 544, east],
    ['wro-podworze-bilet', 2112, 2528, east],
    ['ostrow-za', 2680, 620, south],
    ['ostrow-latarnie', 2624, 1216, north],
    ['rynek-foto-a7', 2802, 1682, west, 44],
    ['rynek-foto-d1', 2642, 1678, south, 48],
    ['hala-rondo-zachod', 4384, 1792, east],
    ['hala-rondo-poludnie', 4576, 1904, east],
    ['hala-rondo-wschod', 4752, 1792, north],
    ['hala-rondo-polnoc', 4640, 1616, west],
    ['hala-okrag-zachod', 4432, 1760, south],
    ['hala-okrag-poludnie', 4608, 1936, east],
    ['hala-okrag-wschod', 4784, 1760, north],
    ['hala-okrag-polnoc', 4608, 1584, west],
    ['hala-ddr', 4704, 2144, east],
    ['hala-lacznik', 4896, 2144, east],
    ['zoo-ciag', 4992, 2208, south],
    ['zoo-polowa', 4992, 2416, south],
    ['zoo-brama', 4992, 2512, south],
    ['japonski-most-poludnie', 5248, 2456, north],
    ['japonski-most-polnoc', 5248, 2080, north],
    ['dworzec-pas-start', 3088, 3056, east],
    ['dworzec-przystanek', 3728, 2855, east],
    ['dworzec-przejazd-przed', 2624, 2776, east],
    ['dworzec-przejazd-za', 2864, 2776, east],
    ['dworzec-wejscie', 3928, 2802, east],
    ['sky-wlot', 2608, 3056, east],
    ['sky-ddr', 2624, 2720, north],
    ['sky-p23', 3304, 3056, east],
    ['sky-pas-koniec', 4136, 3056, east],
    ['sky-aleja-zachod', 2400, 2848, west],
    ['sky-za', 2810, 3056, east],
    ['mapa-start', 3024, 2776, west],
    ['zachod-od-centrum', 1080, 2776, west],
    ['zachod-luk', 928, 2800, north],
    ['zachod-kolej-start', 928, 2710, north],
    ['zachod-kolej-miedzy', 928, 2410, north],
    ['zachod-kolej-meta', 928, 2112, north],
    ['zachod-pobocze', 880, 1992, north],
    ['zachod-objazd', 1104, 3032, east],
    ['zachod-tablica', 720, 3208, east, 48],
    ['bulwar-start', 4032, 1540, west],
    ['bulwar-wschod', 3664, 1540, west],
    ['bulwar-rynek', 3504, 1540, west],
    ['bulwar-most', 2624, 1536, west],
    ['bulwar-dalej', 2128, 1536, west],
    ['bulwar-meta', 1256, 1536, west],
    ['bulwar-ciag', 1712, 1596, west],
    ['bulwar-pomoc', 1376, 1602, west],
    ['nadodrze-start', 3344, 1580, south],
    ['nadodrze-pas', 3344, 1632, south],
    ['nadodrze-meta', 3344, 1672, south],
    ['slodowa-poludnie', 3552, 1512, north],
    ['slodowa-polnoc', 3552, 1358, north],
    ['slodowa-lody', 3712, 1304, east],
    ['fontanna-zbiorka', 4896, 664, east],
    ['fontanna-meta', 5016, 172, east],
    ['hala-dojazd', 4896, 936, north],
    ['hala-most-polnoc', 4640, 1040, north],
    ['hala-most-poludnie', 4640, 1464, south],
    ['zachod-most-polnoc', 992, 960, south],
    ['zachod-most-poludnie', 992, 1490, south],
  ];
  return {
    pois: points.map(([id, x, y, heading, size = 52]) =>
      rect(id, x - size / 2, y - size / 2, size, size, { heading }),
    ),
    trafficRoutes: [
      polyline(
        'piesi-solny',
        [
          [2980, 2300],
          [3220, 2300],
        ],
        {
          kind: 'pedestrian',
          speed: 1.4,
          event_only: true,
        },
      ),
      // WRO-B-08: walkers on the icy pavement north of the Market Square.
      polyline(
        'piesi-oblodzony-chodnik',
        [
          [3240, 1648],
          [2900, 1648],
        ],
        {
          kind: 'pedestrian',
          speed: 1.2,
          event_only: true,
        },
      ),
      polyline(
        'rowerzysta-odrzanski',
        [
          [2072, 1590],
          [1420, 1590],
        ],
        {
          kind: 'cyclist',
          speed: 2,
          event_only: true,
        },
      ),
    ],
    raceRoutes: [
      polyline(
        'mapa-gangu',
        [
          [2880, 2776],
          [2128, 2776],
          [1584, 2776],
          [1080, 2776],
          [1080, 2640],
        ],
        { speed: 3.8 },
      ),
      polyline(
        'turbo-odra',
        [
          [4032, 1548],
          [3420, 1548],
          // Turn back just inside B-1 and rejoin the riverside cycle path.
          [3396, 1572],
          [3420, 1548],
          [2624, 1548],
          [2128, 1548],
          [2128, 1582],
          [1280, 1582],
          [1256, 1540],
        ],
        { speed: 6.2 },
      ),
    ],
  };
}
