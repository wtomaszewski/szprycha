import type { GameContent } from '../../content/schemas';
import type { ProgressStore } from '../../core/progressStore';
import { applyProfileMastery, localDay } from '../../progression/mastery';
import type { Verdict } from '../../rules/types';

// This stationary exercise earns mastery, never road streaks or riding points.
export function recordInspection(
  store: ProgressStore,
  balance: GameContent['balans']['mastery'],
  verdict: Verdict,
) {
  const day = localDay(new Date());
  store.change((profile, canRank) =>
    applyProfileMastery(
      profile,
      canRank,
      verdict.ruleId,
      verdict.kind,
      balance,
      day,
    ),
  );
}
