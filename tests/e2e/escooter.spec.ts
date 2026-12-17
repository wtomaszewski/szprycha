import { expect, test } from '@playwright/test';
import type { RuleFeedback } from '../../src/ui/RuleFeedback';
import type { Verdict } from '../../src/rules/types';
import type { ReplayBuffer } from '../../src/gameplay/ReplayBuffer';
import type { WorldModel } from '../../src/rules/world/WorldModel';
import type { RoutedAgent } from '../../src/sim/TrafficParticipants';
import { chooseCity, startAt } from './city-picker';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

test('Warsaw shows a moving scooter on the boulevard bike path', async ({
  page,
}, testInfo) => {
  await startAt(page, 'warszawa', 2896, 3270, Math.PI / 2);
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks<{
    sys: {
      settings: { key: string };
      sceneUpdate(time: number, delta: number): void;
    };
    tickForTest(time: number, delta: number): void;
    world: WorldModel;
    agents: RoutedAgent[];
    actors: { image: { visible: boolean; texture: { key: string } } }[];
    replay: ReplayBuffer;
    feedback: RuleFeedback;
    rules: {
      at: number;
      counts: { good: number; minor: number; major: number };
    };
  }>(page, ['City']);
  await chooseCity(page, 'warszawa');
  await page.locator('.control-hint button').click();
  const rider = await game.evaluate(({ scene }) => {
    const city = scene.getScene('City');
    for (let i = 0; i < 240; i++) city.tickForTest((i * 1000) / 60, 1000 / 60);
    const index = city.agents.findIndex(
      (a) => a.kind === 'escooter' && a.active,
    );
    const scooter = city.agents[index];
    if (!scooter) return;
    const { x, y } = scooter.pos;
    const zone = city.world.zones.find(
      (z) => x >= z.x && x < z.x + z.width && y >= z.y && y < z.y + z.height,
    );
    const { visible, texture } = city.actors[index]!.image;
    return {
      zone: zone?.kind,
      moving: scooter.speed > 0,
      visible,
      texture: texture.key,
      replay: city.replay.frame(city.replay.size - 1)?.actors[index]?.kind,
    };
  });
  expect(rider).toEqual({
    zone: 'bike_path',
    moving: true,
    visible: true,
    texture: 'traffic-escooter',
    replay: 'escooter',
  });
  // Exercise the UI with the same verdict shape as the crossing detector.
  const { line, abreast } = await game.evaluate(({ scene }) => {
    const { feedback, agents, rules } = scene.getScene('City');
    const scooter = agents.find((a) => a.kind === 'escooter' && a.active)!;
    const verdict: Verdict = {
      ruleId: 'PIER-04',
      kind: 'major',
      at: rules.at,
      pos: scooter.pos,
      feedbackKey: 'przepisy.PIER-04.feedback',
      evidence: { conflictWith: scooter.id },
      highlight: { agentId: scooter.id },
    };
    feedback.reset(rules.counts);
    feedback.receive(verdict, rules.at, true);
    feedback.update(rules.at, undefined, false);
    return {
      line: feedback.explanation(verdict),
      abreast: feedback.ruleTitle({ ruleId: 'GDZIE-08' }),
    };
  });
  expect(abreast).toBe('Jazda obok siebie');
  expect(line.id).toBe('dialogi.reguly.PIER-04');
  expect(line.text).toContain('hulajnogach');
  await expect(page.locator('.drive-notice [role="status"]')).toHaveText(
    line.text,
  );
  await expect(page.locator('.rule-badge')).toHaveAccessibleName(
    'Ustąp pierwszeństwa przy skręcie',
  );
  await page.screenshot({
    path: testInfo.outputPath('warszawa-hulajnoga.png'),
  });
  await page.keyboard.press('v');
  await game.evaluate(({ scene }) =>
    scene.getScene('City').tickForTest(4000, 1000 / 60),
  );
  await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
  await expect(page.locator('.camera-notice')).toBeEmpty();
  await page.screenshot({
    path: testInfo.outputPath('warszawa-kierownica.png'),
  });
  await page.keyboard.press('v');
  await page.keyboard.press('F3');
  await game.evaluate(({ scene }) =>
    scene.getScene('City').tickForTest(4020, 1000 / 60),
  );
  await expect(page.locator('.rules-debug')).toContainText(/hulajnoga ×[1-9]/);
});
