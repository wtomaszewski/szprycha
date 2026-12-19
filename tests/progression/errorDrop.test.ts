import { describe, expect, it } from 'vitest';
import {
  errorDrop,
  errorDropSummary,
  recordSituation,
  situationLimit,
  situationLogSchema,
  type SituationLogs,
} from '../../src/progression/errorDrop';
import type { Verdict } from '../../src/rules/types';
import { readContent } from '../../tools/content';

const { balans } = await readContent();
const threshold = balans.postep.spadek_bledow_min;

/** `x` = mistake, `.` = good verdict. */
function log(pattern: string, ruleId = 'ZNAK-STOP') {
  const logs: SituationLogs = {};
  for (const mark of pattern) {
    const kind: Verdict['kind'] = mark === 'x' ? 'minor' : 'good';
    recordSituation(logs, ruleId, kind);
  }
  return logs;
}

describe('recordSituation', () => {
  it('stores mistakes as bits and stops after ten situations', () => {
    const logs: SituationLogs = {};
    recordSituation(logs, 'ZNAK-STOP', 'major');
    recordSituation(logs, 'ZNAK-STOP', 'good');
    recordSituation(logs, 'ZNAK-STOP', 'minor');
    expect(logs).toEqual({ 'ZNAK-STOP': { n: 3, bad: 0b101 } });
    const full = log('x.x.x....x');
    expect(full['ZNAK-STOP']).toEqual({ n: 10, bad: 0b1000010101 });
    const before = structuredClone(full);
    recordSituation(full, 'ZNAK-STOP', 'major');
    recordSituation(full, 'ZNAK-STOP', 'good');
    expect(full).toEqual(before);
    expect(situationLogSchema.safeParse(full['ZNAK-STOP']).success).toBe(true);
  });

  it('rejects mistakes outside recorded situations and logs longer than ten', () => {
    expect(situationLogSchema.safeParse({ n: 2, bad: 4 }).success).toBe(false);
    expect(situationLogSchema.safeParse({ n: 11, bad: 0 }).success).toBe(false);
    expect(situationLogSchema.safeParse({ n: 0, bad: 0 }).success).toBe(true);
  });
});

describe('errorDrop', () => {
  it('has no result without data or before ten situations', () => {
    expect(errorDrop('ZNAK-STOP', undefined)).toBeUndefined();
    expect(errorDrop('ZNAK-STOP', log('xxxxx....')['ZNAK-STOP'])).toBe(
      undefined,
    );
    expect(errorDropSummary(undefined, ['ZNAK-STOP'], threshold)).toEqual({
      measured: 0,
      learning: [],
      share: undefined,
    });
  });

  it('skips rules without mistakes in the first five situations (A = 0)', () => {
    const logs = log('.....xxxxx');
    expect(errorDrop('ZNAK-STOP', logs['ZNAK-STOP'])).toBeUndefined();
    expect(errorDropSummary(logs, ['ZNAK-STOP'], threshold).measured).toBe(0);
  });

  it('counts the first five and the next five situations', () => {
    expect(errorDrop('ZNAK-STOP', log('xxx..x....')['ZNAK-STOP'])).toEqual({
      ruleId: 'ZNAK-STOP',
      first: 3,
      next: 1,
      drop: 2 / 3,
    });
    expect(errorDrop('ZNAK-STOP', log('x....xx...')['ZNAK-STOP'])!.drop).toBe(
      -1,
    );
  });

  it('treats a drop exactly at the threshold as learning', () => {
    expect(threshold).toBe(0.5);
    const atThreshold = log('xx...x....');
    const below = log('xxx..xx...', 'KASK-01');
    const result = errorDropSummary(
      { ...atThreshold, ...below },
      ['ZNAK-STOP', 'KASK-01'],
      threshold,
    );
    expect(result.learning).toEqual([
      { ruleId: 'ZNAK-STOP', first: 2, next: 1, drop: 0.5 },
    ]);
    expect(result).toMatchObject({ measured: 2, share: 0.5 });
    expect(errorDropSummary(atThreshold, ['ZNAK-STOP'], 0.51).learning).toEqual(
      [],
    );
  });

  it('ignores situations after the tenth and orders the profile summary', () => {
    const logs: SituationLogs = {
      ...log('xx........', 'A'),
      ...log('xxxx.x....', 'B'),
      ...log('x.........', 'C'),
      ...log('xxxx......', 'D'),
      ...log('x....x....', 'E'),
      ...log('.....x....', 'F'),
      ...log('xxxx', 'G'),
    };
    for (let i = 0; i < 5; i++) recordSituation(logs, 'A', 'major');
    expect(logs['A']!.n).toBe(situationLimit);
    const order = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const first = errorDropSummary(logs, order, threshold);
    // Equal drops: more initial mistakes first, then content order.
    expect(first.learning.map(({ ruleId }) => ruleId)).toEqual([
      'D',
      'A',
      'C',
      'B',
    ]);
    expect(first).toMatchObject({ measured: 5, share: 4 / 5 });
    // Deterministic and free of side effects.
    const copy = structuredClone(logs);
    expect(errorDropSummary(logs, order, threshold)).toEqual(first);
    expect(logs).toEqual(copy);
    // Rules outside the given list are not counted.
    expect(errorDropSummary(logs, ['E'], threshold)).toEqual({
      measured: 1,
      learning: [],
      share: 0,
    });
  });
});
