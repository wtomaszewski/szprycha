import { expect, it } from 'vitest';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import {
  certificateAccess,
  learningReport,
  practiceRules,
} from '../../src/ui/ParentProgress';
import pl from '../../i18n/pl.json';
import { moduleLevels } from '../../src/ui/SkillMap';
import { readContent } from '../../tools/content';

const content = await readContent();

it('keeps practiced zeroes, skips unseen rules and takes the five lowest in stable order', () => {
  const progress = new MissionProgress();
  expect(practiceRules(progress, content)).toEqual([]);
  const rules = content.przepisy.przepisy.slice(0, 6);
  const values = [20, 60, 0, 20, 10, 5];
  rules.forEach(({ id }, index) => {
    progress.store.profile.mastery[id] = {
      value: values[index]!,
      goodToday: 0,
    };
  });
  const before = structuredClone(progress.store.profile);
  const result = practiceRules(progress, content);
  expect(result.map((r) => r.id)).toEqual(
    [2, 5, 4, 0, 3].map((i) => rules[i]!.id),
  );
  expect(result[3]?.description).toBe(rules[0]!.dla_dziecka);
  expect(result[3]?.places.length).toBeGreaterThan(0);
  expect(progress.store.profile).toEqual(before);
});

it('omits mastered rules even when fewer than five rules were practiced', () => {
  const progress = new MissionProgress();
  progress.store.profile.mastery = {
    'KASK-01': { value: 95, goodToday: 0 },
    'WYP-01': { value: 100, goodToday: 0 },
  };
  expect(practiceRules(progress, content)).toEqual([]);
});

it('excludes the threshold and keeps content order for ties just below it', () => {
  const progress = new MissionProgress();
  const threshold = content.balans.licencja.mastery_min_modul;
  progress.store.profile.mastery = {
    'WYP-02': { value: threshold - 1, goodToday: 0 },
    'WYP-01': { value: threshold, goodToday: 0 },
    'KASK-01': { value: threshold - 1, goodToday: 0 },
  };
  expect(practiceRules(progress, content).map(({ id }) => id)).toEqual([
    'KASK-01',
    'WYP-02',
  ]);
});

it('uses Skill Map mastery including unseen rules and truncates to tenths', () => {
  const progress = new MissionProgress();
  progress.recordQuizAnswer('ZNAK-STOP', true, content.balans.mastery);
  const levels = moduleLevels(progress, content);
  expect(levels).toHaveLength(8);
  for (const { module, value, percent } of levels) {
    const expected = progress.moduleMastery(module, content);
    expect(value).toBe(expected);
    expect(percent).toBe(
      `${(Math.floor(expected * 10) / 10).toLocaleString('pl-PL')}%`,
    );
  }
});

it('offers export only after passing and with working browser printing', () => {
  expect(certificateAccess(false, false, true)).toBe('pending');
  expect(certificateAccess(true, false, true)).toBe('available');
  expect(certificateAccess(true, false, false)).toBe('unsupported');
  expect(certificateAccess(true, true, true)).toBe('unsupported');
});

it('explains the errors-drop measure until a rule has ten situations with an early mistake', () => {
  const progress = new MissionProgress();
  const empty = learningReport(progress, content);
  expect(empty).toEqual({
    rules: [],
    summary: pl.parentZone.learningEmpty.replace('{count}', '10'),
  });
  progress.store.profile.firstSituations = {
    'ZNAK-STOP': { n: 9, bad: 0b11111 },
    'KASK-01': { n: 10, bad: 0b1111100000 },
  };
  expect(learningReport(progress, content)).toEqual(empty);
});

it('lists at most three learning rules with child-friendly texts and a profile share', () => {
  const progress = new MissionProgress();
  const rules = content.przepisy.przepisy;
  const ids = rules.slice(0, 6).map(({ id }) => id);
  // A → B: 3 → 1, 2 → 0, 1 → 0, 4 → 2, 5 → 0 and 2 → 2 (below threshold).
  const masks = [
    0b0000100111, 0b0000000011, 0b0000000001, 0b0001101111, 0b0000011111,
    0b0001100011,
  ];
  progress.store.profile.firstSituations = Object.fromEntries(
    ids.map((id, i) => [id, { n: 10, bad: masks[i]! }]),
  );
  const before = structuredClone(progress.store.profile);
  const report = learningReport(progress, content);
  expect(report.rules.map(({ id }) => id)).toEqual([ids[4], ids[1], ids[2]]);
  expect(report.rules[0]).toEqual({
    id: ids[4],
    description: rules[4]!.dla_dziecka,
    change: 'Pierwsze 5 sytuacji: 5 błędów · kolejne 5: 0 błędów',
  });
  expect(report.rules[1]!.change).toBe(
    'Pierwsze 5 sytuacji: 2 błędy · kolejne 5: 0 błędów',
  );
  expect(report.rules[2]!.change).toBe(
    'Pierwsze 5 sytuacji: 1 błąd · kolejne 5: 0 błędów',
  );
  expect(report.summary).toBe(
    'Błędów ubyło o co najmniej 50% w 5 z 6 przepisów (83%).',
  );
  expect(report.note).toContain('na urządzeniu');
  for (const text of [report.summary, report.note!])
    expect(text).not.toMatch(/słab|źle|zł[ey]/i);
  expect(progress.store.profile).toEqual(before);

  progress.store.profile.firstSituations = {
    [ids[0]!]: { n: 10, bad: 0b0000100111 },
  };
  expect(learningReport(progress, content).summary).toBe(
    'Błędów ubyło o co najmniej 50% w 1 z 1 przepisu (100%).',
  );
});
