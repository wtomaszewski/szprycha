import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import type { EnvState } from '../../src/rules/types';
import { chooseCity, startAt } from './city-picker';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { seedProgress } from './helpers/profile';

test.use({
  baseURL: 'http://127.0.0.1:4174',
  serviceWorkers: 'block',
  hasTouch: true,
  isMobile: true,
  viewport: { width: 844, height: 390 },
});

// docs/08 §Sterowanie: „Światła” podpowiadają się o zmroku, a „Zsiądź”
// pulsuje przed przejściem dla pieszych.
test('pulses the lights and dismount buttons, statically with reduced effects', async ({
  page,
  baseURL,
}) => {
  // Two metres south of zebra-most (x 2176–2240, y 384–512), heading north.
  await startAt(page, 'warszawa', 2208, 552, -Math.PI / 2);
  await seedProgress(page, baseURL, { hints: 'many', cameraMode: 'overhead' });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks<{
    sys: {
      settings: { key: string };
      sceneUpdate(time: number, delta: number): void;
    };
    tickForTest(time: number, delta: number): void;
    environment: EnvState;
  }>(page, ['City']);
  await chooseCity(page, 'warszawa');
  let elapsed = 0;
  const tick = (frames: number, weather?: EnvState['weather']) =>
    game.evaluate(
      (game, { end, frames, weather }) => {
        const city = game.scene.getScene('City');
        if (weather) city.environment.weather = weather;
        for (let i = end - frames; i < end; i++)
          city.tickForTest((i * 1000) / 60, 1000 / 60);
      },
      { end: (elapsed += frames), frames, weather },
    );
  const lights = page.getByRole('button', {
    name: pl.driving.lights,
    exact: true,
  });
  const dismount = page.getByRole('button', {
    name: pl.driving.dismount,
    exact: true,
  });
  const indicator = page.locator('.ride-equipment-state').nth(1);
  const icon = page.locator('.context-hint');
  await tick(30);
  await expect(dismount).toHaveClass(/control-cue/);
  await expect(dismount).toHaveCSS('animation-name', 'control-cue');
  await expect(icon).toHaveAttribute('data-rule', 'GDZIE-06');
  // Touch pulses the button; a key badge is only for keyboard and gamepad.
  await expect(icon).not.toHaveAttribute('data-key', /./);
  await expect(lights).not.toHaveClass(/control-cue/);

  // Fog during the ride.
  await tick(2, 'fog');
  await expect(lights).toHaveClass(/control-cue/);
  await expect(lights).toHaveCSS('animation-name', 'control-cue');
  await expect(indicator).toHaveClass(/control-cue/);
  await page.screenshot({
    path: process.env.UPDATE_CUE_SCREENSHOTS
      ? 'docs/screenshots/319/telefon-pulsujace-swiatla-zsiadz.png'
      : test.info().outputPath('phone-cues.png'),
  });

  // Reduced effects in the game and reduced motion in the system both keep a
  // static frame instead of the pulse.
  const staticFrame = async () => {
    for (const button of [lights, dismount]) {
      await expect(button).toHaveCSS('animation-name', 'none');
      await expect(button).toHaveCSS('outline-style', 'solid');
      await expect(button).toHaveCSS('outline-width', '3px');
    }
  };
  const reducedEffects = (on: boolean) =>
    page.evaluate(
      (on) =>
        document.documentElement.toggleAttribute('data-reduced-effects', on),
      on,
    );
  await reducedEffects(true);
  await staticFrame();
  await reducedEffects(false);
  await expect(lights).toHaveCSS('animation-name', 'control-cue');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await staticFrame();
  // Taps below stay with reduced motion: a pulsing button is never "stable".

  await lights.click();
  await tick(2);
  await expect(lights).not.toHaveClass(/control-cue/);
  await expect(indicator).not.toHaveClass(/control-cue/);
  await dismount.click();
  await tick(2);
  await expect(
    page.getByRole('button', { name: pl.driving.mount, exact: true }),
  ).not.toHaveClass(/control-cue/);
});

test('shows the key from the keyboard scheme next to the hint', async ({
  page,
  baseURL,
}) => {
  await startAt(page, 'warszawa', 2208, 552, -Math.PI / 2);
  await seedProgress(page, baseURL, { hints: 'many', cameraMode: 'overhead' });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks<{
    sys: {
      settings: { key: string };
      sceneUpdate(time: number, delta: number): void;
    };
    tickForTest(time: number, delta: number): void;
  }>(page, ['City']);
  await chooseCity(page, 'warszawa');
  // A key press switches the scheme shown in hints to the keyboard.
  await page.keyboard.press('KeyC');
  await game.evaluate((game) => {
    const city = game.scene.getScene('City');
    for (let i = 0; i < 30; i++) city.tickForTest((i * 1000) / 60, 1000 / 60);
  });
  const icon = page.locator('.context-hint');
  await expect(icon).toHaveAttribute('data-rule', 'GDZIE-06');
  await expect(icon).toHaveAttribute('data-key', 'X');
});
