import { expect, it } from 'vitest';
import { examRoute } from '../../src/gameplay/exam/route';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { missionContent, runMissionRoute } from './run-mission-route';
import { routes, sideRoutes } from './wroclaw-routes';

it.each(Object.entries({ ...routes, ...sideRoutes }))(
  '%s is playable with the production map and rules',
  (id, route) => {
    const run = runMissionRoute(id, route);
    expect(
      run.mission.result,
      JSON.stringify({
        target: run.target,
        rider: run.rider,
        attempt: run.attempt,
        result: run.mission.result,
        recent: run.verdicts,
      }),
    ).toMatchObject({ status: 'completed' });
    expect(
      run.mission.result?.verdicts.map(({ ruleId }) => ruleId),
    ).not.toContain('ZNAK-B1');
    expect(run.collision).toBe(false);
    expect(run.fired).toHaveLength(
      run.mission.definition.zdarzenia_wymuszone.length,
    );
  },
);

it('unlocks the Wrocław campaign in order, independently of Warsaw and side missions', () => {
  const progress = new MissionProgress();
  const missions = missionContent.misje.filter(
    ({ miasto, poboczna }) => miasto === 'wroclaw' && !poboczna,
  );
  expect(missions.map(({ id }) => id)).toEqual(Object.keys(routes));
  for (const mission of missions) {
    expect(progress.nextMission('wroclaw', missionContent)).toBe(mission);
    expect(progress.nextMission('warszawa', missionContent)?.id).toBe(
      'WAW-T-01',
    );
    progress.complete(mission);
  }
  expect(progress.nextMission('wroclaw', missionContent)).toBeUndefined();
});

it('can finish the Wrocław control ride within the licence limits', () => {
  const balance = missionContent.balans.licencja;
  const { mission } = runMissionRoute(
    examRoute('wroclaw', balance),
    routes['WRO-A2-01'],
  );
  expect(
    mission.result?.verdicts.filter(({ ruleId }) => ruleId === 'MAN-01'),
  ).toMatchObject([
    { kind: 'good', evidence: { direction: 'right', signal: 'right' } },
  ]);
  expect(mission.result?.status).toBe('completed');
  const errors = mission.result!.verdicts.filter(({ kind }) => kind !== 'good');
  expect(errors.filter(({ kind }) => kind === 'major')).toHaveLength(0);
  expect(
    errors.filter(({ kind }) => kind === 'minor').length,
    JSON.stringify(
      errors.map(({ ruleId, evidence }) => ({ ruleId, evidence })),
    ),
  ).toBeLessThanOrEqual(balance.przejazd_max_minor);
});
