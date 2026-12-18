import { expect } from 'vitest';
import { TILE } from '../../src/render/artFrames';
import { missionContent, runMissionRoute } from '../missions/run-mission-route';
import type { Waypoint } from '../missions/warsaw-routes';

export function checkPickupShortcut(
  id: string,
  detour: Waypoint[],
  direct: Waypoint[],
  delivery: Waypoint[],
) {
  const clean = runMissionRoute(id, [...detour, ...delivery]);
  const ride = runMissionRoute(id, direct);
  const walk = runMissionRoute(id, [
    ...direct.map((point, index) => ({ ...point, walking: index === 0 })),
    { ...delivery[0]!, walking: false },
    ...delivery.slice(1),
  ]);
  for (const route of [clean, walk, ride]) expect(route.collision).toBe(false);
  for (const route of [clean, walk])
    expect(route.mission.result).toMatchObject({
      status: 'completed',
      stars: 3,
      illegalShortcut: false,
      penaltyPoints: 0,
    });

  const { definition, start } = clean.mission;
  const balance = missionContent.balans;
  // The attempt ends on entry. Compare the full approaches to the same
  // pickup, not the elapsed time of a failed run with a completed one.
  const length = (route: Waypoint[]) => {
    const scale = balance.silnik.kafel_m / TILE;
    let x = start.x / scale;
    let y = start.y / scale;
    let distance = 0;
    for (const point of route) {
      distance += Math.hypot(point.x - x, point.y - y);
      x = point.x;
      y = point.y;
    }
    return distance;
  };
  expect(direct.at(-1)).toEqual(detour.at(-1));
  expect(length(direct)).toBeLessThan(length(detour) * 0.75);

  const signs = ride.signs.filter(
    ({ affects }) => affects === definition.skrot!.odcinek,
  );
  expect(signs).toHaveLength(2);
  for (const sign of signs)
    expect(sign).toMatchObject({ code: 'B-1', exceptBicycles: false });
  const active = signs.filter(({ displayOnly }) => !displayOnly);
  expect(active).toHaveLength(1);
  const failed = ride.mission.result!;
  expect(failed).toMatchObject({
    status: 'failed',
    reason: 'dowolny_blad',
    stars: 0,
    points: 0,
    illegalShortcut: true,
    timeBonusEligible: false,
    timeBonus: 0,
    penaltyPoints: balance.misja.kara_minor,
    verdict: {
      ruleId: 'ZNAK-B1',
      kind: 'minor',
      highlight: { signId: active[0]!.id },
    },
  });
  const bonus = balance.uwaga_drogowki.bonus_madra_glowa;
  expect(failed.timeBonus + bonus).toBeLessThan(failed.penaltyPoints);
  expect(failed.points + bonus).toBeLessThan(clean.mission.result!.points);
}
