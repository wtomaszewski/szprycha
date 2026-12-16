import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { answer, parentZone } from './helpers/parent-gate';
import { profile } from './helpers/profile';

const labels = pl.profiles;
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

async function addRider(page: Page) {
  await button(page, labels.change).press('Enter');
  await button(page, labels.add).press('Space');
  await expect(
    page.getByRole('region', { name: pl.tutorial.title }),
  ).toHaveAttribute('data-step', 'move');
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-map',
    'miasteczko',
  );
  await button(page, pl.tutorial.skip).click();
  await expect(button(page, labels.change)).toBeVisible();
}

async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    result.violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => node.target),
    ]),
  ).toEqual([]);
}

test('creates a second rider, switches after boot and requires the parent gate and confirmation to delete', async ({
  page,
}) => {
  await page.goto('/');
  await expect(button(page, labels.change)).toBeVisible();
  const first = await profile(page);
  await addRider(page);
  await page.reload();
  const picker = page.getByRole('main', { name: labels.title });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole('textbox')).toHaveCount(0);
  await audit(page);
  await page.keyboard.press('Tab');
  const firstTile = picker.getByRole('button', {
    name: new RegExp(first.nickname),
  });
  await expect(firstTile).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button(page, labels.remove)).toHaveCount(0);
  const zone = parentZone(page);
  await zone.open.click();
  await expect(button(page, labels.remove)).toHaveCount(0);
  await answer(zone.gate, (key) => key.press('Space'));
  await expect(zone.settings.locator('output')).toHaveText(first.nickname);
  await button(page, labels.remove).click();
  await expect(button(page, pl.parentZone.removeCancel)).toBeFocused();
  await button(page, pl.parentZone.removeCancel).click();
  await expect(zone.settings.locator('output')).toHaveText(first.nickname);
  await button(page, labels.remove).click();
  await audit(page);
  await button(page, labels.confirm).click();
  await expect(picker).toBeVisible();
  await expect(firstTile).toHaveCount(0);
  await page.reload();
  await expect(button(page, labels.change)).toBeVisible();
  await zone.open.click();
  await answer(zone.gate, (key) => key.click());
  await expect(zone.settings.locator('output')).not.toHaveText(first.nickname);
});

for (const [name, width, height] of [
  ['komputer', 1280, 720],
  ['telefon', 390, 844],
  ['poziomo', 640, 360],
] as const) {
  test.describe(name, () => {
    test.use({
      viewport: { width, height },
      hasTouch: width < 1000,
      isMobile: width < 1000,
    });
    test('fits the profile tiles and supports high contrast', async ({
      page,
    }, info) => {
      await page.goto('/');
      await addRider(page);
      await button(page, labels.change).click();
      const picker = page.getByRole('main', { name: labels.title });
      await expect(picker).toBeVisible();
      await page.mouse.move(0, 0);
      await page.screenshot({
        path: process.env.UPDATE_PROFILE_SCREENSHOTS
          ? 'docs/screenshots/228-' + name + '.png'
          : info.outputPath(name + '.png'),
        scale: 'css',
      });
      await page.evaluate(() =>
        document.documentElement.setAttribute('data-contrast', ''),
      );
      await audit(page);
      for (const tile of await picker.getByRole('button').all())
        await expect(tile).toBeInViewport({ ratio: 1 });
      await picker.getByRole('button').nth(1).click();
      await expect(button(page, labels.change)).toBeVisible();
    });
  });
}

test('disables adding a fifth rider and keeps all four tiles selectable', async ({
  page,
}) => {
  await page.goto('/');
  for (let i = 0; i < 3; i++) await addRider(page);
  await button(page, labels.change).click();
  await expect(button(page, labels.add)).toBeDisabled();
  await expect(page.getByText(labels.limit)).toBeVisible();
  await expect(page.getByRole('main').locator('button:enabled')).toHaveCount(4);
  await audit(page);
});

test('enables rankings only for the selected rider and deletes that UUID on confirmation', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4175/');
  const zone = parentZone(page);
  const consent = zone.settings.getByRole('checkbox', {
    name: pl.parentZone.rankings,
  });
  await zone.open.click();
  await answer(zone.gate, (key) => key.click());
  const first = await profile(page);
  await consent.check();
  await button(page, pl.m5c.close).click();
  await addRider(page);
  await zone.open.click();
  await answer(zone.gate, (key) => key.click());
  await expect(consent).not.toBeChecked();
  await button(page, pl.m5c.close).click();
  await button(page, labels.change).click();
  await page.getByRole('button', { name: new RegExp(first.nickname) }).click();
  await zone.open.click();
  await answer(zone.gate, (key) => key.click());
  await expect(consent).toBeChecked();
  await button(page, labels.remove).click();
  await expect(
    zone.settings.getByText(labels.server, { exact: false }),
  ).toBeVisible();
  const deletion = page.waitForRequest(
    (req) => req.method() === 'DELETE' && req.url().endsWith('/v1/profile'),
  );
  await button(page, labels.confirm).click();
  expect(await (await deletion).headerValue('authorization')).toBe(
    'Bearer ' + first.profileId,
  );
  await expect(page.getByRole('main', { name: labels.title })).toBeVisible();
});
