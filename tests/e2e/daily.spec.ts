import { inspectBike } from './helpers/garage';
import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import type { GameContent } from '../../src/content/schemas';
import {
  progressDatabase,
  progressRecordKey,
  progressStoreName,
  type ProgressProfile,
} from '../../src/core/progressStore';

// Exercise the bundled app and let Playwright intercept the mission fixture.
test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

async function startDuskPractice(page: Page) {
  // Stable draw with the lights goal among the two priority slots.
  await page.clock.setFixedTime(new Date(2026, 10, 22, 12));
  await page.goto('/');
  const menu = page.locator('canvas[data-scene="MainMenu"]');
  await expect(menu).toBeVisible();
  const daily = page.getByRole('button', { name: pl.m5c.daily, exact: true });
  await daily.click();
  await expect(page.getByText(pl.m5c.dailyLocked)).toBeVisible();
  await page.getByRole('button', { name: pl.m5c.close, exact: true }).click();
  const content: GameContent = await (
    await page.request.get('/data/content.json')
  ).json();
  // Start at Kurier with M06 as the weakest playable module and no daily progress.
  const keys = [
    progressDatabase,
    progressStoreName,
    progressRecordKey,
  ] as const;
  await page.evaluate(
    async ({ keys: [database, store, key], rules }) => {
      await new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(database);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(store, 'readwrite');
          const records = tx.objectStore(store);
          const read = records.get(key);
          read.onsuccess = () => {
            const profile: ProgressProfile = read.result;
            profile.completed = ['WAW-T-01'];
            profile.missionPoints = 4000;
            profile.nicknameSeed = 0;
            for (const { id, modul } of rules)
              if (modul !== 'M06')
                profile.mastery[id] = { value: 100, goodToday: 0 };
            records.put(profile, key);
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      });
    },
    { keys, rules: content.przepisy.przepisy },
  );

  await page.reload();
  await daily.click();
  const challenge = content.wyzwania.wyzwania.find(
    (item) => 'good' in item && item.good === 'MSC-04',
  )!;
  const panel = page.getByRole('dialog', { name: pl.m5c.daily });
  const goal = panel.getByRole('listitem').filter({ hasText: challenge.opis });
  await expect(
    panel
      .getByRole('list', { name: pl.m5c.dailyTitle })
      .getByRole('progressbar'),
  ).toHaveCount(3);
  await expect(goal.getByRole('progressbar')).toHaveAttribute('value', '0');
  await panel.getByRole('button', { name: pl.m5c.close }).click();

  // WAW-T-02 takes place on the training map, which opens directly from the menu.
  await page
    .getByRole('button', { name: pl.driving.title, exact: true })
    .click();
  await page
    .locator('canvas[data-scene="City"][data-map="miasteczko"]')
    .waitFor();
  await page.keyboard.press('KeyM');
  await page
    .getByRole('button', {
      name: `${pl.phone.start} · ${pl.misje['WAW-T-02'].tytul}`,
    })
    .click();
  await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
  await inspectBike(page);
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  await page.getByRole('button', { name: pl.missionUi.turnOnLights }).click();
  await expect(page.getByText(pl.misje['WAW-T-02'].cel2)).toBeVisible();
  return { daily, goal, menu, panel };
}

test('completes a generated daily challenge by turning on lights before a dusk ride', async ({
  page,
}) => {
  const { daily, goal, menu, panel } = await startDuskPractice(page);
  await page.keyboard.press('Escape');
  await page
    .getByRole('dialog', { name: pl.driving.paused })
    .getByRole('button', { name: pl.driving.menu, exact: true })
    .click();
  await expect(menu).toBeVisible();

  await page.reload();
  await daily.click();
  await expect(goal.getByText(pl.m5c.done)).toBeVisible();
  await expect(goal.getByRole('progressbar')).toHaveAttribute('value', '1');
  await expect(
    panel.getByText(pl.m5c.stickerNames.odblask, { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: 'test-results/m5c-wyzwania.png' });
});

test('a failed mission does not credit a daily challenge earned during the attempt', async ({
  page,
}) => {
  await page.route('**/data/content.json', async (route) => {
    const response = await route.fetch();
    const content: GameContent = await response.json();
    const mission = content.misje.find(({ id }) => id === 'WAW-T-02')!;
    // Start the failure timer only after bike preparation has credited the habit.
    const ride = mission.cele.find(({ typ }) => typ === 'dojedz')!;
    ride.limit_s = 2;
    mission.warunki_porazki.push('czas_minal');
    await route.fulfill({ response, json: content });
  });
  const { daily, goal, menu, panel } = await startDuskPractice(page);
  await expect(
    page.getByLabel(pl.progression.points, { exact: true }),
  ).toHaveText('50');
  const failure = page.getByRole('dialog', { name: pl.missionFailure.title });
  await expect(failure).toContainText(pl.missionFailure.reasons.czas_minal, {
    timeout: 15_000,
  });
  await failure.getByRole('button', { name: pl.missionFailure.exit }).click();
  await expect(menu).toBeVisible();

  await page.reload();
  await daily.click();
  await expect(goal.getByRole('progressbar')).toHaveAttribute('value', '0');
  await expect(
    panel.getByText(pl.m5c.stickerNames.odblask, { exact: true }),
  ).toBeHidden();
});
