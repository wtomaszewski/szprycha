import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { format } from 'prettier';
import { parse } from 'yaml';
import { placeMap } from '../src/content/signPlaces.ts';
import { readMaps } from './maps.ts';
import { signPlaces } from './sign-places.ts';

export { checkSignPlaces, signPlaces } from './sign-places.ts';
export const signLocationsFile = 'src/content/signLocations.json';

export async function signLocations(root = '.') {
  return signPlaces(await readMaps(root, 1));
}

export async function writeSignLocations(root = '.') {
  const worlds = await readMaps(root, 1);
  const places = signPlaces(worlds);
  await writeFile(
    resolve(root, signLocationsFile),
    await format(JSON.stringify(places), { parser: 'json' }),
  );
  const { znaki } = parse(
    await readFile(resolve(root, 'content/znaki.yaml'), 'utf8'),
  ) as { znaki: { kod: string }[] };
  const missing = znaki.filter(({ kod }) => !places[kod]?.length);
  const alley = znaki.filter(({ kod }) =>
    places[kod]?.every((place) => placeMap(place).alley),
  );
  console.log(
    `Album signs: ${znaki.length}, photographable: ${znaki.length - missing.length}, only in the Aleja znaków: ${alley.length}, missing: ${missing.length}`,
  );
  if (missing.length) {
    console.log(`Missing: ${missing.map(({ kod }) => kod).join(', ')}`);
    process.exitCode = 1;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  await writeSignLocations();
