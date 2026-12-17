import { expect, it } from 'vitest';
import { missionContent, runMissionRoute } from '../missions/run-mission-route';
import { routes, shortcuts } from '../missions/wroclaw-routes';

const ids = Object.keys(shortcuts) as (keyof typeof shortcuts)[];
const balance = missionContent.balans;

it('covers every marked shortcut in the Wrocław campaign', () => {
  const marked = missionContent.misje.filter(
    ({ miasto, skrot }) => miasto === 'wroclaw' && skrot,
  );
  expect(marked.map(({ id }) => id)).toEqual(ids);
  expect(marked.map(({ akt }) => akt)).toEqual([1, 1, 2, 2, 3, 3]);
});

it.each(ids)(
  '%s: riding past B-1 saves time but costs points and a star',
  (id) => {
    const legal = runMissionRoute(id, routes[id]);
    const shortcut = runMissionRoute(id, shortcuts[id]);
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
    expect(barred.verdicts.filter(({ kind }) => kind !== 'good')).toMatchObject(
      [
        {
          ruleId: 'ZNAK-B1',
          kind: 'minor',
          highlight: { signId: `${segment}-B-1` },
        },
      ],
    );
    expect(barred.elapsedSeconds).toBeLessThan(clean.elapsedSeconds);
    // Even the control question cannot offset the penalty, regardless of time.
    const bonus = balance.uwaga_drogowki.bonus_madra_glowa;
    expect(barred.timeBonus + bonus).toBeLessThan(barred.penaltyPoints);
    expect(barred.points + bonus).toBeLessThan(clean.points);
  },
);
