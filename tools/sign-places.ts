import { alleyPlace } from '../src/content/signPlaces.ts';
import { campaignCity } from '../src/content/missions.ts';
import { exhibitPlacementOk } from '../src/gameplay/signPhoto.ts';
import type { WorldModel } from '../src/rules/world/WorldModel.ts';

/**
 * Places where each sign can be photographed, Miasteczko first: a map id for
 * a real sign or signal, or `<map>/aleja` for a board in the Aleja znaków.
 */
export function signPlaces(worlds: ReadonlyMap<string, WorldModel>) {
  const order: readonly string[] = ['miasteczko', ...campaignCity.options];
  const rank = (id: string) =>
    order.includes(id) ? order.indexOf(id) : order.length;
  const sorted = [...worlds].sort(
    ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
  );
  const places = new Map<string, string[]>();
  const add = (code: string, place: string) => {
    const list = places.get(code) ?? [];
    if (!list.includes(place)) list.push(place);
    places.set(code, list);
  };
  for (const [id, world] of sorted) {
    for (const sign of [...world.signs, ...world.signals])
      if (!('displayOnly' in sign && sign.displayOnly)) add(sign.code, id);
    for (const exhibit of world.exhibits)
      if (exhibit.kind === 'board' && !places.get(exhibit.code)?.includes(id))
        add(exhibit.code, alleyPlace(id));
  }
  return Object.fromEntries([...places].sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * Every album sign needs a place to photograph it, and every board must stand
 * on a pedestrian surface off crossings, its board clear of the carriageway,
 * cycle paths, crossings and buildings.
 */
export function checkSignPlaces(
  worlds: ReadonlyMap<string, WorldModel>,
  codes: readonly string[],
) {
  const catalog = new Set(codes);
  for (const [map, world] of worlds)
    for (const exhibit of world.exhibits) {
      if (exhibit.kind === 'board' && !catalog.has(exhibit.code))
        throw new Error(
          `Map ${map}: exhibit ${exhibit.id} shows ${exhibit.code} from outside the album`,
        );
      if (!exhibitPlacementOk(world, exhibit))
        throw new Error(
          `Map ${map}: exhibit ${exhibit.id} must stand on a sidewalk, pedestrian zone or park path, off crossings and clear of the roadway, cycle paths and buildings`,
        );
    }
  const places = signPlaces(worlds);
  const missing = codes.filter((code) => !places[code]?.length);
  if (missing.length)
    throw new Error(`Signs with no place to photograph: ${missing.join(', ')}`);
}
