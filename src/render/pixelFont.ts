/**
 * A tiny pixel font drawn dot by dot: capitals, digits and the letters of sign
 * codes, 5 dots tall. Polish accents add a dot row above (or a tail below).
 */
interface Glyph {
  readonly rows: readonly string[];
  /** Row of the first line relative to the cap height (accents: -1). */
  readonly top?: -1;
}

const plain = (...rows: string[]): Glyph => ({ rows });
const accented = (...rows: string[]): Glyph => ({ rows, top: -1 });

const glyphs: Readonly<Record<string, Glyph>> = {
  A: plain('010', '101', '111', '101', '101'),
  B: plain('110', '101', '110', '101', '110'),
  C: plain('011', '100', '100', '100', '011'),
  D: plain('110', '101', '101', '101', '110'),
  E: plain('111', '100', '110', '100', '111'),
  F: plain('111', '100', '110', '100', '100'),
  G: plain('011', '100', '101', '101', '011'),
  H: plain('101', '101', '111', '101', '101'),
  I: plain('111', '010', '010', '010', '111'),
  J: plain('001', '001', '001', '101', '010'),
  K: plain('101', '101', '110', '101', '101'),
  L: plain('100', '100', '100', '100', '111'),
  M: plain('10001', '11011', '10101', '10001', '10001'),
  N: plain('1001', '1101', '1011', '1001', '1001'),
  O: plain('010', '101', '101', '101', '010'),
  P: plain('110', '101', '110', '100', '100'),
  Q: plain('010', '101', '101', '110', '011'),
  R: plain('110', '101', '110', '101', '101'),
  S: plain('011', '100', '010', '001', '110'),
  T: plain('111', '010', '010', '010', '010'),
  U: plain('101', '101', '101', '101', '111'),
  V: plain('101', '101', '101', '101', '010'),
  W: plain('10001', '10001', '10101', '11011', '10001'),
  X: plain('101', '101', '010', '101', '101'),
  Y: plain('101', '101', '010', '010', '010'),
  Z: plain('111', '001', '010', '100', '111'),
  Ą: plain('010', '101', '111', '101', '101', '001'),
  Ę: plain('111', '100', '110', '100', '111', '001'),
  Ć: accented('001', '011', '100', '100', '100', '011'),
  Ł: plain('100', '110', '100', '100', '111'),
  Ń: accented('0010', '1001', '1101', '1011', '1001', '1001'),
  Ó: accented('001', '010', '101', '101', '101', '010'),
  Ś: accented('001', '011', '100', '010', '001', '110'),
  Ź: accented('001', '111', '001', '010', '100', '111'),
  Ż: accented('010', '111', '001', '010', '100', '111'),
  a: plain('000', '011', '101', '101', '011'),
  b: plain('100', '110', '101', '101', '110'),
  '-': plain('00', '00', '11', '00', '00'),
  ' ': plain('00', '00', '00', '00', '00'),
  '0': plain('111', '101', '101', '101', '111'),
  '1': plain('01', '11', '01', '01', '01'),
  '2': plain('110', '001', '010', '100', '111'),
  '3': plain('110', '001', '010', '001', '110'),
  '4': plain('101', '101', '111', '001', '001'),
  '5': plain('111', '100', '110', '001', '110'),
  '6': plain('011', '100', '110', '101', '010'),
  '7': plain('111', '001', '010', '010', '010'),
  '8': plain('010', '101', '010', '101', '010'),
  '9': plain('010', '101', '011', '001', '110'),
};

/** Whether every character of the text has a glyph. */
export function pixelFontCovers(text: string) {
  return [...text].every((char) => Object.hasOwn(glyphs, char));
}

/** Width in dots, with one empty column between letters. */
export function pixelTextWidth(text: string) {
  const chars = [...text];
  return chars.reduce(
    (width, char, i) =>
      width + (glyphs[char]?.rows[0]!.length ?? 0) + (i ? 1 : 0),
    0,
  );
}

/** Draws text with its cap height starting at `top`. */
export function drawPixelText(
  context: CanvasRenderingContext2D,
  text: string,
  left: number,
  top: number,
) {
  let x = left;
  for (const char of text) {
    const glyph = glyphs[char];
    if (!glyph) continue;
    for (const [row, dots] of glyph.rows.entries())
      for (const [column, dot] of [...dots].entries())
        if (dot === '1')
          context.fillRect(x + column, top + (glyph.top ?? 0) + row, 1, 1);
    x += glyph.rows[0]!.length + 1;
  }
}
