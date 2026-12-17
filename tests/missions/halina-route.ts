import type { Waypoint } from './warsaw-routes';

export const fromKiosk: Waypoint[] = [
  { x: 1500, y: 974, walking: true },
  { x: 1480, y: 1008 },
  { x: 1130, y: 1008 },
  { x: 1130, y: 802, walking: false },
];

export const zapiekankaRoute: Waypoint[] = [
  ...fromKiosk,
  { x: 1130, y: 548, wait: 4 },
  { x: 1130, y: 548, signal: 'right', until: 'signaled' },
  { x: 1130, y: 480, signal: 'right' },
  { x: 1450, y: 480, signal: 'right' },
  { x: 1968, y: 480 },
  { x: 1968, y: 548, walking: true },
  { x: 2208, y: 548 },
  { x: 2208, y: 350 },
  { x: 2580, y: 350, walking: false },
  { x: 3174, y: 350 },
  { x: 3174, y: 480, walking: true },
  { x: 3248, y: 480 },
  { x: 3358, y: 480, walking: false, mainRed: 'zamek-W' },
  { x: 3358, y: 480, mainGreen: 'zamek-W' },
  { x: 3587, y: 480 },
  { x: 3587, y: 555, walking: true },
  { x: 3500, y: 595 },
  { x: 2880, y: 642 },
  { x: 2880, y: 1016, maxInput: 0.5, walking: false },
  { x: 2880, y: 1268 },
];
