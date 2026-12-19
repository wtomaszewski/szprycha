import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, test } from 'vitest';
import { parse } from 'yaml';
import manifest from '../../assets/manifest.json';
import pl from '../../i18n/pl.json';
import { signImageFile } from '../../src/content/signIllustrations';
import { placeMap } from '../../src/content/signPlaces';
import storedLocations from '../../src/content/signLocations.json';
import { signHint } from '../../src/ui/SignHint';
import { checkSignIllustrations } from '../../tools/content';
import { plateHeight, signArt, signSize } from '../../tools/sign-art';
import { signLocations } from '../../tools/sign-locations';

const { znaki } = parse(await readFile('content/znaki.yaml', 'utf8')) as {
  znaki: { kod: string }[];
};
const codes = znaki.map(({ kod }) => kod);
const palette = new Set(
  (await readFile('assets/palette.hex', 'utf8'))
    .split(/\s+/)
    .filter(Boolean)
    .map((hex) => hex.replace('#', '').toLowerCase()),
);
const art = new Map(signArt());

describe('Album sign illustrations', () => {
  test('cover every album sign at 64×64 (plates 64 wide) with palette colours only', async () => {
    expect([...art.keys()].sort()).toEqual([...codes].sort());
    for (const code of codes) {
      const image = art.get(code)!;
      expect([image.width, image.height], code).toEqual([
        signSize,
        plateHeight[code] ?? signSize,
      ]);
      const colours = new Set<string>();
      // One expect per sign, not per pixel: ~225k matcher calls pushed this
      // test past the 5 s timeout on a busy CI runner.
      const alphas = new Set<number>();
      for (let i = 0; i < image.data.length; i += 4) {
        const alpha = image.data[i + 3]!;
        alphas.add(alpha);
        if (alpha)
          colours.add(
            [...image.data.subarray(i, i + 3)]
              .map((value) => value.toString(16).padStart(2, '0'))
              .join(''),
          );
      }
      expect(
        [...alphas].filter((alpha) => alpha !== 0 && alpha !== 255),
        code,
      ).toEqual([]);
      expect(colours.size, code).toBeGreaterThan(1);
      for (const colour of colours)
        expect(palette.has(colour), `${code}: #${colour}`).toBe(true);
    }
  });

  test('are committed as generated and listed in the asset manifest', async () => {
    for (const code of codes) {
      const file = `generated/signs/${signImageFile(code)}`;
      const stored = PNG.sync.read(await readFile(`assets/${file}`));
      expect(Buffer.from(stored.data), code).toEqual(
        Buffer.from(art.get(code)!.data),
      );
      expect(
        manifest.assets.find((asset) => asset.file === file),
        code,
      ).toMatchObject({
        width: signSize,
        height: plateHeight[code] ?? signSize,
      });
    }
  });

  test('have a description of their look for every sign', () => {
    const descriptions: Record<string, string> = pl.quiz.signAlt;
    expect(Object.keys(descriptions).sort()).toEqual([...codes].sort());
  });

  test('content validation fails when an illustration is missing', async () => {
    await expect(
      checkSignIllustrations('.', codes, pl),
    ).resolves.toBeUndefined();
    const empty = await mkdtemp(join(tmpdir(), 'signs-'));
    await expect(checkSignIllustrations(empty, ['A-1'], pl)).rejects.toThrow(
      'Missing sign illustration: A-1',
    );
    await expect(
      checkSignIllustrations('.', ['A-1'], { quiz: { signAlt: {} } }),
    ).rejects.toThrow('Missing sign illustration description: A-1');
  });
});

describe('Album hints', () => {
  test('follow the photographable signs on the maps', async () => {
    expect(storedLocations).toEqual(await signLocations());
    const cities: Record<string, string> = pl.cityPicker;
    for (const places of Object.values(storedLocations))
      for (const place of places) {
        const { map } = placeMap(place);
        expect(map === 'miasteczko' || Boolean(cities[map]), place).toBe(true);
      }
  });

  test('name the place to look for a sign', () => {
    expect(signHint('A-11a')).toBe(
      `${pl.m5c.albumWhere} ${pl.cityPicker.warszawa}`,
    );
    expect(signHint('B-20')).toBe(
      `${pl.m5c.albumWhere} ${pl.driving.title}, ${pl.cityPicker.warszawa}, ${pl.cityPicker.wroclaw} ${pl.m5c.albumElsewhere}`,
    );
    // No road situation for it in the game: a board in the Aleja znaków.
    expect(signHint('P-13')).toBe(
      `${pl.m5c.albumWhere} Miasteczko ruchu – Aleja znaków`,
    );
    expect(signHint('P-13')).toBe(
      `${pl.m5c.albumWhere} ${pl.m5c.albumAlley.replace('{place}', pl.driving.title)}`,
    );
  });
});
