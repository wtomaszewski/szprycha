import { expect, it } from 'vitest';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { certificateAccess, practiceRules } from '../../src/ui/ParentProgress';
import { moduleLevels } from '../../src/ui/SkillMap';
import { readContent } from '../../tools/content';

const content = await readContent();

it('keeps practiced zeroes, skips unseen rules and takes the five lowest in stable order', () => {
  const progress = new MissionProgress();
  expect(practiceRules(progress, content)).toEqual([]);
  const rules = content.przepisy.przepisy.slice(0, 6);
  const values = [20, 80, 0, 20, 10, 5];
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
