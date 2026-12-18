import { expect } from 'vitest';
import { missionContent, runMissionRoute } from '../missions/run-mission-route';
import type { Waypoint } from '../missions/warsaw-routes';

export function checkB1Shortcut(
  id: string,
  legalRoute: Waypoint[],
  shortcutRoute: Waypoint[],
) {
  const balance = missionContent.balans;
  const legal = runMissionRoute(id, legalRoute);
  const shortcut = runMissionRoute(id, shortcutRoute);
  expect(legal.collision).toBe(false);
  expect(shortcut.collision).toBe(false);
  const clean = legal.mission.result!;
  const barred = shortcut.mission.result!;
  expect(clean).toMatchObject({
    status: 'completed',
    stars: 3,
    illegalShortcut: false,
    timeBonusEligible: true,
    penaltyPoints: 0,
  });
  expect(barred).toMatchObject({
    status: 'completed',
    stars: 2,
    illegalShortcut: true,
    timeBonusEligible: false,
    timeBonus: 0,
    penaltyPoints: balance.misja.kara_minor,
  });

  const segment = shortcut.mission.definition.skrot!.odcinek;
  const sign = shortcut.signs.find(
    ({ affects, displayOnly }) => affects === segment && !displayOnly,
  );
  expect(sign?.code).toBe('B-1');
  expect(sign?.exceptBicycles).not.toBe(true);
  expect(barred.verdicts.filter(({ kind }) => kind !== 'good')).toMatchObject([
    {
      ruleId: 'ZNAK-B1',
      kind: 'minor',
      highlight: { signId: sign!.id },
    },
  ]);
  expect(barred.elapsedSeconds).toBeLessThan(clean.elapsedSeconds);
  // Even the control question cannot offset the penalty, regardless of time.
  const bonus = balance.uwaga_drogowki.bonus_madra_glowa;
  expect(barred.timeBonus + bonus).toBeLessThan(barred.penaltyPoints);
  expect(barred.points + bonus).toBeLessThan(clean.points);
}
