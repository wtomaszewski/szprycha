import { expect, test, type Page } from '@playwright/test';
import type { Rider } from '../../src/gameplay/bicycle';
import type { WaterFrame } from '../../src/gameplay/water';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { seedProgress } from './helpers/profile';
import { chooseCity, startAt } from './city-picker';
import pl from '../../i18n/pl.json' with { type: 'json' };

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

async function startRide(page: Page, baseURL: string | undefined) {
  await startAt(page, 'warszawa', 2184, 800);
  await seedProgress(page, baseURL, { cameraMode: 'always' });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks<{
    sys: {
      settings: { key: string };
      sceneUpdate(time: number, delta: number): void;
    };
    tickForTest(time: number, delta: number): void;
    rider: Rider;
    water?: WaterFrame;
  }>(page, ['City']);
  await chooseCity(page, 'warszawa');
  const tick = (frames: number) =>
    game.evaluate((game, frames) => {
      const scene = game.scene.getScene('City');
      for (let i = 0; i < frames; i++)
        scene.tickForTest((i * 1000) / 60, 1000 / 60);
      return { rider: scene.rider, water: scene.water };
    }, frames);
  return tick;
}

test('Vistula: splash, crawl, walk back to the grounded bike and mount', async ({
  page,
  baseURL,
}, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const tick = await startRide(page, baseURL);
  await tick(28);
  const view = page.locator('.handlebar');
  await expect(view).toHaveCSS('opacity', '1');
  await page.keyboard.down('KeyW');
  const start = await tick(85);
  await page.keyboard.up('KeyW');
  expect(start.water?.plan.entry).toMatchObject({
    kind: 'fellInWater',
    x: 2240,
    y: 800,
  });
  await expect(view).toHaveCount(0);
  await page.keyboard.press('KeyX');
  const splash = await tick(47 - start.water!.tick);
  expect(splash.water?.tick).toBe(47);
  await page.screenshot({ path: info.outputPath('splash.png') });
  const swim = await tick(64);
  expect(swim.water?.tick).toBe(111);
  await page.screenshot({ path: info.outputPath('crawl.png') });
  const { shore, bike } = start.water!.plan;
  expect(bike.x).toBeLessThan(2240);
  const end = await tick(110);
  expect(end.rider).toMatchObject({ ...shore, walking: true, speed: 0 });
  await expect(page.getByText(pl.driving.waterHint)).toBeVisible();
  await page.screenshot({ path: info.outputPath('shore.png') });
  await page.keyboard.press('KeyX');
  expect((await tick(1)).rider.walking).toBe(true);
  await page.keyboard.down('KeyW');
  const pickup = await tick(50);
  await page.keyboard.up('KeyW');
  expect(pickup.water).toBeUndefined();
  expect(pickup.rider.walking).toBe(true);
  await expect(view).toHaveCSS('opacity', '1');
  await page.keyboard.press('KeyX');
  expect((await tick(28)).rider.walking).toBe(false);
  await expect(view).toHaveCSS('opacity', '1');
  expect(errors).toEqual([]);
});

test.describe('touch', () => {
  test.use({ hasTouch: true });
  test('reduced motion shortens the fall and a tap can skip after one second', async ({
    page,
    baseURL,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const tick = await startRide(page, baseURL);
    await page.keyboard.down('KeyD');
    const start = await tick(85);
    await page.keyboard.up('KeyD');
    expect(start.water?.plan.reduced).toBe(true);
    await tick(60 - start.water!.tick);
    await page.touchscreen.tap(540, 320);
    const end = await tick(1);
    expect(end.water?.tick).toBe(90);
    expect(end.rider).toMatchObject({
      ...start.water!.plan.shore,
      walking: true,
    });
  });
});
