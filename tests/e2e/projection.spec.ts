import { expect, test, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import pl from '../../i18n/pl.json' with { type: 'json' };
import { chooseCity, startAt } from './city-picker';
import { fixedSceneTicks } from './helpers/fixed-scene-ticks';

// Freeze decorative animation so the snapshots compare the projected geometry.
test.use({ reducedMotion: 'reduce' });

const hideControls = '.driving-ui { visibility: hidden; }';

interface MapObject {
  name: string;
  x: number;
  y: number;
  properties: { name: string; type: string; value: unknown }[];
}

const positions = [
  { name: 'center', x: 0, y: 0 },
  { name: 'upper-left', x: 210, y: 95 },
  { name: 'lower-right', x: -210, y: -95 },
] as const;

async function openCity(
  page: Page,
  position: (typeof positions)[number],
  floors?: number,
) {
  await page.route('**/maps/miasteczko.tmj*', async (route) => {
    if (route.request().resourceType() === 'script') return route.continue();
    const response = await route.fetch();
    const map = (await response.json()) as {
      layers: { name: string; objects: MapObject[] }[];
      properties: MapObject['properties'];
    };
    const spawns = map.layers.find((layer) => layer.name === 'spawns')!;
    const spawn = spawns.objects.find((object) => object.name === 'player')!;
    // Keep traffic and map exercises out of projection comparisons.
    spawns.objects = [spawn];
    for (const layer of map.layers)
      if (
        [
          'traffic_routes',
          'traffic_controls',
          'crossing_signals',
          'driveways',
          'parked_cars',
          // Aleja znaków boards stand beside the compared blocks.
          'exhibits',
        ].includes(layer.name)
      )
        layer.objects = [];
    // Remove only signs referencing the driveways stripped above.
    const signs = map.layers.find(({ name }) => name === 'signs')!;
    signs.objects = signs.objects.filter(
      ({ properties }) =>
        !properties.some(
          ({ name, value }) =>
            name === 'code' && (value === 'D-46' || value === 'D-47'),
        ),
    );
    const zones = map.layers.find(({ name }) => name === 'zones')!;
    zones.objects = zones.objects.filter(
      ({ name }) =>
        !['ddr-west-north', 'ddr-west-south', 'bike-lane-top'].includes(name),
    );
    const crossings = map.layers.find(({ name }) => name === 'crossings')!;
    crossings.objects = crossings.objects.filter(({ name }) =>
      ['zebra-west', 'ddr-crossing'].includes(name),
    );
    map.properties.find(({ name }) => name === 'trafficCars')!.value = 0;
    map.layers.find((layer) => layer.name === 'signals')!.objects = [];
    for (const lane of map.layers.find((layer) => layer.name === 'lanes')!
      .objects) {
      const priority = lane.properties.find(
        ({ name }) => name === 'priorityClass',
      );
      if (priority?.value === 'signal') priority.value = 'equal';
    }
    spawn.x = 928 + position.x;
    spawn.y = 1024 + position.y;
    if (floors !== undefined) {
      const blocks = map.layers.find((layer) => layer.name === 'blocks')!;
      const base = blocks.objects.find(
        (object) => object.name === 'palace-tier-4',
      )!;
      blocks.objects = [
        {
          ...base,
          properties: [{ name: 'height', type: 'int', value: floors }],
        },
      ];
    }
    await route.fulfill({ response, json: map });
  });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-scene', 'MainMenu');
  await page
    .getByRole('button', { name: pl.driving.title, exact: true })
    .click();
  await expect(canvas).toHaveAttribute('data-x', String(928 + position.x));
  return canvas;
}

test('test palace from the roadside', async ({ page }, testInfo) => {
  const canvas = await openCity(page, positions[1]);
  await canvas.screenshot({
    path: testInfo.outputPath('palace.png'),
    style: hideControls,
  });
});

for (const floors of [4, 10, 32]) {
  for (const position of positions) {
    test(`projection of a ${floors}-floor block at ${position.name}`, async ({
      page,
    }) => {
      const canvas = await openCity(page, position, floors);
      await page.addStyleTag({ content: hideControls });
      await expect(canvas).toHaveScreenshot(
        `block-${floors}-${position.name}.png`,
      );
    });
  }
}

test('F3 camera height slider updates the projection', async ({ page }) => {
  const canvas = await openCity(page, positions[1], 10);
  const slider = page.getByRole('slider');
  await expect(slider).toBeHidden();
  await page.keyboard.press('F3');
  await expect(slider).toHaveValue('1100');
  const before = await canvas.screenshot({
    style: hideControls,
  });
  await slider.fill('600');
  await expect(page.getByText('600 px')).toBeVisible();
  await expect
    .poll(async () =>
      (
        await canvas.screenshot({
          style: hideControls,
        })
      ).equals(before),
    )
    .toBe(false);
  await page.keyboard.press('F3');
  await expect(slider).toBeHidden();
});

type MovingCameraScene = {
  sys: {
    settings: { key: string };
    sceneUpdate(time: number, delta: number): void;
  };
  tickForTest(time: number, delta: number): void;
  game: Phaser.Game;
  cameras: Phaser.Cameras.Scene2D.CameraManager;
  centerRideCamera(x: number, y: number): void;
};

for (const { label, viewport, deviceScaleFactor, zoom } of [
  {
    label: 'map chunks during a slow pan',
    viewport: { width: 740, height: 390 },
    deviceScaleFactor: 1,
    zoom: 0.75,
  },
  {
    label: 'map chunks on a DPR 2 tablet',
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 2,
    zoom: 1,
  },
]) {
  test.describe(label, () => {
    test.use({
      baseURL: 'http://127.0.0.1:4174',
      viewport,
      deviceScaleFactor,
      hasTouch: true,
      serviceWorkers: 'block',
    });

    test('keeps the same road pixels through different phases of the pan', async ({
      page,
    }) => {
      await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
          apply: (target, canvas, args) =>
            args[0].includes('webgl')
              ? null
              : Reflect.apply(target, canvas, args),
        });
      });
      await startAt(page, 'warszawa', 3540, 1807);
      await page.goto('/');
      const game = await fixedSceneTicks<MovingCameraScene>(page, ['City']);
      await chooseCity(page, 'warszawa');
      const samples = await game.evaluate((game) => {
        const city = game.scene.getScene('City');
        const { canvas, renderer, scene } = city.game;
        const camera = city.cameras.main;
        const ctx = canvas.getContext('2d')!;
        const positions = new Set<number>();
        let reference: Uint8ClampedArray | undefined;
        let changed = 0;
        for (let x = 3580; x < 3596; x++) {
          city.centerRideCamera(x, 1807);
          renderer.preRender();
          scene.render(renderer);
          renderer.postRender();
          // Sample the same stretch of road across the x=3584 chunk boundary.
          const origin = camera.getWorldPoint(0, 0);
          const left = Math.round((3584 - origin.x) * camera.zoom) - 64;
          const top = Math.round((1830 - origin.y) * camera.zoom);
          const pixels = ctx.getImageData(left, top, 128, 54).data;
          reference ??= pixels;
          if (pixels.some((channel, index) => channel !== reference![index]))
            changed++;
          positions.add(left);
        }
        return { changed, positions: positions.size, zoom: camera.zoom };
      });
      expect(samples.positions).toBeGreaterThan(8);
      expect(samples.changed).toBe(0);
      expect(samples.zoom).toBe(zoom);
    });
  });
}
