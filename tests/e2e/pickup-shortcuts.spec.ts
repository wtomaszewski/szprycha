import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import type { GameContent } from '../../src/content/schemas';
import { chooseCity } from './city-picker';
import { seedProgress } from './helpers/profile';

for (const [city, id] of [
  ['lodz', 'LOD-A3-02'],
  ['poznan', 'POZ-A2-02'],
  ['zakopane', 'ZAK-A2-01'],
  ['wies', 'WIE-A1-01'],
] as const) {
  test(`${id}: shows the B-1 hint before entry and ends the attempt on entry`, async ({
    page,
    baseURL,
    request,
  }, info) => {
    const content: GameContent = await (
      await request.get('/data/content.json')
    ).json();
    const missions = content.misje.filter(({ miasto }) => miasto === city);
    const completed = missions
      .slice(
        0,
        missions.findIndex((m) => m.id === id),
      )
      .map((m) => m.id);
    await seedProgress(page, baseURL, { completed, reducedEffects: true });
    await page.goto('/');
    await chooseCity(page, city, 'campaign');
    await expect(page.locator('canvas')).toHaveAttribute('data-mission', id);
    await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
    const notice = page.getByRole('status', { name: pl.rules.notice });
    await expect(notice).toHaveText(pl.driving.shortcutHint);
    await expect(page.locator('.rule-badge')).toBeHidden();
    await page.getByRole('button', { name: pl.controlHint.title }).click();
    await page.screenshot({ path: info.outputPath(`${id}.png`) });
    await page.keyboard.down('ArrowUp');
    try {
      const lesson = page.getByRole('dialog', {
        name: pl.missionFailure.title,
        exact: true,
      });
      const rule = content.przepisy.przepisy.find(
        ({ id }) => id === 'ZNAK-B1',
      )!;
      await expect(lesson).toContainText(rule.tytul, { timeout: 10000 });
      await expect(lesson).toContainText(rule.feedback);
    } finally {
      await page.keyboard.up('ArrowUp');
    }
  });
}
