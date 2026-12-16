import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { seedProgress } from './helpers/profile';

test.use({ serviceWorkers: 'block' });

for (const [device, width, height] of [
  ['desktop', 1280, 800],
  ['portrait', 390, 844],
  ['landscape', 844, 390],
] as const) {
  test.describe(device, () => {
    test.use({
      viewport: { width, height },
      isMobile: device !== 'desktop',
      hasTouch: device !== 'desktop',
    });
    test('shows the city challenge and three daily goals with keyboard access', async ({
      page,
      baseURL,
    }, info) => {
      await page.clock.setFixedTime(new Date(2026, 11, 28, 12));
      await seedProgress(page, baseURL, {
        missionPoints: 4000,
        nicknameSeed: 9,
        selectedCity: 'warszawa',
      });
      await page.goto('/');
      const trigger = page.getByRole('button', {
        name: pl.m5c.daily,
        exact: true,
      });
      if (device === 'desktop') await trigger.press('Enter');
      else await trigger.tap();
      const panel = page.getByRole('dialog', { name: pl.m5c.daily });
      const name = pl.weekly.title.replace('{city}', pl.cityPicker.warszawa);
      const weekly = panel.getByRole('region', { name });
      await expect(
        weekly.getByText(pl.dialogi.postacie.dj_dzwonek),
      ).toBeVisible();
      const meter = weekly.getByRole('progressbar', {
        name: pl.weekly.dj.warszawa_przystanek,
      });
      await expect(meter).toHaveAttribute('value', '0');
      await expect(meter).toHaveAttribute('max', '2');
      await expect(
        panel
          .getByRole('list', { name: pl.m5c.dailyTitle })
          .getByRole('progressbar'),
      ).toHaveCount(3);
      await expect(
        panel.getByRole('button', { name: pl.m5c.close }),
      ).toBeFocused();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await expect(weekly).toBeInViewport();
      await page.screenshot({ path: info.outputPath(`218-${device}.png`) });
      const audit = await new AxeBuilder({ page })
        .include('.progress-panel')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(audit.violations).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(panel).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });
}

test('SzprychaApp uses the free ride map even if the campaign is elsewhere', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, {
    missionPoints: 4000,
    selectedCity: 'warszawa',
  });
  await page.goto('/');
  await chooseCity(page, 'krakow');
  await page.keyboard.press('KeyM');
  const phone = page.getByRole('dialog', { name: pl.phone.title });
  const name = pl.weekly.title.replace('{city}', pl.cityPicker.krakow);
  await expect(
    phone.getByRole('region', { name }).getByRole('progressbar'),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await page.getByRole('button', { name: pl.m5c.daily, exact: true }).click();
  await expect(page.getByRole('region', { name })).toBeVisible();
});
