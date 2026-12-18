import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import { trainingFirstAid } from '../../src/gameplay/trainingFirstAid';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readContent } from '../../tools/content';
import { analyseMapCoverage } from '../../tools/map-coverage';

const content = await readContent();
const map = JSON.parse(readFileSync('maps/miasteczko.tmj', 'utf8'));
const world = new WorldModel(map, content.balans.silnik.kafel_m);

it('only counts aid choices at a playable training site', () => {
  const coverage = (map: WorldModel) =>
    analyseMapCoverage(
      map,
      [],
      content.przepisy.przepisy,
      content.misje,
    ).modules.find(({ module }) => module === 'M07')!.map;
  expect(coverage(world)).toEqual(['PP-01', 'PP-02', 'PP-03', 'PP-04']);
  const withoutTrigger = new WorldModel(map, content.balans.silnik.kafel_m);
  const triggers = new Map(withoutTrigger.triggers);
  triggers.delete('training-aid-approach');
  Object.assign(withoutTrigger, { triggers });
  expect(coverage(withoutTrigger)).toEqual([]);
});

it('announces the fall once, waits for a safe stop and scores each first attempt once', () => {
  const exercise = new MissionSystem(
    trainingFirstAid(world, content.misje)!,
    world,
    content.balans,
  );
  const pos = exercise.start;
  expect(
    exercise.step(pos, [], undefined, undefined, undefined, 3)?.events,
  ).toMatchObject([{ typ: 'po_zdarzeniu', regula: 'PP-01' }]);
  expect(exercise.pendingChoice).toBeUndefined();
  const ids = ['PP-01', 'PP-03', 'PP-02', 'PP-04'];
  for (const id of ids) {
    expect(exercise.step(pos, [])?.events).toBeUndefined();
    const choice = exercise.pendingChoice!;
    expect(choice.regula).toBe(id);
    if (id === 'PP-01')
      expect(
        exercise.answerChoice((choice.poprawna + 1) % choice.odpowiedzi.length)
          ?.correct,
      ).toBe(false);
    expect(exercise.answerChoice(choice.poprawna)?.correct).toBe(true);
    exercise.step(pos, []);
  }
  expect(exercise.result?.verdicts.map((v) => [v.ruleId, v.kind])).toEqual(
    ids.map((id) => [id, id === 'PP-01' ? 'minor' : 'good']),
  );
});
