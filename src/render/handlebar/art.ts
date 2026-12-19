import { type RiderLook, scooterOutfits } from '../spriteFrames';
import { drawDecal } from '../decals';
import { PixelTile } from '../PixelTile';
import type { Outfit } from '../../content/workshop';
import { framePaint, riderPaint } from '../riderGenerator';
import { symbols } from '../../../tools/signal-symbols';
import { ui } from '../../core/presentation';
import type { AgentState, SignalPhase } from '../../rules/types';

export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}
const ink = '#1a1c2c',
  dark = '#333c57',
  steel = '#94b0c2',
  white = '#f4f4f4',
  gold = '#ffcd75',
  mint = '#73eff7',
  red = '#e43b44';

function brush(c: CanvasRenderingContext2D) {
  return (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
}

export function cockpit(outfit: Outfit = {}, look: RiderLook = 0) {
  const [shade, shirt] = riderPaint[look];
  const sleeveShadow = '#' + shade.toString(16).padStart(6, '0');
  const sleeve = '#' + shirt.toString(16).padStart(6, '0');
  const paint = outfit.rama
    ? '#' + framePaint[outfit.rama].toString(16)
    : undefined;
  const c = surface(320, 66),
    box = brush(c);
  for (const mirror of [1, -1]) {
    c.save();
    c.translate(160, 0);
    c.scale(mirror, 1);
    // Brake cable, lever and the bend of the bar.
    for (let i = 0; i < 45; i++) {
      const y = 19 + Math.round(0.022 * i * i);
      box(ink, 64 - i, y, 2, 4);
      box(steel, 64 - i, y, 1, 1);
    }
    for (let i = 0; i < 90; i++) {
      const y = 23 + Math.max(0, Math.min(11, Math.floor((53 - i) / 2)));
      box(ink, i, y, 2, 12);
      box(paint ?? '#566c86', i, y + 2, 2, 7);
      box(white, i, y + 2, 2, 2);
      box(paint ?? steel, i, y + 4, 2, 2);
      if (outfit.kask === 'stripe' && i % 10 < 3) box(ink, i, y + 2, 1, 6);
      if (outfit.kask === 'dots' && i % 7 === 0) box(ink, i, y + 4, 2, 2);
      box(dark, i, y + 8, 2, 2);
    }
    for (let i = 0; i < 8; i++) {
      box(ink, 57 + i * 6, 14 - i, 8, 6);
      box(steel, 57 + i * 6, 15 - i, 7, 2);
    }
    box(ink, 54, 14, 9, 23);
    box(dark, 55, 15, 7, 19);
    box(white, 57, 17, 3, 3);
    box(ink, 63, 21, 48, 16);
    box(dark, 65, 23, 44, 11);
    for (let i = 65; i < 110; i += 4) box('#566c86', i, 23, 2, 9);
    // Sleeve and cuff, stepped outline and four separate padded fingers.
    for (let y = 34; y < 66; y++) {
      const x = 73 + Math.floor((y - 34) * 0.82),
        w = 34 + Math.floor((y - 34) * 0.36);
      box(ink, x, y, w, 1);
      box(y < 50 ? dark : sleeveShadow, x + 3, y, w - 6, 1);
      box(y < 50 ? '#566c86' : sleeve, x + 9, y, w - 15, 1);
      if (y >= 46 && y < 51) box(gold, x + 3, y, w - 6, 1);
    }
    box(ink, 68, 17, 37, 23);
    box(ink, 63, 23, 15, 13);
    box('#257179', 65, 24, 16, 10);
    box(ink, 72, 35, 30, 9);
    box('#257179', 74, 29, 25, 12);
    for (let i = 0; i < 4; i++) {
      const x = 68 + i * 9,
        y = [10, 7, 9, 13][i]!;
      box(ink, x, y, 10, 19);
      box(ink, x + 2, y - 2, 6, 2);
      box('#257179', x + 2, y, 7, 16);
      box(mint, x + 2, y + 1, 6, 7);
      box(white, x + 3, y + 1, 4, 2);
    }
    box('#257179', 70, 25, 33, 12);
    box(mint, 75, 25, 26, 10);
    box(mint, 80, 35, 19, 3);
    box(dark, 82, 27, 13, 6);
    box(gold, 84, 29, 9, 2);
    c.restore();
  }
  box(ink, 151, 35, 18, 31);
  box(paint ?? steel, 155, 37, 10, 29);
  box(dark, 157, 48, 6, 18);
  // Brass bell and striker.
  box(ink, 107, 13, 23, 14);
  box(ink, 110, 10, 17, 5);
  box(ink, 114, 7, 9, 4);
  box('#d98a5a', 109, 15, 19, 9);
  box(gold, 112, 12, 13, 9);
  box(white, 113, 14, 5, 3);
  box(ink, 105, 24, 27, 4);
  box(gold, 109, 25, 19, 1);
  box(ink, 129, 16, 6, 5);
  box(ink, 133, 12, 4, 7);
  c.translate(0, -11);
  box(ink, 139, 23, 42, 30);
  box(ink, 142, 20, 36, 35);
  box('#566c86', 142, 24, 36, 26);
  box(ink, 144, 26, 32, 21);
  box(mint, 146, 28, 28, 17);
  box(gold, 152, 49, 6, 2);
  box(red, 162, 49, 6, 2);
  if (outfit.naklejka) {
    const tile = new PixelTile(c.createImageData(14, 14));
    drawDecal(tile, outfit.naklejka, 2, 2, 2);
    c.putImageData(tile.image, 184, 30);
  }
  return c.canvas;
}

// Five rows of three bits per speedometer digit.
const digits = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 1, 1, 1],
  [7, 5, 7, 5, 7],
  [7, 5, 7, 1, 7],
];

export function instruments(
  c: CanvasRenderingContext2D,
  speed: number,
  signal: 'left' | 'right' | null,
) {
  const box = brush(c);
  c.translate(0, -11);
  c.textAlign = 'center';
  c.fillStyle = ink;
  const value = String(Math.max(0, speed));
  let left = 161 - value.length * 4;
  for (const digit of value) {
    const rows = digits[Number(digit)]!;
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 3; x++)
        if (rows[y]! & (4 >> x)) box(ink, left + x * 2, 29 + y * 2, 2, 2);
    left += 8;
  }
  c.font = '6px monospace';
  c.fillText(ui.driving.unit, 160, 44);
  if (signal) {
    c.save();
    c.translate(160, 0);
    c.scale(signal === 'left' ? 1 : -1, 1);
    c.translate(-57, 0);
    for (let i = 0; i < 8; i++) {
      box(ink, 20 + i, 34 - i, 2, 3 + 2 * i);
      if (i > 1 && i < 7) box('#a7f070', 20 + i, 36 - i, 1, 2 * i - 1);
    }
    box(ink, 28, 31, 9, 9);
    box('#a7f070', 26, 33, 9, 5);
    c.restore();
  }
}

// Rasterise contours directly on the selected grid. Each scanline uses
// integral endpoints, including for the larger wheel and foliage silhouettes.
function spriteArt(w: number, h: number, scale: number) {
  const c = surface(w * scale, h * scale);
  c.scale(scale, scale);
  const box = brush(c);
  function oval(color: string, x: number, y: number, rx: number, ry = rx) {
    for (let i = 0; i < 2 * ry * scale; i++) {
      const dy = (i + 0.5) / (ry * scale) - 1;
      const span = Math.round(rx * scale * Math.sqrt(1 - dy * dy)) / scale;
      box(color, x - span, y - ry + i / scale, span * 2, 1 / scale);
    }
  }
  return { c, box, oval };
}

export function participant(
  kind: AgentState['kind'],
  side: boolean,
  back: boolean,
  scale: number,
  outfit = 0,
  reversing = false,
) {
  if (kind === 'escooter') {
    const { jacket, helmet } = scooterOutfits[outfit]!;
    const { c, box, oval } = spriteArt(side ? 20 : 12, 24, scale);
    const x = side ? 8 : 6;
    // Deck, shoes and a single standing rider with a closed helmet strap.
    if (side) {
      box(ink, 2, 20, 16, 2);
      box(white, 4, 20, 12, 1);
      oval(ink, 3, 22, 2);
    }
    const bar = side ? 16 : x;
    oval(ink, bar, 22, 2);
    box(ink, x - 3, 13, 6, 7);
    box('#3b5dc9', x - 2, 14, 4, 5);
    box(ink, x - 4, 19, 8, 2);
    box(steel, x - 3, 19, 6, 1);
    box(ink, x - 4, 7, 8, 8);
    box('#' + jacket.toString(16), x - 3, 8, 6, 6);
    box(white, x - 2, 13, 4, 1);
    oval(ink, x, 4, 4);
    if (!back || side) {
      box('#e8c39e', x - 3, 3, 6, 4);
      for (const dx of [-3, 2]) box(ink, x + dx, 4, 1, 3);
      for (const dx of [-2, 1]) box(ink, x + dx, 4, 1, 1);
      box(steel, x - 1, 7, 2, 1);
    }
    oval('#' + helmet.toString(16), x, 2, 4, 2);
    box(white, x - 2, 1, 2, 1);
    box(dark, x - 1, 2, 2, 1);
    box(ink, bar - 1, 11, 2, 11);
    box(white, bar, 12, 1, 8);
    box(ink, side ? x : 0, 9, side ? 10 : 12, 3);
    box(white, side ? x + 1 : 1, 10, side ? 8 : 10, 1);
    box('#e8c39e', side ? bar : 1, 10, 2, 2);
    if (!side) box('#e8c39e', 9, 10, 2, 2);
    box(back && !side ? red : white, bar - 1, back && !side ? 20 : 10, 2, 1);
    return c.canvas;
  }
  const person = kind === 'pedestrian',
    bike = kind === 'cyclist';
  const long = kind === 'tram' || kind === 'bus';
  const w = person ? 12 : bike ? 26 : side ? (long ? 104 : 54) : 26;
  const { c, box, oval } = spriteArt(w, 24, scale);
  if (person || bike) {
    const x = Math.floor(w / 2);
    for (const d of [-1, 1]) {
      const leg = x + d * (bike && side ? 7 : 2);
      box(ink, leg - 2, 15, 4, 9);
      box('#3b5dc9', leg - 1, 16, 2, 6);
      if (bike && side) box(steel, leg - 1, 17, 2, 5);
    }
    oval(ink, x, 10, 5, 4);
    box(ink, x - 5, 10, 10, 7);
    box(person ? '#ef7d57' : '#38b764', x - 4, 8, 8, 8);
    oval(ink, x, 4, 4);
    box('#e8c39e', x - 3, 2, 6, 5);
    oval(bike ? gold : dark, x, back ? 4 : 3, 4, back ? 4 : 3);
    if (scale >= 2) {
      if (!back) for (const offset of [-2, 1]) box(ink, x + offset, 5, 1, 1);
      box(gold, x - 3, 14, 6, 0.5);
      for (const d of [-1, 1]) oval('#e8c39e', x + 4 * d, 15, 1, 1);
    }
    box(back ? dark : white, x - 3, 10, 6, 3);
    if (bike) {
      box(ink, x - 1, 14, 2, 10);
      box(gold, x - 6, 13, 12, 2);
    }
  } else {
    const color =
      kind === 'emergency'
        ? white
        : long
          ? '#b13e53'
          : back
            ? '#3b5dc9'
            : '#ef7d57';
    for (const x of [3, w - 9]) {
      box(ink, x, 17, 6, 7);
      box(steel, x + 2, 20, 2, 2);
    }
    const top = long ? 1 : 4;
    box(ink, 0, 11, w, 10);
    box(ink, side ? 8 : 2, top, side ? w - 16 : w - 4, 12);
    box(color, 1, 12, w - 2, 7);
    box(color, side ? 9 : 3, top + 1, side ? w - 18 : w - 6, 10);
    const start = side ? 10 : 4;
    box(dark, start, top + 2, w - start * 2, 10 - top);
    box('#41a6f6', start, top + 2, w - start * 2, 7 - top);
    box(mint, start, top + 2, w - start * 2, 1);
    if (side)
      for (let x = 14; x < w - 10; x += 10) box(ink, x, top + 2, 2, 10 - top);
    box(dark, 2, 17, w - 4, 2);
    for (const x of [2, w - 7])
      box(reversing && (back || side) ? white : back ? red : gold, x, 13, 5, 3);
    if (side) {
      for (const x of [6, w - 6]) {
        oval(ink, x, 20, 4);
        oval(steel, x, 20, 2);
        oval(dark, x, 20, 1);
      }
    } else box(white, 10, 16, 6, 2);
    if (scale >= 2) {
      box('#ffffff88', 1, 12, w - 2, 0.5);
      box(steel, 2, 19, w - 4, 0.5);
      for (let x = start + 2; x < w - start - 4; x += 10) {
        for (let i = 0; i < 4 * scale; i++)
          box('#ffffff88', x + i / scale, top + 6 - i / scale, 1, 1 / scale);
      }
      if (!side) {
        box(ink, 9, 13, 8, 2);
        box(steel, 10, 13.5, 6, 0.5);
        for (const x of [2, w - 7]) box(white, x + 0.5, 13.5, 3, 0.5);
      }
    }
    if (kind === 'emergency') box('#41a6f6', w / 2 - 5, 1, 10, 3);
  }
  return c.canvas;
}

function mark(
  box: ReturnType<typeof brush>,
  x: number,
  y: number,
  symbol: keyof typeof symbols,
  color: string,
  scale = 1,
) {
  for (const [dx, dy, w, h] of symbols[symbol])
    box(color, x + dx * scale, y + dy * scale, w * scale, h * scale);
}

export function signalFace(
  phase: SignalPhase,
  arrow: 'left' | 'right' | undefined,
  scale: number,
  colorblind = false,
) {
  const { c, box, oval } = spriteArt(20, 30, scale);
  box(ink, 1, 0, 11, 30);
  box(dark, 2, 1, 9, 28);
  const lamps = [
    phase === 'red' || phase === 'red-yellow' || phase === 'arrow',
    phase === 'yellow' || phase === 'red-yellow',
    phase === 'green' || phase === 'flashing-green',
  ];
  for (let i = 0; i < 3; i++) {
    const color = lamps[i] ? [red, gold, '#a7f070'][i]! : ink;
    oval(ink, 6, 6 + i * 9, 4);
    if (colorblind && lamps[i] && i === 2) {
      mark(box, 6, 24, 'boldRing', color);
      continue;
    }
    oval(color, 6, 6 + i * 9, colorblind && lamps[i] ? 4 : 3);
    if (colorblind && lamps[i])
      mark(box, 6, 6 + i * 9, i === 0 ? 'red' : 'yellow', ink);
    else if (scale >= 2 && lamps[i]) oval(white, 5, 5 + i * 9, 1, 0.5);
  }
  if (arrow && phase === 'arrow') {
    box(ink, 12, 20, 8, 9);
    if (colorblind) {
      box('#a7f070', 12, 20, 8, 9);
      mark(box, 16, 24, arrow, ink);
      return c.canvas;
    }
    box('#a7f070', 13, 24, 6, 1);
    const x = arrow === 'left' ? 14 : 17;
    box('#a7f070', x, 23, 1, 3);
    box('#a7f070', 15, 22, 2, 1);
    box('#a7f070', 15, 26, 2, 1);
  }
  return c.canvas;
}

export function tree(scale: number) {
  const { c, box, oval } = spriteArt(32, 44, scale);
  box('#5a3a2e', 14, 17, 4, 27);
  box('#b86f50', 15, 28, 2, 15);
  for (let i = 0; i < 8 * scale; i++) {
    const d = i / scale;
    box('#5a3a2e', 14 - d, 34 - d, 2, 1 / scale);
    box('#5a3a2e', 16 + d, 32 - d, 2, 1 / scale);
  }
  for (const [x, y, r] of [
    [16, 13, 10],
    [9, 17, 8],
    [24, 18, 8],
    [17, 22, 9],
    [7, 23, 7],
    [24, 24, 6],
    [16, 8, 8],
    [9, 12, 6],
    [21, 14, 7],
    [14, 19, 6],
  ] as const) {
    oval('#257179', x, y + 1, r, r - 1);
    oval('#38b764', x, y - 1, r - 1, r - 2);
    oval('#79d565', x - 1, y - 3, r - 3, 2);
    oval('#a7f070', x - 2, y - 4, 2, 1);
    if (scale >= 2) {
      oval('#a7f070', x + 1, y - 3, 1, 1);
      oval('#257179', x + 2, y, 1, 0.5);
      oval('#257179', x, y + 1, 0.5, 0.5);
    }
  }
  return c.canvas;
}

// Map decorations seen from the saddle: front views of the same scenery
// that MapDecorations draws from above.
export function playgroundSprite(scale: number) {
  const { c, box } = spriteArt(64, 28, scale);
  // Swing frame on the left, with two seats.
  box(dark, 2, 6, 2, 22);
  box(dark, 24, 6, 2, 22);
  box(steel, 2, 5, 24, 2);
  for (const x of [8, 17]) {
    box(steel, x, 7, 1, 13);
    box(steel, x + 3, 7, 1, 13);
    box(gold, x - 1, 20, 6, 2);
  }
  // Slide with a ladder and a little roof.
  box(ink, 32, 8, 12, 2);
  box('#41a6f6', 33, 10, 10, 8);
  box(red, 31, 4, 14, 4);
  box(dark, 32, 18, 2, 10);
  box(dark, 42, 18, 2, 10);
  for (let y = 12; y < 28; y += 4) box(steel, 30, y, 3, 1);
  for (let i = 0; i < 14; i++) box('#ef7d57', 44 + i, 12 + i, 2, 3);
  // Sandpit edge and a low white fence in front.
  box('#b86f50', 46, 24, 16, 3);
  box('#f0dca8', 47, 24, 14, 1);
  for (let x = 0; x < 64; x += 5) box(white, x, 23, 1, 5);
  box(white, 0, 24, 64, 1);
  return c.canvas;
}

export function stageSprite(scale: number) {
  const { c, box, oval } = spriteArt(48, 34, scale);
  box(ink, 0, 0, 48, 4);
  box('#566c86', 1, 1, 46, 2);
  for (const [i, color] of ['#ff77a8', mint, gold, '#a7f070'].entries())
    box(color, 6 + i * 11, 4, 4, 2);
  box(ink, 0, 0, 3, 34);
  box(ink, 45, 0, 3, 34);
  box(dark, 3, 4, 42, 20);
  box('#29366f', 4, 5, 40, 18);
  // Drums, a microphone and two speakers on the deck.
  oval(white, 17, 19, 4, 3);
  oval(steel, 17, 19, 2, 1);
  oval(gold, 11, 14, 2, 1);
  oval(gold, 23, 14, 2, 1);
  box(ink, 31, 11, 1, 12);
  box(steel, 30, 10, 3, 2);
  for (const x of [5, 37]) {
    box(ink, x, 13, 6, 10);
    oval('#566c86', x + 3, 16, 2);
    oval('#566c86', x + 3, 20, 1.5);
  }
  box('#b86f50', 3, 23, 42, 3);
  box('#5a3a2e', 3, 26, 42, 8);
  box(steel, 20, 28, 8, 2);
  box(steel, 20, 31, 8, 2);
  return c.canvas;
}

const youthJackets = [
  '#ef7d57',
  '#41a6f6',
  '#a7f070',
  '#b13e53',
  gold,
  '#5d275d',
];
export function youthSprite(scale: number, variant: number) {
  const { c, box, oval } = spriteArt(30, 14, scale);
  box(variant % 2 ? '#3b5dc9' : '#b13e53', 2, 11, 26, 3);
  const count = 3 + (variant % 2);
  for (let i = 0; i < count; i++) {
    const x = 4 + Math.round((22 * i) / (count - 1));
    box(ink, x - 3, 5, 6, 7);
    box(youthJackets[(variant + i * 2) % youthJackets.length]!, x - 2, 6, 4, 5);
    oval(ink, x, 3, 3);
    box('#e8c39e', x - 2, 2, 4, 3);
    box(i % 2 ? '#5a3a2e' : ink, x - 2, 0.5, 4, 1.5);
  }
  if (variant % 2 === 0) {
    oval('#b86f50', 6, 10, 3, 2);
    box('#5a3a2e', 6, 9, 7, 1);
  }
  return c.canvas;
}

// The album plate loses its one-pixel strokes when projected at a distance.
export function bicyclePlate() {
  const c = surface(32, 18);
  const box = brush(c);
  box(ink, 0, 0, 32, 18);
  box(white, 1, 1, 30, 16);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  for (const x of [9, 23]) {
    c.beginPath();
    c.arc(x, 11, 4, 0, 2 * Math.PI);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(9, 11);
  c.lineTo(13, 5);
  c.lineTo(16, 11);
  c.closePath();
  c.moveTo(16, 11);
  c.lineTo(21, 6);
  c.lineTo(13, 6);
  c.moveTo(23, 11);
  c.lineTo(20, 3);
  c.lineTo(24, 3);
  c.stroke();
  box(ink, 10, 3, 5, 2);
  return c.canvas;
}

// Additional sign faces without an album miniature.
export function streetSign(code: string) {
  const c = surface(40, 40),
    box = brush(c);
  const line = (
    color: string,
    x: number,
    y: number,
    u: number,
    v: number,
    width = 2,
  ) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  if (code === 'C-12') {
    c.translate(20, 20);
    c.fillStyle = '#3b5dc9';
    c.beginPath();
    c.arc(0, 0, 19, 0, 2 * Math.PI);
    c.fill();
    c.strokeStyle = white;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 10, 0, 2 * Math.PI);
    c.stroke();
    for (let i = 0; i < 3; i++) {
      line(white, 10, -3, 6, 2);
      line(white, 10, -3, 14, 1);
      c.rotate((Math.PI * 2) / 3);
    }
  } else if (code === 'G-3') {
    for (const d of [1, -1]) {
      line(white, 2, 20 - 10 * d, 38, 20 + 10 * d, 6);
      line(red, 3, 20 - 10 * d, 37, 20 + 10 * d, 3);
    }
  } else if (code === 'G-1a') {
    box(white, 13, 0, 14, 40);
    for (let i = 0; i < 3; i++) line(red, 14, 12 + 12 * i, 26, 4 + 12 * i, 4);
  } else if (code.startsWith('A-')) {
    c.beginPath();
    c.moveTo(20, 3);
    c.lineTo(3, 35);
    c.lineTo(37, 35);
    c.closePath();
    c.fillStyle = gold;
    c.fill();
    c.strokeStyle = red;
    c.lineWidth = 3;
    c.stroke();
    if (code === 'A-11a') {
      box(ink, 10, 27, 20, 2);
      box(ink, 15, 24, 10, 3);
      box(ink, 17, 22, 6, 3);
    } else if (code === 'A-9') {
      box(ink, 12, 24, 16, 2);
      box(ink, 12, 28, 16, 2);
      for (let x = 14; x < 28; x += 4) box(ink, x, 21, 2, 11);
    } else {
      box(ink, 12, 24, 15, 5);
      box(ink, 21, 19, 5, 7);
      box(ink, 14, 20, 3, 6);
      box(ink, 13, 30, 4, 2);
      box(ink, 21, 30, 4, 2);
    }
  } else if (code === 'D-46' || code === 'D-47') {
    box(white, 0, 9, 40, 22);
    c.fillStyle = ink;
    c.font = 'bold 8px sans-serif';
    c.textAlign = 'center';
    ui.driving.internalRoadSign
      .split(' ')
      .forEach((word, i) => c.fillText(word, 20, 18 + i * 9, 38));
    if (code === 'D-47') line(red, 1, 29, 39, 11);
  } else {
    box(white, 0, 0, 40, 40);
    box('#3b5dc9', 2, 2, 36, 36);
    if (code === 'D-17') {
      box(white, 6, 5, 28, 30);
      box(ink, 10, 12, 20, 15);
      box(white, 12, 14, 16, 6);
      box(ink, 13, 27, 3, 3);
      box(ink, 24, 27, 3, 3);
    } else if (code === 'D-6a') {
      c.fillStyle = white;
      c.beginPath();
      c.moveTo(20, 4);
      c.lineTo(4, 34);
      c.lineTo(36, 34);
      c.fill();
      for (const x of [14, 26]) {
        c.strokeStyle = ink;
        c.beginPath();
        c.arc(x, 27, 4, 0, 2 * Math.PI);
        c.stroke();
        line(ink, x, 27, 20, 20);
      }
    } else {
      box(white, 7, 20, 11, 7);
      box(white, 9, 17, 7, 5);
      box(white, 21, 13, 12, 15);
      box(white, 10, 8, 4, 4);
      line(white, 12, 12, 10, 16);
      if (code === 'D-41') {
        line(white, 1, 39, 39, 1, 8);
        line(red, 1, 39, 39, 1, 4);
      }
    }
  }
  return c.canvas;
}

export function crossingFace(
  phase: SignalPhase,
  pedestrian: boolean,
  scale: number,
  colorblind = false,
) {
  const { c, box, oval } = spriteArt(20, 20, scale);
  const color = phase === 'red' ? red : '#a7f070';
  box(ink, 0, 0, 20, 20);
  if (phase === 'off') return c.canvas;
  if (colorblind) {
    mark(
      box,
      10,
      6,
      phase === 'red' || phase === 'flashing-green' ? phase : 'green',
      white,
      2,
    );
    c.translate(6, 12);
    c.scale(0.4, 0.4);
  }
  if (pedestrian) {
    oval(color, 10, 4, 2);
    box(color, 8, 7, 4, 7);
    box(color, 4, 8, 12, 2);
    box(color, 6, 13, 3, 5);
    box(color, 11, 13, 3, 5);
  } else {
    c.strokeStyle = color;
    c.lineWidth = 2;
    for (const x of [5, 15]) {
      c.beginPath();
      c.arc(x, 13, 3, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x, 13);
      c.lineTo(10, 6);
      c.stroke();
    }
    box(color, 8, 5, 5, 2);
  }
  return c.canvas;
}

// Downsample opaque art once. Each 2:1 draw averages four neighbours, while
// rendering only needs a single packed colour lookup at the selected level.
export function mipmaps(
  c: CanvasRenderingContext2D,
  density: number,
  last: number,
) {
  const levels = [];
  for (let i = 0; i <= last; i++) {
    const { width, height } = c.canvas;
    const pixels = new Uint32Array(
      c.getImageData(0, 0, width, height).data.buffer,
    );
    levels.push({ width, height, density, pixels });
    if (i === last) break;
    const next = surface(width / 2, height / 2);
    next.imageSmoothingEnabled = true;
    next.drawImage(c.canvas, 0, 0, width / 2, height / 2);
    c = next;
    density /= 2;
  }
  return levels;
}

// One 2 m bay by one 3 m storey, shared across every floor of this material.
// At 256 texels/m even a 1:1 view from half a metre stays below 4 px/texel.
export const facadeDensity = 256;
export function facade(material: string | undefined, shade: boolean) {
  if (material === 'viaduct' || material === 'embankment') {
    // Plain surfaces keep a quarter of the texels: 0.1 MB instead of 1.6 MB.
    const plain = surface(facadeDensity / 2, (3 * facadeDensity) / 4);
    plain.scale(facadeDensity / 256, facadeDensity / 256);
    const paint = brush(plain);
    structureFace(paint, material === 'embankment');
    if (shade) paint('#29366f44', 0, 0, 128, 192);
    return mipmaps(plain, facadeDensity / 4, 2);
  }
  const c = surface(2 * facadeDensity, 3 * facadeDensity);
  const box = brush(c);
  c.scale(facadeDensity / 64, facadeDensity / 64);
  const brick = material === 'brick';
  const base = brick
    ? '#b65b49'
    : material === 'glass'
      ? '#53a5bc'
      : material === 'sand'
        ? '#e8c39e'
        : '#f0dca8';
  box(base, 0, 0, 128, 192);
  const course = brick ? 8 : 24;
  for (let y = 0; y < 192; y += course) {
    box('#1a1c2c26', 0, y, 128, 1);
    box('#ffffff24', 0, y + 1, 128, 1);
    const length = course * 2;
    for (let x = ((y / course) % 2) * course - length; x < 128; x += length) {
      box('#1a1c2c29', x, y, 1, course);
      if (brick) {
        const tint = (x + length) * 7 + y * 13;
        box(
          tint % 5 < 2 ? '#ffcd751c' : '#5a3a2e19',
          x + 1,
          y + 2,
          length - 1,
          course - 2,
        );
        box('#ffcd7555', x + 2, y + 2, 3 + (tint % 9), 0.5);
      }
    }
  }
  // Cornice, recessed lintel and stepped stone surround.
  box(dark, 0, 0, 128, 4);
  box('#fff1cd', 0, 4, 128, 4);
  box('#b89b83', 0, 8, 128, 3);
  box('#1a1c2c40', 0, 11, 128, 5);
  box('#1a1c2c44', 22, 40, 89, 126);
  box('#f0dca8', 20, 38, 88, 120);
  box('#fff1cd', 17, 34, 94, 5);
  box('#8b6d5c', 20, 39, 88, 3);
  box('#b89b83', 23, 46, 82, 110);
  box(dark, 26, 48, 76, 108);
  for (const x of [30, 66]) {
    for (const [y, h] of [
      [53, 31],
      [89, 62],
    ] as const) {
      box('#566c86', x, y, 32, h);
      box('#80b5cb', x, y, 32, h * 0.5);
      box('#a0cede', x, y, 32, 8);
      // Reflections of the opposite skyline, with stepped glints in the glass.
      for (let i = 0; i < 8; i++) {
        const rise = (i * 17 + x + y) % 9;
        box('#566c86', x + i * 4, y + Math.floor(h / 2) - rise, 4, rise + 1);
      }
      for (let i = 0; i < 16; i++) {
        box('#ffffff55', x + 2 + i, y + 18 - i, 1, 5);
        box('#ffffff55', x + 11 + i, y + 18 - i, 1, 1);
      }
      box('#29366f66', x, y, 32, 3);
      box('#29366f66', x, y + 3, 2, h - 3);
      box(steel, x, y + h, 32, 1);
    }
    box('#c0cbdc', x - 1, 152, 34, 1);
  }
  box('#1a1c2c55', 17, 162, 94, 7);
  box('#8b6d5c', 16, 159, 96, 5);
  box(white, 15, 155, 98, 4);
  box('#c0cbdc', 15, 159, 98, 2);
  if (shade) box('#29366f44', 0, 0, 128, 192);
  return mipmaps(c, facadeDensity, 4);
}

// Bare concrete of a viaduct beam or pillar, or the grassy embankment slope
// with its crash barrier (#336). No lettering, logos or operator colours.
function structureFace(box: ReturnType<typeof brush>, embankment: boolean) {
  if (embankment) {
    box('#38b764', 0, 0, 128, 192);
    for (let y = 30; y < 192; y += 14)
      for (let x = (y * 5) % 22; x < 128; x += 22) {
        box('#3e8948', x, y, 10, 3);
        box('#a7f070', x + 2, y - 2, 3, 2);
      }
    box('#c0cbdc', 0, 6, 128, 8);
    box('#94b0c2', 0, 12, 128, 2);
    for (const x of [10, 74]) box(dark, x, 14, 6, 18);
    return;
  }
  box(steel, 0, 0, 128, 192);
  box('#c0cbdc', 0, 0, 128, 18);
  box('#566c86', 0, 18, 128, 5);
  for (let y = 40; y < 192; y += 36) box('#c2c3c7', 0, y, 128, 2);
  for (const x of [0, 64]) box('#566c86', x, 23, 2, 169);
  for (let x = 6; x < 128; x += 26)
    box('#566c8640', x, 24, 3, 40 + ((x * 7) % 50));
  box(dark, 0, 184, 128, 8);
}
