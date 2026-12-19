import { expect, type Locator, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import pl from '../../../i18n/pl.json' with { type: 'json' };

type Rgb = readonly number[];

function luminance(colour: Rgb) {
  const [r, g, b] = colour.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(first: Rgb, second: Rgb) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Opens the Album and its list of signs still to find. */
export async function openMissingSigns(
  page: Page,
  press: (target: Locator) => Promise<void>,
) {
  await press(page.getByRole('button', { name: pl.m5c.album, exact: true }));
  const album = page.getByRole('dialog', { name: pl.m5c.album });
  await expect(album).toBeVisible();
  await press(album.locator('summary'));
  await expect(album.locator('details')).toHaveAttribute('open', '');
  return album;
}

export function missingCard(album: Locator, code: string) {
  return album.locator('.album-missing').filter({
    has: album.page().getByRole('heading', { name: code, exact: true }),
  });
}

/** Every word of the text stays on one line: no word is split. */
export async function expectWholeWords(text: Locator) {
  const split = await text.evaluate((node) => {
    const content = node.firstChild!;
    const words: string[] = [];
    const range = document.createRange();
    for (const match of content.textContent!.matchAll(/\S+/g)) {
      range.setStart(content, match.index);
      range.setEnd(content, match.index + match[0].length);
      const lines = new Set(
        [...range.getClientRects()].map(({ top }) => Math.round(top)),
      );
      if (lines.size > 1) words.push(match[0]);
    }
    return words;
  });
  expect(split).toEqual([]);
}

/**
 * The silhouette against the panel behind it: the lightest pixel of the shape
 * must clear 3:1 (WCAG 1.4.11) with a margin.
 */
export async function silhouetteContrast(card: Locator) {
  const silhouette = card.locator('img.album-silhouette');
  await expect(silhouette).toHaveJSProperty('complete', true);
  const background = await card.evaluate((node) => {
    let element: Element | null = node;
    let colour = 'rgba(0, 0, 0, 0)';
    while (
      element &&
      (colour = getComputedStyle(element).backgroundColor) ===
        'rgba(0, 0, 0, 0)'
    )
      element = element.parentElement;
    return colour.match(/\d+/g)!.slice(0, 3).map(Number);
  });
  const png = PNG.sync.read(await silhouette.screenshot({ scale: 'css' }));
  let best = 1;
  for (let i = 0; i < png.data.length; i += 4)
    best = Math.max(
      best,
      contrast([...png.data.subarray(i, i + 3)], background),
    );
  // Above the 3:1 minimum with a margin, so the shape reads at a glance.
  expect(best, 'Sylwetka / tło').toBeGreaterThanOrEqual(4.5);
  return best;
}

/** The focused card is fully visible and not hidden by the sticky header. */
export async function expectCardInView(card: Locator) {
  await expect(card).toBeFocused();
  await expect(card).toBeInViewport({ ratio: 1 });
  const box = (await card.boundingBox())!;
  expect(
    await card.evaluate(
      (node, { x, y }) => node.contains(document.elementFromPoint(x, y)),
      { x: box.x + box.width / 2, y: box.y + 4 },
    ),
  ).toBe(true);
  await expect(card).toHaveCSS('outline-style', 'solid');
}
