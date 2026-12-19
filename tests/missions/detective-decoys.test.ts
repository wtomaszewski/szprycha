import { describe, expect, it } from 'vitest';
import { missionSchema } from '../../src/content/missions';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import type {
  PointOfInterest,
  WorldModel,
} from '../../src/rules/world/WorldModel';
import { readContent } from '../../tools/content';

const { balans } = await readContent();
const range = balans.album.zasieg_zdjecia_m;

const poi = (id: string, x: number, y: number, width = 0, height = 0) => ({
  id,
  x,
  y,
  width,
  height,
  heading: 0,
});
const start = poi('start', 0, 10);
const photoZone = poi('foto', 0, 0, 20, 4);
const end = poi('end', 40, 10);
const sign = (id: string, code: string, x: number) => ({
  id,
  code,
  x,
  y: 1,
  width: 0,
  height: 0,
  affects: 'road',
  facing: 'E' as const,
  exceptBicycles: false,
  displayOnly: true,
});
const signs = [
  sign('odd', 'C-12', 2),
  sign('zebra', 'D-6', 10),
  sign('lights', 'A-29', 17),
  sign('outside', 'D-6', 30),
];
const world = {
  pois: new Map<string, PointOfInterest>(
    [start, photoZone, end].map((point) => [point.id, point]),
  ),
  triggers: new Map(),
  zones: [],
  signs,
} as unknown as Pick<WorldModel, 'pois' | 'triggers' | 'zones' | 'signs'>;

function definition(
  photo: Record<string, unknown> = {
    wyjasnienie: 'misje.WAW-A1-06.przestawiony',
    podpowiedz: 'misje.WAW-A1-06.podpowiedz',
    wabiki: [
      { znak: 'zebra', wyjasnienie: 'misje.WAW-A1-06.wabik_d6' },
      { znak: 'lights', wyjasnienie: 'misje.WAW-A1-06.wabik_a29' },
    ],
  },
) {
  return missionSchema.parse({
    id: 'WAW-A1-06',
    miasto: 'warszawa',
    akt: 1,
    tytul: 'misje.WAW-A1-06.tytul',
    zleceniodawca: 'sierzant_ola',
    typ: 'detektyw_znakow',
    start: { poi: 'start' },
    cele: [
      { typ: 'sfotografuj', poi: 'foto', znak: 'odd', ...photo },
      { typ: 'dojedz', poi: 'end' },
    ],
    checkpointy: [],
    reguly_cwiczone: ['PIER-08'],
    par_s: 60,
    min_dobre_nawyki: 0,
    nagrody: { zetony: 0, xp: 0 },
  });
}

const at = (x: number) => ({ x, y: 2 });

describe('detective photo goal with decoys', () => {
  it('explains a decoy without completing the goal, then completes on the odd sign', () => {
    const mission = new MissionSystem(definition(), world, balans);
    mission.step(at(10), []);
    expect(mission.canPhotograph(at(10), 0)).toBe(true);
    expect(mission.photograph(at(10), 0)).toEqual({
      sign: 'zebra',
      correct: false,
      explanation: 'misje.WAW-A1-06.wabik_d6',
    });
    mission.step(at(10), []);
    expect(mission.target?.goal.typ).toBe('sfotografuj');
    expect(mission.photoHint).toBeUndefined();

    expect(mission.photograph(at(2), 0)).toEqual({
      sign: 'odd',
      correct: true,
      explanation: 'misje.WAW-A1-06.przestawiony',
    });
    expect(mission.canPhotograph(at(2), 0)).toBe(false);
    mission.step(at(2), []);
    expect(mission.target?.goal.typ).toBe('dojedz');
    mission.step(end, []);
    expect(mission.result).toMatchObject({ status: 'completed', photos: 1 });
  });

  it('photographs the nearest sign in range', () => {
    const mission = new MissionSystem(definition(), world, balans);
    // 3.9 m from the odd sign and 4.1 m from the zebra: the odd sign wins.
    expect(mission.photograph({ x: 5.9, y: 1 }, 0)?.sign).toBe('odd');
    const other = new MissionSystem(definition(), world, balans);
    expect(other.photograph({ x: 6.1, y: 1 }, 0)?.sign).toBe('zebra');
    // A tie keeps the target, listed first.
    const tie = new MissionSystem(definition(), world, balans);
    expect(tie.photograph({ x: 6, y: 1 }, 0)?.correct).toBe(true);
  });

  it('shows a hint after the second decoy photo', () => {
    const mission = new MissionSystem(definition(), world, balans);
    expect(mission.photograph(at(17), 0)?.correct).toBe(false);
    expect(mission.photoHint).toBeUndefined();
    expect(mission.photograph(at(10), 0)).toEqual({
      sign: 'zebra',
      correct: false,
      explanation: 'misje.WAW-A1-06.wabik_d6',
      hint: 'misje.WAW-A1-06.podpowiedz',
    });
    expect(mission.photoHint).toBe('misje.WAW-A1-06.podpowiedz');
    expect(mission.photograph(at(17), 0)).toMatchObject({
      correct: false,
      hint: 'misje.WAW-A1-06.podpowiedz',
    });
    expect(mission.photograph(at(2), 0)?.correct).toBe(true);
    expect(mission.photoHint).toBeUndefined();
  });

  it('needs a stop in the zone and a sign within the album range', () => {
    const mission = new MissionSystem(definition(), world, balans);
    expect(mission.canPhotograph(at(2), 1)).toBe(false);
    expect(mission.photograph(at(30), 0)).toBeUndefined();
    const far = new MissionSystem(
      definition(),
      {
        ...world,
        signs: [
          sign('odd', 'C-12', 0),
          sign('zebra', 'D-6', 19.5),
          sign('lights', 'A-29', 19.5),
        ],
      } as typeof world,
      { ...balans, album: { ...balans.album, zasieg_zdjecia_m: 3 } },
    );
    expect(far.canPhotograph(at(10), 0)).toBe(false);
    expect(far.photograph(at(10), 0)).toBeUndefined();
    expect(far.canPhotograph(at(2), 0)).toBe(true);
    expect(range).toBeGreaterThan(3);
  });

  it('keeps the old photo goal without decoys: any stop in the zone shows the target', () => {
    const mission = new MissionSystem(definition({}), world, balans);
    expect(mission.canPhotograph(at(19), 0)).toBe(true);
    expect(mission.photograph(at(19), 0)).toEqual({
      sign: 'odd',
      correct: true,
    });
    expect(mission.photoHint).toBeUndefined();
  });

  it('rejects decoys outside the zone, duplicates of the target and missing texts', () => {
    expect(
      () =>
        new MissionSystem(
          definition({
            wyjasnienie: 'misje.WAW-A1-06.przestawiony',
            podpowiedz: 'misje.WAW-A1-06.podpowiedz',
            wabiki: [
              { znak: 'outside', wyjasnienie: 'misje.WAW-A1-06.wabik_d6' },
            ],
          }),
          world,
          balans,
        ),
    ).toThrow('sign outside is outside its photo POI');
    const withoutAlbum = { ...balans, album: undefined };
    expect(() => new MissionSystem(definition(), world, withoutAlbum)).toThrow(
      'decoys need the album photo range',
    );
    expect(() =>
      definition({
        wyjasnienie: 'misje.WAW-A1-06.przestawiony',
        podpowiedz: 'misje.WAW-A1-06.podpowiedz',
        wabiki: [{ znak: 'odd', wyjasnienie: 'misje.WAW-A1-06.wabik_d6' }],
      }),
    ).toThrow('Decoys must differ from the target');
    expect(() =>
      definition({
        wyjasnienie: 'misje.WAW-A1-06.przestawiony',
        wabiki: [{ znak: 'zebra', wyjasnienie: 'misje.WAW-A1-06.wabik_d6' }],
      }),
    ).toThrow('Decoys need an explanation and a hint');
    expect(() =>
      definition({ podpowiedz: 'misje.WAW-A1-06.podpowiedz' }),
    ).toThrow('Decoys need an explanation and a hint');
  });
});
