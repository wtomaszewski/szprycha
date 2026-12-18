import { ui } from '../core/presentation';
import signLocations from '../content/signLocations.json';

const shownPlaces = 3;

/** Where to look for a sign, generated from the maps (tools/sign-locations.ts). */
export function signHint(code: string) {
  const places: readonly string[] = (
    signLocations as Readonly<Record<string, readonly string[]>>
  )[code] ??
    // Signs without a map yet get their boards in Miasteczko Ruchu (M26b).
    ['miasteczko'];
  const cities: Readonly<Record<string, string>> = ui.cityPicker;
  const names = places
    .slice(0, shownPlaces)
    .map((id) => (id === 'miasteczko' ? ui.driving.title : cities[id]!));
  const more = places.length > shownPlaces ? ` ${ui.m5c.albumElsewhere}` : '';
  return `${ui.m5c.albumWhere} ${names.join(', ')}${more}`;
}
