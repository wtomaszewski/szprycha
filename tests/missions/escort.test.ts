import { expect, it } from 'vitest';
import { emptyEscort, stepEscort } from '../../src/gameplay/escort';
import { runMissionRoute } from './run-mission-route';
import { campaignRoutes } from './warsaw-campaign-routes';

it.each(['minor', 'major'] as const)(
  'reports a %s only once at the first follower’s replay pose',
  (kind) => {
    const waiting = stepEscort(emptyEscort, 8, undefined, [
      { kind, ruleId: 'MAN-01' },
    ]);
    expect(waiting.notices).toEqual([]);
    const before = stepEscort(waiting, 9, 7.99, []);
    expect(before.repeated).toBe(0);
    const arrival = stepEscort(before, 10, 8, []);
    expect(arrival.notices).toEqual([{ at: 8, ruleId: 'MAN-01' }]);
    expect(stepEscort(arrival, 11, 8, [])).toEqual({
      ...emptyEscort,
      repeated: 1,
    });
    expect(waiting.repeated).toBe(0);
  },
);

it('ignores a clean ride and keeps distinct errors on one frame', () => {
  const clean = stepEscort(emptyEscort, 1, 0, [
    { kind: 'good', ruleId: 'MAN-01' },
  ]);
  expect(stepEscort(clean, 2, 1, [])).toEqual(emptyEscort);
  const waiting = stepEscort(clean, 3, 2, [
    { kind: 'minor', ruleId: 'MAN-01' },
    { kind: 'major', ruleId: 'PIER-01' },
  ]);
  const arrival = stepEscort(waiting, 4, 3, []);
  expect(arrival.notices.map((entry) => entry.ruleId)).toEqual([
    'MAN-01',
    'PIER-01',
  ]);
  expect(arrival.repeated).toBe(2);
});

it('keeps points and stars for a single wrong GDZIE-10 answer in WAW-A3-02', () => {
  const id = 'WAW-A3-02';
  const route = campaignRoutes[id];
  const corrected = [{ ...route[0]!, answer: 0 }, ...route];
  const { mission } = runMissionRoute(id, corrected);
  const baseline = runMissionRoute(
    { ...mission.definition, towarzysze: 0 },
    corrected,
  ).mission.result!;
  const result = mission.result!;
  expect(result.status).toBe('completed');
  const waiting = stepEscort(
    emptyEscort,
    0,
    undefined,
    result.verdicts.filter((v) => v.ruleId === 'GDZIE-10'),
  );
  expect(stepEscort(waiting, 1, 0, []).repeated).toBe(1);
  expect(result).toMatchObject({
    points: baseline.points,
    stars: baseline.stars,
    penaltyPoints: baseline.penaltyPoints,
  });
});
