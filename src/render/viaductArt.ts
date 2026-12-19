import type { Block } from './projection';

/**
 * Railway and road viaducts (#336). The deck is drawn like a 2.5D block but
 * hangs `elevation` floors above the ground, so riders pass underneath; only
 * the pillars and the embankment are solid `blocks` on the map.
 */
export const viaductParts = {
  railDeck: 'wiadukt-kolejowy',
  roadDeck: 'wiadukt-drogowy',
  pillar: 'wiadukt-filar',
  embankment: 'nasyp-obwodnicy',
} as const;
const parts: readonly string[] = Object.values(viaductParts);

export const isViaduct = (b: Pick<Block, 'landmarkId'>) =>
  parts.includes(b.landmarkId ?? '');

type Property = { name: string; value: unknown };
type MapObject = {
  name?: string;
  id?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: Property[];
};

/** Viaduct decks from the `map_decorations` layer, as raised blocks. */
export function viaductDecks(objects: readonly MapObject[]): Block[] {
  const decks: Block[] = [];
  for (const object of objects) {
    const value = (name: string) =>
      object.properties?.find((p) => p.name === name)?.value;
    if (value('kind') !== 'viaduct') continue;
    const floors = Number(value('floors') ?? 3);
    const elevation = Number(value('elevation') ?? 2);
    decks.push({
      id: object.name || String(object.id),
      x: object.x ?? 0,
      y: object.y ?? 0,
      width: object.width ?? 0,
      height: object.height ?? 0,
      floors,
      elevation: Math.max(1, Math.min(elevation, floors - 1)),
      wall: 'viaduct',
      landmarkId:
        value('deck') === 'rail'
          ? viaductParts.railDeck
          : viaductParts.roadDeck,
    });
  }
  return decks;
}

type Ctx = CanvasRenderingContext2D;
const fill = (
  ctx: Ctx,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

// Paint along the long axis; `run` gets (along, across) and swaps for N-S decks.
function oriented(ctx: Ctx, b: Block) {
  const along = b.width >= b.height;
  const length = along ? b.width : b.height;
  const span = along ? b.height : b.width;
  const run = (color: string, a: number, c: number, la: number, lc: number) =>
    along ? fill(ctx, color, a, c, la, lc) : fill(ctx, color, c, a, lc, la);
  return { length, span, run };
}

function carriageway(ctx: Ctx, b: Block, verge: number) {
  const { length, span, run } = oriented(ctx, b);
  run('#566c86', 0, verge, length, span - 2 * verge);
  for (let a = 0; a < length; a += 8)
    run(
      (a / 8) % 3 ? '#566c86' : '#5f748c',
      a,
      verge + 2,
      5,
      span - 2 * verge - 4,
    );
  // Edge lines and a dashed centre line, no lettering.
  run('#f4f4f4', 0, verge + 3, length, 1);
  run('#f4f4f4', 0, span - verge - 4, length, 1);
  for (let a = 4; a < length; a += 16) run('#f4f4f4', a, span / 2 - 1, 8, 2);
  // Crash barriers on both sides.
  for (const c of [verge - 2, span - verge]) run('#c0cbdc', 0, c, length, 2);
  for (let a = 2; a < length; a += 12)
    for (const c of [verge - 3, span - verge + 1]) run('#333c57', a, c, 2, 2);
}

/** Top view of a deck, pillar or embankment, `b.width` × `b.height`. */
export function paintViaductRoof(ctx: Ctx, b: Block) {
  const { length, span, run } = oriented(ctx, b);
  switch (b.landmarkId) {
    case viaductParts.pillar:
      fill(ctx, '#94b0c2', 0, 0, b.width, b.height);
      fill(ctx, '#c0cbdc', 0, 0, b.width, 2);
      fill(ctx, '#566c86', 0, b.height - 2, b.width, 2);
      return;
    case viaductParts.embankment:
      // Grassy slopes either side of the raised carriageway.
      run('#3e8948', 0, 0, length, span);
      for (let a = 0; a < length; a += 6) {
        run('#38b764', a, 1, 3, 5);
        run('#257179', a + 3, span - 6, 3, 5);
      }
      carriageway(ctx, b, 10);
      return;
    case viaductParts.roadDeck:
      run('#94b0c2', 0, 0, length, span);
      run('#c0cbdc', 0, 0, length, 3);
      run('#566c86', 0, span - 3, length, 3);
      carriageway(ctx, b, 6);
      return;
    default: {
      // Railway deck: parapets, ballast, sleepers and one pair of rails.
      run('#94b0c2', 0, 0, length, span);
      run('#c0cbdc', 0, 0, length, 3);
      run('#566c86', 0, span - 3, length, 3);
      run('#8b6d5c', 0, 5, length, span - 10);
      for (let a = 0; a < length; a += 3)
        run(
          (a * 7) % 5 < 2 ? '#5a3a2e' : '#a65e46',
          a,
          6 + ((a * 3) % (span - 13)),
          1,
          1,
        );
      const middle = Math.round(span / 2);
      for (let a = 1; a < length; a += 5) run('#5a3a2e', a, middle - 9, 3, 18);
      for (const c of [middle - 6, middle + 5]) {
        run('#333c57', 0, c, length, 2);
        run('#c0cbdc', 0, c, length, 1);
      }
      // Overhead line masts on the parapet, plain grey without any signs.
      for (let a = 24; a < length - 8; a += 96) {
        run('#333c57', a, 1, 3, 3);
        run('#333c57', a, span - 4, 3, 3);
        run('#566c86', a + 1, 2, 1, span - 4);
      }
    }
  }
}

/** Side face of a deck, pillar or embankment, `width` × `height` pixels. */
export function paintViaductWall(
  ctx: Ctx,
  b: Block,
  width: number,
  height: number,
  sunny: boolean,
) {
  if (b.landmarkId === viaductParts.embankment) {
    fill(ctx, '#38b764', 0, 0, width, height);
    for (let y = 4; y < height; y += 5)
      for (let x = (y * 3) % 7; x < width; x += 7)
        fill(ctx, '#3e8948', x, y, 3, 1);
    fill(ctx, '#c0cbdc', 0, 0, width, 2);
    for (let x = 1; x < width; x += 12) fill(ctx, '#333c57', x, 2, 2, 3);
    fill(ctx, '#257179', 0, height - 2, width, 2);
  } else {
    fill(ctx, '#94b0c2', 0, 0, width, height);
    fill(ctx, '#c0cbdc', 0, 0, width, 2);
    fill(ctx, '#566c86', 0, height - 2, width, 2);
    if (b.landmarkId === viaductParts.pillar) {
      fill(ctx, '#c0cbdc', 1, 2, 1, height - 4);
      fill(ctx, '#566c86', width - 2, 2, 1, height - 4);
    } else {
      // Expansion joints and a drip edge under the parapet.
      fill(ctx, '#333c57', 0, 3, width, 1);
      for (let x = 31; x < width; x += 32)
        fill(ctx, '#566c86', x, 4, 1, height - 6);
    }
  }
  if (!sunny) fill(ctx, 'rgba(26, 28, 44, 0.28)', 0, 0, width, height);
}
