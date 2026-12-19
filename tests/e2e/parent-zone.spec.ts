import AxeBuilder from '@axe-core/playwright';
import { seedProgress, profile } from './helpers/profile';
import { devices, expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };

import { answer, parentZone } from './helpers/parent-gate';

const labels = pl.parentZone;

async function screenshot(page: Page, name: string) {
  const info = test.info();
  const path = process.env.UPDATE_MOBILE_SCREENSHOTS
    ? `docs/screenshots/80-${name}.png`
    : info.outputPath(`${name}.png`);
  await page.screenshot({ path, animations: 'disabled', scale: 'css' });
  await info.attach(name, { path, contentType: 'image/png' });
}

const mobile = [
  {
    name: 'telefon',
    device: 'Pixel 7 landscape',
    viewport: { width: 640, height: 360 },
    target: 44,
  },
  {
    name: 'tablet',
    device: 'iPad (gen 7) landscape',
    viewport: { width: 1024, height: 768 },
    target: 56,
  },
] as const;
const insets = { top: 6, right: 24, bottom: 18, left: 36 };

for (const { name, device, viewport, target } of mobile) {
  test.describe(name, () => {
    const { userAgent, deviceScaleFactor, isMobile, hasTouch } =
      devices[device]!;
    test.use({
      userAgent,
      deviceScaleFactor,
      isMobile,
      hasTouch,
      viewport,
      baseURL: 'http://127.0.0.1:4174',
    });

    test('opens the parent zone offline and saves local settings by touch', async ({
      page,
      context,
    }) => {
      await page.goto('/');
      const { open, gate, settings } = parentZone(page);
      await expect(open).toBeVisible();
      await page.waitForFunction(
        () => navigator.serviceWorker.controller !== null,
      );
      await context.setOffline(true);
      await page.reload();
      await page.evaluate((insets) => {
        for (const [edge, gap] of Object.entries(insets))
          document.documentElement.style.setProperty(
            `--safe-${edge}`,
            `${gap}px`,
          );
      }, insets);

      await open.tap();
      await expect(gate).toBeVisible();
      await expect(settings).toHaveCount(0);
      await expect(gate.getByRole('textbox')).toHaveCount(0);
      const keys = await gate
        .locator('.parent-gate button')
        .evaluateAll((buttons) =>
          buttons.map((button) => {
            const { width, height, top, right, bottom, left } =
              button.getBoundingClientRect();
            return { width, height, top, right, bottom, left };
          }),
        );
      for (const key of keys) {
        expect(key.width).toBeGreaterThanOrEqual(target);
        expect(key.height).toBeGreaterThanOrEqual(target);
        expect(key.left).toBeGreaterThanOrEqual(insets.left);
        expect(key.top).toBeGreaterThanOrEqual(insets.top);
        expect(key.right).toBeLessThanOrEqual(viewport.width - insets.right);
        expect(key.bottom).toBeLessThanOrEqual(viewport.height - insets.bottom);
      }
      await screenshot(page, `${name}-bramka`);
      await answer(gate, (button) => button.tap());

      const age = settings.getByRole('combobox', { name: labels.age });
      const reminder = settings.getByRole('combobox', {
        name: labels.breakReminder,
      });
      await expect(age).toHaveValue('');
      await expect(reminder).toHaveValue('30');
      await expect(
        settings.getByRole('checkbox', { name: labels.rankings }),
      ).toHaveCount(0);
      await expect(
        settings.getByRole('button', { name: labels.removeProfile }),
      ).toHaveCount(0);
      await expect(settings.getByRole('link')).toHaveCount(0);
      await age.selectOption('under10');
      await reminder.selectOption('15');
      await screenshot(page, `${name}-strefa-rodzica`);
      await reminder.selectOption('');

      const nickname = settings.locator('output');
      const first = await nickname.textContent();
      await settings.getByRole('button', { name: labels.reroll }).tap();
      await expect(nickname).not.toHaveText(first!);
      const saved = (await nickname.textContent())!;
      await settings.getByRole('button', { name: pl.m5c.close }).tap();

      const skills = page.getByRole('button', { name: pl.skillMap.title });
      await skills.tap();
      const skillsDialog = page.getByRole('dialog', {
        name: pl.skillMap.title,
      });
      await expect(skillsDialog.getByText(saved)).toBeVisible();
      await expect(skillsDialog.getByText(/^Do 16\. urodzin/)).toBeVisible();
      await expect(skillsDialog.getByText(/^Dziecko do 10 lat/)).toBeVisible();
      await skillsDialog.getByRole('button', { name: pl.skillMap.close }).tap();

      await expect.poll(async () => (await profile(page)).nickname).toBe(saved);
      await page.reload();
      await open.tap();
      await expect(gate).toBeVisible();
      await answer(gate, (button) => button.tap());
      await expect(age).toHaveValue('under10');
      await expect(reminder).toHaveValue('');
      await expect(nickname).toHaveText(saved);
    });
  });
}

test('supports keyboard navigation, rejects a wrong answer and locks again on close', async ({
  page,
}) => {
  await page.goto('/');
  const { open, gate, settings } = parentZone(page);
  await open.press('Enter');
  await expect(gate.getByRole('button', { name: pl.m5c.close })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    gate.getByRole('button', { name: '1', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Space');
  await gate.getByRole('button', { name: labels.confirm }).press('Enter');
  await expect(gate.getByText(labels.tryAgain)).toBeVisible();
  await expect(settings).toHaveCount(0);

  await answer(gate, (button) => button.press('Space'));
  await expect(
    settings.getByRole('heading', { name: labels.title }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.press('Space');
  await expect(gate).toBeVisible();
  await expect(settings).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-scene',
    'MainMenu',
  );
});

test('only exposes configured links and ranking controls behind the gate', async ({
  page,
}) => {
  const externalRequests: string[] = [];
  const appUrl = 'http://127.0.0.1:4175';
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== appUrl)
      externalRequests.push(request.url());
  });
  await page.goto(appUrl);
  const { open, gate, settings } = parentZone(page);
  const rankings = settings.getByRole('checkbox', { name: labels.rankings });
  const privacy = page.getByRole('link', { name: labels.privacy });
  const project = page.getByRole('link', { name: labels.project });
  await expect(privacy).toHaveCount(0);
  await open.click();
  await expect(privacy).toHaveCount(0);
  await expect(project).toHaveCount(0);
  await answer(gate, (button) => button.click());
  await expect(rankings).not.toBeChecked();
  await expect(
    settings.getByRole('button', { name: labels.removeProfile }),
  ).toBeDisabled();
  await expect(privacy).toHaveAttribute(
    'href',
    'https://project.example/privacy',
  );
  await expect(project).toHaveAttribute('href', 'https://project.example/');
  await expect(project).toHaveAttribute('rel', 'noopener noreferrer');
  await rankings.check();
  await settings.getByRole('button', { name: pl.m5c.close }).click();
  await expect(privacy).toHaveCount(0);
  await expect
    .poll(async () => (await profile(page)).onlineRankings)
    .toBe(true);
  await page.reload();
  await open.click();
  await answer(gate, (button) => button.click());
  await expect(rankings).toBeChecked();
  await rankings.uncheck();
  await expect(rankings).not.toBeChecked();
  expect(externalRequests).toEqual([]);
});

test('shows local progress and opens the earned certificate offline', async ({
  page,
  baseURL,
  context,
}) => {
  await seedProgress(page, baseURL, {
    mastery: {
      'KASK-01': { value: 80, goodToday: 0 },
      'ZNAK-STOP': { value: 35, goodToday: 0 },
      'MAN-01': { value: 0, goodToday: 0 },
    },
    licencePassed: true,
    licence: {
      date: '2026-12-10',
      theory: { correct: 23, total: 25 },
      practice: { points: 6, max: 6 },
    },
  });
  await page.goto('/');
  const { open, gate, settings } = parentZone(page);
  await open.click();
  await expect(page.locator('.parent-progress')).toHaveCount(0);
  await context.setOffline(true);
  await answer(gate, (b) => b.click());
  const report = settings.locator('.parent-progress');
  await expect(
    report.getByRole('heading', { name: labels.progress }),
  ).toBeVisible();
  await expect(report.locator('meter')).toHaveCount(8);
  // KASK-01 (80) is at or above the module mastery threshold (#254).
  await expect(report.locator('ol li')).toHaveCount(2);
  await expect(report).toContainText('10 grudnia 2026');
  await expect(report).toContainText(pl.progression.wiseHead);
  const violations = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.violations).toEqual([]);
  for (const [name, width, height] of [
    ['komputer', 1280, 900],
    ['telefon', 390, 844],
    ['poziomo', 740, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() =>
        report.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().right <= innerWidth,
        ),
      )
      .toBe(true);
    if (name !== 'poziomo')
      await page.screenshot({
        path: test.info().outputPath(`245-${name}.png`),
        animations: 'disabled',
      });
  }
  const nick = await settings.locator('output').innerText();
  await settings.getByRole('button', { name: pl.exam.certificate }).click();
  const certificate = page.getByRole('dialog', { name: pl.exam.licence });
  await expect(certificate.locator('.certificate-recipient')).toHaveText(nick);
  await expect(
    certificate.getByRole('button', { name: pl.exam.print }),
  ).toBeVisible();
});

test('shows the local errors-drop measure behind the gate', async ({
  page,
}) => {
  await page.goto('/');
  const { open, gate, settings } = parentZone(page);
  await open.click();
  await answer(gate, (b) => b.click());
  const learning = settings.getByRole('region', { name: labels.learning });
  await expect(learning).toContainText(
    labels.learningEmpty.replace('{count}', '10'),
  );
  await expect(learning.locator('li')).toHaveCount(0);
  await settings.getByRole('button', { name: pl.m5c.close }).click();

  await profile(page, {
    firstSituations: {
      // 3 → 1, 1 → 0 and 2 → 2 mistakes; MAN-01 has only nine situations.
      'ZNAK-STOP': { n: 10, bad: 0b0000100111 },
      'KASK-01': { n: 10, bad: 0b0000000001 },
      'SYG-01': { n: 10, bad: 0b0001100011 },
      'MAN-01': { n: 9, bad: 0b11111 },
    },
  });
  await page.reload();
  await open.click();
  await expect(learning).toHaveCount(0);
  await answer(gate, (b) => b.click());
  await expect(
    learning.getByRole('heading', { name: labels.learning }),
  ).toBeVisible();
  const items = learning.locator('li');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText(/^Do 16\. urodzin/);
  await expect(items.nth(0)).toContainText(
    'Pierwsze 5 sytuacji: 1 błąd · kolejne 5: 0 błędów',
  );
  await expect(items.nth(1)).toContainText(/^Przy znaku STOP/);
  await expect(items.nth(1)).toContainText(
    'Pierwsze 5 sytuacji: 3 błędy · kolejne 5: 1 błąd',
  );
  await expect(learning).toContainText(
    'Błędów ubyło o co najmniej 50% w 2 z 3 przepisów (67%).',
  );
  const violations = await new AxeBuilder({ page })
    .include('.parent-learning')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.violations).toEqual([]);
  await learning.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath('323-uczy-sie-na-bledach.png'),
    animations: 'disabled',
  });
});
