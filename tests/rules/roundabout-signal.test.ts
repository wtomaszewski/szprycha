import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ManeuverDetector } from '../../src/rules/detectors/MAN-01';
import { TICKS_PER_SECOND, type RiderState } from '../../src/rules/types';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { ZoneTracker } from '../../src/rules/world/ZoneTracker';
import { readContent } from '../../tools/content';

const { silnik } = (await readContent()).balans;
const world = new WorldModel(
  JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
  silnik.kafel_m,
);

function ride(signal: RiderState['signal']) {
  const detector = new ManeuverDetector(silnik.sygnalizacja_min_przed_s);
  const zones = new ZoneTracker(world);
  return (seconds: number, x: number, y: number, heading: number) => {
    const rider: RiderState = {
      id: 'player',
      pos: { x: x * world.metersPerPixel, y: y * world.metersPerPixel },
      speed: 3,
      heading,
      mode: 'riding',
      signal,
      helmet: { worn: true, fastened: true },
      ageBand: '10to15',
    };
    const tick = seconds * TICKS_PER_SECOND;
    zones.update(rider);
    detector.updateSignal(rider, tick);
    return detector.evaluate(rider, zones, tick);
  };
}

it.each(['none', 'right'] as const)(
  'gives no MAN-01 verdict on roundabout entry with signal %s',
  (signal) => {
    const step = ride(signal);
    expect(step(0, 1550, 1120, 0)).toBeUndefined();
    expect(step(2, 1664, 1120, 0)).toBeUndefined();
    expect(step(2.5, 1680, 1140, Math.PI / 2)).toBeUndefined();
    expect(step(3, 1680, 1170, Math.PI / 2)).toBeUndefined();
  },
);

it('does not count a direct transition from the inlet to the ring as a lane change', () => {
  const step = ride('none');
  expect(step(0, 1606, 1120, 0)).toBeUndefined();
  expect(step(2, 1680, 1170, Math.PI / 2)).toBeUndefined();
});

it.each([
  ['none', 'minor'],
  ['left', 'minor'],
  ['right', 'good'],
] as const)('gives MAN-01 on exit with signal %s (%s)', (signal, kind) => {
  const step = ride(signal);
  expect(step(0, 1680, 956, Math.PI / 2)).toBeUndefined();
  expect(step(2, 1680, 1040, Math.PI / 2)).toBeUndefined();
  expect(step(2.5, 1664, 1056, Math.PI)).toMatchObject({
    ruleId: 'MAN-01',
    kind,
    evidence: { direction: 'right', signal },
    feedbackKey: 'przepisy.MAN-01.feedback',
    highlight: { zoneId: 'rondo-W' },
  });
});
