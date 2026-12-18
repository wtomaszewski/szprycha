import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chooseCity, driveTo } from './city-picker';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { installRideClock, setRideClockRate } from './helpers/ride-clock';
import { seedProgress } from './helpers/profile';
import { campaignRoutes } from '../missions/warsaw-campaign-routes';
import { warsawRoutes, type Waypoint } from '../missions/warsaw-routes';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const canvas = (page: Page) => page.locator('canvas');
const phone = (page: Page) =>
  page.getByRole('dialog', { name: pl.phone.title });
const dialogue = (page: Page) =>
  page.getByRole('dialog', { name: pl.dialogueUi.title });
const order = (page: Page, id: keyof typeof pl.misje) =>
  phone(page).getByRole('button', {
    name: `${pl.phone.start} · ${pl.misje[id].tytul}`,
  });

const sideOrders = [
  'WAW-B-01',
  'WAW-B-02',
  'WAW-B-03',
  'WAW-B-04',
  'WAW-B-05',
  'WAW-B-06',
  'WAW-B-07',
] as const;
const acts = Object.keys(campaignRoutes) as (keyof typeof campaignRoutes)[];
const completedAct1 = ['WAW-T-01', ...Object.keys(warsawRoutes)];

async function openPhone(page: Page) {
  await chooseCity(page, 'warszawa');
  await expect(canvas(page)).toHaveAttribute('data-map', 'warszawa');
  await page.keyboard.press('KeyM');
  await expect(phone(page)).toBeVisible();
}

test('keeps Warsaw acts 2 and 3 locked without campaign progress', async ({
  page,
}) => {
  await page.goto('/');
  await openPhone(page);
  for (const id of [...acts, ...sideOrders])
    await expect(order(page, id)).toHaveCount(0);
});

for (const [index, id] of acts.entries()) {
  test(`unlocks Warsaw order ${id} in sequence from saved campaign progress`, async ({
    page,
    baseURL,
  }) => {
    await seedProgress(page, baseURL, {
      completed: [...completedAct1, ...acts.slice(0, index)],
    });
    await page.goto('/');
    await openPhone(page);
    await expect(order(page, id)).toBeEnabled();
    for (const locked of acts.slice(index + 1))
      await expect(order(page, locked)).toHaveCount(0);
    await order(page, id).click();
    await expect(canvas(page)).toHaveAttribute('data-mission', id);
    await expect(dialogue(page)).toBeVisible();
    if (id === 'WAW-A3-06') {
      await dialogue(page)
        .getByRole('button', { name: pl.dialogueUi.skip })
        .click();
      await expect(
        page.getByText(pl.trafficEvents.start_finalu, {
          exact: true,
        }),
      ).toBeVisible();
    }
  });
}

async function useSimpleControls(page: Page) {
  await page.keyboard.press('Escape');
  await page
    .getByRole('button', { name: pl.driving.classic, exact: true })
    .click();
  await page.keyboard.press('Escape');
}

async function followRoute(page: Page, id: string, route: Waypoint[]) {
  await page.addInitScript(
    ({ mission, points }) => {
      let index = 0;
      Object.defineProperty(navigator, 'getGamepads', {
        value: () => {
          const data = document.querySelector('canvas')?.dataset;
          const point =
            data?.mission === mission && !document.querySelector('dialog[open]')
              ? points[index]
              : undefined;
          const dx = (point?.x ?? 0) - Number(data?.x ?? 0);
          const dy = (point?.y ?? 0) - Number(data?.y ?? 0);
          const distance = Math.hypot(dx, dy);
          const toggle =
            point?.walking !== undefined &&
            String(point.walking) !== data?.walking;
          const brake = Boolean(point && (toggle || distance < 12));
          if (brake && !toggle && data?.speed === '0') index++;
          const strength =
            data?.walking === 'true'
              ? 1
              : Math.max(0.22, Math.min(point?.maxInput ?? 1, distance / 130));
          return [
            {
              connected: true,
              axes:
                !point || brake
                  ? [0, 0]
                  : [(dx / distance) * strength, (dy / distance) * strength],
              buttons: Array.from({ length: 17 }, (_, i) => ({
                pressed:
                  (i === 0 && toggle && data?.speed === '0') ||
                  (i === 1 && brake),
              })),
            },
          ];
        },
      });
    },
    { mission: id, points: route },
  );
}

test('corrects an unsafe first-aid choice and unlocks the convoy after reload', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(65_000);
  const id = 'WAW-A3-04';
  await followRoute(
    page,
    id,
    campaignRoutes[id].filter(({ answer }) => answer === undefined),
  );
  await seedProgress(page, baseURL, {
    completed: [...completedAct1, ...acts.slice(0, acts.indexOf(id))],
  });
  await page.goto('/');
  await openPhone(page);
  await expect(order(page, 'WAW-A3-05')).toHaveCount(0);
  await order(page, id).click();
  await dialogue(page)
    .getByRole('button', { name: pl.dialogueUi.skip })
    .click();

  await useSimpleControls(page);
  const choices = page.getByRole('dialog', { name: pl.missionUi.choice });
  const choose = async (answer: string, feedback: string) => {
    await choices.getByRole('button', { name: answer, exact: true }).click();
    await expect(choices.getByRole('status')).toHaveText(feedback);
    await choices
      .getByRole('button', { name: pl.progression.continue })
      .click();
  };
  const story = pl.misje[id];
  await expect(choices).toContainText(story.cel2Pytanie, { timeout: 30_000 });
  await page.screenshot({ path: 'test-results/m6b-pierwsza-pomoc.png' });
  await choose(story.cel2Odp1, story.cel2Feedback);
  await expect(choices).toContainText(story.cel2Pytanie);
  await choose(story.cel2Odp2, story.cel2Feedback);
  await choose(story.cel3Odp3, story.cel3Feedback);
  await choose(story.cel4Odp1, story.cel4Feedback);
  await choose(story.cel5Odp2, story.cel5Feedback);
  await expect(dialogue(page)).toContainText(pl.dialogi[id].koniec_tekst);
  await dialogue(page)
    .getByRole('button', { name: pl.dialogueUi.skip })
    .click();
  await expect(
    page.getByRole('region', { name: pl.missionUi.result }),
  ).toContainText(`${pl.missionUi.penalties} −150`);

  await page.reload();
  await openPhone(page);
  await expect(order(page, 'WAW-A3-05')).toBeEnabled();
  await expect(order(page, 'WAW-A3-06')).toHaveCount(0);
});

async function walkIntoCrowd(page: Page, id: 'WAW-B-02' | 'WAW-B-04') {
  const instructions = page.getByRole('status', {
    name: pl.misje[id].tytul,
  });
  await expect(instructions).toHaveText(pl.misje[id].cel2);
  await page.keyboard.press('KeyX');
  await expect(canvas(page)).toHaveAttribute('data-walking', 'true');
  await page.keyboard.down('ArrowUp');
  try {
    await expect(instructions).toHaveText(pl.misje[id].cel3, {
      timeout: 15_000,
    });
  } finally {
    await page.keyboard.up('ArrowUp');
  }
}

for (const id of sideOrders) {
  test(`SzprychaApp offers all seven Warsaw side orders and starts ${id}`, async ({
    page,
    baseURL,
  }) => {
    if (id === 'WAW-B-06') {
      test.setTimeout(90_000);
      await installRideClock(page);
      await followRoute(page, id, [
        { x: 2880, y: 2024, maxInput: 0.31 },
        { x: 2944, y: 1984, maxInput: 0.32 },
        { x: 2944, y: 1790, walking: true },
      ]);
    }
    await seedProgress(page, baseURL, {
      completed: [...completedAct1, ...acts.slice(0, 5)],
    });
    await page.goto('/');
    await openPhone(page);
    for (const unlocked of sideOrders)
      await expect(order(page, unlocked)).toBeEnabled();
    await order(page, id).click();
    await expect(canvas(page)).toHaveAttribute('data-mission', id);
    await dialogue(page)
      .getByRole('button', { name: pl.dialogueUi.skip })
      .click();
    await expect(page.locator('.mission-panel strong')).toHaveText(
      pl.misje[id].tytul,
    );
    if (id === 'WAW-B-03') {
      await expect(canvas(page)).toHaveAttribute('data-lighting', 'night');
      await page.keyboard.press('KeyL');
    }
    await expect(page.locator('.mission-panel')).toContainText(
      id === 'WAW-B-07' ? pl.misje[id].cel1 : pl.misje[id].cel2,
    );
    const notice = page.getByRole('status', { name: pl.rules.notice });
    if (id === 'WAW-B-02')
      await expect(notice).toHaveText(pl.trafficEvents.spacerowicze);
    if (id === 'WAW-B-02' || id === 'WAW-B-04') {
      await walkIntoCrowd(page, id);
    }
    if (id === 'WAW-B-06') {
      await useSimpleControls(page);
      await setRideClockRate(page, 3);
      await expect(notice).toHaveText(pl.trafficEvents.widzowie, {
        timeout: 45_000,
      });
      await expect(page.locator('.mission-panel')).toContainText(
        pl.misje[id].cel5,
        { timeout: 75_000 },
      );
      await expect(canvas(page)).toHaveAttribute('data-walking', 'true');
    }
    await page.screenshot({ path: test.info().outputPath(`${id}.png`) });
  });
}

test('mounting in the crowd explains the failure with reduced effects', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, {
    completed: [...completedAct1, ...acts.slice(0, 5)],
    reducedEffects: true,
    colorblind: true,
  });
  await page.goto('/');
  await openPhone(page);
  await order(page, 'WAW-B-04').click();
  await dialogue(page)
    .getByRole('button', { name: pl.dialogueUi.skip })
    .click();
  await walkIntoCrowd(page, 'WAW-B-04');
  const failure = page.getByRole('dialog', { name: pl.missionFailure.title });
  await page.keyboard.down('Space');
  await expect(canvas(page)).toHaveAttribute('data-speed', '0');
  await page.keyboard.up('Space');
  await page.keyboard.press('KeyX');
  await expect(failure).toHaveAccessibleDescription(
    new RegExp(
      `^${escapeRegExp(
        `${pl.missionFailure.reasons.jazda_w_tlumie} ${pl.missionFailure.tips.jazda_w_tlumie} ${pl.dialogi.postacie.dj_dzwonek}`,
      )}\\s*(${Object.values(pl.dj.after.failure)
        .map((line) => escapeRegExp(String(line)))
        .join('|')})$`,
    ),
  );
  await expect(failure.getByRole('heading')).toHaveCSS(
    'animation-name',
    'none',
  );
  for (const name of [pl.missionFailure.retry, pl.missionFailure.exit])
    await expect(failure.getByRole('button', { name })).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .include('.mission-failure')
    .withRules(['color-contrast'])
    .analyze();
  expect(violations).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('crowd.png') });
});

test('WAW-A3-02 repeats a wrong GDZIE-10 choice on the escort trail', async ({
  page,
  baseURL,
}) => {
  const id = 'WAW-A3-02';
  await seedProgress(page, baseURL, {
    completed: [...completedAct1, ...acts.slice(0, acts.indexOf(id))],
    reducedEffects: true,
  });
  await page.goto('/');
  await openPhone(page);
  await order(page, id).click();
  await dialogue(page)
    .getByRole('button', { name: pl.dialogueUi.skip })
    .click();
  const choice = page.getByRole('dialog', { name: pl.missionUi.choice });
  const story = pl.misje[id];
  for (const answer of [story.cel1Odp1, story.cel1Odp2]) {
    await choice.getByRole('button', { name: answer, exact: true }).click();
    await choice.getByRole('button', { name: pl.progression.continue }).click();
  }
  await page.keyboard.down('KeyW');
  await expect
    .poll(async () => Number(await canvas(page).getAttribute('data-y')))
    .toBeLessThan(3220);
  const notice = page.getByRole('status', { name: pl.rules.notice });
  await expect(notice).toHaveText(
    pl.rules.escort.replace('{rule}', pl.dialogi.reguly['GDZIE-10']),
  );
  await page.screenshot({ path: 'test-results/283-eskorta.png' });
});

test('announces B-1 by the planetarium before riding into the passage', async ({
  page,
  baseURL,
}, info) => {
  const id = 'WAW-A2-01';
  await seedProgress(page, baseURL, { completed: completedAct1 });
  await page.goto('/');
  await openPhone(page);
  await order(page, id).click();
  await dialogue(page)
    .getByRole('button', { name: pl.dialogueUi.skip })
    .click();
  const notice = page.getByRole('status', { name: pl.rules.notice });
  await expect(notice).toHaveText(pl.driving.shortcutHint);
  await expect(page.locator('.rule-badge')).toBeHidden();
  await useSimpleControls(page);
  await driveTo(page, 'ArrowDown', 'y', 1590, true);
  await page.screenshot({ path: info.outputPath('planetarium.png') });
});
