import { expect, test } from '@playwright/test';
import type { GameContent } from '../../src/content/schemas';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { seedProgress } from './helpers/profile';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

test('finishes a moving ride before asking and keeps the mistake in finish-only mode', async ({
  page,
  baseURL,
}, info) => {
  await seedProgress(page, baseURL, { hints: 'finish' });
  // Fill the meter with one missed STOP and allow the route to finish without rewinding.
  await page.route('**/data/content.json', async (route) => {
    const response = await route.fetch();
    const content: GameContent = await response.json();
    const mission = content.misje.find(({ id }) => id === 'WAW-T-01')!;
    delete mission.cele.at(-1)!.wymagany_nawyk;
    delete mission.cele.at(-1)!.wskazowka_powrotu;
    content.balans.uwaga_drogowki.przyrost_minor =
      content.balans.uwaga_drogowki.max;
    mission.zdarzenia_wymuszone[0] = {
      typ: 'kolega_podwozka',
      przy: 'tutorial_przed_stop',
      regula: 'MAN-10',
    };
    await route.fulfill({ response, json: content });
  });
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  const skip = page.getByRole('button', { name: pl.dialogueUi.skip });
  await skip.click();
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  const canvas = page.locator('canvas');
  const notice = page.locator('.drive-notice');
  const dialog = page.getByRole('dialog', {
    name: pl.progression.questionTitle,
  });
  const openings = await page.evaluateHandle(() => {
    const speeds: string[] = [];
    document.addEventListener(
      'beforetoggle',
      (event) => {
        if (
          event.target instanceof HTMLDialogElement &&
          (event as ToggleEvent).newState === 'open'
        )
          speeds.push(document.querySelector('canvas')!.dataset.speed!);
      },
      true,
    );
    return speeds;
  });
  await page.keyboard.down('ArrowUp');
  try {
    await expect(notice).toContainText(pl.trafficEvents.kolega_podwozka, {
      timeout: 10000,
    });
    await expect(notice.getByRole('button')).toHaveCount(0);
    await expect(
      page.locator('.rule-badge[data-rule="ZNAK-STOP"]'),
    ).toBeVisible();
    await expect(notice).not.toContainText('STOP');
    await expect(canvas).not.toHaveAttribute('data-speed', '0');
    await page.screenshot({ path: info.outputPath('ride.png') });
    await expect(page.getByText(pl.missionUi.finishQuestion)).toBeVisible();
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await expect(dialog).toBeHidden();
  await expect(dialog).toBeVisible();
  expect(await openings.jsonValue()).toEqual(['0']);
  const content: GameContent = await (
    await page.request.get('/data/content.json')
  ).json();
  const stop = content.pytania.pytania.find(({ przepisy }) =>
    przepisy.includes('ZNAK-STOP'),
  )!;
  await dialog
    .getByRole('button', { name: stop.odpowiedzi[stop.poprawna], exact: true })
    .click();
  await dialog.getByRole('button', { name: pl.progression.continue }).click();
  await skip.click();
  const summary = page.getByRole('region', { name: pl.missionUi.result });
  await summary
    .getByRole('button', { name: pl.replay.one.replace('{count}', '1') })
    .click();
  await expect(page.locator('#replay-feedback')).toContainText('STOP');
});
