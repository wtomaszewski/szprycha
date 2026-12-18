import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { format } from 'prettier';
import { campaignCity } from '../src/content/missions.ts';
import { readMaps } from './maps.ts';

export const signLocationsFile = 'src/content/signLocations.json';

/** Maps where each sign can be photographed, Miasteczko first. */
export async function signLocations(root = '.') {
  const order: readonly string[] = ['miasteczko', ...campaignCity.options];
  const rank = (id: string) =>
    order.includes(id) ? order.indexOf(id) : order.length;
  const worlds = [...(await readMaps(root, 1))].sort(
    ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
  );
  const places = new Map<string, string[]>();
  for (const [id, world] of worlds)
    for (const sign of [...world.signs, ...world.signals]) {
      if ('displayOnly' in sign && sign.displayOnly) continue;
      const maps = places.get(sign.code) ?? [];
      if (!maps.includes(id)) maps.push(id);
      places.set(sign.code, maps);
    }
  return Object.fromEntries([...places].sort(([a], [b]) => a.localeCompare(b)));
}

export async function writeSignLocations(root = '.') {
  await writeFile(
    resolve(root, signLocationsFile),
    await format(JSON.stringify(await signLocations(root)), {
      parser: 'json',
    }),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  await writeSignLocations();
