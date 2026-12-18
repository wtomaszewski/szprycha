import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { seedProgress, profile } from './helpers/profile';
import { mockGamepad } from './helpers/gamepad';

const labels = pl.workshop;
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const progression = { tokens: 160, bestStars: {}, longestSeries: 0 };

async function audit(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    result.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
  ).toEqual([]);
}

test('Kazik confirms the balance, equips purchases and keeps the bike after reload', async ({
  page,
  baseURL,
}, info) => {
  test.setTimeout(60000);
  await seedProgress(page, baseURL, {
    workshop: {
      owned: ['heart', 'ice'],
      equipped: { naklejka: 'heart', slad: 'ice' },
    },
    progression,
    hints: 'finish',
  });
  await page.goto('/');
  const open = button(page, labels.title);
  await open.press('Enter');
  const dialog = page.getByRole('dialog', { name: labels.title, exact: true });
  await expect(dialog).toBeVisible();
  await audit(page);
  await page.screenshot({ path: info.outputPath('desktop.png') });
  await button(page, labels.buy).click();
  const confirm = page.locator('.workshop-confirm');
  await expect(confirm).toHaveAccessibleDescription(/40.*160.*120/);
  await expect(button(page, labels.cancel)).toBeFocused();
  await audit(page);
  await page.keyboard.press('Escape');
  expect((await profile(page)).progression.tokens).toBe(160);
  for (const item of [
    labels.items.lime,
    labels.items.stripe,
    labels.items.glass,
  ]) {
    await dialog.getByRole('button', { name: new RegExp(item) }).click();
    if (item === labels.items.glass) await button(page, labels.listen).click();
    await button(page, labels.buy).click();
    await button(page, labels.confirm).click();
    await button(page, labels.equip).press('Enter');
    await expect(button(page, labels.remove)).toBeVisible();
  }
  await button(page, labels.remove).click();
  await expect(button(page, labels.equip)).toBeVisible();
  await button(page, labels.equip).click();
  await expect(button(page, labels.remove)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await expect
    .poll(async () => (await profile(page)).workshop.equipped.dzwonek)
    .toBe('bellGlass');
  await page.reload();
  await expect(open).toBeVisible();
  expect(await profile(page)).toMatchObject({
    progression: { tokens: 0 },
    workshop: {
      owned: ['heart', 'ice', 'lime', 'stripe', 'bellGlass'],
      equipped: { rama: 'lime', kask: 'stripe', dzwonek: 'bellGlass' },
    },
  });
  await chooseCity(page, 'warszawa');
  const game = page.locator('canvas[data-map]');
  await expect(game).toHaveAttribute('data-y', /\d+/);
  await button(page, pl.controlHint.title).click();
  const { x, y, width, height } = (await game.boundingBox())!;
  const clip = {
    x: x + width / 2 - 36,
    y: y + height / 2 - 36,
    width: 72,
    height: 72,
  };
  await expect
    .poll(async () => limePixels(await page.screenshot({ clip })))
    .toBeGreaterThan(12);
  await page.screenshot({ path: info.outputPath('overhead.png') });
  const detail = await page.screenshot({
    clip,
    path: info.outputPath('detail.png'),
  });
  const heart = Buffer.from([255, 119, 168, 255]);
  expect(PNG.sync.read(detail).data.includes(heart)).toBe(true);
  await page.keyboard.press('KeyV');
  await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
  await expect(page.locator('.drive-notice')).toBeHidden({ timeout: 15000 });
  await expect(page.locator('.camera-notice')).toBeEmpty();
  await expect
    .poll(async () =>
      limePixels(
        await page.screenshot({
          clip: { x: 0, y: 500, width: 1280, height: 220 },
        }),
      ),
    )
    .toBeGreaterThan(80);
  // Check the composited view so the radio cannot cover the decal.
  await page.screenshot({ path: info.outputPath('handlebar.png') });
  const cockpit = await page.screenshot({
    clip: { x: 720, y: 550, width: 96, height: 96 },
  });
  expect(PNG.sync.read(cockpit).data.includes(heart)).toBe(true);
  await page.keyboard.press('Escape');
  await button(page, pl.driving.menu).click();
  await button(page, pl.plac.title).click();
  await button(page, pl.plac.arcade).click();
  await expect(page.locator('canvas[data-scene="Plac"]')).toHaveAttribute(
    'data-plac-exercise',
    'PLAC-01',
  );
  const yard = await page.screenshot({ path: info.outputPath('yard.png') });
  expect(PNG.sync.read(yard).data.includes(heart)).toBe(true);
});

function limePixels(png: Buffer) {
  const { data } = PNG.sync.read(png);
  let count = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i] === 167 && data[i + 1] === 240 && data[i + 2] === 112) count++;
  return count;
}

test.describe('phone', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [width, height] of [
    [360, 640],
    [844, 390],
  ] as const) {
    test(`rider choices fit the largest text at ${width} × ${height}`, async ({
      page,
      baseURL,
    }, info) => {
      await page.setViewportSize({ width, height });
      await seedProgress(page, baseURL, {
        colorblind: true,
        resultsTextSize: 'largest',
      });
      await page.goto('/');
      await button(page, labels.title).tap();
      const look = page.getByRole('combobox', {
        name: labels.look,
        exact: true,
      });
      await page.keyboard.press('Shift+Tab');
      await expect(look).toBeFocused();
      await expect(page.locator('.workshop-look canvas')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      for (const name of labels.looks)
        await expect(
          look.getByRole('option', { name, exact: true }),
        ).toHaveCount(1);
      await look.press('ArrowDown');
      await expect(look).toHaveValue('1');
      await look.press('ArrowUp');
      await expect(look).toHaveValue('0');
      await expect(page.locator('.workshop-look')).toBeInViewport({ ratio: 1 });
      await expect(look).toBeInViewport({ ratio: 1 });
      // Native selects can clip the selected text without increasing scrollWidth.
      const fits = await look.evaluate(async (select: HTMLSelectElement) => {
        await document.fonts.ready;
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.font = getComputedStyle(select).font;
        return Array.from(select.options).every(
          (option) =>
            ctx.measureText(option.text).width + 24 <= select.clientWidth,
        );
      });
      expect(fits).toBe(true);
      await page.screenshot({ path: info.outputPath('look.png') });
      await page.keyboard.press('Tab');
      await expect(page.locator('.workshop-grid button').first()).toBeFocused();
    });
  }

  for (const [width, height] of [
    [390, 844],
    [667, 375],
    [568, 320],
  ] as const) {
    test(`workshop fits ${width} × ${height} and supports gamepad navigation`, async ({
      page,
      baseURL,
    }, info) => {
      await page.setViewportSize({ width, height });
      const pad = await mockGamepad(page);
      await seedProgress(page, baseURL, { progression });
      await page.goto('/');
      const insets = { top: 6, right: 24, bottom: 18, left: 36 };
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
      await button(page, labels.title).tap();
      const dialog = page.locator('.workshop');
      await expect(dialog).toBeVisible();
      await audit(page);
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1);
      await page.screenshot({ path: info.outputPath('phone.png') });
      await pad.tap(13);
      await pad.tap(0);
      await expect(
        dialog.getByRole('button', { name: new RegExp(labels.items.coral) }),
      ).toHaveAttribute('aria-pressed', 'true');
      await dialog
        .getByRole('button', { name: new RegExp(labels.items.dots) })
        .tap();
      await expect(button(page, labels.buy)).toBeDisabled();
      await expect(dialog).toContainText(pl.skillMap.ranks.kurier);
      for (const item of [
        labels.items.leaf,
        labels.items.ice,
        labels.items.comet,
      ]) {
        const tile = dialog.getByRole('button', { name: new RegExp(item) });
        await tile.tap();
        await expect(tile).toHaveAttribute('aria-pressed', 'true');
        await expect(dialog.locator('.workshop-art canvas')).toBeInViewport({
          ratio: 1,
        });
        await expect(button(page, labels.buy)).toBeInViewport({ ratio: 1 });
        const panel = (await dialog.boundingBox())!;
        expect(panel.x).toBeGreaterThanOrEqual(insets.left);
        expect(panel.y).toBeGreaterThanOrEqual(insets.top);
        expect(panel.x + panel.width).toBeLessThanOrEqual(width - insets.right);
        expect(panel.y + panel.height).toBeLessThanOrEqual(
          height - insets.bottom,
        );
        expect(
          await dialog.evaluate((el) => el.scrollHeight - el.clientHeight),
        ).toBeLessThanOrEqual(1);
      }
      await audit(page);
      await page.screenshot({
        path: info.outputPath('avatar-' + width + '.png'),
      });
      await pad.tap(1);
      await expect(dialog).toBeHidden();
    });
  }
});

test('buys and equips all new styles, swaps in a prize and shows the portrait in the picker', async ({
  page,
  baseURL,
}, info) => {
  await seedProgress(page, baseURL, {
    progression: { ...progression, tokens: 190 },
    stickers: ['slonce'],
  });
  await page.goto('/');
  await button(page, labels.title).press('Enter');
  const dialog = page.locator('.workshop');
  for (const item of [
    labels.items.heart,
    labels.items.ice,
    labels.items.echo,
  ]) {
    const tile = dialog.getByRole('button', { name: new RegExp(item) });
    await tile.press('Enter');
    await expect(tile).toHaveAttribute('aria-pressed', 'true');
    await button(page, labels.buy).click();
    await button(page, labels.confirm).click();
    await button(page, labels.equip).press('Space');
    await expect(button(page, labels.remove)).toBeVisible();
  }
  await audit(page);
  await page.screenshot({ path: info.outputPath('portrait.png') });
  await dialog
    .getByRole('button', { name: new RegExp(labels.items.heart) })
    .click();
  await page.screenshot({ path: info.outputPath('heart.png') });
  await dialog
    .getByRole('button', { name: new RegExp(pl.m5c.stickerNames.slonce) })
    .click();
  await button(page, labels.equip).click();
  await expect(button(page, labels.remove)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect
    .poll(async () => (await profile(page)).workshop.equipped.naklejka)
    .toBe('slonce');
  await page.reload();
  await button(page, pl.profiles.change).click();
  await expect(
    page.getByRole('button', { name: /Echo/ }).locator('canvas.ranking-avatar'),
  ).toBeVisible();
  await audit(page);
  expect(await profile(page)).toMatchObject({
    progression: { tokens: 0 },
    workshop: { equipped: { naklejka: 'slonce', slad: 'ice', avatar: 'echo' } },
  });
});

test('gold bell shows the licence requirement and becomes wearable without checkout', async ({
  page,
  baseURL,
}, info) => {
  await seedProgress(page, baseURL, { hints: 'finish' });
  await page.goto('/');
  const open = button(page, labels.title);
  await open.click();
  const gold = button(page, labels.items.gold + ' ' + labels.forLicence);
  await gold.click();
  await expect(button(page, labels.equip)).toBeDisabled();
  await expect(button(page, labels.buy)).toHaveCount(0);
  await expect(page.getByRole('group', { name: labels.preview })).toContainText(
    labels.forLicence,
  );
  await page.screenshot({ path: info.outputPath('locked.png') });
  await profile(page, { licencePassed: true });
  await page.reload();
  await open.click();
  await button(page, labels.items.gold + ' ' + labels.owned).click();
  await button(page, labels.equip).click();
  await expect(button(page, labels.remove)).toBeVisible();
  await page.screenshot({ path: info.outputPath('equipped.png') });
  expect((await profile(page)).workshop.equipped.dzwonek).toBe('bellGold');
});

for (const [id, shirt] of [0xef7d57, 0x38b764, 0x41a6f6, 0xff77a8].entries()) {
  test(`rider look ${id + 1} persists in the garage and on the road`, async ({
    page,
    baseURL,
  }, info) => {
    await seedProgress(page, baseURL, {
      hints: 'finish',
      riderLook: id === 0 ? 1 : 0,
    });
    await page.goto('/');
    const open = button(page, labels.title);
    await open.click();
    const look = page.getByRole('combobox', { name: labels.look });
    const preview = page.locator('.workshop-look canvas');
    const before = await preview.evaluate((c) =>
      (c as HTMLCanvasElement).toDataURL(),
    );
    await look.press('Home');
    for (let i = 0; i < id; i++) await look.press('ArrowDown');
    await expect(look).toHaveValue(String(id));
    expect(
      await preview.evaluate((c) => (c as HTMLCanvasElement).toDataURL()),
    ).not.toBe(before);
    await expect.poll(async () => (await profile(page)).riderLook).toBe(id);
    await page.reload();
    await open.click();
    await expect(look).toHaveValue(String(id));
    await button(page, pl.garage.train).click();
    const color = Buffer.from([
      shirt >> 16,
      (shirt >> 8) & 255,
      shirt & 255,
      255,
    ]);
    const garage = await page
      .locator('.garage-board canvas')
      .screenshot({ path: info.outputPath('garage.png') });
    expect(PNG.sync.read(garage).data.includes(color)).toBe(true);
    await button(page, pl.garage.back).click();
    await page.keyboard.press('Escape');
    await chooseCity(page, 'warszawa');
    const game = page.locator('canvas[data-map]');
    await expect(game).toHaveAttribute('data-y', /\d+/);
    await button(page, pl.controlHint.title).click();
    const { x, y, width, height } = (await game.boundingBox())!;
    const clip = {
      x: x + width / 2 - 36,
      y: y + height / 2 - 36,
      width: 72,
      height: 72,
    };
    await expect
      .poll(async () =>
        PNG.sync
          .read(
            await page.screenshot({ clip, path: info.outputPath('ride.png') }),
          )
          .data.includes(color),
      )
      .toBe(true);
    await page.keyboard.press('KeyV');
    await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
    const sleeves = await page.screenshot({
      clip: { x: 0, y: 660, width: 1280, height: 60 },
      path: info.outputPath('sleeves.png'),
    });
    expect(PNG.sync.read(sleeves).data.includes(color)).toBe(true);
  });
}
