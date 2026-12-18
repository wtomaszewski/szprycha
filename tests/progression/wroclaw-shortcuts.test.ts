import { expect, it } from 'vitest';
import { checkB1Shortcut } from './b1-shortcut';
import { missionContent } from '../missions/run-mission-route';
import { routes, shortcuts } from '../missions/wroclaw-routes';

const ids = Object.keys(shortcuts) as (keyof typeof shortcuts)[];

it('covers every marked shortcut in the Wrocław campaign', () => {
  const marked = missionContent.misje.filter(
    ({ miasto, skrot }) => miasto === 'wroclaw' && skrot,
  );
  expect(marked.map(({ id }) => id)).toEqual(ids);
  expect(marked.map(({ akt }) => akt)).toEqual([1, 1, 2, 2, 3, 3]);
});

it.each(ids)(
  '%s: riding past B-1 saves time but costs points and a star',
  (id) => checkB1Shortcut(id, routes[id], shortcuts[id]),
);
