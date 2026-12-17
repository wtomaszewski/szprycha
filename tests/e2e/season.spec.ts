import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { nicknameAt } from '../../src/content/nicknames';
import { seedProgress, profile } from './helpers/profile';

test.use({
  baseURL: 'http://127.0.0.1:4174',
  serviceWorkers: 'block',
  reducedMotion: 'reduce',
});
const nickname = nicknameAt(7);
const title = pl.skillMap.ranks.legenda;
for (const [device, width, height] of [
  ['desktop', 1280, 800],
  ['phone', 390, 844],
  ['landscape', 844, 390],
] as const) {
  test.describe(device, () => {
    test.use({
      viewport: { width, height },
      hasTouch: device !== 'desktop',
      isMobile: device !== 'desktop',
    });
    test('opens the season, switches city and hides the profile title', async ({
      page,
      baseURL,
    }, info) => {
      await page.clock.setFixedTime(new Date(2026, 11, 28, 12));
      await seedProgress(page, baseURL, {
        nickname,
        missionPoints: 40000,
        licencePassed: true,
        nicknameSeed: 9,
        workshop: { owned: ['echo'], equipped: { avatar: 'echo' } },
      });
      await page.goto('/');
      const menu = page.getByRole('main');
      await expect(menu).toContainText(nickname + ' · ' + title);
      await page.evaluate(() => document.fonts.ready);
      for (const [screen, selector] of [
        ['menu', '.main-menu'],
        ['season', '.season-panel'],
      ] as const) {
        if (screen === 'season') {
          await menu.getByRole('button', { name: pl.season.title }).click();
          const panel = page.getByRole('dialog', { name: pl.season.title });
          await expect(panel.getByRole('listitem')).toHaveCount(3);
          await expect(panel.getByRole('progressbar')).toBeVisible();
          await expect(panel.getByText(pl.season.boards)).toBeHidden();
        }
        expect(
          await page
            .locator(selector)
            .evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        await page.screenshot({
          path: info.outputPath(`234-${screen}-${device}.png`),
        });
        const audit = await new AxeBuilder({ page })
          .include(selector)
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();
        expect(audit.violations).toEqual([]);
      }
      const panel = page.getByRole('dialog', { name: pl.season.title });
      await panel.getByRole('combobox').selectOption('gdansk');
      await expect(
        panel.getByRole('region', {
          name: pl.weekly.title.replace('{city}', pl.cityPicker.gdansk),
        }),
      ).toBeVisible();
      await panel.getByRole('button', { name: pl.m5c.close }).click();
      await menu.getByRole('button', { name: pl.profiles.change }).click();
      const rider = page.getByRole('button', {
        name: [
          nickname + ' · ' + title,
          pl.workshop.categories.avatar,
          pl.workshop.items.echo,
        ].join(', '),
        exact: true,
      });
      await expect(rider.locator('canvas.ranking-avatar')).toBeVisible();
      await rider.click();
      await menu.getByRole('button', { name: pl.settings.title }).click();
      await page
        .getByRole('checkbox', { name: pl.settings.hideLegend })
        .check();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: pl.m5c.close })
        .click();
      await expect(menu).not.toContainText(title);
      await expect
        .poll(async () => (await profile(page)).hideLegend)
        .toBe(true);
      await page.reload();
      await expect(menu).toContainText(nickname);
      await expect(menu).not.toContainText(title);
      await menu.getByRole('button', { name: pl.season.title }).click();
      await panel.getByRole('combobox').selectOption('gdansk');
      await panel.getByRole('listitem').first().getByRole('button').click();
      await expect(page.locator('canvas')).toHaveAttribute(
        'data-mission',
        /^gdansk-season-/,
      );
    });
  });
}
test('keeps the season and title locked before the licence', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, { nickname, missionPoints: 60000 });
  await page.goto('/');
  const menu = page.getByRole('main');
  await expect(menu).toContainText(nickname);
  await expect(menu).not.toContainText(title);
  await expect(menu.getByRole('button', { name: pl.season.title })).toHaveCount(
    0,
  );
});

test('credits a legal season pickup and returns to the same set from results', async ({
  page,
  baseURL,
}) => {
  await page.clock.setFixedTime(new Date(2026, 11, 28, 12));
  await seedProgress(page, baseURL, {
    nickname,
    missionPoints: 40000,
    licencePassed: true,
    nicknameSeed: 48,
    introduced: ['ZNAK-B2T22'],
  });
  await page.goto('/');
  await page.getByRole('button', { name: pl.season.title }).click();
  const panel = page.getByRole('dialog', { name: pl.season.title });
  const pickup = panel.getByRole('listitem').nth(1);
  await pickup.getByRole('button').click();
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-mission',
    /^warszawa-season-pickup-/,
  );
  const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
  const skip = dialogue.getByRole('button', { name: pl.dialogueUi.skip });
  await skip.click();
  await page.keyboard.down('ArrowUp');
  try {
    await expect(dialogue.getByText(pl.procedural.dialogue.finish)).toBeVisible(
      { timeout: 12000 },
    );
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await skip.click();
  const results = page.getByRole('region', { name: pl.missionUi.result });
  await expect(results).toContainText(nickname + ' · ' + title);
  await results.getByRole('button', { name: pl.season.title }).click();
  await expect(pickup).toContainText(pl.m5c.done);
  await expect(panel.getByRole('listitem').getByRole('button')).toHaveCount(2);
});

test('links to season rankings with consent and syncs visibility without a new score', async ({
  page,
  request,
}) => {
  const base = 'http://127.0.0.1:4175';
  const api = 'http://127.0.0.1:8787/v1';
  const profileId = crypto.randomUUID();
  await seedProgress(page, base, {
    nickname,
    profileId,
    missionPoints: 40000,
    licencePassed: true,
    onlineRankings: true,
    rankings: { consent: 42, queue: [] },
  });
  const { plac } = await (await request.get(api + '/rules')).json();
  const headers = { Authorization: 'Bearer ' + profileId };
  const response = await request.post(api + '/scores', {
    headers,
    data: {
      nickname,
      avatarId: 'gold',
      score: {
        kind: 'plac',
        ticks: plac.minTicks,
        version: plac.version,
        seed: 42,
        speedPercent: 100,
        minor: 0,
        major: 0,
        inputHash: '1'.repeat(64),
      },
    },
  });
  expect(response.status()).toBe(201);
  const sent = () =>
    page.waitForResponse(
      (r) =>
        r.url() === api + '/profile/title' && r.request().method() === 'PUT',
    );
  const first = sent();
  await page.goto(base);
  expect((await first).request().postDataJSON()).toEqual({ legend: true });
  await page.getByRole('button', { name: pl.season.title }).click();
  await page.getByRole('button', { name: pl.season.boards }).click();
  const board = page.getByRole('dialog', { name: pl.rankings.title });
  await board.getByRole('tab', { name: pl.rankings.boards.plac }).click();
  await expect(
    board.getByRole('cell', { name: nickname + ' · ' + title }),
  ).toBeVisible();
  await board.getByRole('button', { name: pl.m5c.close }).click();
  await page
    .getByRole('dialog', { name: pl.season.title })
    .getByRole('button', { name: pl.m5c.close })
    .click();
  await page.getByRole('button', { name: pl.settings.title }).click();
  const hidden = sent();
  await page.getByRole('checkbox', { name: pl.settings.hideLegend }).check();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: pl.m5c.close })
    .click();
  expect((await hidden).request().postDataJSON()).toEqual({ legend: false });
  expect(
    (
      await (
        await request.get(api + '/rankings?board=plac', { headers })
      ).json()
    ).self,
  ).not.toHaveProperty('legend');
  await request.delete(api + '/profile', { headers });
});
