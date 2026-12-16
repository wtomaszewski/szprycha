import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import bank from '../../content/pytania.json' with { type: 'json' };
import pl from '../../i18n/pl.json' with { type: 'json' };
import { seedProgress } from './helpers/profile';
import { findDisplayedQuestion } from './question-dialog';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

for (const [device, width, height] of [
  ['desktop', 1280, 800],
  ['portrait', 390, 844],
  ['landscape', 844, 390],
] as const) {
  test.describe(device, () => {
    const mobile = device !== 'desktop';
    test.use({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    test('opens the selected quiz module and credits the daily card', async ({
      page,
      baseURL,
    }, info) => {
      await page.clock.setFixedTime(new Date(2026, 10, 22, 12));
      await seedProgress(page, baseURL, {
        missionPoints: 4000,
        nicknameSeed: 41,
      });
      await page.goto('/');
      const trigger = page.getByRole('button', {
        name: pl.m5c.daily,
        exact: true,
      });
      if (mobile) await trigger.tap();
      else await trigger.press('Enter');
      const panel = page.getByRole('dialog', { name: pl.m5c.daily });
      const module = pl.skillMap.modules.M03;
      const button = panel.getByRole('button', {
        name: `${pl.m5c.goToQuiz} · ${module}`,
      });
      const card = panel
        .getByRole('listitem')
        .filter({ has: page.getByRole('button', { name: pl.m5c.goToQuiz }) });
      const meter = card.getByRole('progressbar');
      await expect(meter).toHaveAttribute('max', '5');
      await expect(meter).toHaveAttribute('value', '0');
      await page.evaluate(() => document.fonts.ready);
      if (mobile)
        await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      else {
        await page.keyboard.press('Tab');
        await expect(button).toBeFocused();
      }
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.screenshot({ path: info.outputPath(`216-${device}.png`) });
      const audit = await new AxeBuilder({ page })
        .include('.progress-panel')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(audit.violations).toEqual([]);

      if (mobile) await button.tap();
      else await page.keyboard.press('Enter');
      const quiz = page.getByRole('dialog', { name: pl.quiz.title });
      await expect(panel).toBeHidden();
      const questions = bank.pytania.filter((q) => q.modul === 'M03');
      await expect(quiz.getByRole('progressbar')).toHaveAccessibleName(
        `${module} · ${pl.quiz.question} 1 / ${questions.length}`,
      );
      const prompt = quiz.getByRole('heading', { level: 3 });
      await expect(prompt).toBeFocused();
      const question = findDisplayedQuestion(
        questions,
        await prompt.textContent(),
        await quiz.locator('.quiz-answers button').allTextContents(),
      )!;
      await quiz
        .getByRole('button', {
          name: question.odpowiedzi[question.poprawna]!,
          exact: true,
        })
        .click();
      await expect(
        quiz.getByText(pl.quiz.correct, { exact: true }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await trigger.click();
      await expect(meter).toHaveAttribute('value', '1');
    });
  });
}
