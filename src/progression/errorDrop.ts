import { z } from 'zod';
import type { Verdict } from '../rules/types';

/**
 * docs/01 „Mierniki sukcesu”: errors in a rule's first five situations
 * compared with the next five. Only the first ten verdicts are kept.
 */
export const situationWindow = 5;
export const situationLimit = 2 * situationWindow;

/** `bad` is a bit mask: bit i is set when situation i + 1 was a mistake. */
export const situationLogSchema = z
  .strictObject({
    n: z.number().int().min(0).max(situationLimit),
    bad: z.number().int().nonnegative(),
  })
  .refine(({ n, bad }) => bad < 2 ** n, 'Mistake outside recorded situations');
export type SituationLog = z.infer<typeof situationLogSchema>;
export type SituationLogs = Record<string, SituationLog>;

export interface ErrorDrop {
  ruleId: string;
  /** Mistakes in situations 1–5 (A). */
  first: number;
  /** Mistakes in situations 6–10 (B). */
  next: number;
  /** (A − B) / A. */
  drop: number;
}

/** Record one road verdict. The log stays unchanged after ten situations. */
export function recordSituation(
  logs: SituationLogs,
  ruleId: string,
  kind: Verdict['kind'],
) {
  const entry = Object.hasOwn(logs, ruleId)
    ? logs[ruleId]!
    : (logs[ruleId] = { n: 0, bad: 0 });
  if (entry.n >= situationLimit) return;
  if (kind !== 'good') entry.bad |= 1 << entry.n;
  entry.n++;
}

function mistakes(bad: number, from: number) {
  let total = 0;
  for (let i = from; i < from + situationWindow; i++) total += (bad >> i) & 1;
  return total;
}

/** Undefined until ten situations are recorded or when the first five had no mistakes. */
export function errorDrop(
  ruleId: string,
  log: SituationLog | undefined,
): ErrorDrop | undefined {
  if (!log || log.n < situationLimit) return;
  const first = mistakes(log.bad, 0);
  if (!first) return;
  const next = mistakes(log.bad, situationWindow);
  return { ruleId, first, next, drop: (first - next) / first };
}

/**
 * Profile summary for rules in content order: `measured` rules have ten
 * situations and A > 0, `learning` reached the drop threshold. Learning rules
 * are sorted by the largest drop, then by more initial mistakes, then content order.
 */
export function errorDropSummary(
  logs: SituationLogs | undefined,
  ruleIds: readonly string[],
  threshold: number,
) {
  const measured: ErrorDrop[] = [];
  for (const ruleId of ruleIds) {
    const result =
      logs && Object.hasOwn(logs, ruleId)
        ? errorDrop(ruleId, logs[ruleId])
        : undefined;
    if (result) measured.push(result);
  }
  const learning = measured
    .filter(({ drop }) => drop >= threshold)
    .sort((a, b) => b.drop - a.drop || b.first - a.first);
  return {
    measured: measured.length,
    learning,
    share: measured.length ? learning.length / measured.length : undefined,
  };
}
