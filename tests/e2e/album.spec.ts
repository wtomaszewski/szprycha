import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { waitForCity } from './city-picker';
import { readProfile } from './progress-profile';
import {
  expectCardInView,
  expectWholeWords,
  missingCard,
  openMissingSigns,
  silhouetteContrast,
} from './helpers/album';
import { mockGamepad } from './helpers/gamepad';
import { profile } from './helpers/profile';

test('captures the sign from a stop off the roadway in free ride', async ({
  page,
}) => {
  await page.route('**/maps/miasteczko.tmj', async (route) => {
    const response = await route.fetch();
    const map = await response.json();
    const spawns = map.layers.find(
      ({ name }: { name: string }) => name === 'spawns',
    );
    const player = spawns.objects.find(
      ({ name }: { name: string }) => name === 'player',
    );
    player.x = 364;
    player.y = 1260;
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  await page.keyboard.press('Enter');
  await waitForCity(page);
  await expect(canvas).toHaveAttribute('data-x', '364');
  const camera = page.getByRole('button', { name: pl.m5c.camera });

  const notice = page.locator('.drive-notice [role=status]');
  await camera.click();
  await expect(notice).toHaveText(pl.m5c.noPhoto);
  await page.keyboard.press('KeyX');
  await expect(canvas).toHaveAttribute('data-walking', 'true');
  await camera.click();
  await expect(notice).toHaveText(pl.driving.walkingHint);
  await expect(notice).toHaveText(pl.m5c.photoSaved);
  await expect(notice).toBeVisible();
  await expect
    .poll(async () => (await readProfile(page)).signPhotos['B-20'])
    .toMatch(/^data:image\/png;base64,/);

  await page.reload();
  await page.getByRole('button', { name: pl.m5c.album, exact: true }).click();
  const album = page.getByRole('dialog', { name: pl.m5c.album });
  const photo = album.getByRole('img', { name: 'STOP', exact: true });
  const src = await photo.getAttribute('src');
  expect(src).toMatch(/^data:image\/png;base64,/);
  const { data, width, height } = PNG.sync.read(
    Buffer.from(src!.split(',')[1]!, 'base64'),
  );
  expect([width, height]).toEqual([64, 64]);
  let red = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i]! > 180 && data[i + 1]! < 90 && data[i + 2]! < 100) red++;
  expect(red).toBeGreaterThan(20);
});

test('shows silhouettes and where to look for signs not found yet', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-scene',
    'MainMenu',
  );
  await page.getByRole('button', { name: pl.m5c.album, exact: true }).click();
  const album = page.getByRole('dialog', { name: pl.m5c.album });
  await expect(album).toBeVisible();
  const summary = album.locator('summary');
  await summary.focus();
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  const card = missingCard(album, 'A-11a');
  await expect(card).toBeVisible();
  await expect(card).toContainText(
    `${pl.m5c.albumWhere} ${pl.cityPicker.warszawa}`,
  );
  // The silhouette shows the shape only, in one light colour.
  const silhouette = card.locator('img.album-silhouette');
  await expect(silhouette).toHaveJSProperty('complete', true);
  expect(
    await silhouette.evaluate((image) => getComputedStyle(image).filter),
  ).toContain('brightness(0) invert(1)');
  // A screen reader hears the look of the sign and the hint, not the code alone.
  await expect(card.getByRole('img')).toHaveAccessibleName(
    pl.quiz.signAlt['A-11a'],
  );
  await expect(card).toHaveAccessibleName('A-11a');
  await expect(card).toHaveAccessibleDescription(
    `${pl.quiz.signAlt['A-11a']} ${pl.m5c.albumWhere} ${pl.cityPicker.warszawa}`,
  );
  await expect(album.locator('.album-missing')).toHaveCount(
    Object.keys(pl.quiz.signAlt).length,
  );
});

test.describe('Album on a landscape phone (#317)', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    reducedMotion: 'reduce',
  });

  test('cards work with the largest text, colour-blind mode and fewer effects', async ({
    page,
  }) => {
    const pad = await mockGamepad(page);
    await page.goto('/');
    const canvas = page.locator('canvas');
    await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
    const photo = readFileSync('assets/generated/signs/A-7.png', 'base64');
    await profile(page, {
      reducedEffects: true,
      colorblind: true,
      resultsTextSize: 'largest',
      signPhotos: { 'A-7': `data:image/png;base64,${photo}` },
    });
    await page.reload();
    await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
    await expect(page.locator('html')).toHaveAttribute(
      'data-text-size',
      'largest',
    );

    // Touch opens the Album and the list of signs to find.
    const album = await openMissingSigns(page, (target) => target.tap());
    const found = album.locator('.album-cards > li:not(.album-missing)');
    await expect(found).toHaveAccessibleName(/^A-7 · /);
    await expect(found).toHaveAccessibleDescription(
      new RegExp(`^${pl.quiz.signAlt['A-7']} `),
    );
    const first = missingCard(album, 'A-1');
    const code = first.getByRole('heading', { name: 'A-1', exact: true });
    await expect(code).toHaveCSS('font-family', /VT323/);
    await expect(code).toHaveCSS('font-size', '40px');
    await expectWholeWords(first.locator('p'));
    await silhouetteContrast(first);

    // Keyboard: Tab goes from the summary through the cards with a visible frame.
    const summary = album.locator('summary');
    await summary.focus();
    await page.keyboard.press('Tab');
    await expectCardInView(first);
    for (let step = 0; step < 6; step++) await page.keyboard.press('Tab');
    const seventh = album.locator('.album-missing').nth(6);
    await expectCardInView(seventh);
    await expectWholeWords(seventh.locator('p'));

    // Gamepad: the D-pad walks the cards and scrolls the list as well.
    await summary.focus();
    await pad.tap(13);
    await expect(page.locator('html')).toHaveAttribute(
      'data-gamepad-navigation',
      '',
    );
    await expectCardInView(first);
    for (let step = 0; step < 10; step++) await pad.tap(13);
    await expectCardInView(album.locator('.album-missing').nth(10));
    await page.screenshot({ path: test.info().outputPath('album-pad.png') });
  });
});
