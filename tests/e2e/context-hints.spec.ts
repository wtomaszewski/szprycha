import type { ProgressProfile } from '../../src/core/progressStore';
import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import type { Verdict } from '../../src/rules/types';
import { chooseCity } from './city-picker';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { seedProgress } from './helpers/profile';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

async function ride(
  page: Page,
  baseURL: string | undefined,
  hints: 'many' | 'finish',
  phone = false,
  workshop?: ProgressProfile['workshop'],
) {
  await seedProgress(page, baseURL, {
    hints,
    ...(workshop && { workshop }),
    cameraMode: phone ? 'always' : 'overhead',
    colorblind: phone,
  });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const game = await fixedSceneTicks<{
    sys: {
      settings: { key: string };
      sceneUpdate(time: number, delta: number): void;
    };
    tickForTest(time: number, delta: number): void;
    mission: { points: number; verdicts: Verdict[] };
  }>(page, ['City']);
  await chooseCity(page, 'warszawa', 'campaign');
  const icon = page.locator('.context-hint');
  const status = page.locator('.context-hint-status[aria-live="polite"]');
  await expect(icon).toBeHidden();
  await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  let elapsed = 0;
  const tick = (frames: number) =>
    game.evaluate(
      (game, { end, frames }) => {
        const city = game.scene.getScene('City');
        for (let i = end - frames; i < end; i++)
          city.tickForTest((i * 1000) / 60, 1000 / 60);
        return { points: city.mission.points, verdicts: city.mission.verdicts };
      },
      { end: (elapsed += frames), frames },
    );
  const compact = phone && page.viewportSize()!.width === 640;
  if (compact) await tick(190);
  const key = phone ? 'ArrowDown' : 'ArrowUp';
  await page.keyboard.down(key);
  await tick(88);
  if (hints === 'many') {
    await expect(icon).toBeVisible();
    await expect(icon).toHaveAttribute('data-rule', 'ZNAK-STOP');
    await expect(status).toHaveText(pl.contextHints['ZNAK-STOP']);
    await expect(page.locator('.handlebar')).toHaveCount(phone ? 1 : 0);
    const label = await status.evaluateHandle((el) => el.firstChild);
    await tick(5);
    expect(
      await status.evaluate((el, node) => el.firstChild === node, label),
    ).toBe(true);
    if (compact) {
      const bounds = (await icon.boundingBox())!;
      const camera = (await page.locator('.handlebar').boundingBox())!;
      expect(bounds.x + bounds.width).toBeLessThan(camera.x + camera.width);
      await expect(page.locator('.drive-notice')).toBeHidden();
    } else if (phone) {
      const strip = page.locator('.drive-notice');
      await expect(strip).toBeVisible();
      const bounds = (await icon.boundingBox())!;
      expect(bounds.y + bounds.height).toBeLessThan(
        (await strip.boundingBox())!.y,
      );
    }
    await page.screenshot({
      path: test.info().outputPath(phone ? 'phone.png' : 'desktop.png'),
    });
  } else {
    await expect(icon).toBeHidden();
    await expect(status).toBeEmpty();
    await tick(5);
  }
  if (workshop?.equipped.slad) {
    await page.screenshot({ path: test.info().outputPath('trail.png') });
  }
  const result = await tick(145);
  await page.keyboard.up(key);
  await expect(icon).toBeHidden();
  await expect(status).toBeEmpty();
  return result;
}

test('the same control log gives identical verdicts and points with and without icons', async ({
  page,
  baseURL,
}) => {
  const result = await ride(page, baseURL, 'many');
  expect(result.verdicts).toContainEqual(
    expect.objectContaining({ ruleId: 'ZNAK-STOP', kind: 'minor' }),
  );
  expect(result.points).not.toBe(0);
  expect(await ride(page, baseURL, 'finish')).toEqual(result);
});

test('all six workshop categories preserve verdicts and points for the same input log', async ({
  page,
  baseURL,
}) => {
  const original = await ride(page, baseURL, 'finish');
  expect(original.verdicts).toContainEqual(
    expect.objectContaining({ ruleId: 'ZNAK-STOP', kind: 'minor' }),
  );
  expect(original.points).not.toBe(0);
  expect(
    await ride(page, baseURL, 'finish', false, {
      owned: ['lime', 'stripe', 'bellGlass', 'bolt', 'ice', 'echo'],
      equipped: {
        rama: 'lime',
        kask: 'stripe',
        dzwonek: 'bellGlass',
        naklejka: 'bolt',
        slad: 'ice',
        avatar: 'echo',
      },
    }),
  ).toEqual(original);
});

test.describe('phone', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  test('keeps the cue in the narrow camera viewport after the introduction', async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await ride(page, baseURL, 'many', true);
  });
  test('shows the cue above the handlebars in colourblind mode', async ({
    page,
    baseURL,
  }) => {
    await ride(page, baseURL, 'many', true);
  });
});
