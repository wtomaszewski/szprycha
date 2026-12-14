import { test, expect } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { answer, parentZone } from './helpers/parent-gate';
import { readProfile } from './progress-profile';

test('saves hint preferences and enforces the parental lock in settings and pause', async ({
  page,
}, info) => {
  await page.goto('/');
  const menu = page.getByRole('button', {
    name: pl.settings.title,
    exact: true,
  });
  const hints = page.getByRole('combobox', { name: pl.settings.hints });
  await menu.click();
  await expect(hints).toHaveValue('few');
  await hints.selectOption('many');
  await page.keyboard.press('Escape');
  const { open, gate, settings } = parentZone(page);
  await open.click();
  await answer(gate, (key) => key.click());
  await expect(hints).toHaveValue('many');
  await hints.selectOption('finish');
  await settings
    .getByRole('checkbox', { name: pl.parentZone.lockHints })
    .check();
  await page.screenshot({ path: info.outputPath('parent.png') });
  await expect
    .poll(async () => (await readProfile(page)).hintsLocked)
    .toBe(true);
  await page.reload();
  await menu.click();
  await expect(hints).toHaveValue('finish');
  await expect(hints).toBeDisabled();
  await page.screenshot({ path: info.outputPath('locked.png') });
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.title, exact: true })
    .click();
  await expect(page.locator('canvas')).toHaveAttribute('data-scene', 'City');
  await page.keyboard.press('Escape');
  await page.getByText(pl.settings.accessibility, { exact: true }).click();
  await expect(hints).toBeDisabled();
  await expect(hints).toHaveValue('finish');
  await page.reload();
  await open.click();
  await answer(gate, (key) => key.click());
  await settings
    .getByRole('checkbox', { name: pl.parentZone.lockHints })
    .uncheck();
  await page.keyboard.press('Escape');
  await menu.click();
  await expect(hints).toBeEnabled();
});
