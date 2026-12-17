import {
  devices,
  expect,
  test,
  type Locator,
  type Page,
} from '@playwright/test';
import { readProfile } from './progress-profile';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { cityPin, waitForCity } from './city-picker';
import {
  progressDatabase,
  progressRecordKey,
  progressStoreName,
} from '../../src/core/progressStore';

const screenshots = process.env.UPDATE_MOBILE_SCREENSHOTS;
const insets = { top: 6, right: 24, bottom: 18, left: 36 };

async function shot(page: Page, profile: string, screen: string) {
  await page.screenshot({
    animations: 'disabled',
    scale: 'css',
    path: screenshots
      ? `docs/screenshots/75-${profile}-${screen}.png`
      : test.info().outputPath(`${profile}-${screen}.png`),
  });
}

async function layout(page: Page, controls: Locator, target: number) {
  await expect(controls.first()).toBeVisible();
  const viewport = page.viewportSize()!;
  const bounds = await controls.evaluateAll((elements) =>
    elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => {
        const { x, y, width, height, right, bottom } =
          element.getBoundingClientRect();
        return {
          x,
          y,
          width,
          height,
          right,
          bottom,
          name: element.getAttribute('aria-label') ?? element.textContent,
        };
      }),
  );
  expect(bounds.length).toBeGreaterThan(0);
  for (const [i, a] of bounds.entries()) {
    expect(a.width, a.name!).toBeGreaterThanOrEqual(target);
    expect(a.height, a.name!).toBeGreaterThanOrEqual(target);
    expect(a.x, a.name!).toBeGreaterThanOrEqual(insets.left - 1);
    expect(a.y, a.name!).toBeGreaterThanOrEqual(insets.top - 1);
    expect(a.right, a.name!).toBeLessThanOrEqual(
      viewport.width - insets.right + 1,
    );
    expect(a.bottom, a.name!).toBeLessThanOrEqual(
      viewport.height - insets.bottom + 1,
    );
    for (const b of bounds.slice(i + 1))
      expect(
        Math.min(a.right, b.right) - Math.max(a.x, b.x) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 1,
        `${a.name} / ${b.name}`,
      ).toBe(false);
  }
  expect(
    await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
      window.scrollX,
      window.scrollY,
    ]),
  ).toEqual([viewport.width, viewport.height, 0, 0]);
}

async function scrollableLayout(page: Page, controls: Locator, target: number) {
  for (const control of await controls.filter({ visible: true }).all()) {
    await control.scrollIntoViewIfNeeded();
    await layout(page, control, target);
  }
}

async function unlockQuiz(page: Page) {
  await page.evaluate(
    ({ database, store, key }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(store, 'readwrite');
          const record = tx.objectStore(store);
          const read = record.get(key);
          read.onsuccess = () =>
            record.put(
              {
                ...read.result,
                missionPoints: 4000,
                quiz: {
                  streak: 0,
                  cards: { Q024: { box: 1, due: '2000-01-01' } },
                },
              },
              key,
            );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
    {
      database: progressDatabase,
      store: progressStoreName,
      key: progressRecordKey,
    },
  );
  await page.reload();
}

test.describe('canvas on a 740 × 390 touch viewport', () => {
  test.use({
    viewport: { width: 740, height: 390 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });

  test('uses whole display pixels before and after resizing', async ({
    page,
  }) => {
    await page.goto('/');
    const canvas = page.locator('#game canvas');
    await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
    const geometry = () =>
      canvas.evaluate((element: HTMLCanvasElement) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [element.width, element.height, x, y, width, height];
      });
    await expect.poll(geometry).toEqual([640, 360, 50, 15, 640, 360]);
    await page.setViewportSize({ width: 1280, height: 960 });
    await expect.poll(geometry).toEqual([640, 480, 0, 0, 1280, 960]);
    await page.setViewportSize({ width: 740, height: 390 });
    await expect.poll(geometry).toEqual([640, 360, 50, 15, 640, 360]);
    await page
      .getByRole('button', { name: pl.driving.title, exact: true })
      .tap();
    await waitForCity(page);
    await expect(
      page.locator('.touch-controls').getByLabel(pl.driving.joystick),
    ).toBeVisible();
  });
});

for (const {
  profile,
  device,
  viewport,
  target,
  logicalWidth,
  logicalHeight,
} of [
  {
    profile: 'telefon',
    device: 'Pixel 7 landscape',
    viewport: { width: 640, height: 360 },
    target: 44,
    logicalWidth: 560,
    logicalHeight: 315,
  },
  {
    profile: 'tablet',
    device: 'iPad (gen 7) landscape',
    viewport: { width: 1024, height: 768 },
    target: 56,
    logicalWidth: 640,
    logicalHeight: 480,
  },
] as const) {
  test.describe(profile, () => {
    const { userAgent, deviceScaleFactor, isMobile, hasTouch } =
      devices[device]!;
    test.use({ userAgent, deviceScaleFactor, isMobile, hasTouch, viewport });

    test('fits the safe area throughout the game and applies accessibility settings', async ({
      page,
      context,
    }) => {
      test.setTimeout(60_000);
      const cdp = await context.newCDPSession(page);
      // Scale first in the full device viewport, then emulate a cutout and a gesture bar.
      await page.goto('/');
      const canvas = page.locator('canvas');
      await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
      await expect(canvas).toHaveJSProperty('width', logicalWidth);
      await expect(canvas).toHaveJSProperty('height', logicalHeight);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
      await expect(page.locator('#game')).toHaveCSS('left', '36px');

      const buttons = 'button:not([hidden])';
      const menu = page.locator('.main-menu');
      await layout(page, menu.locator(buttons), target);
      await shot(page, profile, 'menu');
      await unlockQuiz(page);
      await page
        .getByRole('button', { name: pl.settings.title, exact: true })
        .tap();
      const settings = page.getByRole('dialog', { name: pl.settings.title });
      await settings
        .getByRole('combobox', { name: pl.missionResults.textSize })
        .selectOption('largest');
      await settings
        .getByRole('checkbox', { name: pl.missionResults.highContrast })
        .check();
      await settings
        .getByRole('checkbox', { name: pl.settings.reducedEffects })
        .check();
      await settings.getByRole('button', { name: pl.m5c.close }).tap();
      const root = page.locator('html');
      await expect(root).toHaveAttribute('data-text-size', 'largest');
      await expect(root).toHaveAttribute('data-contrast', '');
      await expect(root).toHaveAttribute('data-reduced-effects', '');
      await expect(menu).toHaveCSS('background-color', 'rgb(0, 0, 0)');
      await layout(page, menu.locator(buttons), target);
      await shot(page, profile, 'menu-largest');
      await page.getByRole('button', { name: pl.quiz.title }).tap();
      const quiz = page.getByRole('dialog', { name: pl.quiz.title });
      await quiz.getByRole('button', { name: new RegExp(pl.quiz.quick) }).tap();
      await expect(quiz.getByRole('progressbar')).toBeVisible();
      await expect(
        quiz.getByRole('img', { name: pl.quiz.signAlt['B-2'], exact: true }),
      ).toBeInViewport();
      await expect(
        quiz.getByRole('img', { name: pl.quiz.signAlt['T-22'], exact: true }),
      ).toBeInViewport();
      await expect(quiz).toHaveCSS('background-color', 'rgb(0, 0, 0)');
      await shot(page, profile, 'quiz');
      await scrollableLayout(page, quiz.locator(buttons), target);
      await quiz.getByRole('button', { name: pl.quiz.close }).tap();

      await page
        .getByRole('button', { name: pl.plac.title, exact: true })
        .tap();
      const yard = page.locator('.plac-dialog');
      await expect(yard).toBeVisible();
      await layout(page, yard.locator(buttons), target);
      await yard.getByRole('button', { name: pl.plac.arcade }).tap();
      await expect(canvas).toHaveAttribute('data-plac-exercise', 'PLAC-01');
      await layout(
        page,
        page.locator(
          `.touch-controls ${buttons}, .touch-controls .joystick, .ride-quick-actions ${buttons}`,
        ),
        target,
      );
      await shot(page, profile, 'plac');
      await page.keyboard.press('Escape');
      await page
        .getByRole('button', { name: pl.plac.return, exact: true })
        .tap();
      await yard
        .getByRole('button', { name: pl.driving.menu, exact: true })
        .tap();

      await page.getByRole('button', { name: pl.cityPicker.freeRide }).tap();
      await expect(cityPin(page, 'lodz')).toBeEnabled();
      await layout(page, page.locator('.city-picker button'), target);
      await page.getByRole('button', { name: pl.cityPicker.back }).tap();

      await page.getByRole('button', { name: pl.cityPicker.campaign }).tap();
      await layout(page, page.locator('.city-picker button'), target);
      await cityPin(page, 'warszawa').tap();
      const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
      await expect(dialogue).toBeVisible();
      await layout(page, dialogue.locator(buttons), target);
      await shot(page, profile, 'dialog');
      await dialogue.getByRole('button', { name: pl.dialogueUi.skip }).tap();
      const hud = page.locator(
        `.ride-hud-left, .ride-hud-right, .mission-panel, .touch-controls ${buttons}, .touch-controls .joystick, .ride-quick-actions ${buttons}`,
      );
      await layout(
        page,
        page.locator(
          `.touch-controls ${buttons}, .touch-controls .joystick, .ride-quick-actions ${buttons}`,
        ),
        target,
      );
      await layout(page, hud, 0);
      await shot(page, profile, 'hud');

      await page.getByRole('button', { name: pl.missionUi.equip }).tap();
      await page.keyboard.down('ArrowDown');
      await page.waitForFunction(
        () => Number(document.querySelector('canvas')?.dataset.y) >= 1184,
      );
      await page.keyboard.up('ArrowDown');
      await page.keyboard.down('Space');
      await expect(canvas).toHaveAttribute('data-speed', '0');
      await expect(
        page.getByText(pl.trafficEvents.cwiczenie_stop, { exact: true }),
      ).toBeVisible();
      await page.waitForTimeout(500);
      await page.keyboard.up('Space');
      await page.keyboard.down('ArrowDown');
      await expect(dialogue).toBeVisible({ timeout: 8_000 });
      await page.keyboard.up('ArrowDown');
      await dialogue.getByRole('button', { name: pl.dialogueUi.skip }).tap();
      const results = page.getByRole('region', { name: pl.missionUi.result });
      await expect(results).toBeVisible();
      await expect(page.locator('.mission-confetti')).toBeHidden();
      await shot(page, profile, 'wynik');
      await scrollableLayout(page, results.locator(buttons), target);
    });
  });
}

test.describe('custom touch controls', () => {
  const { userAgent, deviceScaleFactor, isMobile, hasTouch, viewport } =
    devices['Pixel 7 landscape']!;
  test.use({ userAgent, deviceScaleFactor, isMobile, hasTouch, viewport });

  test('drags, saves, restores and resets a custom layout', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    const ride = page.getByRole('button', {
      name: pl.driving.title,
      exact: true,
    });
    const pause = page.getByRole('button', {
      name: pl.driving.pause,
      exact: true,
    });
    const edit = page.getByRole('button', { name: pl.touchLayout.title });
    const editor = page.getByRole('dialog', { name: pl.touchLayout.title });
    const action = (id: string) =>
      page.locator(`.touch-controls [data-slot][aria-label="${id}"]`);
    const cdp = await context.newCDPSession(page);

    await ride.tap();
    await expect(action(pl.driving.brake)).toHaveAttribute('data-slot', '1');
    await pause.tap();
    await edit.tap();
    const brake = (await editor
      .locator('[data-touch-action="brake"]')
      .boundingBox())!;
    const left = (await editor
      .locator('[data-touch-action="left"]')
      .boundingBox())!;
    const point = (rect: typeof brake) => ({
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [point(brake)],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [point(left)],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect(editor.locator('[data-touch-action="brake"]')).toHaveAttribute(
      'data-slot',
      '0',
    );
    await shot(page, 'telefon', 'uklad');
    await editor.getByRole('button', { name: pl.touchLayout.done }).tap();
    await page.getByRole('button', { name: pl.driving.resume }).tap();
    await expect(action(pl.driving.brake)).toHaveAttribute('data-slot', '0');

    await expect
      .poll(async () => (await readProfile(page)).touchLayout?.[0])
      .toBe('brake');
    await page.reload();
    await ride.tap();
    await expect(action(pl.driving.brake)).toHaveAttribute('data-slot', '0');
    await pause.tap();
    await edit.tap();
    await editor.getByRole('button', { name: pl.touchLayout.reset }).tap();
    await expect(editor.locator('[data-touch-action="brake"]')).toHaveAttribute(
      'data-slot',
      '1',
    );
    await editor.getByRole('button', { name: pl.touchLayout.done }).tap();
    await page.getByRole('button', { name: pl.driving.resume }).tap();
    await expect(action(pl.driving.brake)).toHaveAttribute('data-slot', '1');

    await expect
      .poll(async () => (await readProfile(page)).touchLayout)
      .toBeUndefined();
    await page.reload();
    await ride.tap();
    await expect(action(pl.driving.brake)).toHaveAttribute('data-slot', '1');
  });
});

for (const viewport of [
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
  { width: 768, height: 1024 },
  { width: 360, height: 640 },
]) {
  test.describe(`city picker at ${viewport.width} × ${viewport.height}`, () => {
    const mobile = viewport.width !== 1280;
    test.use({ viewport, isMobile: mobile, hasTouch: mobile });

    for (const mode of ['campaign', 'freeRide'] as const) {
      test(`keeps city pins and captions inside the map frame (${mode})`, async ({
        page,
      }) => {
        await page.goto('/');
        await page
          .getByRole('button', { name: pl.cityPicker[mode], exact: true })
          .click();

        const frame = page.locator('.city-picker-destinations');
        const pins = frame.locator('.city-picker-pin');
        const grid = viewport.width <= 480;
        // The training town is available only in free ride.
        await expect(pins).toHaveCount(mode === 'campaign' ? 8 : 9);
        await expect(cityPin(page, 'zakopane')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);

        const bounds = await frame.boundingBox();
        expect(bounds).not.toBeNull();
        const { x, y, width, height } = bounds!;
        const parts = await pins.evaluateAll(
          (buttons, grid) =>
            buttons.flatMap((button) => {
              const elements = grid
                ? [button, button.querySelector('.city-picker-caption')!]
                : Array.from(button.children);
              return elements.map((element) => {
                const { left, top, right, bottom } =
                  element.getBoundingClientRect();
                return { city: button.textContent, left, top, right, bottom };
              });
            }),
          grid,
        );

        for (const [i, part] of parts.entries()) {
          expect(part.right, part.city).toBeGreaterThan(part.left);
          expect(part.bottom, part.city).toBeGreaterThan(part.top);
          expect(part.left, part.city).toBeGreaterThanOrEqual(x);
          expect(part.top, part.city).toBeGreaterThanOrEqual(y);
          expect(part.right, part.city).toBeLessThanOrEqual(x + width);
          expect(part.bottom, part.city).toBeLessThanOrEqual(y + height);

          for (const other of parts.slice(i + 1)) {
            if (grid && part.city === other.city) continue;
            expect(
              part.left < other.right &&
                part.right > other.left &&
                part.top < other.bottom &&
                part.bottom > other.top,
              `${part.city} / ${other.city}`,
            ).toBe(false);
          }
        }
      });
    }
  });
}
