import { translate, ui } from '../core/presentation';
import type { TrafficEvents } from '../gameplay/TrafficEvents';

export function eventText(notice: TrafficEvents['notice']) {
  if (notice?.messageKey) return translate(notice.messageKey);
  const id = notice?.id;
  return id === 'polecenie_oli' && notice?.officerCleared
    ? ui.trafficEvents.olaRusza
    : id && ui.trafficEvents[id];
}
