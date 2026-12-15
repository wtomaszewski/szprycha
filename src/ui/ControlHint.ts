import { ui } from '../core/presentation';
import type { Scheme } from '../gameplay/bicycle';
import type { InputDevice } from './DrivingControls';
import { touchSymbols } from './TouchLayout';

const storageKey = 'szprycha.controlHint.expanded';
const labels = ui.controlHint;

export class ControlHint {
  readonly root = document.createElement('aside');
  private readonly list = document.createElement('div');

  constructor(private readonly plac: boolean) {
    this.root.className = 'control-hint';
    this.root.setAttribute('aria-label', labels.title);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', labels.title);
    toggle.setAttribute('aria-controls', 'control-hint-list');
    this.list.id = 'control-hint-list';
    this.root.append(toggle, this.list);
    const expand = (open: boolean) => {
      this.list.hidden = !open;
      toggle.textContent = labels.title + (open ? ' −' : ' +');
      toggle.setAttribute('aria-expanded', String(open));
    };
    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      /* Storage may be disabled. */
    }
    expand(saved !== 'false');
    toggle.addEventListener('click', () => {
      expand(Boolean(this.list.hidden));
      try {
        localStorage.setItem(storageKey, String(!this.list.hidden));
      } catch {
        /* Keep the choice for this ride. */
      }
    });
  }

  update(device: InputDevice, scheme: Scheme, handlebar: boolean) {
    const row = (key: string, label: string) => {
      const item = document.createElement('div');
      const badge = document.createElement('kbd');
      badge.textContent = key;
      item.append(badge, label);
      this.list.append(item);
    };
    const key = (keyboard: string, touch: string, gamepad: string) =>
      ({ keyboard, touch, gamepad })[device];
    this.list.replaceChildren();
    this.list.scrollTop = 0;
    if (!this.plac) row(key('V', 'V', 'R3'), ui.settings.camera);
    if (handlebar)
      row('← →', device === 'keyboard' ? labels.lookAround : labels.pan);
    if (scheme === 'simple') {
      row(key('WASD', '✥', labels.stick), labels.direction);
    } else {
      row(key('W ↑', '✥ ↑', 'L ↑'), labels.forward);
      row(key('A D', '✥ ↔', 'L ↔'), labels.turn);
    }
    row(key(labels.space, touchSymbols.brake, 'B / RT'), ui.driving.brake);
    row(
      key('Q E', touchSymbols.left + touchSymbols.right, 'LB RB'),
      labels.signals,
    );
    row(key('C', touchSymbols.look, 'Y'), ui.driving.look);
    if (!this.plac) {
      row(key('F', touchSymbols.bell, 'X'), ui.driving.bell);
      row(key('L', touchSymbols.lights, 'D ↑'), ui.driving.lights);
    }
    row(key('Esc', 'Ⅱ', 'Start'), ui.driving.paused);
  }
}
