import { describe, expect, it } from 'vitest';
import pl from '../../i18n/pl.json';
import { readContent } from '../../tools/content';
import {
  djCategories,
  djCategory,
  djComment,
  djLineKeys,
  djVoiceKeys,
  type DjRide,
} from '../../src/progression/djComment';
import { textAt } from '../../src/content/translation';

const content = await readContent();
const good = { ruleId: 'ZNAK-STOP', kind: 'good' } as const;
const minor = { ruleId: 'GDZIE-03', kind: 'minor' } as const;
const major = { ruleId: 'SYG-01', kind: 'major' } as const;

const ride = (patch: Partial<DjRide> = {}): DjRide => ({
  missionType: 'dostawa',
  status: 'completed',
  verdicts: [],
  ...patch,
});

describe('komentarz DJ-a po misji', () => {
  it('wybiera każdą kategorię', () => {
    expect(djCategory(ride())).toBe('clean');
    expect(djCategory(ride({ verdicts: [good] }))).toBe('habit');
    expect(djCategory(ride({ verdicts: [good, minor] }))).toBe('mistakes');
    expect(djCategory(ride({ status: 'failed' }))).toBe('failure');
    expect(djCategory(ride({ status: 'failed', verdicts: [good] }))).toBe(
      'failure',
    );
  });

  it('nigdy nie chwali przejazdu z błędem poważnym ani skrótem', () => {
    for (const verdicts of [[major], [good, major], [major, good]])
      expect(djCategory(ride({ verdicts }))).toBe('mistakes');
    expect(djCategory(ride({ verdicts: [good], illegalShortcut: true }))).toBe(
      'mistakes',
    );
    expect(djCategory(ride({ verdicts: [good], setback: true }))).toBe(
      'mistakes',
    );
    expect(djCategory(ride({ setback: true }))).toBe('mistakes');
    for (let count = 1; count <= 40; count++) {
      const comment = djComment(
        'WAW-A1-01',
        count,
        ride({ verdicts: [good, major] }),
      );
      expect(comment?.category).toBe('mistakes');
      expect(comment?.ruleId).toBeUndefined();
    }
  });

  it('pomija samouczek i egzamin', () => {
    expect(djComment('WAW-T-01', 1, ride({ missionType: 'samouczek' }))).toBe(
      undefined,
    );
    expect(djComment('WAW-A1-01', 1, ride({ exam: true }))).toBeUndefined();
    expect(
      djComment('WAW-A1-01', 1, ride({ exam: true, status: 'failed' })),
    ).toBeUndefined();
    const tutorials = content.misje.filter(({ typ }) => typ === 'samouczek');
    expect(tutorials.length).toBeGreaterThan(0);
  });

  it('jest deterministyczny i zależy od misji oraz numeru przejazdu', () => {
    const result = ride({ verdicts: [good] });
    const keys = new Set<string>();
    for (let count = 1; count <= 30; count++) {
      const first = djComment('WRO-A2-03', count, result);
      expect(djComment('WRO-A2-03', count, result)).toEqual(first);
      keys.add(first!.key);
    }
    expect(keys.size).toBe(4);
  });

  it('chwali nawyk wskazany w wyniku nazwą reguły z przepisów', () => {
    const verdicts = [good, { ruleId: 'GDZIE-06', kind: 'good' }] as const;
    expect(
      djComment('WAW-A1-01', 1, ride({ verdicts, habitRuleId: 'GDZIE-06' }))
        ?.ruleId,
    ).toBe('GDZIE-06');
    expect(djComment('WAW-A1-01', 1, ride({ verdicts }))?.ruleId).toBe(
      'ZNAK-STOP',
    );
    // Wskazanie nawyku, którego nie było w ocenach, nie wymyśla reguły.
    expect(
      djComment('WAW-A1-01', 1, ride({ verdicts, habitRuleId: 'SYG-01' }))
        ?.ruleId,
    ).toBe('ZNAK-STOP');
    const rules = new Set(content.przepisy.przepisy.map(({ id }) => id));
    expect(rules.has('ZNAK-STOP') && rules.has('GDZIE-06')).toBe(true);
  });

  it('ma co najmniej 4 kwestie w każdej kategorii w i18n', () => {
    expect(djLineKeys).toHaveLength(djCategories.length * 4);
    for (const key of djLineKeys) {
      const text = textAt(pl, key);
      expect(text, key).toBeTruthy();
      expect(text, key).not.toMatch(/\{[^{}]+\}/);
    }
    expect(textAt(pl, 'dj.after.habitRule')).toContain('{rule}');
    expect(djVoiceKeys.some((key) => key.includes('failure'))).toBe(false);
    expect(djVoiceKeys).toHaveLength(12);
  });
});
