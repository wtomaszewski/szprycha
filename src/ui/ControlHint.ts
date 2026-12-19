import { ui } from '../core/presentation';
import type { Scheme } from '../gameplay/bicycle';
import type { ContextHint } from '../gameplay/ContextHints';
import type { InputDevice } from './DrivingControls';
import { touchSymbols } from './TouchLayout';

const storageKey = 'szprycha.controlHint.expanded';

/** Keys for controls that context hints may point at, per input device. */
const cueKeys = {
  dismount: { keyboard: 'X', touch: touchSymbols.dismount, gamepad: 'A' },
  lights: { keyboard: 'L', touch: touchSymbols.lights, gamepad: 'D ↑' },
} as const satisfies Record<string, Record<InputDevice, string>>;
const hintControls: Partial<Record<ContextHint, keyof typeof cueKeys>> = {
  'GDZIE-06': 'dismount',
  'MSC-04': 'lights',
};

/** Key from the current scheme shown next to a hint icon; touch pulses the button instead. */
export function hintKey(device: InputDevice, rule: ContextHint) {
  const control = hintControls[rule];
  return control && device !== 'touch' ? cueKeys[control][device] : undefined;
}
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
    this.list.tabIndex = 0;
    this.list.setAttribute('role', 'group');
    this.list.setAttribute('aria-label', labels.title);
    this.list.addEventListener('keydown', (event) => {
      if (event.code.startsWith('Arrow') || event.code === 'Space')
        event.stopPropagation();
    });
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

  update(
    device: InputDevice,
    scheme: Scheme,
    handlebar: boolean,
    walking: boolean,
  ) {
    const row = (key: string, label: string) => {
      const item = document.createElement('div');
      const badge = document.createElement('kbd');
      badge.textContent = key;
      item.append(badge, label);
      this.list.append(item);
    };
    this.list.replaceChildren();
    this.list.scrollTop = 0;
    for (const [key, label] of controlHintRows(
      device,
      scheme,
      handlebar,
      walking,
      this.plac,
    ))
      row(key, label);
  }
}

export function controlHintRows(
  device: InputDevice,
  scheme: Scheme,
  handlebar: boolean,
  walking: boolean,
  plac: boolean,
) {
  const rows: [string, string][] = [];
  const row = (key: string, label: string) => rows.push([key, label]);
  const key = (keyboard: string, touch: string, gamepad: string) =>
    ({ keyboard, touch, gamepad })[device];
  if (!plac) row(key('V', 'V', 'R3'), ui.settings.camera);
  if (handlebar && device === 'keyboard') row('← →', labels.lookAround);
  if (handlebar && device !== 'gamepad')
    row(device === 'keyboard' ? labels.mouse : '↔', labels.pan);
  if (scheme === 'simple') {
    row(
      key('WASD', '✥', labels.stick),
      walking ? labels.walk : labels.direction,
    );
  } else {
    row(key('W ↑', '✥ ↑', 'L ↑'), walking ? labels.walk : labels.forward);
    row(key('A D', '✥ ↔', 'L ↔'), labels.turn);
  }
  if (!walking)
    row(key(labels.space, touchSymbols.brake, 'B / RT'), ui.driving.brake);
  if (!plac)
    row(cueKeys.dismount[device], walking ? labels.mount : labels.dismount);
  if (!walking)
    row(
      key('Q E', touchSymbols.left + touchSymbols.right, 'LB RB'),
      labels.signals,
    );
  row(key('C', touchSymbols.look, 'Y'), ui.driving.look);
  if (!plac && !walking) {
    row(key('F', touchSymbols.bell, 'X'), ui.driving.bell);
    row(cueKeys.lights[device], ui.driving.lights);
  }
  row(key('Esc', 'Ⅱ', 'Start'), ui.driving.paused);
  return rows;
}
