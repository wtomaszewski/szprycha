// Pick the closer of the two integer zooms bracketing the target width.
// Below 960 physical pixels the minimum zoom takes priority over resolution.
export function artGrid(
  width: number,
  height: number,
  dpr: number,
  lite: boolean,
) {
  const px = Math.round(width * dpr);
  const py = Math.round(height * dpr);
  const target = lite ? 360 : 600;
  const lower = Math.max(2, Math.floor(px / target));
  const scale =
    px / lower - target > target - px / (lower + 1) ? lower + 1 : lower;
  const w = Math.max(1, Math.floor(px / scale));
  const h = Math.max(1, Math.floor(py / scale));
  return {
    w,
    h,
    scale,
    left: Math.floor((px - w * scale) / 2) / dpr,
    top: Math.floor((py - h * scale) / 2) / dpr,
  };
}

// A level halves the number of source texels covered by one projected pixel.
export function mipLevel(texelsPerPixel: number, last: number) {
  return Math.min(last, Math.max(0, Math.round(Math.log2(texelsPerPixel))));
}

export function spriteScale(ratio: number) {
  return 2 ** mipLevel(ratio, 4);
}
