import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, test } from 'vitest';
import { parse } from 'yaml';
import {
  exhibitBoard,
  exhibitFace,
  exhibitPlacementOk,
  nearbyPhotoSubject,
  photoCenter,
  safePhotoSpot,
} from '../../src/gameplay/signPhoto';
import pl from '../../i18n/pl.json';
import { pixelFontCovers, pixelTextWidth } from '../../src/render/pixelFont';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readMaps } from '../../tools/maps';
import { checkSignPlaces, signPlaces } from '../../tools/sign-places';

interface TiledObject {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties?: { name: string; value: unknown }[];
}
interface TiledLayer {
  name: string;
  objects?: TiledObject[];
}

const { znaki } = parse(await readFile('content/znaki.yaml', 'utf8')) as {
  znaki: { kod: string }[];
};
const codes = znaki.map(({ kod }) => kod);
const {
  silnik: { kafel_m },
  album,
} = parse(await readFile('content/balans.yaml', 'utf8')) as {
  silnik: { kafel_m: number };
  album: { zasieg_zdjecia_m: number };
};
const source = await readFile('maps/miasteczko.tmj', 'utf8');
const tiled = () => JSON.parse(source) as { layers: TiledLayer[] };
const layer = (map: { layers: TiledLayer[] }, name: string) =>
  map.layers.find((entry) => entry.name === name)!.objects!;
/** The first sign board, after the opening header board. */
const firstBoard = (map: { layers: TiledLayer[] }) =>
  layer(map, 'exhibits').find(({ name }) => name === 'aleja-A-1')!;
const worlds = await readMaps('.', kafel_m);
const town = worlds.get('miasteczko')!;
const pixels = 1 / town.metersPerPixel;
const alleyCodes = [
  ...['A-1', 'A-2', 'A-5', 'A-6a', 'A-8', 'A-14', 'A-16', 'A-21', 'A-24'],
  ...['A-29', 'A-30', 'B-33', 'B-43', 'C-2', 'C-4', 'C-5', 'C-9', 'C-13a'],
  ...['C-16', 'D-2', 'D-6b', 'T-22', 'P-10', 'P-11', 'P-12', 'P-13', 'S-6'],
  'S-7',
];

function withTown(map: { layers: TiledLayer[] }) {
  return new Map([...worlds, ['miasteczko', new WorldModel(map, kafel_m)]]);
}

describe('Aleja znaków', () => {
  test('(a) every album sign has at least one place to photograph', () => {
    const places = signPlaces(worlds);
    for (const code of codes)
      expect(places[code]?.length ?? 0, code).toBeGreaterThan(0);
    expect(() => checkSignPlaces(worlds, codes)).not.toThrow();
    // The boards cover exactly the signs with no real road situation.
    for (const code of alleyCodes)
      expect(places[code], code).toEqual(['miasteczko/aleja']);
  });

  test('(b) validation fails for a missing place or a misplaced board', () => {
    const empty = tiled();
    layer(empty, 'exhibits').length = 0;
    expect(() => checkSignPlaces(withTown(empty), codes)).toThrow(
      `Signs with no place to photograph: ${alleyCodes.join(', ')}`,
    );
    const placements: [string, number, number][] = [
      ['roadway', 480, 900],
      ['cycle path', 624, 900],
      ['lawn', 200, 1150],
      ['sidewalk edge, board over the roadway', 380, 900],
      ['sidewalk, board over the road beyond', 368, 710],
    ];
    for (const [where, x, y] of placements) {
      const map = tiled();
      Object.assign(firstBoard(map), { x, y });
      expect(() => checkSignPlaces(withTown(map), codes), where).toThrow(
        'Map miasteczko: exhibit aleja-A-1 must stand on a sidewalk, pedestrian zone or park path, off crossings and clear of the roadway, cycle paths and buildings',
      );
    }
    // Nor may a board lean into a building beside the sidewalk.
    const kiosk = tiled();
    layer(kiosk, 'blocks').push({
      name: 'test-kiosk',
      x: 330,
      y: 860,
      width: 16,
      height: 60,
      properties: [],
    });
    Object.assign(firstBoard(kiosk), { x: 356, y: 900 });
    expect(() => checkSignPlaces(withTown(kiosk), codes)).toThrow(
      'exhibit aleja-A-1 must stand on a sidewalk',
    );
    // A crossing painted over the sidewalk is no place for a board either.
    const crossing = tiled();
    layer(crossing, 'crossings').push({
      name: 'test-zebra',
      x: 352,
      y: 880,
      width: 32,
      height: 40,
      properties: [
        { name: 'kind', value: 'pedestrian' },
        { name: 'axis', value: 'x' },
      ],
    });
    Object.assign(firstBoard(crossing), { x: 368, y: 900 });
    expect(() => checkSignPlaces(withTown(crossing), codes)).toThrow(
      'exhibit aleja-A-1 must stand on a sidewalk',
    );
    const foreign = tiled();
    firstBoard(foreign).properties = [{ name: 'code', value: 'X-1' }];
    expect(() => checkSignPlaces(withTown(foreign), codes)).toThrow(
      'shows X-1 from outside the album',
    );
  });

  test('(d) boards stay out of the road signs and leave the rules world unchanged', () => {
    expect(town.exhibits.map(({ code }) => code)).toEqual([
      undefined,
      ...alleyCodes,
      undefined,
    ]);
    const signIds = new Set(
      [...town.signs, ...town.signals].map(({ id }) => id),
    );
    const signCodes = new Set(
      [...town.signs, ...town.signals].map(({ code }) => code),
    );
    for (const exhibit of town.exhibits) {
      expect(signIds.has(exhibit.id), exhibit.id).toBe(false);
      if (exhibit.code)
        expect(signCodes.has(exhibit.code), exhibit.code).toBe(false);
    }
    // Rule detectors, missions, NPC traffic and route checks read only these
    // fields; without the boards they are identical, so every rule scenario
    // on this map (tests/rules/*.yaml) gives the same verdicts as before.
    const without = tiled();
    without.layers = without.layers.filter(({ name }) => name !== 'exhibits');
    const plain = new WorldModel(without, kafel_m);
    expect(plain.exhibits).toEqual([]);
    // isDeepStrictEqual: the same structural check as toEqual (plus
    // prototypes), without the 2–3 s of matcher bookkeeping on a whole map
    // that pushed this test past the 5 s timeout in CI.
    expect(isDeepStrictEqual({ ...town, exhibits: [] }, { ...plain })).toBe(
      true,
    );
  });

  test('boards stand on the sidewalk, clear of the kerb, signs, props and points of interest', () => {
    for (const exhibit of town.exhibits)
      expect(exhibitPlacementOk(town, exhibit), exhibit.id).toBe(true);
    const boards = town.exhibits.map((exhibit) => {
      const face = exhibitFace(exhibit, town.metersPerPixel);
      return {
        id: exhibit.id,
        x: face.x * pixels,
        y: face.y * pixels,
        width: face.width * pixels,
        height: face.height * pixels,
      };
    });
    // Where the sidewalk is wider than the board, the board leans over the
    // lawn: at least 8 px between the board and any roadway.
    const roadways = town.zones.filter(({ kind }) => kind === 'roadway');
    for (const [index, board] of boards.entries()) {
      const exhibit = town.exhibits[index]!;
      // y = 22: the sidewalk is exactly the board's height, so it stays put.
      if (exhibit.y * pixels < 740) continue;
      for (const road of roadways) {
        const gapX = Math.max(
          road.x * pixels - (board.x + board.width),
          board.x - (road.x + road.width) * pixels,
        );
        const gapY = Math.max(
          road.y * pixels - (board.y + board.height),
          board.y - (road.y + road.height) * pixels,
        );
        expect(
          Math.max(gapX, gapY),
          `${board.id} by ${road.id}`,
        ).toBeGreaterThanOrEqual(8);
      }
    }
    const map = tiled();
    const clear = [
      // Road signs are drawn about 20 px around their anchor.
      ...[...town.signs, ...town.signals].map(({ id, x, y }) => ({
        id,
        x: x * pixels - 20,
        y: y * pixels - 20,
        width: 40,
        height: 40,
      })),
      ...[...layer(map, 'props'), ...layer(map, 'pois')].map(
        ({ name, x, y, width, height }) => ({
          id: name,
          x: x - 8,
          y: y - 8,
          width: width + 16,
          height: height + 16,
        }),
      ),
    ];
    for (const board of boards)
      for (const other of [...clear, ...boards]) {
        if (other === board) continue;
        const overlap =
          board.x < other.x + other.width &&
          other.x < board.x + board.width &&
          board.y < other.y + other.height &&
          other.y < board.y + board.height;
        expect(overlap, `${board.id} covers ${other.id}`).toBe(false);
      }
  });

  test('header boards open and close the alley and are never photographed', () => {
    const headers = town.exhibits.filter(({ kind }) => kind === 'header');
    expect(headers.map(({ id }) => id)).toEqual([
      'aleja-poczatek',
      'aleja-koniec',
    ]);
    expect(town.exhibits[0]!.kind).toBe('header');
    expect(town.exhibits.at(-1)!.kind).toBe('header');
    expect(Object.keys(signPlaces(worlds))).not.toContain(undefined);
    // Standing right at each header, with every sign still to collect, the
    // camera never picks the header itself.
    const known = new Map(codes.map((code) => [code, true]));
    for (const header of headers) {
      const subject = nearbyPhotoSubject(
        town,
        { x: header.x, y: header.y - town.metersPerPixel },
        0,
        true,
        known,
        {},
        album.zasieg_zdjecia_m,
      );
      expect(subject).toBeDefined();
      expect(subject).not.toBe(header);
      expect(subject!.code).toMatch(/^[A-Z]/);
      // A board photo is centred on the board, not on its legs.
      if ('kind' in subject!)
        expect(photoCenter(subject, town.metersPerPixel).y).toBeLessThan(
          subject.y,
        );
    }
    const onlyHeaders = {
      ...town,
      signs: [],
      signals: [],
      exhibits: headers,
    };
    for (const header of headers)
      expect(
        nearbyPhotoSubject(
          onlyHeaders,
          { x: header.x, y: header.y - town.metersPerPixel },
          0,
          true,
          known,
          {},
          album.zasieg_zdjecia_m,
        ),
      ).toBeUndefined();
  });

  test('board lettering fits: the alley title from pl.json and every code', () => {
    const lines = pl.m5c.alleyTitle.toLocaleUpperCase('pl').split(' ');
    expect(lines.length).toBeLessThanOrEqual(2);
    for (const line of lines) {
      expect(pixelFontCovers(line), line).toBe(true);
      expect(pixelTextWidth(line), line).toBeLessThanOrEqual(
        exhibitBoard.header.width - 6,
      );
    }
    for (const code of alleyCodes) {
      expect(pixelFontCovers(code), code).toBe(true);
      expect(pixelTextWidth(code), code).toBeLessThanOrEqual(
        exhibitBoard.board.width - 2,
      );
    }
  });

  test('form one walk in album order, reached on foot from the tutorial start', () => {
    // Consecutive boards are within camera range of each other, so the alley
    // reads as one place (the widest gaps keep a lamp, a tree, B-2 and B-20
    // clear).
    for (let i = 1; i < town.exhibits.length; i++) {
      const a = town.exhibits[i - 1]!;
      const b = town.exhibits[i]!;
      expect(
        Math.hypot(a.x - b.x, a.y - b.y),
        `${a.id} → ${b.id}`,
      ).toBeLessThanOrEqual(album.zasieg_zdjecia_m);
    }
    // Flood the pedestrian surfaces on an 8 px grid from the sidewalk beside
    // the tutorial start, never touching a roadway, cycle path or crossing.
    const start = town.pois.get('tutorial_start')!;
    const step = 8;
    const key = (x: number, y: number) => `${x},${y}`;
    const walkable = (x: number, y: number) =>
      safePhotoSpot(town, { x: x / pixels, y: y / pixels });
    const first = { x: 368, y: Math.round((start.y * pixels) / step) * step };
    expect(walkable(first.x, first.y)).toBe(true);
    expect(Math.abs(first.x - start.x * pixels)).toBeLessThan(64);
    const seen = new Set([key(first.x, first.y)]);
    const queue = [first];
    while (queue.length) {
      const { x, y } = queue.pop()!;
      for (const [dx, dy] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ] as const) {
        const next = { x: x + dx, y: y + dy };
        if (
          next.x < 0 ||
          next.y < 0 ||
          next.x > 800 ||
          next.y > 1400 ||
          seen.has(key(next.x, next.y)) ||
          !walkable(next.x, next.y)
        )
          continue;
        seen.add(key(next.x, next.y));
        queue.push(next);
      }
    }
    for (const exhibit of town.exhibits) {
      const x = Math.floor((exhibit.x * pixels) / step) * step;
      const y = Math.floor((exhibit.y * pixels) / step) * step;
      const reached = [0, step].some((dx) =>
        [0, step].some((dy) => seen.has(key(x + dx, y + dy))),
      );
      expect(reached, exhibit.id).toBe(true);
    }
  });
});
