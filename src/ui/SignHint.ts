import { ui } from '../core/presentation';
import { placeMap } from '../content/signPlaces';
import signLocations from '../content/signLocations.json';

const shownPlaces = 3;

/** Where to look for a sign, generated from the maps (tools/sign-locations.ts). */
export function signHint(code: string) {
  // validate:content guarantees a place for every album sign.
  const places: readonly string[] =
    (signLocations as Readonly<Record<string, readonly string[]>>)[code] ?? [];
  const cities: Readonly<Record<string, string>> = ui.cityPicker;
  const names = places.slice(0, shownPlaces).map((place) => {
    const { map, alley } = placeMap(place);
    const name = map === 'miasteczko' ? ui.driving.title : cities[map]!;
    return alley ? ui.m5c.albumAlley.replace('{place}', name) : name;
  });
  const more = places.length > shownPlaces ? ` ${ui.m5c.albumElsewhere}` : '';
  return `${ui.m5c.albumWhere} ${names.join(', ')}${more}`;
}
