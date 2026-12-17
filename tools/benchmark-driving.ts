import { legacyProgressKey, ProgressStore } from '../src/core/progressStore';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import pl from '../i18n/pl.json' with { type: 'json' };

const runs = Number(process.env.BENCH_RUNS ?? 1);
if (!Number.isSafeInteger(runs) || runs < 1)
  throw new Error('BENCH_RUNS must be a positive integer');

const viewport = /^(\d+)x(\d+)$/.exec(process.env.BENCH_VIEWPORT ?? '1280x720');
if (!viewport || !Number(viewport[1]) || !Number(viewport[2]))
  throw new Error('BENCH_VIEWPORT must use WIDTHxHEIGHT in pixels');
const [, width, height] = viewport;
const dpr = Number(process.env.BENCH_DPR ?? 1);
if (!Number.isFinite(dpr) || dpr <= 0)
  throw new Error('BENCH_DPR must be positive');
const sampleSeconds = Number(process.env.BENCH_SECONDS ?? 11);
const sampleMs = sampleSeconds * 1000;
if (!Number.isFinite(sampleMs) || sampleMs <= 0)
  throw new Error('BENCH_SECONDS must be positive');
const minimap = process.env.BENCH_MINIMAP === '1';
const gameSpeed = process.env.BENCH_SPEED ?? '100';
if (!Object.hasOwn(pl.settings.gameSpeeds, gameSpeed))
  throw new Error('BENCH_SPEED must be 100, 75 or 50');
const profilePrefix = process.env.BENCH_PROFILE;
const light = process.env.BENCH_LIGHT ?? 'day';
if (light !== 'day' && light !== 'night')
  throw new Error('BENCH_LIGHT must be day or night');
const trail = process.env.BENCH_TRAIL === '1';
const lite = process.env.BENCH_QUALITY === 'lite';
const rain = process.env.BENCH_RAIN === '1';
const requestedMap = process.env.BENCH_MAP ?? 'miasteczko';
if (
  requestedMap !== 'miasteczko' &&
  requestedMap !== 'warszawa' &&
  requestedMap !== 'wroclaw' &&
  requestedMap !== 'krakow' &&
  requestedMap !== 'gdansk' &&
  requestedMap !== 'wies' &&
  requestedMap !== 'poznan' &&
  requestedMap !== 'lodz' &&
  requestedMap !== 'zakopane'
)
  throw new Error(`Unknown benchmark map: ${requestedMap}`);
const map = requestedMap;
const signals =
  map === 'miasteczko' && process.env.BENCH_FRAGMENT === 'sygnalizacja';
const hideCountdowns = process.env.BENCH_COUNTDOWNS === 'off';
if (hideCountdowns && !signals)
  throw new Error(
    'BENCH_COUNTDOWNS can only be disabled at the signal intersection',
  );
const warsaw = map === 'warszawa';
const wroclaw = map === 'wroclaw';
const fragment =
  process.env.BENCH_FRAGMENT ??
  (warsaw || map === 'miasteczko'
    ? 'praga'
    : map === 'gdansk'
      ? 'targ'
      : map === 'wies'
        ? 'gminna'
        : map === 'lodz'
          ? 'piotrkowska'
          : map === 'zakopane'
            ? 'krupowki'
            : 'rynek');
const missions = { most: 'WAW-A1-04', starowka: 'WAW-A1-05' } as const;
const warsawSpawns: Record<string, { x: number; y: number; heading: number }> =
  {
    kierownica: { x: 3190, y: 480, heading: 0 },
    most: { x: 2255, y: 352, heading: 0 },
    starowka: { x: 3110, y: 688, heading: 0 },
    stadion: { x: 1880, y: 3475, heading: -Math.PI / 2 },
    palac: { x: 3540, y: 1808, heading: 0 },
    srodmiescie: { x: 3570, y: 1808, heading: 0 },
    powisle: { x: 2930, y: 1690, heading: Math.PI / 2 },
    mokotow: { x: 3536, y: 3550, heading: -Math.PI / 2 },
  };
const wroclawSpawns: typeof warsawSpawns = {
  rynek: { x: 2976, y: 1792, heading: 0 },
  ostrow: { x: 2608, y: 1434, heading: -Math.PI / 2 },
  hala: { x: 4920, y: 2144, heading: Math.PI },
  poludnie: { x: 3030, y: 3056, heading: 0 },
  zachod: { x: 300, y: 800, heading: 0 },
  bulwary: { x: 1440, y: 1536, heading: 0 },
};
const krakowSpawns: typeof warsawSpawns = {
  rynek: { x: 1290, y: 776, heading: 0 },
  bulwary: { x: 2674, y: 2144, heading: 0 },
};
const gdanskSpawns: typeof warsawSpawns = {
  targ: { x: 1390, y: 783, heading: 0 },
  plaza: { x: 2940, y: 3190, heading: 0 },
};
const ruralSpawns: typeof warsawSpawns = {
  gminna: { x: 1208, y: 866, heading: -Math.PI / 2 },
  pole: { x: 3879, y: 512, heading: -Math.PI / 2 },
};
const poznanSpawns: typeof warsawSpawns = {
  rynek: { x: 1380, y: 862, heading: 0 },
  bulwar: { x: 1280, y: 1610, heading: 0 },
};
const lodzSpawns: typeof warsawSpawns = {
  piotrkowska: { x: 1438, y: 742, heading: 0 },
};
const zakopaneSpawns: typeof warsawSpawns = {
  krupowki: { x: 1376, y: 886, heading: 0 },
  zjazd: { x: 3968, y: 1456, heading: Math.PI / 2 },
};
const freeSpawns =
  map === 'zakopane'
    ? zakopaneSpawns
    : map === 'lodz'
      ? lodzSpawns
      : map === 'poznan'
        ? poznanSpawns
        : map === 'wies'
          ? ruralSpawns
          : map === 'gdansk'
            ? gdanskSpawns
            : map === 'krakow'
              ? krakowSpawns
              : wroclaw
                ? wroclawSpawns
                : warsawSpawns;
if (
  (map === 'miasteczko' && process.env.BENCH_FRAGMENT && !signals) ||
  (map !== 'miasteczko' &&
    !(warsaw && fragment === 'praga') &&
    !Object.hasOwn(freeSpawns, fragment))
)
  throw new Error(`Unknown benchmark fragment: ${fragment}`);
const mode =
  process.env.BENCH_MODE ??
  (warsaw && Object.hasOwn(missions, fragment) ? 'mission' : 'free');
if (
  mode !== 'free' &&
  (mode !== 'mission' || !warsaw || !Object.hasOwn(missions, fragment))
)
  throw new Error(`Unsupported benchmark mode: ${mode} (${fragment})`);
const orders = [
  'WAW-T-01',
  'WAW-T-02',
  'WAW-A1-01',
  'WAW-A1-02',
  'WAW-A1-03',
  'WAW-A1-04',
] as const;
const mission =
  mode === 'mission' ? missions[fragment as keyof typeof missions] : undefined;
const spawn =
  map === 'miasteczko'
    ? signals
      ? { x: 2170, y: 637, heading: 0 }
      : { x: 624, y: 1120, heading: -Math.PI / 2 }
    : mode === 'free'
      ? freeSpawns[fragment]
      : undefined;
const heading = spawn?.heading ?? 0;
const horizontal = Math.abs(Math.cos(heading)) > 0.5;
const direction = horizontal
  ? Math.sign(Math.cos(heading))
  : Math.sign(Math.sin(heading));
const axis = horizontal ? 'data-x' : 'data-y';
async function runTrial(trial: number) {
  const browser = await chromium.launch({
    executablePath: process.env.BENCH_CHROMIUM_PATH,
    args: process.env.BENCH_RENDERER === 'canvas' ? ['--disable-webgl'] : [],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: Number(width), height: Number(height) },
      deviceScaleFactor: dpr,
      hasTouch: true,
      serviceWorkers: 'block',
    });
    await page.route('**/assets/radio/**', (route) => route.abort());
    if (spawn || light === 'night') {
      // Start on the route with the complete map and all its traffic.
      await page.route(
        new RegExp(`/(maps|assets)/${map}(?:-[^/]+)?\\.tmj(?:\\?|$)`),
        async (route) => {
          if (route.request().resourceType() === 'script')
            return route.continue();
          const response = await route.fetch();
          const tiled = await response.json();
          if (light === 'night') {
            tiled.properties = [
              ...(tiled.properties ?? []).filter(
                ({ name }: { name: string }) =>
                  name !== 'dusk_at_s' && name !== 'dusk_free_ride_only',
              ),
              { name: 'dusk_at_s', type: 'float', value: 0 },
            ];
          }
          if (!spawn) return route.fulfill({ response, json: tiled });
          const player = tiled.layers
            .find(({ name }: { name: string }) => name === 'spawns')
            .objects.find(({ name }: { name: string }) => name === 'player');
          player.x = spawn.x;
          player.y = spawn.y;
          player.properties = [
            ...(player.properties ?? []).filter(
              ({ name }: { name: string }) => name !== 'heading',
            ),
            { name: 'heading', type: 'float', value: spawn.heading },
          ];
          await route.fulfill({ response, json: tiled });
        },
      );
    }
    const completed =
      map === 'krakow'
        ? ['KRA-B-01', 'KRA-B-02', 'KRA-B-03']
        : map === 'gdansk'
          ? ['GDA-B-01', 'GDA-B-02', 'GDA-B-03', 'GDA-B-04']
          : mission === 'WAW-A1-04'
            ? orders.slice(0, -1)
            : mission
              ? orders
              : [];
    // Both revisions begin the benchmark on the same returning profile.
    const profile = new ProgressStore().profile;
    delete profile.tutorial;
    profile.completed = [...completed];
    if (trail) profile.workshop = { owned: ['ice'], equipped: { slad: 'ice' } };
    await page.addInitScript(
      ({ key, saved }) => localStorage.setItem(key, saved),
      { key: legacyProgressKey, saved: JSON.stringify(profile) },
    );
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto(process.env.BENCH_URL ?? 'http://127.0.0.1:5173/');
    await page.locator('canvas[data-scene="MainMenu"]').waitFor();
    if (map !== 'miasteczko') {
      await page.getByRole('button', { name: pl.cityPicker.freeRide }).click();
      await page
        .getByRole('button', {
          name: pl.cityPicker[map],
          exact: true,
        })
        .click();
    } else await page.keyboard.press('Enter');
    await page.locator('canvas[data-scene="City"]').waitFor();
    if (mission) {
      await page.keyboard.press('KeyM');
      await page
        .getByRole('button', {
          name: `${pl.phone.start} · ${pl.misje[mission].tytul}`,
        })
        .click();
      await page.locator(`canvas[data-mission="${mission}"]`).waitFor();
      await page.getByRole('button', { name: pl.dialogueUi.skip }).click();
    }
    const renderer = await page
      .locator('canvas[data-scene="City"]')
      .evaluate((canvas: HTMLCanvasElement) =>
        canvas.getContext('2d') ? 'Canvas' : 'WebGL',
      );
    const position = page.locator('canvas[data-x]');
    await position.waitFor();
    if (light === 'night') await page.keyboard.press('KeyL');
    {
      await page.keyboard.press('Escape');
      const quality = page.getByLabel(pl.driving.quality);
      if (await quality.count())
        await quality.selectOption(lite ? 'lite' : 'full');
      else if (lite)
        await page
          .getByRole('button', { name: new RegExp(pl.driving.full, 'i') })
          .click();
      if (
        minimap ||
        gameSpeed !== '100' ||
        hideCountdowns ||
        fragment === 'kierownica'
      ) {
        await page
          .getByText(pl.settings.accessibility, { exact: true })
          .click();
        if (minimap)
          await page
            .getByRole('checkbox', { name: pl.settings.minimap })
            .check();
        if (gameSpeed !== '100')
          await page
            .getByRole('combobox', { name: pl.settings.gameSpeed })
            .selectOption(gameSpeed);
        if (hideCountdowns)
          await page
            .getByRole('checkbox', { name: pl.settings.signalCountdowns })
            .uncheck();
        else if (fragment === 'kierownica')
          await page
            .getByRole('combobox', { name: pl.settings.camera })
            .selectOption('always');
      }
      if (rain)
        await page.getByRole('button', { name: pl.driving.rain }).click();
      await page.keyboard.press('Escape');
    }
    if (!signals) {
      // Stick slightly off-centre for a continuous ride below the random event speed.
      const stick = await page
        .locator('.touch-controls')
        .getByLabel(pl.driving.joystick)
        .boundingBox();
      if (!stick) throw new Error('Missing steering control');
      await page.mouse.move(
        stick.x + stick.width / 2,
        stick.y + stick.height / 2,
      );
      await page.mouse.down();
      await page.mouse.move(
        stick.x + stick.width * (horizontal ? 0.5 + direction * 0.065 : 0.5),
        stick.y + stick.height * (horizontal ? 0.5 : 0.5 + direction * 0.065),
      );
      await page.waitForFunction(
        () => Number(document.querySelector('canvas')?.dataset.speed) > 0,
      );
    }
    if (mission)
      await page.waitForFunction(
        (x) => Number(document.querySelector('canvas')?.dataset.x) >= x,
        mission === 'WAW-A1-04' ? 2255 : 3110,
        { timeout: 60_000 },
      );
    if (fragment === 'kierownica') await page.waitForSelector('.handlebar');
    const start = Number(await position.getAttribute(axis));
    if (profilePrefix) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.start');
    }
    await cdp.send('Performance.enable');
    const scriptMs = async () => {
      const { metrics } = await cdp.send('Performance.getMetrics');
      return (
        metrics.find(({ name }) => name === 'ScriptDuration')!.value * 1000
      );
    };
    // Exclude the first second of riding from both frame intervals and script time.
    await page.waitForTimeout(1000);
    const startScript = await scriptMs();
    // Raw browser source avoids TS runner helper injection into serialized callbacks.
    const frames = await page.evaluate<number[]>(`new Promise(resolve => {
    const times = []; let last = 0; let start = 0;
    function frame(t) {
      if (!start) start = t;
      if (last) times.push(t - last);
      last = t;
      if (t - start < ${sampleMs}) requestAnimationFrame(frame); else resolve(times);
    }
    requestAnimationFrame(frame);
  })`);
    const scriptMsPerFrame = ((await scriptMs()) - startScript) / frames.length;
    if (profilePrefix) {
      const { profile } = await cdp.send('Profiler.stop');
      await writeFile(
        `${profilePrefix}-${trial + 1}.cpuprofile`,
        JSON.stringify(profile),
      );
    }
    if (!signals) await page.mouse.up();
    const end = Number(await position.getAttribute(axis));
    const travelledPx = (end - start) * direction;
    if (
      !frames.length ||
      (fragment === 'kierownica' &&
        !(await page.locator('.handlebar').isVisible())) ||
      (!signals &&
        travelledPx <
          (Math.min(120, sampleSeconds * 12) * Number(gameSpeed)) / 100) ||
      (fragment === 'palac' && end < 3584) ||
      (await page.locator('dialog[open]').count())
    )
      throw new Error(`${map} benchmark interrupted at ${axis}=${end}`);
    frames.sort((a, b) => a - b);
    return {
      date: new Date().toISOString(),
      environment: `Chromium ${browser.version()} headless, ${width}x${height}, DPR ${dpr}, CPU 4x`,
      renderer,
      map,
      fragment: signals || map !== 'miasteczko' ? fragment : undefined,
      countdowns: signals ? !hideCountdowns : undefined,
      mode,
      light,
      quality: lite ? 'lite' : 'full',
      rain,
      gameSpeed,
      trail,
      minimap,
      scriptMsPerFrame,
      sampleSeconds,
      travelledPx,
      samples: frames.length,
      meanFps: 1000 / (frames.reduce((a, b) => a + b, 0) / frames.length),
      p95FrameMs: frames[Math.floor(frames.length * 0.95)]!,
      maxFrameMs: frames.at(-1)!,
    };
  } finally {
    await browser.close();
  }
}

function summarize(values: number[]) {
  values.sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return {
    median:
      values.length % 2
        ? values[middle]
        : (values[middle - 1]! + values[middle]!) / 2,
    min: values[0],
    max: values.at(-1),
  };
}

const trials = [];
for (let trial = 0; trial < runs; trial++) {
  const result = await runTrial(trial);
  trials.push(result);
  console.log(result);
}
const summary = {
  trials,
  averageFps: trials.reduce((sum, { meanFps }) => sum + meanFps, 0) / runs,
  meanFps: summarize(trials.map(({ meanFps }) => meanFps)),
  p95FrameMs: summarize(trials.map(({ p95FrameMs }) => p95FrameMs)),
};
if (runs > 1)
  console.log({
    averageFps: summary.averageFps,
    meanFps: summary.meanFps,
    p95FrameMs: summary.p95FrameMs,
  });
await mkdir('test-results', { recursive: true });
const route = warsaw
  ? `-${fragment}${mode === 'free' && fragment !== 'praga' ? '-free' : ''}`
  : map !== 'miasteczko'
    ? `-${map}-${fragment}`
    : signals
      ? hideCountdowns
        ? '-sygnalizacja-off'
        : '-sygnalizacja-on'
      : '';
await writeFile(
  `test-results/performance${route}${gameSpeed === '100' ? '' : '-speed-' + gameSpeed}${light === 'night' ? '-night' : ''}${lite ? '-lite' : ''}${trail ? '-trail' : ''}${rain ? '-rain' : ''}.json`,
  JSON.stringify(runs === 1 ? trials[0] : summary, null, 2),
);
