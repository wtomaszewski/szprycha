import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { driveTo, waitForCity } from './city-picker';
import { profile, seedProgress } from './helpers/profile';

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

for (const [site, x, y, heading, hint] of [
  ['pobocze', 1424, 1856, -Math.PI / 2, undefined],
  ['objazd', 610, 74, 0, pl.driving.bikeBanHint],
  ['plac-pomoc', 680, 1840, 0, pl.driving.trainingAidHint],
  ['kontraruch', 446, 1296, Math.PI, pl.driving.contraflowHint],
] as const)
  test(`Miasteczko – ${site} in both camera modes`, async ({ page }, info) => {
    await startTraining(page, x, y, heading);
    await expect(page.locator('canvas')).toHaveAttribute('data-x', String(x));
    if (hint)
      await expect(
        page.getByRole('status', { name: pl.rules.notice }),
      ).toHaveText(hint);
    await page.screenshot({ path: info.outputPath(`${site}.png`) });
    await page.keyboard.press('KeyV');
    await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
    await expect(page.locator('.camera-notice')).toBeHidden();
    await page.screenshot({ path: info.outputPath(`${site}-kierownica.png`) });
  });

test('M07 in free ride retries mistakes and resumes without completing a mission', async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  await startTraining(page, 680, 1840, 0);
  const canvas = page.locator('canvas[data-scene="City"]');
  await expect(canvas).toHaveAttribute('data-traffic-event', 'po_zdarzeniu');
  await page.keyboard.press('KeyX');
  await expect(canvas).toHaveAttribute('data-walking', 'true');
  await driveTo(page, 'ArrowUp', 'x', 760, true);
  const aid = pl.misje['WRO-A3-05'];
  for (const [question, answer] of [
    [aid.cel2_pytanie, aid.cel2_odp1],
    [aid.cel2_pytanie, aid.cel2_odp2],
    [aid.cel3_pytanie, aid.cel3_odp3],
    [aid.cel4_pytanie, pl.driving.trainingCall],
    [aid.cel5_pytanie, aid.cel5_odp2],
  ] as const) {
    await expect(page.getByText(question, { exact: true })).toBeVisible();
    if (question === aid.cel4_pytanie)
      await page.screenshot({ path: info.outputPath('pomoc.png') });
    await page.getByRole('button', { name: answer, exact: true }).click();
    await page.getByRole('button', { name: pl.progression.continue }).click();
  }
  await driveTo(page, 'ArrowUp', 'x', 820, true);
  await expect
    .poll(async () => (await profile(page)).mastery)
    .toMatchObject({
      'PP-01': expect.anything(),
      'PP-02': expect.anything(),
      'PP-03': expect.anything(),
      'PP-04': expect.anything(),
    });
  expect((await profile(page)).completed).toEqual([]);
});
