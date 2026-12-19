export const EFFECT_TILE = 128;
export const effectFrame = {
  lamp: 0,
  bike: 1,
  car: 2,
  neon: 3,
  rain: 4,
  snow: 5,
  fog: 6,
  wind: 7,
};
export const sceneDepth = {
  weatherGround: 3,
  atmosphere: 4900,
  night: 5000,
  light: 5001,
  weather: 5004,
};
/**
 * Night shading of both cameras: a navy multiply over the top view (lighter
 * with "Mniej efektów") and a translucent navy layer over the handlebar view.
 */
export const nightShade = {
  colour: 0x29366f,
  alpha: 0.64,
  reducedAlpha: 0.46,
  handlebar: '#191c46a0',
} as const;
