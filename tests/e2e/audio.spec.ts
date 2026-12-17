import { expect, test, type Page } from '@playwright/test';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity } from './city-picker';
import { readProfile } from './progress-profile';
import {
  radioCatalog,
  radioPath,
  stations,
} from '../../src/audio/radio/catalog';

type AudioLog = {
  contexts: number;
  effects: number;
  notes: number;
  radioStarts: number;
  levels: number[];
  recordingDecodes: number;
  recordingStarts: number;
};

declare global {
  interface Window {
    audioLog: AudioLog;
  }
}

async function observeAudio(page: Page) {
  await page.addInitScript(() => {
    const log: AudioLog = {
      contexts: 0,
      effects: 0,
      notes: 0,
      radioStarts: 0,
      levels: [],
      recordingDecodes: 0,
      recordingStarts: 0,
    };
    window.audioLog = log;
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        log.contexts++;
      }
    };
    const radioBuffers = new WeakSet<AudioBuffer>();
    const recordingBuffers = new WeakSet<AudioBuffer>();
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      if (this.buffer && radioBuffers.has(this.buffer)) log.radioStarts++;
      else if (this.buffer && recordingBuffers.has(this.buffer))
        log.recordingStarts++;
      else log.effects++;
    };
    const noteStart = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      log.notes++;
      noteStart.call(this, when);
    };
    const gainTarget = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (value, time, constant) {
      log.levels.push(value);
      return gainTarget.call(this, value, time, constant);
    };
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (data, success, error) {
      const bytes = new Uint8Array(data).subarray(0, 3);
      // The rendered MP3s carry an ID3 header. Voice recordings are Opus or AAC.
      const radio = bytes[0] === 73 && bytes[1] === 68 && bytes[2] === 51;
      return decode.call(this, data, success, error).then((buffer) => {
        if (radio) radioBuffers.add(buffer);
        else {
          recordingBuffers.add(buffer);
          log.recordingDecodes++;
        }
        return buffer;
      });
    };
  });
}

const log = (page: Page) => page.evaluate(() => window.audioLog);
const settings = (page: Page) =>
  page.getByRole('group', { name: pl.audio.settings });
const openSettings = (page: Page) =>
  page.getByRole('button', { name: pl.settings.title, exact: true }).click();

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`shows the tutorial results, celebrates a safe STOP and returns to the map (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await observeAudio(page);
    await page.goto('/');
    await chooseCity(page, 'warszawa', 'campaign');
    const canvas = page.locator('canvas');
    const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
    const skipDialogue = dialogue.getByRole('button', {
      name: pl.dialogueUi.skip,
    });
    await expect
      .poll(async () => (await log(page)).recordingStarts)
      .toBeGreaterThan(0);
    await skipDialogue.click();
    await page.getByRole('button', { name: pl.missionUi.equip }).click();
    await page.keyboard.down('ArrowUp');
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-y')), {
        intervals: [25, 50, 75],
      })
      .toBeGreaterThanOrEqual(1184);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('Space');
    await expect(canvas).toHaveAttribute('data-stop-ready', 'true');
    await page.keyboard.up('Space');
    await page.keyboard.down('ArrowUp');
    await expect(dialogue).toBeVisible();
    await page.keyboard.up('ArrowUp');
    const before = await log(page);
    await skipDialogue.click();

    const result = page.getByRole('region', { name: pl.missionUi.result });
    await expect(result).toContainText(pl.missionUi.completed);
    await expect(result).toContainText('Pełne zatrzymanie przy B-20');
    await expect(result).toContainText(`${pl.missionUi.yourPoints} 1550`);
    await expect(result).toContainText(`${pl.progression.stars} 3 ★★★`);
    await expect(result).toContainText(`${pl.progression.tokens} +35`);
    await expect(result).toContainText(`${pl.missionResults.mastery}`);
    await expect(result).toContainText('10% (+10)');
    expect((await log(page)).effects).toBeGreaterThan(before.effects);

    const skip = result.getByRole('button', { name: pl.missionResults.skip });
    if (reducedMotion === 'reduce') {
      await expect(skip).toBeHidden();
      await expect(page.locator('.mission-confetti')).toBeHidden();
      await result
        .getByText(pl.settings.accessibility, { exact: true })
        .click();
      await result
        .getByRole('checkbox', { name: pl.missionResults.highContrast })
        .check();
      await result
        .getByLabel(pl.missionResults.textSize)
        .selectOption('largest');
      const modal = page.getByRole('dialog', { name: pl.missionUi.completed });
      await expect(modal).toHaveCSS('font-size', '32px');
      await expect(modal).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    } else {
      await expect(skip).toBeVisible();
      await page.keyboard.press('Tab');
      await expect(skip).toBeFocused();
      await page.keyboard.press('Space');
      await expect(skip).toBeHidden();
      await expect(
        result.getByRole('heading', { name: pl.missionUi.completed }),
      ).toBeFocused();
      await page.screenshot({
        path: test.info().outputPath('70-moment-chwaly.png'),
      });
    }
    const phoneButton = result.getByRole('button', { name: pl.phone.title });
    await phoneButton.click();
    const phone = page.getByRole('dialog', { name: pl.phone.title });
    await expect(
      phone.getByRole('button', {
        name: `${pl.phone.start} · ${pl.misje['WAW-T-02'].tytul}`,
      }),
    ).toBeEnabled();
    await page.keyboard.press('KeyM');
    await expect(phone).toBeHidden();
    await expect(phoneButton).toBeFocused();
    await result.getByRole('button', { name: pl.missionResults.map }).click();
    await expect(canvas).toHaveAttribute('data-scene', 'CityPicker');
    await expect(
      page.getByRole('button', { name: pl.cityPicker.warszawa }),
    ).toBeFocused();
  });
}

test('unlocks audio with a gesture, saves channel levels and station, and rides muted', async ({
  page,
}) => {
  await observeAudio(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute(
    'data-scene',
    'MainMenu',
  );
  expect(await log(page)).toMatchObject({
    contexts: 0,
    effects: 0,
    notes: 0,
    recordingDecodes: 0,
    recordingStarts: 0,
  });
  await openSettings(page);
  const music = settings(page).getByRole('slider', {
    name: pl.audio.music,
    exact: true,
  });
  const effects = settings(page).getByRole('slider', {
    name: pl.audio.effects,
    exact: true,
  });
  const voice = settings(page).getByRole('slider', {
    name: pl.audio.voice,
    exact: true,
  });
  const mute = settings(page).getByRole('checkbox', { name: pl.audio.muted });
  await expect(music).toHaveValue('60');
  await expect(
    settings(page).getByRole('checkbox', { name: pl.audio.readAloud }),
  ).toBeChecked();
  await music.fill('34');
  await effects.fill('45');
  await voice.fill('82');
  await settings(page).getByLabel(pl.audio.bell).selectOption('1');
  await page.getByRole('button', { name: pl.m5c.close, exact: true }).click();
  await chooseCity(page, 'warszawa');
  await expect
    .poll(async () => (await log(page)).radioStarts)
    .toBeGreaterThan(0);
  const previousEffects = (await log(page)).effects;
  await page.keyboard.down('f');
  await expect
    .poll(async () => (await log(page)).effects)
    .toBeGreaterThan(previousEffects);
  const afterBell = (await log(page)).effects;
  await page.keyboard.up('f');
  expect(afterBell).toBe(previousEffects + 1);
  expect((await log(page)).contexts).toBe(1);

  const radio = page.getByRole('button', {
    name: new RegExp(pl.audio.changeStation),
  });
  await expect(radio).toHaveAccessibleName(new RegExp(pl.audio.stations.hits));
  await radio.click();
  await expect(radio).toHaveAccessibleName(
    new RegExp(pl.audio.stations.boulevards),
  );
  await radio.click();
  await expect(radio).toHaveAccessibleName(new RegExp(pl.audio.stations.talk));
  await expect(page.locator('.drive-notice p')).toHaveText(
    pl.audio.tipText.stop,
  );
  await expect
    .poll(async () => (await log(page)).recordingStarts)
    .toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await page.getByText(pl.audio.settings, { exact: true }).first().click();
  await mute.check();
  await page.getByRole('button', { name: pl.driving.resume }).click();
  const mutedAudio = await log(page);
  const canvas = page.locator('canvas');
  const x = await canvas.getAttribute('data-x');
  const y = await canvas.getAttribute('data-y');
  await page.keyboard.down('ArrowUp');
  await expect
    .poll(async () => [
      await canvas.getAttribute('data-x'),
      await canvas.getAttribute('data-y'),
    ])
    .not.toEqual([x, y]);
  await page.keyboard.press('f');
  await page.keyboard.up('ArrowUp');
  expect(await log(page)).toMatchObject({
    notes: mutedAudio.notes,
    radioStarts: mutedAudio.radioStarts,
    effects: mutedAudio.effects,
    recordingDecodes: mutedAudio.recordingDecodes,
    recordingStarts: mutedAudio.recordingStarts,
  });

  await expect
    .poll(async () => (await readProfile(page)).audio.muted)
    .toBe(true);
  await page.reload();
  await openSettings(page);
  await expect(music).toHaveValue('34');
  await expect(effects).toHaveValue('45');
  await expect(voice).toHaveValue('82');
  await expect(mute).toBeChecked();
  await expect(settings(page).getByLabel(pl.audio.bell)).toHaveValue('1');
  await expect(settings(page).getByLabel(pl.audio.station)).toHaveValue('talk');
  expect(errors).toEqual([]);
});

test('plays dialogue recordings with captions and ducks the radio', async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
  await expect
    .poll(async () => (await log(page)).recordingStarts)
    .toBeGreaterThan(0);
  const dialogueAudio = await log(page);
  expect(dialogueAudio.recordingDecodes).toBeGreaterThanOrEqual(1);
  expect(dialogueAudio.levels.at(-1)).toBe(0.6 * 0.26);
  await expect
    .poll(async () => (await log(page)).radioStarts)
    .toBeGreaterThan(0);
  await expect(dialogue.getByText(pl.dialogi.reguly['KASK-01'])).toBeVisible();
  await dialogue.getByRole('button', { name: pl.dialogueUi.skip }).click();
  await expect.poll(async () => (await log(page)).levels.at(-1)).toBe(0.6);

  const radio = page.getByRole('button', {
    name: new RegExp(pl.audio.changeStation),
  });
  await radio.click();
  await radio.click();
  await expect(page.locator('.drive-notice p')).toHaveText(
    pl.audio.tipText.stop,
  );
  await expect
    .poll(async () => (await log(page)).recordingStarts)
    .toBeGreaterThan(dialogueAudio.recordingStarts);
});

test('shows dialogue captions and continues when voice files are missing', async ({
  page,
}) => {
  await observeAudio(page);
  const voiceFiles = ['ogg', 'm4a'].map(
    (extension) => `/assets/voice/pl/dialogi.reguly.KASK-01.${extension}`,
  );
  const missingFiles: string[] = [];
  await page.route(
    // Vite also serves JS modules at these paths with an import query.
    (url) =>
      voiceFiles.includes(url.pathname) && !url.searchParams.has('import'),
    async (route) => {
      await route.fulfill({ status: 404 });
      missingFiles.push(new URL(route.request().url()).pathname);
    },
  );
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.goto('/');
  await chooseCity(page, 'warszawa', 'campaign');
  const dialogue = page.getByRole('dialog', { name: pl.dialogueUi.title });
  await expect.poll(() => missingFiles).toEqual(voiceFiles);
  await expect(dialogue.getByText(pl.dialogi.reguly['KASK-01'])).toBeVisible();
  expect(await log(page)).toMatchObject({
    recordingDecodes: 0,
    recordingStarts: 0,
  });
  await expect.poll(async () => (await log(page)).levels).toContain(0.6 * 0.26);
  await dialogue.getByRole('button', { name: pl.dialogueUi.skip }).click();
  await expect(dialogue).toBeHidden();
  await expect.poll(async () => (await log(page)).levels.at(-1)).toBe(0.6);
  await page.getByRole('button', { name: pl.missionUi.equip }).click();
  expect(errors).toEqual([]);
});

test('plays the ident and first song of each station offline after tuning in online', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  await observeAudio(page);
  await page.goto('http://127.0.0.1:4174/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await chooseCity(page, 'warszawa');
  const stationButton = page.getByRole('button', {
    name: new RegExp(pl.audio.changeStation),
  });

  for (const [index, station] of stations.entries()) {
    if (index) await stationButton.click();
    await expect(stationButton).toHaveAccessibleName(
      new RegExp(pl.audio.stations[station]),
    );
    const urls = (['jingle', ...radioCatalog[station].seeds] as const).map(
      (seed) => radioPath(station, seed),
    );
    await expect
      .poll(
        () =>
          page.evaluate(async (playlist) => {
            const tracks = await Promise.all(
              playlist.map((url) => caches.match(url, { ignoreSearch: true })),
            );
            return tracks.filter(Boolean).length;
          }, urls),
        { timeout: 15_000 },
      )
      .toBe(urls.length);
  }
  await stationButton.click();
  await expect
    .poll(async () => (await readProfile(page)).audio.station)
    .toBe('hits');

  await context.setOffline(true);
  await page.reload();
  await chooseCity(page, 'warszawa');
  await expect(stationButton).toHaveAccessibleName(
    new RegExp(pl.audio.stations.hits),
  );
  await expect
    .poll(async () => (await log(page)).radioStarts)
    .toBeGreaterThanOrEqual(2);

  for (const station of [...stations.slice(1), stations[0]]) {
    const before = (await log(page)).radioStarts;
    const jingle = page.waitForResponse(
      (response) =>
        response.url().endsWith('/' + radioPath(station, 'jingle')) &&
        response.ok(),
    );
    const track = page.waitForResponse(
      (response) =>
        radioCatalog[station].seeds.some((seed: number) =>
          response.url().endsWith('/' + radioPath(station, seed)),
        ) && response.ok(),
    );
    await stationButton.click();
    expect((await jingle).fromServiceWorker()).toBe(true);
    expect((await track).fromServiceWorker()).toBe(true);
    await expect(stationButton).toHaveAccessibleName(
      new RegExp(pl.audio.stations[station]),
    );
    await expect
      .poll(async () => (await log(page)).radioStarts)
      .toBeGreaterThanOrEqual(before + 2);
  }

  expect((await log(page)).notes).toBe(0);
});
