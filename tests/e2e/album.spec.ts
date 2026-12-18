import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { waitForCity } from './city-picker';
import { readProfile } from './progress-profile';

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
  const card = album
    .locator('.album-missing')
    .filter({ has: page.getByRole('heading', { name: 'A-11a', exact: true }) });
  await expect(card).toBeVisible();
  await expect(card).toContainText(
    `${pl.m5c.albumWhere} ${pl.cityPicker.warszawa}`,
  );
  // The silhouette shows the shape only and stays out of the reading order.
  const silhouette = card.locator('img.album-silhouette');
  await expect(silhouette).toHaveAttribute('aria-hidden', 'true');
  await expect(silhouette).toHaveJSProperty('complete', true);
  expect(
    await silhouette.evaluate((image) => getComputedStyle(image).filter),
  ).toContain('brightness(0)');
  await expect(card.getByRole('img')).toHaveCount(0);
  await expect(album.locator('.album-missing')).toHaveCount(
    Object.keys(pl.quiz.signAlt).length,
  );
});
