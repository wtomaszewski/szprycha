import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { missionSchema } from '../../src/content/missions';
import { ui } from '../../src/core/presentation';
import { inspectionLabels } from '../../src/ui/inspectionLabels';
import { ProgressStore } from '../../src/core/progressStore';
import {
  garageRules,
  Inspection,
  parts,
  type Part,
} from '../../src/gameplay/garage/Inspection';
import { recordInspection } from '../../src/gameplay/garage/progress';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import { moduleMastery } from '../../src/progression/mastery';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readContent } from '../../tools/content';

const content = await readContent();
const tutorial = content.misje.find((m) => m.id === 'WAW-T-02')!;
const ids = [...new Set(Object.values(garageRules))];

function resolve(inspection: Inspection, part: Part) {
  return inspection.inspect(
    part,
    inspection.status(part) === 'fault' ? 'repair' : 'leave',
  )!;
}

it('draws reproducible faults across all seven parts, using exactly the garage rules', () => {
  const cases = new Set<string>();
  const draw = (seed: number) => {
    const inspection = new Inspection(seed);
    return parts.filter((part) => inspection.status(part) === 'fault');
  };
  for (let seed = 0; seed < 64; seed++) {
    const faults = draw(seed);
    expect(faults).toEqual(draw(seed));
    expect(faults.length).toBeGreaterThanOrEqual(3);
    cases.add(faults.join());
  }
  expect(cases.size).toBeGreaterThan(10);
  expect(ids.sort()).toEqual(
    content.przepisy.przepisy
      .filter((rule) => rule.detektor === 'garaz')
      .map((rule) => rule.id)
      .sort(),
  );
});

it('labels only successful repairs and keeps the distinction after other checks', () => {
  const round = new Inspection(21);
  const describe = inspectionLabels(round);
  const fault = parts.find((p) => round.status(p) === 'fault')!;
  const working = parts.find((p) => round.status(p) === 'ok')!;
  const before = describe(fault);
  expect(before).toContain(ui.garage.fault);
  round.inspect(fault, 'leave');
  expect(describe(fault)).toBe(before);
  resolve(round, fault);
  resolve(round, working);
  expect(describe(working)).toContain(ui.garage.checked);
  expect(describe(fault)).toContain(ui.garage.repaired);
});

it.each(parts)(
  '%s rejects an incorrect fix, guards the exit and credits a repair only once',
  (part) => {
    const round = Array.from({ length: 64 }, (_, i) => new Inspection(i)).find(
      (r) => r.status(part) === 'fault',
    )!;
    const ruleId = garageRules[part];
    for (const other of parts) if (part !== other) resolve(round, other);
    expect(round.inspect(part, 'leave')).toMatchObject({
      kind: 'minor',
      ruleId,
      feedbackKey: `przepisy.${ruleId}.feedback`,
    });
    if (part === 'reflector')
      expect(round.inspect(part, 'triangle')).toMatchObject({
        kind: 'minor',
        ruleId,
      });
    expect(round.departureError()).toMatchObject({
      kind: ruleId === 'KONTROLA-01' ? 'minor' : 'major',
      ruleId,
    });
    expect(round.inspect(part, 'repair')).toMatchObject({
      kind: 'good',
      ruleId,
    });
    expect(round.inspect(part, 'repair')).toBeUndefined();
    expect(round.departureError()).toBeUndefined();
  },
);

it('treats a skipped working part as minor and rejects needless repairs', () => {
  const round = new Inspection(21);
  const part = parts.find((p) => round.status(p) === 'ok')!;
  for (const other of parts) if (other !== part) resolve(round, other);
  expect(round.departureError()?.kind).toBe('minor');
  expect(round.inspect(part, 'repair')?.kind).toBe('minor');
  expect(round.inspect(part, 'leave')?.kind).toBe('good');
});

it.each([100, 75, 50] as const)(
  'builds local mastery at %i%% without changing riding points',
  (speed) => {
    const store = new ProgressStore();
    store.profile.gameSpeed = speed;
    const round = new Inspection(5);
    const balance = content.balans.mastery;
    const m01 = content.przepisy.przepisy
      .filter((r) => r.modul === 'M01')
      .map((r) => r.id);
    for (const part of parts)
      recordInspection(store, balance, resolve(round, part));
    for (const id of ids)
      expect(store.profile.mastery[id]?.value).toBeGreaterThan(0);
    expect(moduleMastery(store.profile.mastery, m01)).toBeGreaterThan(0);
    expect(store.profile.missionPoints).toBe(0);
    if (speed < 100) expect(store.profile.rankedMastery).toEqual({});
    const retry = new Inspection(9, true);
    recordInspection(store, balance, retry.departureError()!);
    expect(store.profile.mastery['KASK-01']!.value).toBe(0);
  },
);

it.each(['helmet', 'brake'] as const)(
  'WAW-T-02 cannot start or advance with a missing %s',
  (part) => {
    const world = new WorldModel(
      JSON.parse(readFileSync('maps/miasteczko.tmj', 'utf8')),
      content.balans.silnik.kafel_m,
    );
    const mission = new MissionSystem(tutorial, world, content.balans);
    const round = mission.inspection!;
    for (const other of parts) if (other !== part) resolve(round, other);
    expect(round.departureError()).toMatchObject({
      kind: 'major',
      ruleId: garageRules[part],
    });
    expect(mission.finishInspection()).toBe(false);
    mission.step(mission.start, [], undefined, undefined, {
      helmet: true,
      lights: true,
    });
    expect(mission.target?.goal.typ).toBe('przeglad_garaz');
    expect(mission.elapsedSeconds).toBe(0);
    resolve(round, part);
    expect(mission.finishInspection()).toBe(true);
    expect(mission.preparingBike).toBe(true);
    mission.step(mission.start, [], undefined, undefined, {
      helmet: false,
      lights: true,
    });
    expect(mission.preparingBike).toBe(true);
    mission.step(mission.start, [], undefined, undefined, {
      helmet: true,
      lights: true,
    });
    expect(mission.target?.goal.typ).toBe('dojedz');
    mission.rewindCheckpoint();
    expect(mission.target?.goal.typ).not.toBe('przeglad_garaz');
  },
);

it('only accepts an inspection before preparation and riding', () => {
  const [garage, prepare, ride] = tutorial.cele;
  for (const cele of [
    [garage],
    [prepare, garage, ride],
    [garage, garage, ride],
    [garage, prepare],
  ])
    expect(missionSchema.safeParse({ ...tutorial, cele }).success).toBe(false);
});
