import type { Scene } from 'phaser';
import { exhibitBoard } from '../gameplay/signPhoto';
import type { Exhibit, WorldModel } from '../rules/world/WorldModel';
import { signIllustrationUrl } from '../ui/SignIllustration';

const outline = '#5a3a2e';
const paper = '#f0dca8';
const plate = '#29366f';
const lettering = '#f4f4f4';
/**
 * The board is drawn dot for dot at the riding camera's zoom (0.75), so its
 * code and the shrunk illustration stay sharp on screen.
 */
const pixel = 4 / 3;
const board = { width: 20, height: 24, illustration: 16, plateTop: 17 };
/** A narrow pixel font for sign codes: rows of 5 dots, any width. */
const glyphs: Readonly<Record<string, readonly string[]>> = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  P: ['110', '101', '110', '100', '100'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  a: ['000', '011', '101', '101', '011'],
  b: ['100', '110', '101', '101', '110'],
  '-': ['00', '00', '11', '00', '00'],
  '0': ['111', '101', '101', '101', '111'],
  '1': ['01', '11', '01', '01', '01'],
  '2': ['110', '001', '010', '100', '111'],
  '3': ['110', '001', '010', '001', '110'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '110', '001', '110'],
  '6': ['011', '100', '110', '101', '010'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['010', '101', '010', '101', '010'],
  '9': ['010', '101', '011', '001', '110'],
};

const sourceKey = (code: string) => `album-sign-${code}`;
const boardKey = (code: string) => `album-board-${code}`;

/**
 * Shrinks an album illustration, smoothing it and then snapping every pixel
 * back to a colour of the original, so thin pictograms survive and the board
 * keeps the illustration's palette.
 */
function shrink(source: HTMLImageElement | HTMLCanvasElement) {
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
  // Fit the drawn part, so narrow signals and plates fill the board.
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
  const fit = Math.min(
    (board.width - 2) / (right - left),
    board.illustration / (bottom - top),
  );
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

/** A framed board on two legs: illustration above, code plate below. */
function boardTexture(scene: Scene, code: string) {
  const key = boardKey(code);
  if (scene.textures.exists(key)) return key;
  if (!scene.textures.exists(sourceKey(code))) return;
  const { width, height, illustration, plateTop } = board;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.fillStyle = outline;
  context.fillRect(0, 0, width, height - 1);
  context.fillRect(3, height - 1, 2, 1);
  context.fillRect(width - 5, height - 1, 2, 1);
  context.fillStyle = paper;
  context.fillRect(1, 1, width - 2, plateTop - 1);
  const image = shrink(
    scene.textures.get(sourceKey(code)).getSourceImage() as HTMLImageElement,
  );
  if (image)
    context.drawImage(
      image,
      Math.floor((width - image.width) / 2),
      1 + Math.floor((illustration - image.height) / 2),
    );
  context.fillStyle = plate;
  context.fillRect(0, plateTop, width, height - 1 - plateTop);
  context.fillStyle = lettering;
  const letters = [...code].map((char) => glyphs[char] ?? []);
  const textWidth =
    letters.reduce((sum, rows) => sum + (rows[0]?.length ?? 0) + 1, 0) - 1;
  let left = Math.floor((width - textWidth) / 2);
  for (const rows of letters) {
    for (const [row, dots] of rows.entries())
      for (const [column, dot] of [...dots].entries())
        if (dot === '1')
          context.fillRect(left + column, plateTop + 1 + row, 1, 1);
    left += (rows[0]?.length ?? 0) + 1;
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

/**
 * Boards of the Aleja znaków: an easel with the album illustration and its
 * code. The wooden frame and code plate keep them apart from road signs.
 */
export class ExhibitBoards {
  constructor(
    private readonly scene: Scene,
    private readonly world: Pick<WorldModel, 'exhibits' | 'metersPerPixel'>,
  ) {
    if (!world.exhibits.length) return;
    const { load, textures } = scene;
    for (const { code } of world.exhibits) {
      const url = signIllustrationUrl(code);
      if (url && !textures.exists(sourceKey(code)))
        load.image(sourceKey(code), url);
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
    for (const exhibit of this.world.exhibits) this.add(exhibit, scale);
  }

  private add(exhibit: Exhibit, scale: number) {
    const key = boardTexture(this.scene, exhibit.code);
    if (!key) return;
    this.scene.add
      .image(Math.round(exhibit.x * scale), Math.round(exhibit.y * scale), key)
      .setOrigin(0.5, exhibitBoard.top / (board.height * pixel))
      .setDisplaySize(board.width * pixel, board.height * pixel)
      .setDepth(6);
  }
}
