import { test, expect, type Locator, type Page } from '@playwright/test';
import { chooseCity, cityPin, driveTo } from './city-picker';
import pl from '../../i18n/pl.json' with { type: 'json' };
import questions from '../../content/pytania.json' with { type: 'json' };
import type { GameContent } from '../../src/content/schemas';
import { expectQuestionSign } from './question-dialog';
import { mockGamepad } from './helpers/gamepad';
import { answer, parentZone } from './helpers/parent-gate';
import { readProfile } from './progress-profile';

const tutorial = pl.misje['WAW-T-01'];
const dialogue = (page: Page) =>
  page.getByRole('dialog', { name: pl.dialogueUi.title });
const skipDialogue = (page: Page) =>
  dialogue(page).getByRole('button', { name: pl.dialogueUi.skip }).click();
const questionDialog = (page: Page) =>
  page.getByRole('dialog', { name: pl.progression.questionTitle });
const failure = (page: Page, title = pl.missionFailure.title) =>
  page.getByRole('dialog', { name: title, exact: true });
const djRegion = (scope: Locator) =>
  scope.getByRole('region', { name: pl.dj.after.label, exact: true });
const djLines = (
  ...categories: ('clean' | 'habit' | 'mistakes' | 'failure')[]
) =>
  new RegExp(
    categories
      .flatMap((category) => Object.values(pl.dj.after[category]))
      .map((line) => String(line).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|'),
  );
/** WAW-T-01 jako zwykła misja: samouczek nie ma komentarza DJ-a. */
async function asRegularMission(page: Page, limit?: number) {
  await page.route('**/data/content.json', async (route) => {
    const response = await route.fetch();
    const content: GameContent = await response.json();
    const mission = content.misje.find(({ id }) => id === 'WAW-T-01')!;
    mission.typ = 'trening';
    if (limit) mission.limit_s = limit;
    await route.fulfill({ response, json: content });
  });
}
const questionFor = (rule: string) =>
  questions.pytania.find(({ przepisy }) => przepisy.includes(rule))!;

test('starts WAW-T-01 from the menu with a visible goal arrow and timer', async ({
  page,
}) => {
  await page.goto('/');
  const start = page.getByRole('button', { name: pl.cityPicker.campaign });
  await expect(start).toBeVisible();
  await page.screenshot({ path: 'test-results/m4a-menu.png' });
  await start.press('Enter');
  await cityPin(page, 'warszawa').press('Enter');
  await expect(page.locator('canvas')).toHaveAttribute('data-scene', 'City');
  await skipDialogue(page);
  const arrow = page.getByRole('img', {
    name: new RegExp(pl.missionUi.direction),
  });
  await expect(arrow).toBeVisible();
  await expect(arrow).toHaveAttribute('aria-label', /\d+ m$/);
  const timer = page.getByLabel(pl.missionUi.timer);
  await expect(timer).toHaveText(/1:[0-2]\d/);
  const helmet = page.getByRole('button', { name: pl.missionUi.equip });
  await expect(helmet).toBeVisible();
  await page.screenshot({ path: 'test-results/m4a-tutorial.png' });
  await helmet.click();
  await expect(helmet).toBeHidden();
  await expect(page.getByText(pl.misje['WAW-T-01'].jazda)).toBeVisible();
  await expect(arrow).toBeVisible();
});

test('recovers from a helmet mistake and keeps XP, mastery and mission progress after reload', async ({
  page,
}) => {
  test.setTimeout(45_000);
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'City');
  await skipDialogue(page);
  const timer = page.getByLabel(pl.missionUi.timer);
  const pointsHud = page.getByLabel(pl.progression.points, { exact: true });
  const start = await canvas.getAttribute('data-y');
  await expect(timer).toHaveText('1:28', { timeout: 8_000 });
  await page.keyboard.down('ArrowUp');
  const lesson = failure(page);
  await expect(lesson).toBeVisible();
  const frozen = await canvas.getAttribute('data-y');
  await page.keyboard.press('Escape');
  await expect(lesson).toBeVisible();
  await expect(canvas).toHaveAttribute('data-y', frozen!);
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await page.keyboard.up('ArrowUp');

  const content: GameContent = await (
    await page.request.get('/data/content.json')
  ).json();
  const helmet = content.przepisy.przepisy.find(({ id }) => id === 'KASK-01');
  await expect(lesson).toContainText(pl.missionFailure.reasons.major);
  await expect(lesson).toContainText(helmet!.feedback);
  await expect(questionDialog(page)).toBeHidden();
  await expect(pointsHud).toHaveText('0');
  await expect(lesson.locator('h2')).toHaveCSS(
    'animation-name',
    'mission-stamp-in',
  );
  await page.screenshot({
    path: process.env.UPDATE_FAILURE_SCREENSHOTS
      ? 'docs/screenshots/97-po.png'
      : test.info().outputPath('failure.png'),
    animations: 'disabled',
  });

  await lesson.getByRole('button', { name: pl.missionFailure.retry }).click();
  await expect(dialogue(page)).toBeVisible();
  await expect(lesson).toBeHidden();
  await expect(canvas).toHaveAttribute('data-y', start!);
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await page.context().setOffline(true);
  await expect(timer).toHaveText('1:30');
  await expect(pointsHud).toHaveText('0');
  await expect(page.getByLabel(pl.progression.attention)).toHaveText(/0\/3/);
  await skipDialogue(page);
  await page.getByRole('button', { name: pl.missionUi.equip }).click();

  await page.keyboard.down('ArrowUp');
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-y')), {
      intervals: [25, 50, 75],
    })
    .toBeGreaterThanOrEqual(1184);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('Space');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await expect(
    page.getByText(pl.trafficEvents.cwiczenie_stop, { exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(450);
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowUp');
  await expect(dialogue(page)).toBeVisible();
  await page.keyboard.up('ArrowUp');
  await skipDialogue(page);
  await expect(
    page.getByText(pl.missionUi.completed, { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.mission-confetti')).toBeVisible();
  const summary = page.getByRole('region', { name: pl.missionUi.result });
  await expect(summary).toContainText(`${pl.missionResults.timeBonus} +500`);
  await expect(djRegion(summary)).toHaveCount(0);
  const points = Number(
    (await summary.textContent())?.match(
      new RegExp(`${pl.missionUi.yourPoints} (\\d+)`),
    )?.[1],
  );
  expect(points).toBeGreaterThan(0);
  await page.screenshot({ path: 'test-results/m5b-wynik.png' });
  await page.getByRole('button', { name: pl.missionUi.retry }).click();
  await expect(dialogue(page)).toContainText(pl.dialogi['WAW-T-01'].powitanie);
  await skipDialogue(page);
  await expect(
    page.getByRole('button', { name: pl.missionUi.equip }),
  ).toBeVisible();

  await page.context().setOffline(false);
  await page.reload();
  const skills = page.getByRole('button', { name: pl.skillMap.title });
  await expect(skills).toBeVisible();
  await page.context().setOffline(true);
  await skills.click();
  const skillMap = page.getByRole('dialog', { name: pl.skillMap.title });
  const formatter = new Intl.NumberFormat('pl-PL');
  await expect(skillMap).toContainText(
    `${pl.skillMap.xp} ${formatter.format(points / 2)}`,
  );
  await expect(skillMap).toContainText(pl.skillMap.ranks.zoltodziob);
  await expect(skillMap).toContainText(pl.misje['WAW-T-01'].tytul);
  await expect(skillMap).toContainText(`${pl.progression.record} 1`);
  await expect(skillMap.getByRole('listitem')).toHaveCount(8);
  const meter = skillMap.getByRole('meter', { name: pl.skillMap.modules.M03 });
  const moduleRules = content.przepisy.przepisy.filter(
    ({ modul }) => modul === 'M03',
  );
  await expect(meter).toHaveJSProperty(
    'value',
    content.balans.mastery.good / moduleRules.length,
  );
  await page.screenshot({ path: 'test-results/m5b-mapa-umiejetnosci.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  const labels = pl.skillMap.week;
  const stats = skillMap.getByRole('table', { name: labels.title });
  const value = (name: string) =>
    stats.getByRole('row').filter({ hasText: name }).getByRole('cell');
  await expect(value(labels.xp)).toHaveText(formatter.format(points / 2));
  await expect(value(labels.missions)).toHaveText('1');
  await expect(value(labels.series)).toHaveText('1');
  await expect(value(labels.improved)).toHaveText(/[1-9]/);
  expect(Number(await value(labels.meters).textContent())).toBeGreaterThan(0);
  await stats.evaluate((table) => table.scrollIntoView({ block: 'center' }));
  expect(
    await skillMap.evaluate(
      (dialog) => dialog.scrollWidth <= dialog.clientWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/299-phone.png' });
  await skillMap.getByRole('button', { name: pl.skillMap.close }).click();
  await page.clock.setFixedTime(new Date(Date.now() + 7 * 86400000));
  await skills.click();
  await expect(value(labels.missions)).toHaveText(['0', '1']);
  await expect(value(labels.xp)).toHaveText([
    '0',
    formatter.format(points / 2),
  ]);
  await stats.evaluate((table) => table.scrollIntoView({ block: 'center' }));
  expect(
    await skillMap.evaluate(
      (dialog) => dialog.scrollWidth <= dialog.clientWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: 'test-results/299-comparison.png' });
  await page.context().setOffline(false);
  await page.setViewportSize({ width: 1280, height: 720 });
  await skillMap.getByRole('button', { name: pl.skillMap.close }).click();
  await chooseCity(page, 'warszawa');
  await expect(canvas).toHaveAttribute('data-scene', 'City');
  await page.keyboard.press('KeyM');
  await expect(
    page.getByRole('button', {
      name: `${pl.phone.start} · ${pl.misje['WAW-T-02'].tytul}`,
    }),
  ).toBeEnabled();
});

async function reachStopQuestion(
  page: Page,
  accelerate: 'ArrowUp' | 'ArrowDown',
  highlightPath?: string,
  openMission = async () => {
    await page.goto('/');
    await chooseCity(page, 'warszawa', 'campaign');
  },
  holdAtCheckpoint = false,
) {
  await openMission();
  await skipDialogue(page);
  await page.getByRole('button', { name: pl.missionUi.equip }).click();

  const canvas = page.locator('canvas');
  const resume = page.getByRole('button', { name: pl.missionUi.continue });
  const dialogs = await page.evaluateHandle(() => {
    const opened: string[] = [];
    document.addEventListener(
      'beforetoggle',
      (event) => {
        if (
          event.target instanceof HTMLDialogElement &&
          (event as ToggleEvent).newState === 'open'
        )
          opened.push(event.target.className);
      },
      true,
    );
    return opened;
  });
  let stopReadings = 0;
  page.on('request', (request) => {
    if (
      request.resourceType() === 'fetch' &&
      /przepisy\.ZNAK-STOP\.feedback[^/]*\.ogg$/.test(
        new URL(request.url()).pathname,
      )
    )
      stopReadings++;
  });
  await page.keyboard.down(accelerate);
  const badge = page.locator('.rule-badge[data-rule="ZNAK-STOP"]');
  await expect(badge).toBeVisible({ timeout: 10_000 });
  const notice = page.locator('.drive-notice');
  await expect(notice).toContainText('STOP');
  const hint = page.locator('#control-hint-list');
  await expect(hint).toBeVisible();
  const panel = (await hint.boundingBox())!;
  expect(panel.x + panel.width).toBeLessThanOrEqual(
    (await notice.boundingBox())!.x,
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if (highlightPath) await page.screenshot({ path: highlightPath });
  await expect(resume).toBeVisible({ timeout: 10_000 });
  await page.keyboard.up(accelerate);
  await expect(
    page.getByText(tutorial.powrot_stop, { exact: true }),
  ).toBeVisible();
  await expect(canvas).toHaveAttribute('data-y', '1199');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await resume.click();
  await expect(resume).toBeHidden();
  await expect(page.getByText(tutorial.stop, { exact: true })).toBeVisible();
  const attention = page.getByLabel(pl.progression.attention);
  await expect(attention).toContainText('1/3');

  await page.keyboard.down(accelerate);
  await expect(resume).toBeVisible();
  await page.keyboard.up(accelerate);
  await expect(attention).toContainText('2/3');
  await expect(badge).toContainText('×2');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if (holdAtCheckpoint) await page.keyboard.down(accelerate);
  const question = questionDialog(page);
  try {
    await resume.click();
    if (!holdAtCheckpoint) await page.keyboard.down(accelerate);
    await expect(attention).toContainText('3/3');
    await expect(resume).toBeVisible();
    await expect(question).toBeHidden();
  } finally {
    await page.keyboard.up(accelerate);
  }
  await resume.click();
  await expect(question).toBeHidden();
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await expect(question).toBeVisible({ timeout: 8000 });
  expect(await dialogs.jsonValue()).toEqual(['game-dialog control-question']);
  expect(stopReadings).toBe(1);
  const stop = questionFor('ZNAK-STOP');
  await expect(question).toContainText(stop.pytanie);
  await expect(attention).toContainText('3/3');
  return { canvas, resume, attention, question, stop };
}

async function openStopPractice(page: Page) {
  await page.route(/\/miasteczko(?:-[^/]+)?\.tmj(?:\?|$)/, async (route) => {
    if (route.request().resourceType() === 'script') return route.continue();
    const response = await route.fetch();
    const map = await response.json();
    const pois = map.layers.find(
      ({ name }: { name: string }) => name === 'pois',
    );
    const point = (id: string) =>
      pois.objects.find(({ name }: { name: string }) => name === id);
    // Keep the first goal and all STOP crossings, but trim the approach.
    point('tutorial_start').y = point('tutorial_jazda').y - 12;
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  await page
    .getByRole('button', { name: pl.driving.title, exact: true })
    .click();
  const canvas = page.locator('canvas[data-map="miasteczko"]');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await page.getByRole('button', { name: pl.phone.open }).click();
  await page
    .getByRole('dialog', { name: pl.phone.title })
    .getByRole('button', { name: `${pl.phone.start} · ${tutorial.tytul}` })
    .click();
  await expect(canvas).toHaveAttribute('data-mission', 'WAW-T-01');
  await expect(canvas).toHaveAttribute('data-y', '1038');
}

test.describe('Road Attention on the training map', () => {
  test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

  test('clears full Road Attention on a correct answer and grants stars', async ({
    page,
  }) => {
    test.setTimeout(45_000);
    await asRegularMission(page);
    const { tap } = await mockGamepad(page);
    const { canvas, resume, attention, question, stop } =
      await reachStopQuestion(
        page,
        'ArrowUp',
        'test-results/m4c-stop-highlight.png',
        () => openStopPractice(page),
      );
    await expectQuestionSign(question, 'B-20');
    const clock = await page.getByLabel(pl.missionUi.timer).textContent();
    await tap(0);
    await expect(question.getByRole('button').first()).not.toBeFocused();
    await tap(13);
    await expect(question.getByRole('button').first()).toBeFocused();
    const correct = question.getByRole('button', {
      name: stop.odpowiedzi[stop.poprawna],
      exact: true,
    });
    await correct.focus();
    await tap(0);
    await expect(question.getByRole('status')).toHaveText(
      `${pl.progression.wiseHead} +100`,
    );
    await expect(attention).toContainText('0/3');
    await expect(page.getByLabel(pl.missionUi.timer)).toHaveText(clock!);
    await question
      .getByRole('button', { name: pl.progression.continue })
      .click();
    await expect(question).toBeHidden();
    await expect(resume).toBeHidden();

    await driveTo(page, 'ArrowUp', 'y', 1218, true);
    await expect(canvas).toHaveAttribute('data-stop-ready', 'true');
    await page.keyboard.down('ArrowUp');
    await expect(dialogue(page)).toBeVisible();
    await page.keyboard.up('ArrowUp');
    await skipDialogue(page);
    const result = page.getByRole('region', { name: pl.missionUi.result });
    await expect(result).toContainText(pl.missionUi.completed);
    await expect(result).toContainText(`${pl.progression.stars} 1 ★`);
    await expect(result).toContainText(pl.missionUi.yourPoints);
    await expect(result).toContainText(`${pl.progression.missionSeries} 1`);
    await expect(result).toContainText(`${pl.progression.tokens} +10`);
    const dj = djRegion(result);
    await expect(dj).toContainText(pl.dialogi.postacie.dj_dzwonek);
    await expect(dj).toContainText(djLines('clean', 'habit', 'mistakes'));
    await expect(dj.locator('.dialogue-portrait')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    await page.screenshot({ path: 'test-results/m5a-wynik.png' });
    const moments = result.getByRole('button', {
      name: '3 momenty do obejrzenia',
    });
    await moments.click();
    const replay = page.getByRole('dialog', { name: pl.replay.title });
    await expect(replay.getByRole('option')).toHaveCount(3);
    await replay.getByRole('combobox').selectOption('1');
    await expect(replay.locator('#replay-feedback')).toContainText('STOP');
    await replay.getByRole('button', { name: pl.replay.play }).click();
    await expect(
      replay.getByRole('button', { name: pl.replay.stop }),
    ).toBeVisible();
    await replay.getByRole('button', { name: pl.replay.back }).click();
    await expect(moments).toBeFocused();
  });

  test('keeps a direction held while resuming from a checkpoint and a control question', async ({
    page,
  }) => {
    test.setTimeout(45_000);
    const { canvas, resume, question, stop } = await reachStopQuestion(
      page,
      'ArrowUp',
      undefined,
      () => openStopPractice(page),
      true,
    );
    await question
      .getByRole('button', {
        name: stop.odpowiedzi[stop.poprawna],
        exact: true,
      })
      .click();
    await expect(question.getByRole('status')).toHaveText(
      `${pl.progression.wiseHead} +100`,
    );

    await page.keyboard.down('ArrowUp');
    try {
      await expect(canvas).toHaveAttribute('data-speed', '0');
      await question
        .getByRole('button', { name: pl.progression.continue })
        .click();
      await expect(resume).toBeVisible();
    } finally {
      await page.keyboard.up('ArrowUp');
    }
  });
});

test('restarts from the mission spawn after a failed control question at a checkpoint', async ({
  page,
}) => {
  const { canvas, attention, question, stop } = await reachStopQuestion(
    page,
    'ArrowUp',
  );
  await expect(canvas).toHaveAttribute('data-y', '1199');
  const wrongAnswer =
    stop.odpowiedzi[(stop.poprawna + 1) % stop.odpowiedzi.length]!;
  await question
    .getByRole('button', { name: wrongAnswer, exact: true })
    .click();
  const lesson = failure(page);
  await expect(question).toBeHidden();
  await expect(lesson).toContainText(pl.missionFailure.reasons.uwaga_drogowki);
  await expect(lesson.locator('#mission-failure-tip')).toContainText('STOP');

  await lesson.getByRole('button', { name: pl.missionFailure.retry }).click();
  await expect(dialogue(page)).toBeVisible();
  await expect(canvas).toHaveAttribute('data-y', '928');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await expect(page.getByLabel(pl.missionUi.timer)).toHaveText('1:30');
  await expect(
    page.getByLabel(pl.progression.points, { exact: true }),
  ).toHaveText('0');
  await expect(attention).toContainText('0/3');
  await skipDialogue(page);
  await expect(
    page.getByRole('button', { name: pl.missionUi.equip }),
  ).toBeVisible();
  await expect
    .poll(async () => (await readProfile(page)).missionPoints)
    .toBe(0);
});

test('shows the saved gentle heading without animation when a mission times out', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/data/content.json', async (route) => {
    const response = await route.fetch();
    const content: GameContent = await response.json();
    content.misje.find(({ id }) => id === 'WAW-T-01')!.limit_s = 1;
    await route.fulfill({ response, json: content });
  });

  await page.goto('/');
  const { open, gate, settings } = parentZone(page);
  await open.click();
  await answer(gate, (button) => button.click());
  await settings
    .getByRole('checkbox', { name: pl.parentZone.gentleFailure })
    .check();
  await expect
    .poll(async () => (await readProfile(page)).gentleFailure)
    .toBe(true);
  await page.reload();

  await chooseCity(page, 'warszawa', 'campaign');
  await skipDialogue(page);
  const lesson = failure(page, pl.missionUi.failed);
  await expect(lesson).toContainText(pl.missionFailure.reasons.czas_minal);
  await expect(lesson).toContainText(pl.missionFailure.tips.czas_minal);
  await expect(lesson.locator('h2')).toHaveCSS('animation-name', 'none');
  await expect(djRegion(lesson)).toHaveCount(0);
  await page.screenshot({
    path: process.env.UPDATE_FAILURE_SCREENSHOTS
      ? 'docs/screenshots/97-lagodny.png'
      : test.info().outputPath('gentle.png'),
  });
  await lesson.getByRole('button', { name: pl.missionFailure.exit }).click();
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-scene',
    'MainMenu',
  );
});

test('DJ Dzwonek comforts after a failed mission', async ({ page }) => {
  await asRegularMission(page, 1);
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  await skipDialogue(page);
  const lesson = failure(page);
  await expect(lesson).toContainText(pl.missionFailure.reasons.czas_minal);
  const dj = djRegion(lesson);
  await expect(dj).toContainText(pl.dialogi.postacie.dj_dzwonek);
  await expect(dj).toContainText(djLines('failure'));
  await expect(dj).not.toContainText(djLines('clean', 'habit', 'mistakes'));
});

test('opens SzprychaApp at a stop and plays the opening and closing dialogues', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-scene',
    'MainMenu',
  );
  await page.keyboard.press('Enter');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'City');

  const phone = page.getByRole('dialog', { name: pl.phone.title });
  const openPhone = page.getByRole('button', { name: pl.phone.open });
  await page.keyboard.down('ArrowUp');
  await expect(canvas).not.toHaveAttribute('data-speed', '0');
  await page.keyboard.press('KeyM');
  await expect(phone).toBeHidden();
  await expect(page.locator('.drive-notice')).toBeVisible();
  await expect(page.locator('.drive-notice')).not.toHaveText(
    pl.driving.prototype,
  );
  await openPhone.click();
  await expect(phone).toBeHidden();
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('Space');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await page.keyboard.up('Space');

  await page.keyboard.press('KeyM');
  await expect(phone).toBeVisible();
  await expect(phone.getByText(tutorial.opis)).toBeVisible();
  await page.screenshot({
    path: 'test-results/m4b-szprychaapp.png',
    animations: 'disabled',
  });
  await phone.getByRole('button', { name: new RegExp(pl.phone.start) }).click();
  const conversation = dialogue(page);
  const text = conversation.locator('.dialogue-text');
  await expect(text).toHaveText(pl.dialogi.reguly['KASK-01']);
  await expect(conversation.locator('.dialogue-portrait')).toHaveCSS(
    'width',
    '64px',
  );
  await expect(conversation.locator('.dialogue-portrait')).toHaveCSS(
    'height',
    '64px',
  );
  await expect(page.getByLabel(pl.missionUi.timer)).toHaveText('1:30');
  await page.keyboard.down('ArrowUp');
  await page.screenshot({ path: 'test-results/m4b-dialogue.png' });
  await expect(page.getByLabel(pl.missionUi.timer)).toHaveText('1:30');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(text).toHaveText(pl.dialogi.reguly['ZNAK-STOP']);
  const next = conversation.getByRole('button', { name: pl.dialogueUi.next });
  await next.click();
  await expect(text).toHaveText(pl.dialogi['WAW-T-01'].powitanie);
  await next.click();
  await expect(conversation).toBeHidden();

  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  await page.keyboard.down('ArrowUp');
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-y')), {
      intervals: [25, 50, 75],
    })
    .toBeGreaterThanOrEqual(1184);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('Space');
  await expect(canvas).toHaveAttribute('data-speed', '0');
  await page.waitForTimeout(450);
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowUp');
  await expect(text).toHaveText(pl.dialogi['WAW-T-01'].meta);
  await page.keyboard.up('ArrowUp');
  await page.screenshot({ path: 'test-results/m4b-dialogue-end.png' });
  await next.click();
  await expect(text).toHaveText(pl.dialogi['WAW-T-01'].po_mecie);
  await next.click();
  await expect(
    page.getByText(pl.missionUi.completed, { exact: true }),
  ).toBeVisible();

  await page.reload();
  await chooseCity(page, 'warszawa');
  await openPhone.click();
  await phone
    .getByRole('button', { name: `${pl.phone.start} · ${tutorial.tytul}` })
    .click();
  await expect(text).toHaveText(pl.dialogi['WAW-T-01'].powitanie);
});

test('uses Select and A on a gamepad without passing A through to the bicycle', async ({
  page,
}) => {
  const { setButton, tap } = await mockGamepad(page);
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  await page.keyboard.press('Enter');
  await expect(canvas).toHaveAttribute('data-scene', 'City');
  await tap(8);
  await expect(
    page.getByRole('dialog', { name: pl.phone.title }),
  ).toBeVisible();
  await setButton(0);
  const text = dialogue(page).locator('.dialogue-text');
  await expect(text).toHaveText(pl.dialogi.reguly['KASK-01']);
  await setButton(-1);
  await expect(text).toHaveText(pl.dialogi.reguly['KASK-01']);
  await tap(0);
  await expect(text).toHaveText(pl.dialogi.reguly['ZNAK-STOP']);
  await setButton(0);
  await expect(dialogue(page)).toBeHidden();
  await setButton(-1);
  await expect(canvas).toHaveAttribute('data-walking', 'false');
});

test.describe('touch dialogue controls', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true });

  test('shows the STOP sign in a Road Attention question', async ({ page }) => {
    // The touch profile uses screen directions. The tutorial heads south.
    const { question, stop } = await reachStopQuestion(page, 'ArrowDown');
    await expectQuestionSign(question, 'B-20');
    await question
      .getByRole('button', {
        name: stop.odpowiedzi[stop.poprawna],
        exact: true,
      })
      .tap();
    await expect(question.getByRole('status')).toHaveText(
      `${pl.progression.wiseHead} +100`,
    );
  });

  test('skips the opening with one tap and shows just one card on retry', async ({
    page,
  }) => {
    await page.goto('/');
    await chooseCity(page, 'warszawa', 'campaign');
    await dialogue(page).locator('.dialogue-text').tap();
    await expect(dialogue(page)).toBeHidden();
    await page.keyboard.down('ArrowDown');
    await expect(failure(page)).toBeVisible();
    await page.keyboard.up('ArrowDown');
    await failure(page)
      .getByRole('button', { name: pl.missionFailure.retry })
      .tap();
    await expect(dialogue(page)).toContainText(
      pl.dialogi['WAW-T-01'].powitanie,
    );
    await page.screenshot({ path: test.info().outputPath('retry.png') });
    await dialogue(page)
      .getByRole('button', { name: pl.dialogueUi.next })
      .tap();
    await expect(dialogue(page)).toBeHidden();
  });

  test('opens the phone and skips the dialogue with a long press', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('canvas')).toHaveAttribute(
      'data-scene',
      'MainMenu',
    );
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: pl.phone.open }).tap();
    const phone = page.getByRole('dialog', { name: pl.phone.title });
    await phone.getByRole('button', { name: new RegExp(pl.phone.start) }).tap();
    const next = dialogue(page).getByRole('button', {
      name: pl.dialogueUi.next,
    });
    await next.tap();
    await expect(dialogue(page).locator('.dialogue-text')).toHaveText(
      pl.dialogi.reguly['ZNAK-STOP'],
    );
    const box = (await next.boundingBox())!;
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
    });
    await expect(dialogue(page)).toBeHidden();
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect(
      page.getByRole('button', { name: pl.missionUi.equip }),
    ).toBeVisible();
  });
});
