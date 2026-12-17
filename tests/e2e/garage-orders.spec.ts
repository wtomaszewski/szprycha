import { expect, test, type Locator, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import type { GameContent } from '../../src/content/schemas';
import { cityPin, waitForCity } from './city-picker';
import { garage, inspectBike } from './helpers/garage';
import { profile, seedProgress } from './helpers/profile';

test.use({ timezoneId: 'Europe/Warsaw', reducedMotion: 'reduce' });

async function weakBrake(page: Page) {
  const content: GameContent = await (
    await page.request.get('/data/content.json')
  ).json();
  return Object.fromEntries(
    content.przepisy.przepisy.map(({ id }) => [
      id,
      { value: id === 'WYP-01' ? 0 : 100, goodToday: 0 },
    ]),
  );
}

for (const input of ['keyboard', 'tap'] as const) {
  test.describe(input, () => {
    const touch = input === 'tap';
    test.use({ hasTouch: touch, isMobile: touch });
    test('completes a WYP-01 daily pickup after the inspection', async ({
      page,
      baseURL,
    }, info) => {
      if (touch) await page.setViewportSize({ width: 844, height: 390 });
      await page.clock.setFixedTime(new Date('2026-11-23T12:00:00+01:00'));
      // This seed selects a straight ride from pod_zebra to przyczolek_mostu.
      await seedProgress(page, baseURL, {
        nicknameSeed: 73,
        mastery: await weakBrake(page),
      });
      const activate = (button: Locator) =>
        touch ? button.tap() : button.press('Enter');
      await page.goto('/');
      await activate(
        page.getByRole('button', { name: pl.cityPicker.freeRide, exact: true }),
      );
      await activate(cityPin(page, 'warszawa'));
      await waitForCity(page);
      if (touch) await page.getByRole('button', { name: pl.phone.open }).tap();
      else await page.keyboard.press('KeyM');
      const offer = page
        .getByRole('list', { name: pl.procedural.heading })
        .getByRole('listitem')
        .first();
      await expect(offer).toContainText(pl.procedural.templates.garage);
      await expect(offer.getByRole('button')).toHaveAccessibleDescription(
        pl.procedural.templates.garage,
      );
      await expect(offer).toContainText(pl.procedural.templates.pickup.title);
      await offer.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath('offer.png') });
      await activate(offer.getByRole('button'));
      const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
      const skip = dialogue.getByRole('button', { name: pl.dialogueUi.skip });
      await activate(skip);
      const panel = garage(page);
      await expect(panel.locator('[aria-keyshortcuts="1"]')).toBeFocused();
      await expect(
        panel.getByRole('button', {
          name: new RegExp(pl.garage.parts.brake.fault),
        }),
      ).toBeVisible();
      await page.screenshot({ path: info.outputPath('inspection.png') });
      await inspectBike(page, input);
      await expect(
        page.getByText(pl.procedural.goals.ride, { exact: true }),
      ).toBeVisible();
      const finish = dialogue.getByText(pl.procedural.dialogue.finish);
      if (touch) {
        const stick = page
          .locator('.touch-controls')
          .getByLabel(pl.driving.joystick);
        const box = (await stick.boundingBox())!;
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchStart',
          touchPoints: [{ x, y }],
        });
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x - 40, y }],
        });
        try {
          await expect(finish).toBeVisible({ timeout: 15000 });
        } finally {
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchEnd',
            touchPoints: [],
          });
        }
      } else {
        await page.keyboard.down('ArrowUp');
        try {
          await expect(finish).toBeVisible({ timeout: 15000 });
        } finally {
          await page.keyboard.up('ArrowUp');
        }
      }
      await activate(skip);
      await expect(
        page.getByRole('region', { name: pl.missionUi.result }),
      ).toContainText(pl.missionUi.completed);
      await expect
        .poll(async () => (await profile(page)).missionPoints)
        .toBeGreaterThan(0);
      expect((await profile(page)).mastery['WYP-01']?.value).toBe(10);
    });
  });
}

test('season allows corrections but fails on unsafe departure', async ({
  page,
  baseURL,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-28T12:00:00+01:00'));
  await seedProgress(page, baseURL, {
    nicknameSeed: 48,
    missionPoints: 40000,
    licencePassed: true,
    mastery: await weakBrake(page),
  });
  await page.goto('/');
  await page.getByRole('button', { name: pl.season.title }).press('Enter');
  const offer = page
    .getByRole('dialog', { name: pl.season.title })
    .getByRole('listitem')
    .first();
  await expect(offer).toContainText(pl.procedural.templates.garage);
  await expect(offer.getByRole('button')).toHaveAccessibleDescription(
    pl.procedural.templates.garage,
  );
  await offer.getByRole('button').press('Enter');
  await page.getByRole('button', { name: pl.dialogueUi.skip }).press('Enter');
  const panel = garage(page);
  await expect(panel.locator('[aria-keyshortcuts="1"]')).toBeFocused();
  await expect(panel.locator('[aria-keyshortcuts="2"]')).toHaveAccessibleName(
    new RegExp(pl.garage.parts.brake.fault),
  );
  await panel
    .getByRole('button', { name: new RegExp(pl.garage.parts.brake.name) })
    .click();
  await panel.getByRole('button', { name: pl.garage.leave }).click();
  await expect(panel.getByRole('status')).toContainText(pl.garage.wrong);
  await panel.getByRole('button', { name: pl.garage.depart }).click();
  await expect(
    page.getByRole('dialog', { name: pl.missionFailure.title }),
  ).toContainText(pl.missionFailure.reasons.dowolny_blad);
  await expect(panel).toBeHidden();
  expect((await profile(page)).season?.cities.warszawa?.orders[0]?.done).toBe(
    false,
  );
});
