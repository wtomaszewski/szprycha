import { ui } from '../core/presentation';
import type { TrafficEvents } from '../gameplay/TrafficEvents';

export class TrafficEventNotice {
  private readonly root = document.createElement('section');
  private readonly text = document.createElement('p');
  private readonly action = document.createElement('button');
  private displayed?: string;

  constructor(parent: HTMLElement, respond: () => void) {
    this.root.className = 'traffic-event';
    this.text.setAttribute('role', 'status');
    this.action.type = 'button';
    this.action.textContent = ui.trafficEvents.decline;
    this.action.addEventListener('click', respond);
    this.root.append(this.text, this.action);
    this.root.hidden = true;
    parent.append(this.root);
  }

  update(notice: TrafficEvents['notice']) {
    const id = notice?.id;
    const text =
      id === 'kolega_podwozka' && notice?.answered
        ? ui.trafficEvents.declined
        : id === 'polecenie_oli' && notice?.officerCleared
          ? ui.trafficEvents.olaRusza
          : id && ui.trafficEvents[id];
    if (this.displayed !== text) {
      this.text.textContent = text ?? '';
      this.displayed = text;
    }
    if (this.root.hidden === Boolean(notice)) this.root.hidden = !notice;
    const offer = id === 'kolega_podwozka';
    const hidden = !notice || notice.answered || !offer;
    if (this.action.hidden !== hidden) this.action.hidden = hidden;
  }
}
