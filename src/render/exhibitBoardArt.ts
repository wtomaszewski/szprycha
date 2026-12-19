import { ui } from '../core/presentation';
import { exhibitBoard } from '../gameplay/signPhoto';
import type { Exhibit } from '../rules/world/WorldModel';
import { drawPixelText, pixelTextWidth } from './pixelFont';

/**
 * Colours of the Aleja znaków boards. Warm wood, a colour no road sign uses,
 * frames every board. The code band and the header title use the project's
 * ink and paper, so the code stays legible under the night shading of both
 * cameras (#317).
 */
export const exhibitColours = {
  outline: '#5a3a2e',
  wood: '#b86f50',
  woodLight: '#d98a5a',
  paper: '#f0dca8',
  band: '#1a1c2c',
  lettering: '#f4f4f4',
  title: '#1a1c2c',
} as const;

/** Paper window inside the frame, in board dots. */
const window = { left: 3, top: 2, height: 13 };
const bandTop = 15;

/**
 * Shrinks an album illustration to fit the paper window, smoothing it and then
 * snapping every pixel back to a colour of the original, so thin pictograms
 * survive and the board keeps the illustration's palette.
 */
function shrink(
  source: HTMLImageElement | HTMLCanvasElement,
  maxWidth: number,
  maxHeight: number,
) {
  const original = document.createElement('canvas');
  original.width = source.width;
  original.height = source.height;
  const originalContext = original.getContext('2d')!;
  originalContext.drawImage(source, 0, 0);
  const colours = new Map<number, readonly [number, number, number]>();
  const { data } = originalContext.getImageData(
    0,
    0,
    source.width,
    source.height,
  );
  // Fit the drawn part, so narrow signals and plates fill the window.
  let left = source.width;
  let top = source.height;
  let right = 0;
  let bottom = 0;
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3]! >= 128) {
      colours.set((data[i]! << 16) | (data[i + 1]! << 8) | data[i + 2]!, [
        data[i]!,
        data[i + 1]!,
        data[i + 2]!,
      ]);
      const x = (i / 4) % source.width;
      const y = Math.floor(i / 4 / source.width);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  if (right <= left) return;
  const fit = Math.min(maxWidth / (right - left), maxHeight / (bottom - top));
  const width = Math.max(1, Math.round((right - left) * fit));
  const height = Math.max(1, Math.round((bottom - top) * fit));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    original,
    left,
    top,
    right - left,
    bottom - top,
    0,
    0,
    width,
    height,
  );
  const small = context.getImageData(0, 0, width, height);
  const palette = [...colours.values()];
  for (let i = 0; i < small.data.length; i += 4) {
    if (small.data[i + 3]! < 128) {
      small.data[i + 3] = 0;
      continue;
    }
    let best = palette[0]!;
    let distance = Infinity;
    for (const colour of palette) {
      const next =
        (colour[0] - small.data[i]!) ** 2 +
        (colour[1] - small.data[i + 1]!) ** 2 +
        (colour[2] - small.data[i + 2]!) ** 2;
      if (next < distance) {
        best = colour;
        distance = next;
      }
    }
    small.data.set([...best, 255], i);
  }
  context.putImageData(small, 0, 0);
  return canvas;
}

/**
 * A wooden easel: a dark outline, a wide wood frame, a paper window with the
 * picture, a dark band with the sign code and two legs, `legs` dots tall. One
 * canvas pixel is one board dot. Boards need the loaded album illustration of
 * their sign.
 */
export function drawExhibitBoard(
  exhibit: Exhibit,
  illustration?: HTMLImageElement | HTMLCanvasElement,
  legs = 1,
) {
  if (exhibit.kind === 'board' && !illustration) return;
  const colours = exhibitColours;
  const { width, height } = exhibitBoard[exhibit.kind];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height - 1 + legs;
  const context = canvas.getContext('2d')!;
  context.fillStyle = colours.outline;
  context.fillRect(0, 0, width, height - 1);
  context.fillRect(3, height - 1, 2, legs);
  context.fillRect(width - 5, height - 1, 2, legs);
  context.fillStyle = colours.wood;
  context.fillRect(1, 1, width - 2, bandTop - 1);
  context.fillStyle = colours.woodLight;
  context.fillRect(1, 1, width - 2, 1);
  const windowWidth = width - 2 * window.left;
  context.fillStyle = colours.paper;
  context.fillRect(window.left, window.top, windowWidth, window.height);
  if (exhibit.kind === 'board') {
    const image = shrink(illustration!, windowWidth, window.height);
    if (image)
      context.drawImage(
        image,
        window.left + Math.floor((windowWidth - image.width) / 2),
        window.top + Math.floor((window.height - image.height) / 2),
      );
    context.fillStyle = colours.band;
    context.fillRect(1, bandTop, width - 2, height - 2 - bandTop);
    context.fillStyle = colours.lettering;
    drawPixelText(
      context,
      exhibit.code,
      Math.floor((width - pixelTextWidth(exhibit.code)) / 2),
      bandTop + 1,
    );
  } else {
    // "ALEJA / ZNAKÓW": one word per line, the second with room for accents.
    context.fillStyle = colours.title;
    const lines = ui.m5c.alleyTitle.toLocaleUpperCase('pl').split(' ');
    for (const [index, line] of lines.slice(0, 2).entries())
      drawPixelText(
        context,
        line,
        Math.floor((width - pixelTextWidth(line)) / 2),
        window.top + 1 + index * 7,
      );
  }
  return canvas;
}
