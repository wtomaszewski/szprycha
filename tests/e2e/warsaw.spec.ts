import { zapiekankaRoute } from '../missions/halina-route';
import { inspectBike } from './helpers/garage';
import { expect as playwrightExpect, test, type Page } from '@playwright/test';
import { chooseCity } from './city-picker';
import { profile, seedProgress } from './helpers/profile';
import { installRideClock, setRideClockRate } from './helpers/ride-clock';
import { shiftPois, type PoiPosition } from './helpers/shift-pois';
import type { GameContent } from '../../src/content/schemas';
import pl from '../../i18n/pl.json' with { type: 'json' };
import questions from '../../content/pytania.json' with { type: 'json' };
import { findDisplayedQuestion } from './question-dialog';
import {
  warsawRoutes,
  type WarsawMissionId,
  type Waypoint,
} from '../missions/warsaw-routes';

test.use({ baseURL: 'http://127.0.0.1:4174', serviceWorkers: 'block' });

const expect = playwrightExpect.configure({ timeout: 12_000 });
const canvas = (page: Page) => page.locator('canvas');
const riderY = async (page: Page) =>
  Number.parseFloat((await canvas(page).getAttribute('data-y')) ?? '');
const dialogue = (page: Page) =>
  page.getByRole('dialog', { name: pl.dialogueUi.title });
const skip = (page: Page) =>
  dialogue(page).getByRole('button', { name: pl.dialogueUi.skip }).click();
const phone = (page: Page) =>
  page.getByRole('dialog', { name: pl.phone.title });
const order = (page: Page, id: WarsawMissionId | 'WAW-B-01') =>
  phone(page).getByRole('button', {
    name: `${pl.phone.start} · ${pl.misje[id].tytul}`,
  });

async function routeWithGamepad(page: Page, points: Waypoint[]) {
  await page.evaluate((route) => {
    window.dispatchEvent(
      new CustomEvent('test:warsaw-route', { detail: route }),
    );
  }, points);
}

async function installGamepad(page: Page) {
  await page.addInitScript(() => {
    let route: Waypoint[] = [];
    let addressedEvent = false;
    window.addEventListener('test:warsaw-route', (event) => {
      route = (event as CustomEvent<Waypoint[]>).detail;
      addressedEvent = false;
    });
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        const active = document.querySelector('dialog[open]')
          ? undefined
          : route[0];
        const attributes = document.querySelector('canvas')?.dataset;
        const dx = (active?.x ?? 0) - Number(attributes?.x ?? 0);
        const dy = (active?.y ?? 0) - Number(attributes?.y ?? 0);
        const distance = Math.hypot(dx, dy);
        const switchingMode =
          active?.walking !== undefined &&
          String(active.walking) !== attributes?.walking;
        const gentle = attributes?.mission === 'WAW-A1-05';
        const coasting = active?.coast && !switchingMode;
        const arrived = Boolean(
          active &&
          (distance <
            (active.photo
              ? 7
              : gentle || attributes?.mission === 'WAW-B-01'
                ? 11
                : 16) ||
            switchingMode),
        );
        const stop = arrived && !coasting;
        addressedEvent ||= Boolean(attributes?.trafficEvent);
        if (
          active &&
          attributes &&
          arrived &&
          !switchingMode &&
          (coasting || attributes.speed === '0')
        ) {
          const ready =
            active.until === 'officer-go'
              ? attributes.officerCleared === 'true'
              : active.until === 'traffic-ended'
                ? addressedEvent && !attributes.trafficEvent
                : active.until === 'driveway-stop'
                  ? attributes.drivewayStopReady === 'true'
                  : active.until !== 'signaled' ||
                    attributes.signalReady === 'true';
          if (
            ready &&
            (!active.mainRed || attributes.zamek === 'red') &&
            (!active.mainGreen || attributes.zamek === 'green')
          )
            route.shift();
        }
        const strength = Math.min(
          active?.maxInput ?? 1,
          gentle && !coasting
            ? Math.max(
                0.22,
                Math.sqrt(Math.max(0, distance - 5) * 50) /
                  (attributes?.walking === 'true' ? 32 : 150),
              )
            : attributes?.walking === 'true'
              ? 1
              : Math.max(0.22, distance / 130),
        );
        return [
          {
            connected: true,
            axes:
              !active || stop || distance === 0
                ? [0, 0]
                : [(dx / distance) * strength, (dy / distance) * strength],
            buttons: Array.from({ length: 17 }, (_, i) => ({
              pressed:
                (i === 0 && switchingMode && attributes?.speed === '0') ||
                (i === 1 && stop && (!gentle || switchingMode)) ||
                (i === 3 && Boolean(active?.look)) ||
                (i === 4 && active?.signal === 'left') ||
                (i === 5 && active?.signal === 'right'),
            })),
          },
        ];
      },
    });
  });
}

const ids = Object.keys(warsawRoutes) as WarsawMissionId[];

test('completes STOP training with Warsaw act 1 still locked', async ({
  page,
}) => {
  await page.goto('/');
  await expect(canvas(page)).toHaveAttribute('data-scene', 'MainMenu');
  await page.keyboard.press('Enter');
  await expect(canvas(page)).toHaveAttribute('data-map', 'miasteczko');
  await page.keyboard.press('KeyM');
  for (const id of Object.keys(warsawRoutes) as WarsawMissionId[])
    await expect(order(page, id)).toHaveCount(0);
  await phone(page)
    .getByRole('button', { name: new RegExp(pl.misje['WAW-T-01'].tytul) })
    .click();
  await skip(page);
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  await page.keyboard.down('ArrowUp');
  await expect
    .poll(() => riderY(page), {
      intervals: [30, 50, 70],
    })
    .toBeGreaterThanOrEqual(1185);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('Space');
  await expect(canvas(page)).toHaveAttribute('data-speed', '0');
  await expect(canvas(page)).toHaveAttribute('data-stop-ready', 'true');
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowUp');
  await expect(dialogue(page)).toBeVisible();
  await page.keyboard.up('ArrowUp');
  await skip(page);

  await expect(
    page.getByText(pl.missionUi.completed, { exact: true }),
  ).toBeVisible();
  await expect
    .poll(async () => (await profile(page)).bestScores['WAW-T-01'])
    .toBeDefined();
});

const pragaDetour = [
  'praga_szkola',
  'praga_zjazd_polnoc',
  'praga_petla_zachod',
  'praga_petla_wschod',
  'praga_lacznik_srodek',
  'praga_lacznik_zachod',
  'praga_osiedle_powrot',
  'praga_warsztat_powrot',
];
const riverDetour = [
  'starowka_lacznik',
  'bulwar_polnoc',
  'bulwar_srodek',
  'bulwar_poludnie',
  'bulwar_noc_start',
  'bulwary_noca',
];

// Keep the hazards and the passage marked B-1 in place. Shorten the approach
// to deliveries and place return checkpoints beside the test destination.
const detourFinish = {
  'WAW-A1-01': [239, 405],
  'WAW-A1-02': [1004, 1140],
  'WAW-A1-03': [1298, 245],
  'WAW-A1-04': [3174, 355],
  'WAW-A1-05': [3590, 764],
  'WAW-A1-06': [3820, 346],
} as const;
const movedDeliveries: Partial<Record<WarsawMissionId, string>> = {
  'WAW-A1-02': 'odbiorca_bazar',
  'WAW-A1-05': 'przewodnik',
};
const shortRoutes = {
  'WAW-T-02': warsawRoutes['WAW-T-02'].legal,
  'WAW-A1-01': warsawRoutes['WAW-A1-01'].legal.slice(0, 4),
  'WAW-A1-02': [
    ...warsawRoutes['WAW-A1-02'].legal.slice(0, 4),
    { x: 1004, y: 1140, look: true },
  ],
  'WAW-A1-03': warsawRoutes['WAW-A1-03'].shortcut.slice(2, 4),
  'WAW-A1-04': warsawRoutes['WAW-A1-04'].legal.slice(0, 4),
  'WAW-A1-05': [
    ...warsawRoutes['WAW-A1-05'].legal.slice(0, 3),
    { x: 3590, y: 764 },
  ],
  'WAW-A1-06': warsawRoutes['WAW-A1-06'].legal.slice(0, 8),
};

for (const [index, id] of ids.entries()) {
  test(`unlocks and completes Warsaw order ${id}`, async ({
    page,
    baseURL,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installRideClock(page);
    await installGamepad(page);
    const completed = ['WAW-T-01', ...ids.slice(0, index)];
    await seedProgress(page, baseURL, {
      completed,
      bestScores: Object.fromEntries(completed.map((mission) => [mission, 0])),
    });
    await page.goto('/');
    await expect(canvas(page)).toHaveAttribute('data-scene', 'MainMenu');
    if (id === 'WAW-T-02') {
      await page.keyboard.press('Enter');
      await expect(canvas(page)).toHaveAttribute('data-map', 'miasteczko');
    } else {
      const points = [...(index <= 3 ? pragaDetour : riverDetour)];
      const delivery = movedDeliveries[id];
      if (delivery) points.push(delivery);
      const positions: Record<string, PoiPosition> = Object.fromEntries(
        points.map((name) => [name, detourFinish[id]]),
      );
      // Include the bridge exit and the unmodified end of Turbo's race route.
      if (id === 'WAW-A1-04') positions.kolumna = [3092, 475, 190, 290];
      const restoreMap = await shiftPois(
        page,
        'warszawa',
        positions,
        id === 'WAW-A1-04'
          ? { name: 'turbo-most', start: 6, length: 2 }
          : undefined,
      );
      await chooseCity(page, 'warszawa');
      await restoreMap();
    }
    await page.keyboard.press('KeyM');
    await expect(order(page, id)).toBeEnabled();
    for (const locked of ids.slice(index + 1))
      await expect(order(page, locked)).toHaveCount(0);
    await order(page, id).click();
    await expect(canvas(page)).toHaveAttribute('data-mission', id);
    await expect(canvas(page)).toHaveAttribute(
      'data-map',
      id === 'WAW-T-02' ? 'miasteczko' : 'warszawa',
    );
    await skip(page);
    if (id === 'WAW-T-02') {
      await page.screenshot({ path: 'test-results/m4d-garaz.png' });
      await inspectBike(page);
      await page.getByRole('button', { name: pl.missionUi.equip }).click();
      await expect(
        page.getByRole('button', { name: pl.missionUi.turnOnLights }),
      ).toBeVisible();
      await expect(page.getByText(pl.misje[id].cel2)).toHaveCount(0);
      await page
        .getByRole('button', { name: pl.missionUi.turnOnLights })
        .click();
      await expect(page.getByText(pl.misje[id].cel2)).toBeVisible();
    }
    if (id === 'WAW-A1-02')
      await page.screenshot({ path: 'test-results/m4d-praga.png' });
    await page.keyboard.press('Escape');
    await page
      .getByRole('button', { name: pl.driving.classic, exact: true })
      .click();
    await page.keyboard.press('Escape');
    if (id === 'WAW-A1-03') {
      await expect(canvas(page)).toHaveAttribute('data-y', '878');
      await setRideClockRate(page, 2);
      await routeWithGamepad(page, [
        { x: 1130, y: 548, maxInput: 0.6, until: 'traffic-ended' },
      ]);
      await expect
        .poll(() => riderY(page), { intervals: [30, 50, 70] })
        .toBeLessThanOrEqual(590);
      await expect(canvas(page)).toHaveAttribute('data-speed', '0');
      const stoppedY = await riderY(page);
      expect(stoppedY).toBeGreaterThan(512);
      expect(stoppedY).toBeLessThan(576);
      const crossingTraffic = page.getByText(
        pl.trafficEvents.pojazd_na_skrzyzowaniu,
        { exact: true },
      );
      await expect(crossingTraffic).toBeVisible();
      await expect(crossingTraffic).toBeHidden({ timeout: 12_000 });
      await routeWithGamepad(page, [{ x: 1130, y: 351, maxInput: 0.6 }]);
      await expect
        .poll(() => riderY(page), { intervals: [30, 50, 70] })
        .toBeLessThanOrEqual(378);
      await expect(canvas(page)).toHaveAttribute('data-speed', '0');
      await expect(
        page.getByText(pl.misje[id].cel4, { exact: true }),
      ).toBeVisible();
    }
    if (id === 'WAW-A1-03') {
      // Enter the passage only after the rider has cleared STOP.
      await routeWithGamepad(page, shortRoutes[id]);
      await expect(page.locator('.drive-notice')).toContainText(
        'Białe koło z czerwoną obwódką oznacza zakaz ruchu także dla rowerów',
      );
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.screenshot({ path: 'test-results/m4d-skrot.png' });
      await setRideClockRate(page, 4);
    } else if (id === 'WAW-A1-04') {
      await setRideClockRate(page, 2);
      await routeWithGamepad(page, shortRoutes[id]);
      await expect
        .poll(async () => Number(await canvas(page).getAttribute('data-x')), {
          timeout: 14_000,
        })
        .toBeGreaterThan(2450);
      await page.screenshot({ path: 'test-results/m4d-most.png' });
      const notice = page.getByRole('status', {
        name: pl.dialogi.postacie.turbo,
        exact: true,
      });
      await expect(notice).toHaveText(pl.missionUi.turboNotice.korek);
      await expect(notice).toBeVisible();
      await page.screenshot({ path: 'test-results/282-korek.png' });
      await expect(
        page.getByText(pl.trafficEvents.pieszy_na_pasach, { exact: true }),
      ).toBeVisible({ timeout: 15_000 });
      await setRideClockRate(page, 4);
    } else if (id === 'WAW-A1-05') {
      const shocks = page.getByRole('progressbar', {
        name: pl.missionUi.shocks,
      });
      await expect(shocks).toBeVisible();
      await expect(shocks).toHaveAttribute('value', '0');
      await routeWithGamepad(page, shortRoutes[id]);
      await expect(
        page.getByText(pl.trafficEvents.turysci_na_starowce, { exact: true }),
      ).toBeVisible({ timeout: 12_000 });
      await page.screenshot({ path: 'test-results/m4d-starowka.png' });
      await setRideClockRate(page, 4);
    } else if (id === 'WAW-A1-06') {
      const photo = page.getByRole('button', {
        name: pl.missionUi.photograph,
      });
      const [stop, junction, sidewalk, crossing, zebra, sign, ...clue] =
        shortRoutes[id];
      await routeWithGamepad(page, [stop!, junction!]);
      await expect(
        page.getByText(pl.trafficEvents.polecenie_oli, { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(pl.trafficEvents.olaRusza, { exact: true }),
      ).toBeVisible();
      await expect(photo).toBeDisabled();
      await expect
        .poll(async () => Number(await canvas(page).getAttribute('data-x')))
        .toBeGreaterThan(3568);
      await expect(canvas(page)).toHaveAttribute('data-speed', '0');
      await setRideClockRate(page, 3);
      // The photo flag only makes the rider stop on the sidewalk, not on the zebra.
      await routeWithGamepad(page, [
        sidewalk!,
        crossing!,
        { ...zebra!, photo: true },
      ]);
      await expect(photo).toBeEnabled({ timeout: 20_000 });
      // D-6 at the zebra fits the place: the goal stays open.
      await photo.click();
      await expect(
        page.getByText(pl.misje[id].wabik_d6, { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(pl.misje[id].cel3, { exact: true }),
      ).toBeVisible();
      await routeWithGamepad(page, [sign!]);
      await expect(photo).toBeEnabled({ timeout: 20_000 });
      await page.screenshot({ path: 'test-results/m4d-znak.png' });
      await photo.click();
      await expect(
        page.getByText(pl.misje[id].przestawiony, { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(pl.misje[id].cel4, { exact: true }),
      ).toBeVisible();
      await routeWithGamepad(page, clue);
      await setRideClockRate(page, 4);
    } else {
      await routeWithGamepad(page, shortRoutes[id]);
      if (id !== 'WAW-T-02') await setRideClockRate(page, 4);
    }
    const control = page.getByRole('dialog', {
      name: pl.progression.questionTitle,
    });
    await expect(async () => {
      if (await control.isVisible()) {
        const prompt = await control
          .locator('.control-question-prompt')
          .textContent();
        const options = await control
          .locator('.control-question-answers button')
          .allTextContents();
        const question = findDisplayedQuestion(
          questions.pytania,
          prompt,
          options,
        )!;
        await control
          .getByRole('button', {
            name: question.odpowiedzi[question.poprawna],
            exact: true,
          })
          .click();
        await control
          .getByRole('button', { name: pl.progression.continue })
          .click();
      }
      await expect(dialogue(page)).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 20_000, intervals: [150] });
    await setRideClockRate(page, 1);
    if (id === 'WAW-A1-04')
      await expect(dialogue(page)).toContainText(pl.dialogi[id].koniec_tekst);
    if (id === 'WAW-A1-06') {
      await expect(dialogue(page)).toContainText(pl.dialogi[id].znak);
      for (const line of [pl.dialogi[id].koniec_tekst, pl.dialogi[id].final]) {
        await dialogue(page)
          .getByRole('button', { name: pl.dialogueUi.next })
          .click();
        await expect(dialogue(page)).toContainText(line);
      }
    }
    await routeWithGamepad(page, []);
    await skip(page);
    if (id === 'WAW-A1-02')
      await page.screenshot({ path: 'test-results/m4d-bazar.png' });
    if (id === 'WAW-A1-03') {
      await expect(page.getByText(pl.missionUi.illegalShortcut)).toBeVisible();
      await page.screenshot({ path: 'test-results/m4d-skrot-wynik.png' });
    }
    await expect(
      page.getByText(pl.missionUi.completed, { exact: true }),
    ).toBeVisible();
    const summary = page.getByRole('region', { name: pl.missionUi.result });
    if (id === 'WAW-A1-04') {
      await expect(summary).toContainText(pl.missionUi.yourPoints);
      await expect(summary).toContainText(pl.missionUi.turboPoints);
      const penalty = summary.getByRole('group', {
        name: `${pl.missionUi.turboPenalty.korek} −300 pkt`,
      });
      await expect(penalty).toBeVisible();
      await expect(penalty).toContainText('−300 pkt');
      await penalty.scrollIntoViewIfNeeded();
      await page.screenshot({ path: 'test-results/282-wynik.png' });
    }
    if (id === 'WAW-A1-05')
      await expect(summary).toContainText(pl.missionUi.smoothBonus);
    if (id === 'WAW-A1-06')
      await expect(summary).toContainText(`${pl.missionUi.photos} 1`);
    await expect
      .poll(async () => (await profile(page)).bestScores[id])
      .toBeDefined();
    if (id === 'WAW-A1-06') await checkSavedFinale(page);
  });
}

async function checkSavedFinale(page: Page) {
  await page.reload();
  await page.getByRole('button', { name: pl.skillMap.title }).click();
  const skillMap = page.getByRole('dialog', { name: pl.skillMap.title });
  for (const id of ['WAW-T-01', ...ids] as const)
    await expect(
      skillMap.getByText(pl.misje[id].tytul, { exact: true }),
    ).toBeVisible();
  await skillMap.getByRole('button', { name: pl.skillMap.close }).click();
  const content: GameContent = await (
    await page.request.get('/data/content.json')
  ).json();
  // The odd C-12 and the D-6 decoy photographed during WAW-A1-06.
  const sign = content.znaki.znaki.find(({ kod }) => kod === 'C-12')!;
  await page.getByRole('button', { name: pl.m5c.album }).click();
  const album = page.getByRole('dialog', { name: pl.m5c.album });
  await expect(album).toContainText(
    `${pl.m5c.albumProgress} 2 / ${content.znaki.znaki.length}`,
  );
  await expect(album.getByText(sign.dla_dziecka)).toBeVisible();
  const image = album.getByRole('img', { name: sign.nazwa });
  await expect(image).toHaveAttribute('src', /^data:image\/png;base64,/);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(64);
  await page.screenshot({ path: 'test-results/m5c-album.png' });
  await album.getByRole('button', { name: pl.m5c.close }).click();
}

test('keeps the Warsaw finale replayable after completing act 1', async ({
  page,
  baseURL,
}) => {
  await seedProgress(page, baseURL, { completed: ['WAW-T-01', ...ids] });
  await page.goto('/');
  await chooseCity(page, 'warszawa');
  await expect(canvas(page)).toHaveAttribute('data-map', 'warszawa');
  await page.keyboard.press('KeyM');
  await expect(order(page, 'WAW-A1-06')).toBeEnabled();
});

test.describe('Halina', () => {
  test.use({ baseURL: 'http://127.0.0.1:4173' });
  test('shows the WAW-B-01 tip after a legal delivery', async ({
    page,
    baseURL,
  }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installRideClock(page);
    await installGamepad(page);
    await seedProgress(page, baseURL, { completed: ['WAW-T-01', ...ids] });
    await page.goto('/');
    await expect(canvas(page)).toHaveAttribute('data-scene', 'MainMenu');
    // Observe the signal drawn on the canvas without overriding the light cycle.
    await page.evaluate(async (url) => {
      const { WorldModel } = (await import(
        url
      )) as typeof import('../../src/rules/world/WorldModel');
      const phase = WorldModel.prototype.phase;
      WorldModel.prototype.phase = function (lane, at, env) {
        const color = phase.call(this, lane, at, env);
        if (lane.id === 'zamek-W')
          document.querySelector('canvas')!.dataset.zamek = color;
        return color;
      };
    }, '/src/rules/world/WorldModel.ts');
    await chooseCity(page, 'warszawa');
    await page.keyboard.press('KeyM');
    await order(page, 'WAW-B-01').click();
    await skip(page);
    await page.keyboard.press('Escape');
    await page
      .getByRole('button', { name: pl.driving.classic, exact: true })
      .click();
    await page.keyboard.press('Escape');
    await setRideClockRate(page, 3);
    await routeWithGamepad(
      page,
      zapiekankaRoute.map((point) =>
        point.wait
          ? { ...point, until: 'traffic-ended', maxInput: 0.6 }
          : { ...point, maxInput: point.maxInput ?? 0.65 },
      ),
    );
    await expect(page.locator('dialog[open]')).toBeVisible({
      timeout: 150_000,
    });
    await expect(dialogue(page)).toBeVisible();
    await skip(page);
    const name = 'Napiwek od Pani Haliny: +5 żetonów';
    await expect(page.getByRole('group', { name })).toHaveText(name);
    await page.screenshot({
      path: 'test-results/halina.png',
      animations: 'disabled',
    });
  });
});
