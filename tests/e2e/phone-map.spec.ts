import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { profile } from './helpers/profile';
import { chooseCity } from './city-picker';

for (const [name, width, height] of [
  ['desktop', 1280, 720],
  ['landscape', 640, 360],
] as const) {
  test(`SzprychaApp shows the whole map without the minimap (${name})`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('canvas')).toHaveAttribute(
      'data-scene',
      'MainMenu',
    );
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
    await chooseCity(page, 'warszawa');
    await expect(page.locator('.minimap')).toHaveCount(0);
    await page.keyboard.press('KeyM');
    const phone = page.getByRole('dialog', { name: pl.phone.title });
    const region = phone.getByRole('region', { name: pl.phone.map.heading });
    const map = region.getByRole('img', { name: pl.phone.map.label });
    await expect(map).toBeVisible();
    await expect(map).toHaveAccessibleDescription(new RegExp(pl.minimap.free));
    await expect(region).toContainText(pl.phone.map.legend.player);
    const box = (await map.boundingBox())!;
    expect(box.height).toBeLessThanOrEqual(height * 0.4);
    const start = phone.getByRole('button', {
      name: pl.phone.start + ' · ' + pl.misje['WAW-A1-04'].tytul,
    });
    // The order list stays reachable: focus lands on the first order.
    const focused = phone.getByRole('button', { name: pl.phone.start });
    await expect(focused.first()).toBeFocused();
    await expect(focused.first()).toBeInViewport();
    await page.screenshot({ path: test.info().outputPath(name + '-free.png') });
    await start.click();
    await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
    await page.keyboard.press('KeyM');
    await expect(map).toBeVisible();
    await expect(map).toHaveAccessibleDescription(
      new RegExp(pl.minimap.goal.split('{')[0]!),
    );
    await expect(region).toContainText(pl.phone.map.legend.goal);
    await expect(region).not.toContainText(pl.phone.map.legend.start);
    await page.screenshot({
      path: test.info().outputPath(name + '-mission.png'),
    });
  });
}
