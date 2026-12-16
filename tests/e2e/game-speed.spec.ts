import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { waitForCity } from './city-picker';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { answer, parentZone } from './helpers/parent-gate';
import { readProfile } from './progress-profile';

const speed = (page: Page) =>
  page.getByRole('combobox', { name: pl.settings.gameSpeed, exact: true });

test('keyboard and screen reader access to speed and the parental lock', async ({
  page,
}, info) => {
  await page.goto('/');
  const settings = page.getByRole('button', {
    name: pl.settings.title,
    exact: true,
  });
  await settings.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const select = speed(page);
  await expect(select).toBeFocused();
  await expect(select).toHaveValue('100');
  await select.press('ArrowDown');
  await expect(select).toHaveValue('75');
  await expect(
    select.getByRole('option', { selected: true }),
  ).toHaveAccessibleName(pl.settings.gameSpeeds[75]);
  const audit = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(audit.violations).toEqual([]);
  await page.screenshot({ path: info.outputPath('tempo.png') });
  await page.keyboard.press('Escape');
  const zone = parentZone(page);
  await zone.open.click();
  await answer(zone.gate, (key) => key.click());
  await expect(select).toHaveValue('75');
  await select.selectOption('50');
  await zone.settings
    .getByRole('checkbox', { name: pl.parentZone.lockGameSpeed })
    .check();
  await expect
    .poll(async () => (await readProfile(page)).gameSpeedLocked)
    .toBe(true);
  await page.reload();
  await settings.click();
  await expect(select).toHaveValue('50');
  await expect(select).toBeDisabled();
  await expect(select).toHaveAccessibleDescription(pl.settings.gameSpeedLocked);
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.title, exact: true })
    .click();
  await waitForCity(page);
  await page.keyboard.press('Escape');
  await page.getByText(pl.settings.accessibility, { exact: true }).click();
  await expect(select).toBeDisabled();
  await expect(select).toHaveValue('50');
});

type RideScene = {
  sys: {
    settings: { key: string };
    sceneUpdate(time: number, delta: number): void;
  };
  tickForTest(time: number, delta: number): void;
  rules: { tick: number };
  run: { ride: { ticks: number } };
};

test.describe('changing speed during a ride', () => {
  test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });
  for (const name of ['City', 'Plac'] as const) {
    test(name + ' applies the new speed on resume', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('canvas')).toHaveAttribute(
        'data-scene',
        'MainMenu',
      );
      const game = await fixedSceneTicks<RideScene>(page, [name]);
      await page
        .getByRole('button', {
          name: name === 'City' ? pl.driving.title : pl.plac.title,
          exact: true,
        })
        .click();
      if (name === 'Plac')
        await page.getByRole('button', { name: pl.plac.arcade }).click();
      await expect(page.locator('canvas')).toHaveAttribute('data-scene', name);
      const oneSecond = () =>
        game.evaluate(({ scene }, name) => {
          const ride = scene.getScene(name);
          const ticks = () =>
            name === 'City' ? ride.rules.tick : ride.run.ride.ticks;
          const before = ticks();
          for (let frame = 1; frame <= 60; frame++)
            ride.tickForTest((frame * 1000) / 60, 1000 / 60);
          return ticks() - before;
        }, name);
      expect(await oneSecond()).toBe(60);
      for (const [percent, ticks] of [
        ['75', 45],
        ['50', 30],
        ['100', 60],
      ] as const) {
        await page.keyboard.press('Escape');
        await page
          .getByText(pl.settings.accessibility, { exact: true })
          .click();
        await speed(page).selectOption(percent);
        expect(await oneSecond()).toBe(0);
        await page.keyboard.press('Escape');
        expect(await oneSecond()).toBe(ticks);
      }
    });
  }
});
