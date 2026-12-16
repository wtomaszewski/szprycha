import { mockGamepad } from './helpers/gamepad';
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
  const setting = page.getByRole('combobox', {
    name: pl.settings.camera,
  });
  const pause = async () => {
    await page.keyboard.press('Escape');
  };
  await expect(view).toHaveCount(0);
  await pause();
  await expect(setting).toHaveValue('overhead');
  await expect(setting).toHaveAccessibleDescription(
    new RegExp('choroby lokomocyjnej'),
  );
  await setting.selectOption('intersections');
  await page.keyboard.press('Escape');
  await expect(view).toHaveCSS('opacity', '1');
  await expect
    .poll(async () => (await readProfile(page)).cameraMode)
    .toBe('intersections');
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
  await setting.selectOption('overhead');
  await page.keyboard.press('Escape');
  await expect(view).toHaveCount(0);
});

test('all three cameras in lite mode produce the same ride and verdicts on fixed ticks', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  await startAt(page, 'warszawa', 840, 480);
  async function ride(cameraMode: 'overhead' | 'intersections' | 'always') {
    const enabled = cameraMode !== 'overhead';
    await seedProgress(page, baseURL, {
      cameraMode,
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
    if (enabled) await expect(view).toHaveAttribute('width', '320');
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
    await expect(view).toHaveCount(cameraMode === 'always' ? 1 : 0);
    return { glance, end };
  }
  const overhead = await ride('overhead');
  expect(await ride('intersections')).toEqual(overhead);
  expect(await ride('always')).toEqual(overhead);
});

test('V saves the camera across reloads in Wrocław', async ({ page }) => {
  const view = page.locator('.handlebar');
  await page.goto('/');
  await chooseCity(page, 'wroclaw');
  await expect(page.locator('#control-hint-list')).toContainText('V');
  await page.keyboard.press('KeyV');
  await expect(page.locator('.camera-notice')).toHaveText(
    pl.driving.cameraNotice.always,
  );
  await expect(view).toHaveCSS('opacity', '1');
  await expect
    .poll(async () => (await readProfile(page)).cameraMode)
    .toBe('always');
  await page.reload();
  await chooseCity(page, 'wroclaw');
  await expect(view).toHaveCSS('opacity', '1');
  await page.keyboard.press('KeyV');
  await expect(page.locator('.camera-notice')).toHaveText(
    pl.driving.cameraNotice.overhead,
  );
  await expect(view).toHaveCount(0);
});

test.describe('touch and gamepad', () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });
  test('camera button and R3 toggle the training ride', async ({ page }) => {
    const pad = await mockGamepad(page);
    await page.goto('/');
    await page.locator('canvas[data-scene="MainMenu"]').waitFor();
    await page.keyboard.press('Enter');
    await page.locator('.touch-camera').tap();
    const view = page.locator('.handlebar');
    await expect(view).toHaveCSS('opacity', '1');
    await pad.tap(11);
    await expect(view).toHaveCount(0);
    await expect(page.locator('#control-hint-list')).toContainText('R3');
  });
});

test('W from the Warsaw spawn switches perspective through Bazar and back', async ({
  page,
  baseURL,
}) => {
  const legacy = {
    cameraMode: 'intersections' as const,
    completed: ['WAW-T-01', 'WAW-T-02', 'WAW-A1-01'],
  };
  await seedProgress(page, baseURL, legacy);
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  expect((await readProfile(page)).cameraMode).toBe('intersections');
  const game = await fixedSceneTicks(page, ['City']);
  await chooseCity(page, 'warszawa');
  const view = page.locator('.handlebar');
  const hint = page.locator('#control-hint-list');
  await expect(hint).toBeVisible();
  await expect(view).toHaveCount(0);
  await page.keyboard.down('KeyW');
  const drive = (x: number) =>
    game.evaluate((game, x) => {
      const scene = game.scene.getScene('City');
      const canvas =
        document.querySelector<HTMLCanvasElement>('canvas[data-map]')!;
      for (let i = 0; i < 360 && Number(canvas.dataset.x ?? 0) < x; i++)
        scene.tickForTest((i * 1000) / 60, 1000 / 60);
      return Number(canvas.dataset.x);
    }, x);
  expect(await drive(840)).toBeGreaterThanOrEqual(840);
  await expect(view).toHaveCSS('opacity', '1');
  await expect(hint).toContainText(pl.controlHint.lookAround);
  await expect(page.locator('.drive-notice')).toContainText(
    pl.driving.handlebarIntro,
  );
  expect(await drive(1100)).toBeGreaterThanOrEqual(1100);
  await expect(view).toHaveCSS('opacity', '1');
  expect(await drive(1255)).toBeGreaterThanOrEqual(1255);
  await page.keyboard.up('KeyW');
  await expect(view).toHaveCount(0);
  await expect(hint).not.toContainText(pl.controlHint.lookAround);
});

test('always stays visible from Warsaw spawn through Bazar to the roundabout', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, {
    cameraMode: 'always',
    graphicsQuality: 'lite',
  });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks(page, ['City']);
  await chooseCity(page, 'warszawa');
  await page.keyboard.down('KeyW');
  const end = await game.evaluate((game) => {
    const scene = game.scene.getScene('City');
    const canvas =
      document.querySelector<HTMLCanvasElement>('canvas[data-map]')!;
    for (let i = 0; i < 560; i++) {
      scene.tickForTest((i * 1000) / 60, 1000 / 60);
      if (
        i >= 24 &&
        document.querySelector<HTMLElement>('.handlebar')?.style.opacity !== '1'
      )
        throw Error('Camera disappeared at ' + canvas.dataset.x);
    }
    return Number(canvas.dataset.x);
  });
  await page.keyboard.up('KeyW');
  expect(end).toBeGreaterThan(1648);
});

test('always covers mission start, pause, riding and walking for 60 seconds', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(90000);
  await seedProgress(page, baseURL, {
    cameraMode: 'always',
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
    controls: { handlebarActive: boolean };
    rider: Rider;
    rules: { at: number };
  }>(page, ['City']);
  await chooseCity(page, 'warszawa', 'campaign');
  const tick = (frames: number) =>
    game.evaluate((game, frames) => {
      const scene = game.scene.getScene('City');
      for (let i = 0; i <= frames; i++) {
        if (i) scene.tickForTest((i * 1000) / 60, 1000 / 60);
        if (
          !scene.controls.handlebarActive ||
          document.querySelector<HTMLElement>('.handlebar')?.style.opacity !==
            '1'
        )
          throw Error('Lost camera at ' + scene.rules.at);
      }
      return { ...scene.rider, at: scene.rules.at };
    }, frames);
  const start = await tick(1);
  await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  await page.keyboard.down('KeyW');
  expect((await tick(45)).speed).toBeGreaterThan(0);
  await page.keyboard.up('KeyW');
  await tick(100);
  await page.keyboard.press('KeyX');
  await page.keyboard.press('Escape');
  await tick(2);
  await expect(
    page.getByRole('combobox', { name: pl.settings.camera }),
  ).toHaveValue('always');
  await page.screenshot({ path: 'test-results/198-pause.png' });
  await page.keyboard.press('Escape');
  const walk = await tick(1);
  expect(walk.walking).toBe(true);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyA');
  const end = await tick(3500);
  expect(end.at - start.at).toBeGreaterThanOrEqual(60);
  expect(Math.hypot(end.x - walk.x, end.y - walk.y)).toBeGreaterThan(1);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('KeyA');
});

test('held Up rebounds from the Warsaw tenement and keeps the camera outside', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60000);
  await startAt(page, 'warszawa', 910, 480, -Math.PI / 2);
  await seedProgress(page, baseURL, {
    cameraMode: 'always',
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
    controls: { handlebarActive: boolean };
    handlebar: {
      position: { x: number; y: number };
      streets: {
        walls: Array<{ x: number; y: number; width: number; height: number }>;
      };
    };
    world: { metersPerPixel: number };
  }>(page, ['City']);
  await chooseCity(page, 'warszawa');
  await page.keyboard.down('ArrowUp');
  const result = await game.evaluate((game) => {
    const scene = game.scene.getScene('City');
    const scale = scene.world.metersPerPixel;
    const walls = scene.handlebar.streets.walls;
    const building = walls.find(
      (w) =>
        Math.abs(w.x / scale - 844) < 0.01 &&
        Math.abs(w.y / scale - 262) < 0.01,
    )!;
    let impact = -1,
      start = 0,
      recoil = 0,
      minimum = Infinity,
      largestStep = 0;
    for (let i = 0; i < 420; i++) {
      const before = scene.rider.y;
      scene.tickForTest((i * 1000) / 60, 1000 / 60);
      const { x, y } = scene.handlebar.position;
      if (
        !scene.controls.handlebarActive ||
        walls.some(
          (w) =>
            x >= w.x && x <= w.x + w.width && y >= w.y && y <= w.y + w.height,
        )
      )
        throw Error('Camera lost or inside building at frame ' + i);
      const rx = scene.rider.x * scale - building.x,
        ry = scene.rider.y * scale - building.y;
      const gap = Math.hypot(
        Math.max(-rx, rx - building.width, 0),
        Math.max(-ry, ry - building.height, 0),
      );
      if (impact < 0 && scene.rider.impact === 'bounce') {
        impact = i;
        start = gap;
      }
      if (impact < 0) continue;
      if (i - impact <= 18)
        largestStep = Math.max(
          largestStep,
          Math.abs(scene.rider.y - before) * scale,
        );
      if (i - impact === 18) recoil = gap - start;
      if (i - impact >= 60) minimum = Math.min(minimum, gap);
      if (i - impact === 180) return { impact, minimum, largestStep, recoil };
    }
    throw Error(
      'Missing impact or incomplete observation: ' +
        JSON.stringify(scene.rider),
    );
  });
  await page.keyboard.up('ArrowUp');
  expect(result.minimum).toBeGreaterThanOrEqual(1);
  expect(result.largestStep).toBeLessThan(0.2);
  expect(result.recoil).toBeGreaterThanOrEqual(1.4);
});

test.describe('touch controls around the camera', () => {
  test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  const landscapes = [
    [740, 360],
    [844, 390],
    [915, 412],
  ] as const;
  for (const [width, height, graphicsQuality] of [
    [360, 740, 'lite'],
    [390, 844, 'full'],
    [412, 915, 'lite'],
    ...landscapes.flatMap(([width, height]) =>
      (['lite', 'full'] as const).map(
        (quality) => [width, height, quality] as const,
      ),
    ),
  ] as const) {
    test(`controls clear the camera at ${width}×${height} (${graphicsQuality})`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width, height });
      const landscape = width > height;
      const insets = landscape
        ? {
            top: 0,
            right: graphicsQuality === 'full' ? 44 : 8,
            bottom: 20,
            left: graphicsQuality === 'lite' ? 44 : 8,
          }
        : { top: 12, right: 8, bottom: 20, left: 8 };
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await startAt(page, 'warszawa', 840, 480);
      await seedProgress(page, baseURL, {
        cameraMode: 'always',
        graphicsQuality,
      });
      await page.goto('/');
      await chooseCity(page, 'warszawa');
      const view = page.locator('.handlebar');
      await expect(view).toHaveCSS('opacity', '1');
      await expect(page.locator('.touch-controls .joystick')).toBeVisible();
      const camera = await view.boundingBox();
      if (landscape) {
        expect(camera!.width).toBeGreaterThan(width / 2);
        await expect(page.locator('#control-hint-list')).toBeVisible();
      }
      expect(camera!.height).toBeGreaterThan(height / 2);
      const controls = await page
        .locator(
          '.touch-controls :is(button, .joystick):visible, .ride-quick-actions button:visible, .control-hint button:visible, #control-hint-list:visible',
        )
        .evaluateAll((nodes) =>
          nodes.map((node) => ({
            ...node.getBoundingClientRect().toJSON(),
            list: node.id === 'control-hint-list',
          })),
        );
      expect(controls.length).toBeGreaterThanOrEqual(landscape ? 15 : 10);
      for (const [i, rect] of controls.entries()) {
        // The entire camera, including the cockpit at its bottom edge, stays clear.
        if (landscape) {
          expect(
            rect.right <= camera!.x || rect.left >= camera!.x + camera!.width,
          ).toBe(true);
        } else {
          expect(rect.top).toBeGreaterThanOrEqual(camera!.y + camera!.height);
        }
        expect(rect.top).toBeGreaterThanOrEqual(insets.top);
        expect(rect.left).toBeGreaterThanOrEqual(insets.left);
        expect(rect.right).toBeLessThanOrEqual(width - insets.right);
        expect(rect.bottom).toBeLessThanOrEqual(height - insets.bottom);
        if (!rect.list)
          expect(Math.min(rect.width, rect.height)).toBeGreaterThanOrEqual(44);
        for (const other of controls.slice(i + 1)) {
          expect(
            Math.max(
              rect.left - other.right,
              other.left - rect.right,
              rect.top - other.bottom,
              other.top - rect.bottom,
            ),
          ).toBeGreaterThanOrEqual(4);
        }
      }
    });
  }
});
