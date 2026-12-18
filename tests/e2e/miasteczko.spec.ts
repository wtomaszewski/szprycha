import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { driveTo, waitForCity } from './city-picker';
import { mockGamepad } from './helpers/gamepad';
import { profile, seedProgress } from './helpers/profile';

async function startTraining(
  page: Page,
  x: number,
  y: number,
  heading: number,
) {
  await page.route('**/miasteczko*.tmj', async (route) => {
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
  [1120, 1420, Math.PI / 2, pl.driving.internalRoadHint],
  [1120, 1640, -Math.PI / 2, pl.driving.internalExitHint],
] as const)
  test(`Miasteczko sign near ${x},${y}`, async ({ page }) => {
    await startTraining(page, x, y, heading);
    await expect(
      page.getByRole('status', { name: pl.rules.notice }),
    ).toHaveText(hint);
  });

// Read a horizontal section of the fixed 1280 × 720 approach in the camera's pixel grid.
async function signRow(page: Page, y: number) {
  return page.locator('.handlebar').evaluate((canvas: HTMLCanvasElement, y) => {
    const { width, height } = canvas;
    const row = canvas
      .getContext('2d')!
      .getImageData(0, Math.round(height * y), width, 1).data;
    let colors = '';
    for (let i = 0; i < row.length; i += 4) {
      const r = row[i]!,
        g = row[i + 1]!,
        b = row[i + 2]!;
      colors += r > b ? 'R' : g > 95 && r > 95 ? 'W' : 'B';
    }
    return colors.slice(Math.floor(width * 0.57), Math.ceil(width * 0.78));
  }, y);
}

test('D-41 keeps a light border on both sides of the diagonal at night', async ({
  page,
}) => {
  await startTraining(page, 1870, 120, 0);
  await expect(page.getByRole('status', { name: pl.rules.notice })).toHaveText(
    pl.driving.residentialExitHint,
  );
  await page.keyboard.press('F3');
  await page.getByRole('button', { name: pl.driving.previewNight }).click();
  await expect(page.locator('canvas[data-map]')).toHaveAttribute(
    'data-lighting',
    'night',
  );
  await page.keyboard.press('F3');
  await page.keyboard.press('KeyV');
  const view = page.locator('.handlebar');
  await expect(view).toHaveCSS('opacity', '1');
  // Sample the upper third of D-41, above the white building pictogram.
  const stripe = await signRow(page, 0.29);
  // Allow two antialiased pixels where each light edge meets the red line.
  expect(stripe).toMatch(/B+W{2,}B{0,2}R+B{0,2}W{2,}B+/);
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
    if (site === 'kontraruch') {
      // Two hollow wheels and the edges of the plate below B-2.
      expect(await signRow(page, 0.46)).toMatch(/B+(?:W+B+){5}/);
    }
    await page.screenshot({ path: info.outputPath(`${site}-kierownica.png`) });
  });

test.describe('First aid', () => {
  test.use({ hasTouch: true });

  test('M07 in free ride retries mistakes and resumes without completing a mission', async ({
    page,
  }, info) => {
    test.setTimeout(60_000);
    const pad = await mockGamepad(page);
    await startTraining(page, 680, 1840, 0);
    const canvas = page.locator('canvas[data-scene="City"]');
    await expect(canvas).toHaveAttribute('data-traffic-event', 'po_zdarzeniu');
    await page.keyboard.press('KeyX');
    await expect(canvas).toHaveAttribute('data-walking', 'true');
    await driveTo(page, 'ArrowRight', 'x', 760, true);
    const aid = pl.misje['WRO-A3-05'];
    for (const [question, answer] of [
      [aid.cel2_pytanie, aid.cel2_odp1],
      [aid.cel2_pytanie, aid.cel2_odp2],
      [aid.cel3_pytanie, aid.cel3_odp3],
      [aid.cel4_pytanie, pl.driving.trainingCall],
      [aid.cel5_pytanie, aid.cel5_odp2],
    ] as const) {
      const dialog = page.getByRole('dialog');
      await expect(dialog).toHaveAccessibleDescription(question);
      const prompt = dialog.getByText(question, { exact: true });
      await expect(prompt).toBeFocused();
      await expect(prompt).toHaveCSS('outline-style', 'solid');
      const target = dialog.getByRole('button', { name: answer, exact: true });
      const resume = dialog.getByRole('button', {
        name: pl.progression.continue,
      });
      if (question === aid.cel2_pytanie) {
        await page.keyboard.press('ArrowDown');
        if (answer === aid.cel2_odp2) await page.keyboard.press('ArrowDown');
        await expect(target).toBeFocused();
        await page.keyboard.press('Enter');
      } else if (question === aid.cel3_pytanie) {
        for (let i = 0; i < 3; i++) await pad.tap(13);
        await expect(target).toBeFocused();
        await expect(target).toHaveCSS('outline-style', 'solid');
        await pad.tap(0);
      } else {
        if (question === aid.cel4_pytanie)
          await page.screenshot({ path: info.outputPath('pomoc.png') });
        await target.tap();
      }
      await expect(resume).toBeFocused();
      await expect(resume).toHaveAccessibleDescription(/\S/);
      if (question === aid.cel2_pytanie) await page.keyboard.press('Enter');
      else if (question === aid.cel3_pytanie) await pad.tap(0);
      else await resume.tap();
    }
    await driveTo(page, 'ArrowRight', 'x', 820, true);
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
});
