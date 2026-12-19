import type { Scene } from 'phaser';
import { ui } from '../core/presentation';
import { exhibitBoard } from '../gameplay/signPhoto';
import type { Exhibit, WorldModel } from '../rules/world/WorldModel';
import { signIllustrationUrl } from '../ui/SignIllustration';
import { drawPixelText, pixelTextWidth } from './pixelFont';

// Warm wood, a colour no road sign uses, frames every board of the alley.
const outline = '#5a3a2e';
const wood = '#b86f50';
const woodLight = '#d98a5a';
const paper = '#f0dca8';
const lettering = '#f0dca8';
const title = '#5a3a2e';
/** Paper window inside the frame, in board dots. */
const window = { left: 3, top: 2, height: 13 };
const bandTop = 15;

const sourceKey = (code: string) => `album-sign-${code}`;
const boardKey = (exhibit: Exhibit) =>
  exhibit.kind === 'board'
    ? `alley-board-${exhibit.code}`
    : `alley-header-${ui.m5c.alleyTitle}`;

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
 * picture, a dark band with the sign code and two legs.
 */
function boardTexture(scene: Scene, exhibit: Exhibit) {
  const key = boardKey(exhibit);
  if (scene.textures.exists(key)) return key;
  if (
    exhibit.kind === 'board' &&
    !scene.textures.exists(sourceKey(exhibit.code))
  )
    return;
  const { width, height } = exhibitBoard[exhibit.kind];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = outline;
  context.fillRect(0, 0, width, height - 1);
  context.fillRect(3, height - 1, 2, 1);
  context.fillRect(width - 5, height - 1, 2, 1);
  context.fillStyle = wood;
  context.fillRect(1, 1, width - 2, bandTop - 1);
  context.fillStyle = woodLight;
  context.fillRect(1, 1, width - 2, 1);
  const windowWidth = width - 2 * window.left;
  context.fillStyle = paper;
  context.fillRect(window.left, window.top, windowWidth, window.height);
  if (exhibit.kind === 'board') {
    const image = shrink(
      scene.textures
        .get(sourceKey(exhibit.code))
        .getSourceImage() as HTMLImageElement,
      windowWidth,
      window.height,
    );
    if (image)
      context.drawImage(
        image,
        window.left + Math.floor((windowWidth - image.width) / 2),
        window.top + Math.floor((window.height - image.height) / 2),
      );
    context.fillStyle = lettering;
    drawPixelText(
      context,
      exhibit.code,
      Math.floor((width - pixelTextWidth(exhibit.code)) / 2),
      bandTop + 1,
    );
  } else {
    // "ALEJA / ZNAKÓW": one word per line, the second with room for accents.
    context.fillStyle = title;
    const lines = ui.m5c.alleyTitle.toLocaleUpperCase('pl').split(' ');
    for (const [index, line] of lines.slice(0, 2).entries())
      drawPixelText(
        context,
        line,
        Math.floor((width - pixelTextWidth(line)) / 2),
        window.top + 1 + index * 7,
      );
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

/**
 * Boards of the Aleja znaków. Their wood frame, paper window and legs keep
 * them apart from road signs, which the game draws on a single grey post.
 */
export class ExhibitBoards {
  constructor(
    private readonly scene: Scene,
    private readonly world: Pick<WorldModel, 'exhibits' | 'metersPerPixel'>,
  ) {
    if (!world.exhibits.length) return;
    const { load, textures } = scene;
    for (const exhibit of world.exhibits) {
      if (exhibit.kind !== 'board') continue;
      const url = signIllustrationUrl(exhibit.code);
      if (url && !textures.exists(sourceKey(exhibit.code)))
        load.image(sourceKey(exhibit.code), url);
    }
    if (load.list.size === 0) this.place();
    else {
      const place = () => this.place();
      load.once('complete', place);
      scene.events.once('shutdown', () => load.off('complete', place));
      load.start();
    }
  }

  private place() {
    const scale = 1 / this.world.metersPerPixel;
    const { pixel } = exhibitBoard;
    for (const exhibit of this.world.exhibits) {
      const key = boardTexture(this.scene, exhibit);
      if (!key) continue;
      const { width, height } = exhibitBoard[exhibit.kind];
      this.scene.add
        .image(
          Math.round(exhibit.x * scale),
          Math.round(exhibit.y * scale),
          key,
        )
        .setOrigin(0.5, 1)
        .setDisplaySize(width * pixel, height * pixel)
        .setDepth(6);
    }
  }
}
