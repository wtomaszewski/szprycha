import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { mockGamepad } from './helpers/gamepad';

test.use({ hasTouch: true, viewport: { width: 640, height: 360 } });

test('control hint follows the active device and scheme and remembers collapse', async ({
  page,
}) => {
  const pad = await mockGamepad(page);
  const ride = async () => {
    await page.goto('/');
    await expect(page.locator('canvas')).toHaveAttribute(
      'data-scene',
      'MainMenu',
    );
    await page.keyboard.press('Enter');
    await expect(page.locator('canvas')).toHaveAttribute('data-scene', 'City');
  };
  await ride();
  const hint = page.locator('.control-hint');
  const toggle = hint.getByRole('button', { name: pl.controlHint.title });
  await expect(hint).toContainText('✥');
  await expect(hint).toContainText(pl.controlHint.direction);
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 640, height: 360 },
  ]) {
    await page.setViewportSize(viewport);
    const overlaps = await hint.evaluate((element) => {
      const controls = document.querySelectorAll(
        '.touch-actions button, .joystick, .ride-quick-actions button, .ride-hud-left, .ride-hud-right',
      );
      // In portrait the list is wider than its toggle. Check the two visible
      // rectangles separately so the empty space next to the toggle stays usable.
      return [...element.children].flatMap((child) => {
        const box = child.getBoundingClientRect();
        return [...controls]
          .filter((target) => {
            const rect = target.getBoundingClientRect();
            return (
              rect.left < box.right &&
              rect.right > box.left &&
              rect.top < box.bottom &&
              rect.bottom > box.top
            );
          })
          .map((target) => target.className);
      });
    });
    expect(overlaps).toEqual([]);
  }
  await page.keyboard.press('KeyC');
  await expect(hint).toContainText('WASD');
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.simple, exact: true })
    .click();
  await page.keyboard.press('Escape');
  await expect(hint).toContainText(pl.controlHint.turn);
  await expect(hint).not.toContainText('WASD');
  await pad.tap(2);
  await expect(hint).toContainText('LB RB');
  await page.locator('.touch-actions .brake').tap();
  await expect(hint).toContainText('✥');
  await toggle.tap();
  await expect(toggle).toHaveText(pl.controlHint.title + ' +');
  await ride();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.tap();
  await expect(hint.locator('kbd').first()).toBeVisible();
});

test('X switches the hint between walking and riding', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  await page.keyboard.press('Enter');
  await expect(canvas).toHaveAttribute('data-scene', 'City');
  const hint = page.locator('.control-hint');
  for (const label of [pl.controlHint.mount, pl.controlHint.dismount]) {
    await page.keyboard.press('KeyX');
    await expect(hint).toContainText('X' + label);
  }
});
