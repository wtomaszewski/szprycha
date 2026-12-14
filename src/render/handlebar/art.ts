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

export function cockpit() {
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
      box('#566c86', i, y + 2, 2, 7);
      box(white, i, y + 2, 2, 2);
      box(steel, i, y + 4, 2, 2);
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
      box(y < 50 ? dark : '#b13e53', x + 3, y, w - 6, 1);
      box(y < 50 ? '#566c86' : '#ef7d57', x + 9, y, w - 15, 1);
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
  box(steel, 155, 37, 10, 29);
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
  return c.canvas;
}

export function instruments(
  c: CanvasRenderingContext2D,
  speed: number,
  signal: 'left' | 'right' | null,
) {
  const box = brush(c);
  c.translate(0, -11);
  c.textAlign = 'center';
  c.fillStyle = ink;
  c.font = 'bold 11px monospace';
  c.fillText(String(speed), 160, 38);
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

export function participant(
  kind: AgentState['kind'],
  side: boolean,
  back: boolean,
) {
  const person = kind === 'pedestrian',
    bike = kind === 'cyclist';
  const long = kind === 'tram' || kind === 'bus';
  const w = person ? 12 : bike ? 26 : side ? (long ? 104 : 54) : 26;
  const c = surface(w, 24),
    box = brush(c);
  if (person || bike) {
    const x = Math.floor(w / 2);
    for (const d of [-1, 1]) {
      const leg = x + d * (bike && side ? 7 : 2);
      box(ink, leg - 2, 15, 4, 9);
      box('#3b5dc9', leg - 1, 16, 2, 6);
      if (bike && side) box(steel, leg - 1, 17, 2, 5);
    }
    box(ink, x - 5, 7, 10, 10);
    box(person ? '#ef7d57' : '#38b764', x - 4, 8, 8, 8);
    box(ink, x - 4, 0, 8, 8);
    box('#e8c39e', x - 3, 2, 6, 5);
    box(bike ? gold : dark, x - 4, 1, 8, back ? 6 : 3);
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
    for (const x of [2, w - 7]) box(back ? red : gold, x, 13, 5, 3);
    if (!side) box(white, 10, 16, 6, 2);
    if (kind === 'emergency') box('#41a6f6', w / 2 - 5, 1, 10, 3);
  }
  return c.canvas;
}

export function signalFace(phase: SignalPhase, arrow?: 'left' | 'right') {
  const c = surface(20, 30),
    box = brush(c);
  box(ink, 1, 0, 11, 30);
  box(dark, 2, 1, 9, 28);
  const lamps = [
    phase === 'red' || phase === 'red-yellow' || phase === 'arrow',
    phase === 'yellow' || phase === 'red-yellow',
    phase === 'green' || phase === 'flashing-green',
  ];
  for (let i = 0; i < 3; i++) {
    const color = lamps[i] ? [red, gold, '#a7f070'][i]! : ink;
    box(color, 3, 3 + i * 9, 7, 5);
    box(color, 4, 2 + i * 9, 5, 7);
  }
  if (arrow && phase === 'arrow') {
    box(ink, 12, 20, 8, 9);
    box('#a7f070', 13, 24, 6, 1);
    const x = arrow === 'left' ? 14 : 17;
    box('#a7f070', x, 23, 1, 3);
    box('#a7f070', 15, 22, 2, 1);
    box('#a7f070', 15, 26, 2, 1);
  }
  return c.canvas;
}

export function tree() {
  const c = surface(32, 44),
    box = brush(c);
  box('#5a3a2e', 14, 14, 4, 30);
  for (const [x, y, w] of [
    [4, 10, 23],
    [9, 1, 16],
    [0, 17, 18],
    [17, 14, 15],
    [9, 19, 16],
  ] as const) {
    box('#257179', x, y + 3, w, 13);
    box('#38b764', x + 1, y + 1, w - 3, 11);
    box('#a7f070', x + 3, y, w - 7, 4);
  }
  return c.canvas;
}

// Additional sign faces on the Warsaw map that don't have an album miniature.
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
      if (code === 'D-41') line(red, 1, 39, 39, 1, 4);
    }
  }
  return c.canvas;
}

export function crossingFace(phase: SignalPhase, pedestrian: boolean) {
  const c = surface(20, 20),
    box = brush(c);
  const color = phase === 'red' ? red : '#a7f070';
  box(ink, 0, 0, 20, 20);
  if (phase === 'off') return c.canvas;
  if (pedestrian) {
    box(color, 8, 2, 4, 4);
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
