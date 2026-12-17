import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { profile } from './helpers/profile';
import { chooseCity } from './city-picker';

for (const [name, width, height] of [
  ['desktop', 1280, 720],
  ['portrait', 390, 844],
  ['landscape', 640, 360],
] as const) {
  test.describe(name, () => {
    const touch = name !== 'desktop';
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    test('enables the minimap across reloads inside the safe area', async ({
      page,
      context,
    }) => {
      test.setTimeout(60_000);
      const insets = { left: 36, right: 24, top: 6, bottom: 18 };
      const cdp = await context.newCDPSession(page);
      await page.goto('/');
      await page
        .getByRole('button', { name: pl.settings.title, exact: true })
        .click();
      const toggle = page.getByRole('checkbox', { name: pl.settings.minimap });
      await expect(toggle).not.toBeChecked();
      await toggle.check();
      await page
        .getByRole('dialog', { name: pl.settings.title })
        .getByRole('button', { name: pl.m5c.close })
        .click();
      await profile(page, {
        completed: [
          'WAW-T-01',
          'WAW-T-02',
          'WAW-A1-01',
          'WAW-A1-02',
          'WAW-A1-03',
        ],
      });
      await page.reload();
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
      await chooseCity(page, 'warszawa');
      await page.keyboard.press('KeyM');
      await page
        .getByRole('button', {
          name: pl.phone.start + ' · ' + pl.misje['WAW-A1-04'].tytul,
        })
        .click();
      await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
      const map = page.locator('.minimap');
      await expect(map).toBeVisible();
      await expect(map.locator('[stroke-dasharray]')).toHaveAttribute(
        'd',
        /^M.+L/,
      );
      await expect(map).toHaveAccessibleName(pl.settings.minimap);
      await expect(map).toHaveAccessibleDescription(
        new RegExp(pl.minimap.route),
      );
      await expect(map.locator('path').nth(2)).toBeVisible();
      const box = (await map.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(insets.left);
      expect(box.y).toBeGreaterThanOrEqual(insets.top);
      expect(box.x + box.width).toBeLessThan(width / 2);
      expect(box.y + box.height).toBeLessThanOrEqual(height - insets.bottom);
      if (touch)
        await expect(page.locator('.touch-controls .joystick')).toBeVisible();
      for (const control of await page
        .locator('.driving-ui button:visible,.joystick:visible')
        .all()) {
        const b = await control.boundingBox();
        if (b)
          expect(
            b.x >= box.x + box.width ||
              b.x + b.width <= box.x ||
              b.y >= box.y + box.height ||
              b.y + b.height <= box.y,
          ).toBe(true);
      }
      await page.screenshot({ path: test.info().outputPath(name + '.png') });
    });
  });
}
