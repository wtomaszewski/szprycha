import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { waitForCity } from './city-picker';
import { seedProgress } from './helpers/profile';

async function startTraining(
  page: Page,
  x: number,
  y: number,
  heading: number,
) {
  await page.route('**/maps/miasteczko.tmj', async (route) => {
    const response = await route.fetch();
    const map = await response.json();
    const player = map.layers
      .find(({ name }: { name: string }) => name === 'spawns')
      .objects.find(({ name }: { name: string }) => name === 'player');
    Object.assign(player, { x, y });
    player.properties.push({ name: 'heading', type: 'float', value: heading });
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  await page.keyboard.press('Enter');
  await waitForCity(page);
}

test('Miasteczko shows the whole ring from above', async ({ page }, info) => {
  await startTraining(page, 1968, 1360, Math.PI / 2);
  await expect(page.locator('canvas')).toHaveAttribute('data-x', '1968');
  await page.screenshot({ path: info.outputPath('rondo.png') });
});

test('Miasteczko announces the roundabout at the west entrance', async ({
  page,
}, info) => {
  await startTraining(page, 1810, 1436, 0);
  await expect(page.getByRole('status', { name: pl.rules.notice })).toHaveText(
    pl.driving.roundaboutHint,
  );
  await page.keyboard.press('KeyV');
  await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
  await expect(page.locator('.camera-notice')).toBeHidden();
  await page.screenshot({ path: info.outputPath('kierownica.png') });
});

for (const [x, y, heading, hint] of [
  [1200, 416, Math.PI, pl.driving.sharedPathHint],
  [1370, 120, 0, pl.driving.residentialHint],
  [1870, 120, 0, pl.driving.residentialExitHint],
  [1120, 1420, Math.PI / 2, pl.driving.internalRoadHint],
  [1120, 1640, -Math.PI / 2, pl.driving.internalExitHint],
] as const)
  test(`Miasteczko sign near ${x},${y}`, async ({ page }) => {
    await startTraining(page, x, y, heading);
    await expect(
      page.getByRole('status', { name: pl.rules.notice }),
    ).toHaveText(hint);
  });

test('Miasteczko respects hints only at the finish', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, { hints: 'finish' });
  await startTraining(page, 1120, 1640, -Math.PI / 2);
  await expect(page.locator('canvas')).toHaveAttribute('data-y', '1640');
  await expect(page.locator('.drive-notice')).not.toContainText(
    pl.driving.internalExitHint,
  );
});
