import { expect, it } from 'vitest';
import pl from '../../i18n/pl.json';
import { textAt } from '../../src/content/translation';
import { reachedMissionPoint } from '../../src/gameplay/MissionSystem';
import { readContent } from '../../tools/content';
import { boxCenter } from '../../src/rules/world/WorldModel';
import { readMaps } from '../../tools/maps';

const content = await readContent();
const worlds = await readMaps('.', content.balans.silnik.kafel_m);
const signCodes = new Set(content.znaki.znaki.map(({ kod }) => kod));

const detectiveGoals = content.misje.flatMap((mission) =>
  mission.cele.flatMap((goal) =>
    goal.typ === 'sfotografuj' && goal.wabiki ? [{ mission, goal }] : [],
  ),
);

it('places every decoy on the map, inside the photo zone and apart from the target', () => {
  expect(detectiveGoals.map(({ mission }) => mission.id)).toEqual([
    'WAW-A1-06',
    'WAW-A2-06',
  ]);
  for (const { mission, goal } of detectiveGoals) {
    const world = worlds.get(mission.mapa ?? mission.miasto)!;
    const zone = world.pois.get(goal.poi)!;
    const ids = [goal.znak, ...goal.wabiki!.map(({ znak }) => znak)];
    expect(new Set(ids).size, mission.id).toBe(ids.length);
    for (const id of ids) {
      const sign = world.signs.find((entry) => entry.id === id);
      expect(sign, `${mission.id}: ${id}`).toBeDefined();
      expect(reachedMissionPoint(zone, sign!), `${mission.id}: ${id}`).toBe(
        true,
      );
      expect(signCodes.has(sign!.code), `${mission.id}: ${id}`).toBe(true);
      // Decoys and the odd sign only decorate the place: no rule reads them.
      expect(sign!.displayOnly, `${mission.id}: ${id}`).toBe(true);
    }
    // The goal arrow leads to the zone centre, never straight to one sign.
    const centre = boxCenter(zone);
    for (const id of ids) {
      const sign = world.signs.find((entry) => entry.id === id)!;
      expect(
        Math.hypot(sign.x - centre.x, sign.y - centre.y),
        `${mission.id}: arrow at ${id}`,
      ).toBeGreaterThan(0.8);
    }
    for (const key of [
      goal.opis,
      goal.wyjasnienie,
      goal.podpowiedz,
      ...goal.wabiki!.map(({ wyjasnienie }) => wyjasnienie),
    ])
      expect(textAt(pl, key!), `${mission.id}: ${key}`).toBeTruthy();
  }
});

it('keeps the odd sign and the decoys of each detective case', () => {
  const codes = Object.fromEntries(
    detectiveGoals.map(({ mission, goal }) => {
      const world = worlds.get(mission.mapa ?? mission.miasto)!;
      const code = (id: string) =>
        world.signs.find((sign) => sign.id === id)!.code;
      return [
        mission.id,
        {
          odd: code(goal.znak),
          decoys: goal.wabiki!.map(({ znak }) => code(znak)),
        },
      ];
    }),
  );
  // WAW-A1-06: the zebra behind the castle, before the junction with lights.
  // WAW-A2-06: the bike path off the bridge, where B-9 contradicts C-13.
  expect(codes).toEqual({
    'WAW-A1-06': { odd: 'C-12', decoys: ['D-6', 'A-29'] },
    'WAW-A2-06': { odd: 'B-9', decoys: ['C-13'] },
  });
});
