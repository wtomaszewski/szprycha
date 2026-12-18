import { expect, it } from 'vitest';
import { checkB1Shortcut } from './b1-shortcut';
import { missionContent, runMissionRoute } from '../missions/run-mission-route';
import { routes, shortcuts } from '../missions/wroclaw-routes';

const ids = Object.keys(shortcuts) as (keyof typeof shortcuts)[];

it('covers every marked shortcut in the Wrocław campaign', () => {
  const marked = missionContent.misje.filter(
    ({ miasto, skrot }) => miasto === 'wroclaw' && skrot,
  );
  expect(marked.map(({ id }) => id)).toEqual(ids);
  expect(marked.map(({ akt }) => akt)).toEqual([1, 1, 1, 2, 2, 2, 3, 3]);
});

it.each(ids)(
  '%s: riding past B-1 saves time but costs points and a star',
  (id) => checkB1Shortcut(id, routes[id], shortcuts[id]),
);

it.each(['WRO-A1-04', 'WRO-A2-03'] as const)(
  '%s: walking the bike through the signed passage still earns three stars',
  (id) => {
    const [approach, ...delivery] = shortcuts[id];
    const { mission, collision, signs } = runMissionRoute(id, [
      { ...approach!, walking: true },
      ...delivery,
    ]);
    expect(collision).toBe(false);
    expect(mission.result).toMatchObject({
      status: 'completed',
      stars: 3,
      illegalShortcut: false,
      penaltyPoints: 0,
    });
    const passage = signs.filter(
      ({ affects }) => affects === mission.definition.skrot!.odcinek,
    );
    expect(passage).toMatchObject([
      { code: 'B-1', facing: 'W', exceptBicycles: false },
      { code: 'B-1', facing: 'E', exceptBicycles: false, displayOnly: true },
    ]);
  },
);
