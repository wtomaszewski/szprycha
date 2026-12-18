import { orderSeed } from '../gameplay/procedural/seed';
import type { Verdict } from '../rules/types';

/** Kategorie komentarza DJ-a Dzwonka po misji (docs/02_fabula.md). */
export const djCategories = ['clean', 'habit', 'mistakes', 'failure'] as const;
export type DjCategory = (typeof djCategories)[number];

/** Liczba kwestii w każdej kategorii (`dj.after.<kategoria>.<1..n>`). */
export const djLinesPerCategory = 4;

export const djLineKeys = djCategories.flatMap((category) =>
  Array.from(
    { length: djLinesPerCategory },
    (_, index) => `dj.after.${category}.${index + 1}`,
  ),
);

/**
 * Kwestie czytane przez lektora na ekranie wyniku. Po porażce lektor czyta
 * wskazówkę Sierżant Oli o bezpieczeństwie, więc DJ jest tam tylko napisem.
 */
export const djVoiceKeys = djLineKeys.filter(
  (key) => !key.startsWith('dj.after.failure.'),
);

export interface DjRide {
  /** `typ` misji; samouczek nie dostaje komentarza. */
  missionType: string;
  /** Egzamin ma własny komentarz DJ-a. */
  exam?: boolean;
  status: 'completed' | 'failed';
  verdicts: readonly Pick<Verdict, 'kind' | 'ruleId'>[];
  illegalShortcut?: boolean;
  /** Upadek do wody albo powrót po pominiętym nawyku: przejazd nie był czysty. */
  setback?: boolean;
  /** Reguła wskazana w wyniku jako dobry nawyk (np. z klipu chwały). */
  habitRuleId?: string;
}

export interface DjComment {
  category: DjCategory;
  key: string;
  /** Reguła z `content/przepisy.yaml`, którą DJ chwali w kategorii `habit`. */
  ruleId?: string;
}

export function djCategory(ride: DjRide): DjCategory | undefined {
  if (ride.exam || ride.missionType === 'samouczek') return undefined;
  if (ride.status === 'failed') return 'failure';
  // Błąd lub nielegalny skrót nigdy nie dostaje pochwały.
  if (
    ride.illegalShortcut ||
    ride.setback ||
    ride.verdicts.some(({ kind }) => kind === 'minor' || kind === 'major')
  )
    return 'mistakes';
  return habitRule(ride) ? 'habit' : 'clean';
}

function habitRule(ride: DjRide) {
  const good = ride.verdicts.filter(({ kind }) => kind === 'good');
  if (
    ride.habitRuleId &&
    good.some(({ ruleId }) => ruleId === ride.habitRuleId)
  )
    return ride.habitRuleId;
  return good[0]?.ruleId;
}

/**
 * Wybiera jedną kwestię DJ-a. Deterministycznie: ziarno to id misji
 * i numer przejazdu, bez `Math.random`.
 */
export function djComment(
  missionId: string,
  ride: number,
  result: DjRide,
): DjComment | undefined {
  const category = djCategory(result);
  if (!category) return undefined;
  const index = orderSeed(`${missionId}#${ride}`) % djLinesPerCategory;
  return {
    category,
    key: `dj.after.${category}.${index + 1}`,
    ...(category === 'habit' ? { ruleId: habitRule(result) } : {}),
  };
}
