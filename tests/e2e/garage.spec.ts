import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { mockGamepad } from './helpers/gamepad';
import { garage, inspectBike } from './helpers/garage';
import { profile, seedProgress } from './helpers/profile';

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const labels = pl.garage;

async function audit(page: Page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    report.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
  ).toEqual([]);
}

test('keyboard inspection updates mastery, keeps slow tempo local and supports unlimited time', async ({
  page,
  baseURL,
}, info) => {
  await seedProgress(page, baseURL, { gameSpeed: 50 });
  await page.goto('/');
  await button(page, pl.workshop.title).press('Enter');
  await button(page, labels.train).press('Enter');
  const panel = garage(page);
  await expect(panel.getByRole('timer')).toHaveText(/^(2:00|1:5\d)$/);
  await audit(page);
  await button(page, labels.time).press('Enter');
  await expect(panel.getByRole('timer')).toBeHidden();
  await expect(button(page, labels.time)).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Shift+Tab');
  for (let i = 0; i < 6; i++) await page.keyboard.press('Shift+Tab');
  await page.screenshot({ path: info.outputPath('desktop.png') });
  await inspectBike(page, 'keyboard');
  await expect(button(page, labels.train)).toBeFocused();
  await expect
    .poll(async () => (await profile(page)).mastery['KONTROLA-01']?.value)
    .toBe(30);
  await page.reload();
  await expect(button(page, pl.workshop.title)).toBeVisible();
  const saved = await profile(page);
  expect(saved.rankedMastery).toEqual({});
  for (const id of ['KASK-01', 'WYP-01', 'WYP-02', 'WYP-03'])
    expect(saved.mastery[id]?.value).toBe(10);
});

test('gamepad selects a part and gives a rule-specific explanation for a triangular reflector', async ({
  page,
}) => {
  const pad = await mockGamepad(page);
  await page.goto('/');
  await button(page, pl.workshop.title).click();
  await button(page, labels.train).click();
  for (let i = 0; i < 3; i++) await pad.tap(13);
  await pad.tap(0);
  await pad.tap(13);
  await expect(button(page, labels.triangle)).toBeFocused();
  await pad.tap(0);
  await expect(garage(page).getByRole('status')).toContainText(labels.wrong);
  const status = garage(page).getByRole('status');
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  await expect(status).toContainText('trójkąt');
  const announcement = await status.evaluateHandle(
    (el) => el.lastElementChild!.firstChild!,
  );
  await pad.tap(0);
  expect(await announcement.evaluate((node) => node.isConnected)).toBe(true);
  await audit(page);
});

test('WAW-T-02 waits for the helmet and brake even after the clock runs out', async ({
  page,
  baseURL,
}, info) => {
  await seedProgress(page, baseURL, { completed: ['WAW-T-01'] });
  await page.clock.install();
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  await button(page, pl.dialogueUi.skip).click();
  const panel = garage(page);
  await expect(panel).toBeVisible();
  await expect(page.getByText(pl.misje['WAW-T-02'].garaz)).toBeVisible();
  await expect(page.getByText(pl.missionUi.helmetHint)).toBeHidden();
  await page.clock.fastForward(61000);
  await expect(button(page, labels.time)).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(panel.getByRole('status')).toContainText(labels.intro);
  await button(page, labels.depart).click();
  await expect(panel.getByRole('status')).toContainText(labels.blocked);
  const helmet = labels.parts.helmet;
  await expect(panel).toContainText('Pasek kasku jest rozpięty.');
  expect(helmet.repair).toBe('Dopasuj kask i zapnij pasek');
  const fasten = button(page, helmet.repair);
  const leave = button(page, labels.leave);
  await expect(leave).toBeFocused();
  for (const choice of [leave, fasten])
    await expect(choice).toHaveAccessibleDescription(
      [1, helmet.name, labels.fault, helmet.fault].join(' · '),
    );
  await expect(fasten).toBeVisible();
  await page.screenshot({ path: info.outputPath('helmet.png') });
  await fasten.click();
  await button(page, labels.depart).click();
  await expect(panel.getByRole('status')).toContainText(labels.blocked);
  await expect(panel).toContainText(labels.parts.brake.fault);
  await expect(button(page, pl.missionUi.turnOnLights)).toBeHidden();
  await page.screenshot({ path: info.outputPath('brake.png') });
});

test.describe('touch inspection', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [width, height] of [
    [390, 844],
    [667, 375],
  ] as const) {
    test(`garage fits ${width} × ${height}`, async ({
      page,
      baseURL,
    }, info) => {
      await seedProgress(page, baseURL, {
        colorblind: true,
        reducedEffects: true,
      });
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await button(page, pl.workshop.title).tap();
      await button(page, labels.train).tap();
      const panel = garage(page);
      await panel
        .getByRole('button', { name: new RegExp(labels.parts.reflector.name) })
        .tap();
      await expect(page.locator('html')).toHaveAttribute(
        'data-reduced-effects',
        '',
      );
      expect(
        await panel.evaluate(
          (el) => el.getAnimations({ subtree: true }).length,
        ),
      ).toBe(0);
      const selected = panel.locator(
        '.garage-board [aria-pressed="true"] span',
      );
      await expect(selected).not.toHaveCSS('border-radius', '50%');
      await expect(panel.getByRole('status')).toHaveText(labels.intro);
      await audit(page);
      expect(
        await panel.evaluate((el) => {
          const size = parseInt(
            getComputedStyle(el).getPropertyValue('--tap-size'),
          );
          return (
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1 &&
            [...el.querySelectorAll('button')].every(
              (b) =>
                b.offsetWidth >= size &&
                b.offsetHeight >= size &&
                !!(b.getAttribute('aria-label') || b.textContent),
            )
          );
        }),
      ).toBe(true);
      await page.screenshot({ path: info.outputPath('phone.png') });
      await inspectBike(page, 'tap');
    });
  }
});
