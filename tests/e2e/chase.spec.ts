import { expect, test } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { seedProgress } from './helpers/profile';
import { installRideClock, setRideClockRate } from './helpers/ride-clock';
import { routes } from '../missions/wroclaw-routes';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

test('WRO-A2-06 follows Kuba, stops by him and returns the map', async ({
  page,
  baseURL,
}, info) => {
  test.setTimeout(90000);
  const id = 'WRO-A2-06';
  await page.setViewportSize({ width: 844, height: 390 });
  await installRideClock(page);
  await seedProgress(page, baseURL, {
    reducedEffects: true,
    colorblind: true,
    completed: Object.keys(routes).slice(0, Object.keys(routes).indexOf(id)),
  });
  // Follow the real route with a gamepad. Wait for Kuba to clear the light.
  await page.addInitScript(() => {
    let riding = false;
    let turned = false;
    window.addEventListener('test:follow', () => {
      riding = true;
    });
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        const data = document.querySelector('canvas')?.dataset;
        if (!riding || !data || document.querySelector('dialog[open]'))
          return [];
        const x = Number(data.x);
        const y = Number(data.y);
        if (!turned && x < 1094 && data.speed === '0') turned = true;
        const distance = turned ? y - 2677 : x - 1080;
        const brake = distance < 11;
        const speed = brake
          ? 0
          : -Math.max(0.22, Math.min(0.52, distance / 130));
        return [
          {
            connected: true,
            axes: turned ? [0, speed] : [speed, 0],
            buttons: Array.from({ length: 17 }, (_, i) => ({
              pressed: (i === 1 && brake) || (i === 5 && !turned && x < 1280),
            })),
          },
        ];
      },
    });
  });
  await page.goto('/');
  await chooseCity(page, 'wroclaw');
  await page.keyboard.press('KeyM');
  await page
    .getByRole('button', { name: `${pl.phone.start} · ${pl.misje[id].tytul}` })
    .click();
  const dialog = page.getByRole('dialog', { name: pl.dialogueUi.title });
  await expect(dialog).toBeVisible();
  const skip = dialog.getByRole('button', { name: pl.dialogueUi.skip });
  await skip.click();
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.classic, exact: true })
    .click();
  await page.keyboard.press('Escape');
  const goal = page.getByRole('status', { name: pl.misje[id].tytul });
  await expect(goal).toHaveText(pl.misje[id].prowadz);
  await expect(page.locator('.mission-timer')).toBeHidden();
  await setRideClockRate(page, 4);
  await expect(page.locator('.mission-distance')).toHaveText('10 m', {
    timeout: 15000,
  });
  await info.attach('WRO-A2-06 signal', {
    body: await page.screenshot({ path: info.outputPath('signal.png') }),
    contentType: 'image/png',
  });
  await page.waitForFunction(
    () =>
      parseInt(
        document.querySelector('.mission-distance')?.textContent ?? '',
        10,
      ) >= 12,
  );
  const signal = page.getByRole('status', { name: pl.dialogi.postacie.kuba });
  await expect(signal).toHaveText(pl.misje[id].czeka, { timeout: 15000 });
  await page.evaluate(() => window.dispatchEvent(new Event('test:follow')));
  await expect(signal).toHaveText(pl.misje[id].prawo, { timeout: 50000 });
  await expect(goal).toHaveText(pl.misje[id].cel1, { timeout: 50000 });
  await expect(page.getByRole('status', { name: pl.rules.notice })).toHaveText(
    pl.misje[id].odstep,
  );
  await expect(dialog).toContainText(pl.dialogi[id].koniec_tekst, {
    timeout: 15000,
  });
  await info.attach('WRO-A2-06', {
    body: await page.screenshot({ path: info.outputPath('catch.png') }),
    contentType: 'image/png',
  });
  await skip.click();
  await expect(
    page.getByRole('region', { name: pl.missionUi.result }),
  ).toContainText('3 ★★★');
});
