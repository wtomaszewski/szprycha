import type { Verdict } from '../rules/types';

export const companionDelay = 19;

type Mistake = { at: number; ruleId: string };
export type Escort = {
  pending: readonly Mistake[];
  repeated: number;
  notices: readonly Mistake[];
};

export const emptyEscort: Escort = { pending: [], repeated: 0, notices: [] };

// The replay timestamp identifies the exact pose even on loops and at stops.
export function stepEscort(
  state: Escort,
  riderAt: number,
  followerAt: number | undefined,
  verdicts: readonly Pick<Verdict, 'kind' | 'ruleId'>[],
): Escort {
  let pending = state.pending;
  for (const { kind, ruleId } of verdicts)
    if (kind === 'minor' || kind === 'major')
      pending = [...pending, { at: riderAt, ruleId }];
  let count = 0;
  while (
    followerAt !== undefined &&
    count < pending.length &&
    pending[count]!.at <= followerAt
  )
    count++;
  if (!count && pending === state.pending && !state.notices.length)
    return state;
  return {
    pending: pending.slice(count),
    repeated: state.repeated + count,
    notices: pending.slice(0, count),
  };
}
