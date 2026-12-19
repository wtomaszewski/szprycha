import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { waitForCity } from './city-picker';
import { readProfile } from './progress-profile';
import { mockGamepad } from './helpers/gamepad';
import { profile } from './helpers/profile';

test('walks along the Aleja znaków and photographs a board', async ({
  page,
}) => {
  // Start on the sidewalk beside the tutorial start, south of the alley's
  // west leg and north of the STOP sign, facing north.
  await page.route('**/maps/miasteczko.tmj', async (route) => {
    const response = await route.fetch();
    const map = await response.json();
    const player = map.layers
      .find(({ name }: { name: string }) => name === 'spawns')
      .objects.find(({ name }: { name: string }) => name === 'player');
    player.x = 368;
    player.y = 1236;
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  await page.keyboard.press('Enter');
  await waitForCity(page);
  await expect(canvas).toHaveAttribute('data-x', '368');

  await page.keyboard.press('KeyX');
  await expect(canvas).toHaveAttribute('data-walking', 'true');
  // Walk north along the sidewalk, past the STOP sign's camera range, to the
  // D boards.
  await page.keyboard.down('ArrowUp');
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-y')), {
      timeout: 15_000,
    })
    .toBeLessThan(1180);
  await page.keyboard.up('ArrowUp');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  expect(Number(await canvas.getAttribute('data-x'))).toBeGreaterThan(352);
  expect(Number(await canvas.getAttribute('data-x'))).toBeLessThan(384);

  const notice = page.locator('.drive-notice [role=status]');
  await page.getByRole('button', { name: pl.m5c.camera }).click();
  await expect(notice).toHaveText(pl.m5c.photoSaved);
  const photos = async () =>
    Object.keys((await readProfile(page)).signPhotos ?? {});
  await expect.poll(photos).toHaveLength(1);
  const [code] = await photos();
  // Whichever board of the alley's sidewalk column the walk stopped by.
  expect([
    ...['A-24', 'A-29', 'A-30', 'B-33', 'B-43', 'C-2', 'C-4', 'C-5', 'C-9'],
    ...['C-13a', 'C-16', 'D-2', 'D-6b'],
  ]).toContain(code);

  await page.reload();
  await page.getByRole('button', { name: pl.m5c.album, exact: true }).click();
  const album = page.getByRole('dialog', { name: pl.m5c.album });
  const card = album.getByRole('listitem').filter({
    has: page.getByRole('heading', { name: new RegExp(`^${code} ·`) }),
  });
  const photo = card.locator('.album-images img').first();
  const src = await photo.getAttribute('src');
  expect(src).toMatch(/^data:image\/png;base64,/);
  const { data, width, height } = PNG.sync.read(
    Buffer.from(src!.split(',')[1]!, 'base64'),
  );
  expect([width, height]).toEqual([64, 64]);
  // The snapshot is centred on the board: its paper and its wooden frame.
  let paper = 0;
  let frame = 0;
  for (let i = 0; i < data.length; i += 4) {
    const colour = (data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!;
    if (colour === 0xf0dca8) paper++;
    if (colour === 0xb86f50 || colour === 0x5a3a2e) frame++;
  }
  expect(paper).toBeGreaterThan(10);
  expect(frame).toBeGreaterThan(40);
  await expect(album.locator('.album-missing')).toHaveCount(
    Object.keys(pl.quiz.signAlt).length - 1,
  );
});

/** Walk the sidewalk north from the tutorial start into the alley (#317). */
async function walkIntoAlley(page: Page) {
  await page.route('**/maps/miasteczko.tmj', async (route) => {
    const response = await route.fetch();
    const map = await response.json();
    const player = map.layers
      .find(({ name }: { name: string }) => name === 'spawns')
      .objects.find(({ name }: { name: string }) => name === 'player');
    player.x = 368;
    player.y = 1236;
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  return {
    canvas,
    async walk() {
      await page.keyboard.press('Enter');
      await waitForCity(page);
      await expect(canvas).toHaveAttribute('data-x', '368');
      await page.keyboard.press('KeyX');
      await expect(canvas).toHaveAttribute('data-walking', 'true');
      await page.keyboard.down('ArrowUp');
      await expect
        .poll(async () => Number(await canvas.getAttribute('data-y')), {
          timeout: 15_000,
        })
        .toBeLessThan(1180);
      await page.keyboard.up('ArrowUp');
      await expect(canvas).toHaveAttribute('data-speed', '0');
    },
  };
}

for (const input of ['keyboard', 'gamepad', 'touch'] as const)
  test.describe(`Aleja znaków · ${input} (#317)`, () => {
    test.use({ hasTouch: input === 'touch' });

    test('the boards stand in both cameras and the photo is announced', async ({
      page,
    }) => {
      const pad = input === 'gamepad' ? await mockGamepad(page) : undefined;
      const alley = await walkIntoAlley(page);
      if (input === 'keyboard') {
        await profile(page, { colorblind: true });
        await page.reload();
        await expect(alley.canvas).toHaveAttribute('data-scene', 'MainMenu');
      }
      await alley.walk();
      const view = page.locator('.handlebar');
      if (input !== 'touch') {
        // The handlebar view used to leave the alley empty.
        await page.keyboard.press('KeyV');
        await expect(view).toHaveCSS('opacity', '1');
        await expect
          .poll(async () => Number(await view.getAttribute('data-boards')))
          .toBeGreaterThan(0);
      }
      if (input === 'gamepad') {
        await page.keyboard.press('F3');
        await page
          .getByRole('button', { name: pl.driving.previewNight })
          .click();
        await page.keyboard.press('F3');
        await expect(page.locator('canvas[data-map]')).toHaveAttribute(
          'data-lighting',
          'night',
        );
      }
      await page.screenshot({
        path: test.info().outputPath(`aleja-${input}.png`),
      });

      if (input === 'keyboard') await page.keyboard.press('KeyP');
      else if (pad) await pad.tap(15);
      else await page.getByRole('button', { name: pl.m5c.camera }).tap();
      await expect(
        page.getByRole('status', { name: pl.rules.notice }),
      ).toHaveText(pl.m5c.photoSaved);
      await expect
        .poll(async () =>
          Object.keys((await readProfile(page)).signPhotos ?? {}),
        )
        .toHaveLength(1);
    });
  });
