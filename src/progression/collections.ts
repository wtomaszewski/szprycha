import type { ProgressProfile } from '../core/progressStore';
import type { CityCollectible } from '../rules/world/WorldModel';

export const collectionFields = {
  gnome: 'gnomes',
  mermaid: 'mermaids',
  obwarzanek: 'obwarzanki',
  bursztyn: 'bursztyny',
  rogal: 'rogale',
  szyszka: 'szyszki',
  szpulka: 'szpulki',
  swierk: 'swierki',
} as const satisfies Record<CityCollectible['kind'], keyof ProgressProfile>;
export type CollectionField =
  (typeof collectionFields)[CityCollectible['kind']];

// Stable IDs also recognise finds saved before the free-ride achievements.
export const collectionIds = {
  gnomes: Array.from({ length: 100 }, (_, i) =>
    i === 0 ? 'dzwoneczek' : `krasnal-${i + 1}`,
  ),
  mermaids: Array.from({ length: 10 }, (_, i) => `syrenka-${i + 1}`),
};

export function collectionCount(
  profile: ProgressProfile,
  field: keyof typeof collectionIds,
) {
  const found = new Set(profile[field]);
  return collectionIds[field].filter((id) => found.has(id)).length;
}
