import { propIds } from '../gameplay/TrafficEvents.ts';

export const streetFrameSize = 192;
export const streetFrames = {
  works: 0,
  carriage: 1,
  pigeon: 2,
  sign: 3,
  peacock: 4,
  fans: 5,
};

// Width and height in metres. Workers and equipment share the barrier's footprint.
export const streetSprites = (
  [
    ['roboty_drogowe', 'works', 3.3, 2.1],
    ['dorozka', 'carriage', 3.6, 2.4],
    ['ptaki_na_sciezce', 'pigeon', 0.55, 0.45],
    ['A-14', 'sign', 1.65, 1.9],
    ['pigeon-left', 'pigeon', 0.55, 0.45],
    ['pigeon-right', 'pigeon', 0.55, 0.45],
    ['peacock', 'peacock', 1.3, 1.25],
    ['park-left', 'peacock', 1.3, 1.25],
    ['park-right', 'peacock', 1.3, 1.25],
    ['fans-north', 'fans', 2.4, 1.4],
    ['fans-south', 'fans', 2.4, 1.4],
  ] as const
).map(([id, frame, width, height]) => ({
  index: propIds.indexOf(id),
  frame: streetFrames[frame],
  width,
  height,
}));
