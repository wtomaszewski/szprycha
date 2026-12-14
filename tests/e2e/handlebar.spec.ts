import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { seedProgress } from './helpers/profile';
import type { Rider } from '../../src/gameplay/bicycle';
import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity, startAt } from './city-picker';
import { readProfile } from './progress-profile';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

test('Warsaw camera is opt-in, looks both ways without steering and can be disabled', async ({
  page,
}) => {
  await startAt(page, 'warszawa', 840, 480);
  await page.goto('/');
  await chooseCity(page, 'warszawa');
  const view = page.locator('.handlebar');
  const game = page.locator('canvas[data-map]');
  const setting = page.getByRole('checkbox', {
    name: pl.settings.handlebarView,
  });
  const pause = async () => {
    await page.keyboard.press('Escape');
    await page.getByText(pl.settings.accessibility, { exact: true }).click();
  };
  await expect(view).toHaveCount(0);
  await pause();
  await expect(setting).not.toBeChecked();
  await expect(setting).toHaveAccessibleDescription(
    new RegExp('choroby lokomocyjnej'),
  );
  await setting.check();
  await page.keyboard.press('Escape');
  await expect(view).toHaveCSS('opacity', '1');
  await expect
    .poll(async () => (await readProfile(page)).handlebarView)
    .toBe(true);
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(key);
    await expect(game).toHaveAttribute('data-actions', /"looking":true/);
    await page.keyboard.up(key);
    await expect(game).toHaveAttribute('data-actions', /"looking":false/);
  }
  await page.mouse.move(640, 350);
  await page.mouse.down();
  await page.mouse.move(500, 350);
  await expect(game).toHaveAttribute('data-actions', /"looking":true/);
  await page.mouse.up();
  await expect(game).toHaveAttribute('data-actions', /"looking":false/);
  await expect(game).toHaveAttribute('data-x', '840');
  await expect(game).toHaveAttribute('data-y', '480');
  await pause();
  await setting.uncheck();
  await page.keyboard.press('Escape');
  await expect(view).toHaveCount(0);
});

test('lite and overhead cameras produce the same ride and verdicts on fixed ticks', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await startAt(page, 'warszawa', 840, 480);
  async function ride(enabled: boolean) {
    await seedProgress(page, baseURL, {
      handlebarView: enabled,
      graphicsQuality: 'lite',
    });
    await page.goto('/');
    await page.locator('canvas[data-scene="MainMenu"]').waitFor();
    const game = await fixedSceneTicks<{
      sys: {
        settings: { key: string };
        sceneUpdate(time: number, delta: number): void;
      };
      tickForTest(time: number, delta: number): void;
      rider: Rider;
      rules: { at: number; counts: Record<string, number> };
      rulesRider: { shoulderCheck: { lastLeftAt: number } };
    }>(page, ['City']);
    await chooseCity(page, 'warszawa');
    const tick = (frames: number) =>
      game.evaluate((game, frames) => {
        const scene = game.scene.getScene('City');
        for (let i = 0; i < frames; i++)
          scene.tickForTest((i * 1000) / 60, 1000 / 60);
        return {
          pose: scene.rider,
          counts: scene.rules.counts,
          at: scene.rules.at,
          checked: scene.rulesRider.shoulderCheck.lastLeftAt,
        };
      }, frames);
    await tick(24);
    const view = page.locator('.handlebar');
    if (enabled) await expect(view).toHaveAttribute('width', '256');
    else await expect(view).toHaveCount(0);
    if (enabled) await page.keyboard.down('ArrowRight');
    expect((await tick(8)).checked).toBe(-Infinity);
    if (enabled) await page.keyboard.up('ArrowRight');
    const key = enabled ? 'ArrowLeft' : 'KeyC';
    await page.keyboard.down(key);
    const glance = await tick(8);
    expect(glance.checked).toBeGreaterThan(0);
    await page.keyboard.up(key);
    await page.keyboard.down('KeyW');
    const end = await tick(225);
    await page.keyboard.up('KeyW');
    expect(end.pose.x).toBeGreaterThan(1152);
    await expect(view).toHaveCount(0);
    return { glance, end };
  }
  expect(await ride(true)).toEqual(await ride(false));
});

test('the preference does not enable the camera on the training map', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, { handlebarView: true });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  await page.keyboard.press('Enter');
  await expect(page.locator('canvas[data-map]')).toHaveAttribute(
    'data-map',
    'miasteczko',
  );
  await page.keyboard.press('Escape');
  await page.getByText(pl.settings.accessibility, { exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: pl.settings.handlebarView }),
  ).toHaveCount(0);
  await expect(page.locator('.handlebar')).toHaveCount(0);
});
