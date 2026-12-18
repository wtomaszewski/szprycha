import { expect, test } from '@playwright/test';
import { findDisplayedQuestion } from './question-dialog';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { moduleId } from '../../src/content/schemas';
import {
  FIXED_STEP,
  type DriveInput,
  type Rider,
  type RiderState,
} from '../../src/gameplay/bicycle';
import { PlacRun, placIds } from '../../src/gameplay/plac/PlacRun';
import { readContent } from '../../tools/content';
import { approachWaypoint, warsawRoutes } from '../missions/warsaw-routes';
import { cleanPlacInput } from '../plac/clean-course';
import { profile } from './helpers/profile';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';
import { chooseCity } from './city-picker';

test.use({ baseURL: 'http://127.0.0.1:4174', reducedMotion: 'reduce' });

const content = await readContent();
const { exam, quiz } = pl;
const points = warsawRoutes['WAW-A1-03'].legal.slice(0, 3);

type DriveScene = {
  sys: {
    settings: { key: string };
    sceneUpdate(time: number, delta: number): void;
  };
  controls: { actions: RiderState; read(): DriveInput };
  rider: Rider;
  road?: { lastCountdowns: boolean };
  review?: unknown;
  resultPresented: boolean;
  tickForTest(time: number, delta: number): void;
};
test('earns, prints and reopens the licence entirely offline', async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const open = page.getByRole('button', { name: exam.menu, exact: true });
  const panel = page.getByRole('dialog', { name: exam.title });
  await page.goto('/');
  await open.click();
  await expect(
    panel.getByRole('button', { name: exam.startTheory }),
  ).toBeDisabled();
  await panel.getByRole('button', { name: quiz.close, exact: true }).click();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await chooseCity(page, 'warszawa');
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.menu, exact: true })
    .click();

  const saved = await profile(page, {
    nickname: 'Szybki Jeż 1',
    completed: content.misje
      .filter(({ miasto, poboczna }) => miasto === 'warszawa' && !poboczna)
      .map(({ id }) => id),
    riderLook: 2,
    missionPoints: 40_000,
    minimap: true,
    mastery: Object.fromEntries(
      content.przepisy.przepisy.map(({ id }) => [
        id,
        { value: 70, goodToday: 0 },
      ]),
    ),
    quiz: {
      cards: Object.fromEntries(
        content.pytania.pytania.map(({ id }) => [
          id,
          { box: 5, due: '2099-01-01' },
        ]),
      ),
      streak: 4,
    },
  });
  expect(saved.licencePassed).toBe(false);

  await context.setOffline(true);
  await page.reload();
  const game = await fixedSceneTicks<DriveScene>(page, ['Plac', 'City']);
  // The seeded Warsaw campaign already includes act 3. Wait for its
  // retroactive reward to reach IndexedDB before comparing the theory result.
  await expect
    .poll(async () => (await profile(page)).achievementXp)
    .toEqual({
      turbo_nawrocony: 100,
    });
  const before = await profile(page);
  expect(before.progression.tokens).toBe(saved.progression.tokens + 50);
  expect(before.riderLook).toBe(2);
  expect(before.licencePassed).toBe(false);
  await open.click();
  await panel.getByRole('button', { name: exam.startTheory }).click();

  const seen = new Set<string>();
  for (let i = 1; i <= content.balans.licencja.teoria_pytan; i++) {
    await expect(panel.getByRole('progressbar')).toHaveAccessibleName(
      `${exam.theory} · ${quiz.question} ${i} / 25`,
    );
    const prompt = await panel.getByRole('heading', { level: 3 }).textContent();
    const options = await panel
      .locator('.quiz-answers button')
      .allTextContents();
    const question = findDisplayedQuestion(
      content.pytania.pytania,
      prompt,
      options,
    )!;
    expect(question).toBeDefined();
    expect(seen.has(question.id)).toBe(false);
    seen.add(question.id);
    const index =
      i <= 5
        ? (question.poprawna + 1) % question.odpowiedzi.length
        : question.poprawna;
    await panel
      .getByRole('button', { name: question.odpowiedzi[index], exact: true })
      .click();
  }
  const questions = content.pytania.pytania.filter(({ id }) => seen.has(id));
  for (const module of moduleId.options.filter((module) => module !== 'M08'))
    expect(
      questions.filter(({ modul }) => modul === module).length,
    ).toBeGreaterThanOrEqual(2);
  await expect(panel.getByText('20 / 25', { exact: false })).toBeVisible();
  await expect(await profile(page)).toEqual(before);
  await panel.getByRole('button', { name: exam.startPractice }).click();

  const {
    plac: course,
    balans: { plac: balance },
  } = content;
  const actions: RiderState = {
    signal: null,
    looking: false,
    lights: false,
    bell: false,
  };
  const run = new PlacRun(course, balance, actions, placIds, false);
  for (const id of placIds) {
    const canvas = page.locator('canvas[data-scene="Plac"]');
    await expect(canvas).toHaveAttribute('data-plac-exercise', id);
    actions.signal = null;
    actions.looking = false;
    const frames: {
      input: DriveInput;
      signal: RiderState['signal'];
      looking: boolean;
    }[] = [];
    while (!run.result) {
      const input = cleanPlacInput(run, actions, course, balance);
      frames.push({ input, signal: actions.signal, looking: actions.looking });
      run.step(input);
    }
    run.advance();
    await game.evaluate(
      (game, { frames, delta }) => {
        const scene = game.scene.getScene('Plac');
        const read = scene.controls.read;
        let frame = 0;
        scene.controls.read = () => {
          const { input, looking, signal } = frames[frame++]!;
          Object.assign(scene.controls.actions, { looking, signal });
          return input;
        };
        try {
          for (let i = 0; i < frames.length; i++)
            scene.tickForTest(i * delta, delta);
        } finally {
          scene.controls.read = read;
        }
      },
      { frames, delta: FIXED_STEP * 1000 },
    );
    await expect(canvas).toHaveAttribute('data-plac-grade', 'good');
    const feedback = page.getByRole('dialog');
    await expect(
      feedback.getByText(`${pl.plac.coach} · ${exam.cleanExercise}`),
    ).toBeVisible();
    await feedback.getByRole('button', { name: exam.nextExercise }).click();
  }

  await page.getByRole('button', { name: exam.startRide }).click();
  await expect(
    page.locator('canvas[data-mission="WAW-EGZAMIN"]'),
  ).toBeVisible();
  await expect(page.getByText(exam.rideIntro)).toBeVisible();
  await page.getByRole('button', { name: pl.dialogueUi.next }).click();
  await page.keyboard.press('Escape');
  await page.getByText(pl.settings.accessibility, { exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: pl.settings.signalCountdowns }),
  ).not.toBeChecked();
  await page.getByRole('button', { name: pl.driving.resume }).click();
  expect(before.minimap).toBe(true);
  const drive = await game.evaluate(
    (game, { points, delta, approach }) => {
      const scene = game.scene.getScene('City');
      const approachWaypoint = new Function(
        `return (${approach});`,
      )() as typeof import('../missions/warsaw-routes').approachWaypoint;
      const read = scene.controls.read;
      let minimap = false;
      let point = 0;
      let waited = 0;
      scene.controls.read = () => {
        const target = points[Math.min(point, points.length - 1)]!;
        const move = approachWaypoint(scene.rider, target);
        scene.controls.actions.signal = target.signal ?? null;
        if (
          move.arrived &&
          scene.rider.speed === 0 &&
          ++waited >= ((('wait' in target ? target.wait : 0) ?? 0) * 60 || 1)
        ) {
          point++;
          waited = 0;
        }
        return move;
      };
      try {
        for (
          let i = 0;
          i < 2400 && !scene.resultPresented && !scene.review;
          i++
        ) {
          scene.tickForTest(i * delta, delta);
          minimap ||= !!document.querySelector('.minimap');
        }
        return {
          minimap,
          presented: scene.resultPresented,
          review: !!scene.review,
          rider: scene.rider,
          signalCountdowns: scene.road?.lastCountdowns,
        };
      } finally {
        scene.controls.read = read;
      }
    },
    { points, delta: FIXED_STEP * 1000, approach: approachWaypoint.toString() },
  );
  expect(drive, JSON.stringify(drive)).toMatchObject({
    minimap: false,
    presented: true,
    review: false,
    signalCountdowns: false,
  });

  await expect(panel.getByText(exam.reward)).toBeVisible();
  await expect.poll(async () => (await profile(page)).licencePassed).toBe(true);
  const earned = await profile(page);
  const { zetony } = content.osiagniecia.osiagniecia.find(
    ({ id }) => id === 'legenda',
  )!;
  const legendaXp = zetony * content.balans.osiagniecia.xp_za_zeton;
  expect(earned).toEqual({
    ...before,
    achievementXp: { ...before.achievementXp, legenda: legendaXp },
    weekStats: {
      ...before.weekStats,
      xp: before.weekStats!.xp + legendaXp,
    },
    progression: {
      ...before.progression,
      tokens: before.progression.tokens + zetony,
    },
    licencePassed: true,
    licence: {
      date: expect.any(String),
      theory: { correct: 20, total: 25 },
      practice: { points: 6, max: 6 },
    },
  });
  await panel.getByRole('button', { name: exam.certificate }).click();
  const certificate = page.getByRole('dialog', { name: exam.licence });
  const paper = certificate.locator('article');
  await expect(paper).toContainText(earned.nickname);
  await expect(paper).toContainText(exam.disclaimer);
  await expect(certificate.getByRole('textbox')).toHaveCount(0);
  await expect(await profile(page)).toEqual(earned);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await paper.screenshot({
    path: testInfo.outputPath('61-m7c-certyfikat.png'),
  });
  await page.emulateMedia({ media: 'print' });
  await expect(paper).toBeVisible();
  await expect(
    certificate.getByRole('button', { name: exam.print }),
  ).toBeHidden();
  await expect(page.locator('canvas')).toBeHidden();
  await page.pdf({
    path: testInfo.outputPath('certyfikat.pdf'),
    preferCSSPageSize: true,
  });
  await page.emulateMedia({ media: 'screen' });
  await certificate.getByRole('button', { name: quiz.close }).click();
  await panel.getByRole('button', { name: quiz.close }).click();
  await page.getByRole('button', { name: pl.plac.title }).click();
  await expect(
    page.getByRole('heading', { name: pl.plac.title }),
  ).toBeVisible();
  await page.getByRole('button', { name: pl.driving.menu }).click();
  await expect(panel).toBeHidden();
  await page.locator('canvas[data-scene="MainMenu"]').press('Enter');
  await expect(page.locator('canvas[data-map="miasteczko"]')).toBeVisible();
  await page.reload();
  await open.click();
  await panel.getByRole('button', { name: exam.certificate }).click();
  await expect(certificate.locator('article')).toContainText(earned.nickname);
  await expect(certificate.getByRole('textbox')).toHaveCount(0);
  const reopened = await profile(page);
  expect(reopened.achievementXp).toEqual(earned.achievementXp);
  expect(reopened.progression.tokens).toBe(earned.progression.tokens);
  expect(errors).toEqual([]);
});
