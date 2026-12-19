import { expect, test, type Page } from '@playwright/test';
import bank from '../../content/pytania.json' with { type: 'json' };
import pl from '../../i18n/pl.json' with { type: 'json' };
import { stopRider, waitForCity } from './city-picker';
import { findDisplayedQuestion } from './question-dialog';
import { profile, seedProgress } from './helpers/profile';
import { readContent } from '../../tools/content';

// The street sidewalk in front of the south school forecourt (#329).
const sidewalk = { x: 896, y: 1488 };

async function startNearSchool(page: Page, x: number, y: number) {
  await page.route('**/miasteczko*.tmj', async (route) => {
    const response = await route.fetch();
    const map = await response.json();
    const player = map.layers
      .find(({ name }: { name: string }) => name === 'spawns')
      .objects.find(({ name }: { name: string }) => name === 'player');
    Object.assign(player, { x, y });
    player.properties.push({
      name: 'heading',
      type: 'float',
      value: Math.PI / 2,
    });
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  await page.keyboard.press('Enter');
  await waitForCity(page);
}

test('the south school in Miasteczko opens the menu quiz and returns to the ride', async ({
  page,
  baseURL,
}, info) => {
  test.setTimeout(60_000);
  await seedProgress(page, baseURL, { missionPoints: 4_000 });
  await startNearSchool(page, sidewalk.x, 1420);
  const canvas = page.locator('canvas[data-scene="City"]');
  const quiz = page.getByRole('dialog', { name: pl.quiz.title });

  // Riding in the street in front of the school only hints.
  await page.keyboard.down('ArrowUp');
  await expect(page.getByRole('status', { name: pl.rules.notice })).toHaveText(
    pl.driving.schoolQuizHint,
  );
  await page.keyboard.up('ArrowUp');
  await stopRider(page);
  await expect(quiz).toBeHidden();
  await page.screenshot({ path: info.outputPath('szkola.png') });
  await page.keyboard.press('KeyV');
  await expect(page.locator('.handlebar')).toHaveCSS('opacity', '1');
  await expect(page.locator('.camera-notice')).toBeHidden();
  await page.screenshot({ path: info.outputPath('szkola-kierownica.png') });
  await page.keyboard.press('KeyV');
  await expect(page.locator('.handlebar')).toBeHidden();
  // SzprychaApp map of Miasteczko marks the school with the quiz.
  await page.keyboard.press('KeyM');
  const phone = page.getByRole('dialog', { name: pl.phone.title });
  const region = phone.getByRole('region', { name: pl.phone.map.heading });
  await expect(region).toContainText(pl.phone.map.legend.school);
  await expect(
    region.getByRole('img', { name: pl.phone.map.label }),
  ).toHaveAccessibleDescription(
    new RegExp(
      pl.phone.map.school.replace('{direction}', pl.missionUi.compass[2]!),
    ),
  );
  await expect(region.locator('.phone-map-school').first()).toBeVisible();
  await page.keyboard.press('KeyM');
  await expect(phone).toBeHidden();

  // Walking the bike into the forecourt opens the same quiz as the menu.
  await page.keyboard.press('KeyX');
  await expect(canvas).toHaveAttribute('data-walking', 'true');
  await page.keyboard.down('ArrowUp');
  await expect(quiz).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('ArrowUp');
  // No Licence exam before the Licence requirements are met.
  await expect(
    quiz.getByRole('button', { name: pl.quiz.exam, exact: true }),
  ).toHaveCount(0);
  const ready = bank.pytania.length;
  await expect(quiz.getByText(`${pl.quiz.ready} · ${ready}`)).toBeVisible();
  const quick = quiz.getByRole('button', {
    name: `${pl.quiz.quick} · 10`,
    exact: true,
  });
  await expect(quick).toBeFocused();
  await page.keyboard.press('Enter');
  const prompt = await quiz.locator('.quiz-prompt').textContent();
  const options = await quiz.locator('.quiz-answers button').allTextContents();
  const question = findDisplayedQuestion(bank.pytania, prompt, options)!;
  // A correct answer moves the card to a later box, so it is not due today.
  await quiz
    .getByRole('button', {
      name: question.odpowiedzi[question.poprawna],
      exact: true,
    })
    .click();
  await expect(
    quiz.getByRole('button', { name: pl.quiz.next, exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath('szkola-quiz.png') });
  await expect
    .poll(async () => Object.keys((await profile(page)).quiz.cards))
    .toEqual([question.id]);

  // Closing returns to the ride in the same place, with the game focused.
  const x = await canvas.getAttribute('data-x');
  const y = await canvas.getAttribute('data-y');
  expect(Number(y)).toBeGreaterThanOrEqual(1504);
  await quiz
    .getByRole('button', { name: pl.quiz.backToRide, exact: true })
    .click();
  await expect(quiz).toBeHidden();
  await expect(page.locator('.driving-ui')).toBeFocused();
  await page.waitForTimeout(500);
  await expect(quiz).toBeHidden();
  await expect(canvas).toHaveAttribute('data-x', x!);
  await expect(canvas).toHaveAttribute('data-y', y!);

  // The ride goes on: back on the bike and out of the forecourt to the east.
  await page.keyboard.press('KeyX');
  await expect(canvas).toHaveAttribute('data-walking', 'false');
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(
    () => Number(document.querySelector('canvas')?.dataset.x) >= 970,
  );
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.up('ArrowUp');
  await expect(quiz).toBeHidden();

  // The menu quiz reads the same Leitner deck: one card fewer is due today.
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.menu, exact: true })
    .click();
  await page.getByRole('button', { name: pl.quiz.title, exact: true }).click();
  await expect(quiz.getByText(`${pl.quiz.ready} · ${ready - 1}`)).toBeVisible();
});

test('the school offers the Licence exam through the menu path once it is available', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const content = await readContent();
  await seedProgress(page, baseURL, {
    completed: content.misje
      .filter(({ miasto, poboczna }) => miasto === 'warszawa' && !poboczna)
      .map(({ id }) => id),
    missionPoints: 40_000,
    mastery: Object.fromEntries(
      content.przepisy.przepisy.map(({ id }) => [
        id,
        { value: 70, goodToday: 0 },
      ]),
    ),
  });
  // Start at a standstill in the forecourt, on the bike.
  await startNearSchool(page, sidewalk.x, 1560);
  const quiz = page.getByRole('dialog', { name: pl.quiz.title });
  await expect(quiz).toBeVisible();
  await quiz.getByRole('button', { name: pl.quiz.exam, exact: true }).click();
  await page.locator('canvas[data-scene="MainMenu"]').waitFor();
  const exam = page.getByRole('dialog', { name: pl.exam.title });
  await expect(exam).toBeVisible();
  await expect(
    exam.getByRole('button', { name: pl.exam.startTheory }),
  ).toBeEnabled();
});

test.describe('School quiz on a phone', () => {
  test.use({ hasTouch: true, isMobile: true });

  for (const [orientation, viewport] of [
    ['pion', { width: 390, height: 844 }],
    ['poziom', { width: 844, height: 390 }],
  ] as const)
    test(`fits the screen and closes by touch (${orientation})`, async ({
      page,
      baseURL,
    }, info) => {
      await page.setViewportSize(viewport);
      await seedProgress(page, baseURL, { missionPoints: 4_000 });
      await startNearSchool(page, sidewalk.x, 1560);
      const quiz = page.getByRole('dialog', { name: pl.quiz.title });
      await expect(quiz).toBeVisible();
      const quick = quiz.getByRole('button', {
        name: `${pl.quiz.quick} · 10`,
        exact: true,
      });
      await expect(quick).toBeInViewport();
      const back = quiz.getByRole('button', {
        name: pl.quiz.backToRide,
        exact: true,
      });
      await expect(back).toBeInViewport();
      await page.screenshot({
        path: info.outputPath(`szkola-telefon-${orientation}.png`),
      });
      await back.tap();
      await expect(quiz).toBeHidden();
      await expect(page.locator('.driving-ui')).toBeFocused();
    });
});
