import { ui } from '../core/presentation';
import type { TrafficEvents } from '../gameplay/TrafficEvents';

export function eventText(notice: TrafficEvents['notice']) {
  const id = notice?.id;
  return id === 'kolega_podwozka' && notice?.answered
    ? ui.trafficEvents.declined
    : id === 'polecenie_oli' && notice?.officerCleared
      ? ui.trafficEvents.olaRusza
      : id && ui.trafficEvents[id];
}
