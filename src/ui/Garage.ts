import kazik from '../../assets/generated/portraits/pan_kazik.png?url';
import { audio } from '../audio/GameAudio';
import { localizedVoiceLine, ruleFeedbackLine } from '../audio/voiceLines';
import type { GameContent } from '../content/schemas';
import { missionClock, translate, ui } from '../core/presentation';
import type { ProgressStore } from '../core/progressStore';
import {
  parts,
  type Action,
  type Inspection,
  type Part,
} from '../gameplay/garage/Inspection';
import { recordInspection } from '../gameplay/garage/progress';
import { garageArt, pins } from '../render/workshopArt';
import { inspectionLabels } from './inspectionLabels';
import type { Verdict } from '../rules/types';

const labels = ui.garage;

function button(text: string, click: () => void) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = text;
  node.onclick = click;
  return node;
}

export function showGarage(
  parent: HTMLElement,
  store: ProgressStore,
  content: GameContent,
  inspection: Inspection,
  mission?: {
    tryDeparture: () => boolean;
    finish: () => void;
    exit: () => void;
  },
) {
  const { profile } = store;
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog garage';
  dialog.setAttribute('aria-label', labels.title);
  const title = document.createElement('h2');
  title.textContent = labels.title;
  const header = document.createElement('header');
  const close = button(mission ? ui.driving.menu : labels.back, () =>
    dialog.close(),
  );
  header.append(title, close);

  const board = document.createElement('div');
  board.className = 'garage-board';
  const picture = document.createElement('canvas');
  picture.setAttribute('aria-hidden', 'true');
  board.append(picture);

  const message = document.createElement('div');
  message.className = 'garage-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-atomic', 'true');
  const portrait = document.createElement('span');
  portrait.className = 'dialogue-portrait';
  portrait.style.backgroundImage = `url("${kazik}")`;
  const line = document.createElement('span');
  message.append(portrait, line);
  function say(key: 'intro' | 'good' | 'ready') {
    message.classList.remove('garage-error');
    if (line.textContent === labels[key]) return;
    line.textContent = labels[key];
    audio.read('lesson', localizedVoiceLine(`garage.${key}`));
  }

  const legend = document.createElement('ol');
  legend.setAttribute('aria-hidden', 'true');
  for (const part of parts) {
    const item = document.createElement('li');
    item.textContent = labels.parts[part].name;
    legend.append(item);
  }

  const details = document.createElement('div');
  details.className = 'garage-details';
  const description = document.createElement('div');
  description.id = 'garage-part';
  const choices = document.createElement('div');
  details.append(description, choices);

  const count = document.createElement('strong');
  const depart = button(mission ? labels.depart : labels.finish, () => {
    const error = inspection.departureError();
    const finished = mission ? mission.tryDeparture() : !error;
    if (!finished && error) {
      select(error.evidence.part);
      explain(error);
      return;
    }
    if (error) recordInspection(store, content.balans.mastery, error);
    dialog.close('done');
    mission?.finish();
  });
  const targets = new Map<Part, HTMLButtonElement>();
  const partLabel = inspectionLabels(inspection);
  function draw() {
    garageArt(
      picture,
      profile.avatarId,
      profile.workshop.equipped,
      inspection,
      profile.riderLook,
    );
    count.textContent = translate('garage.count', {
      done: String(parts.length - inspection.remaining),
    });
    for (const [part, target] of targets) {
      target.disabled = inspection.status(part) === 'checked';
      legend.children[parts.indexOf(part)]!.classList.toggle(
        'checked',
        target.disabled,
      );
      target.setAttribute('aria-label', partLabel(part));
    }
  }

  function explain(error: Verdict) {
    message.classList.add('garage-error');
    recordInspection(store, content.balans.mastery, error);
    const rule = content.przepisy.przepisy.find(
      ({ id }) => id === error.ruleId,
    )!;
    const hint =
      error.kind === 'major'
        ? labels.blocked
        : error.evidence.action === 'depart'
          ? labels.skipped
          : labels.wrong;
    const explanation = `${hint} · ${rule.dla_dziecka}`;
    if (line.textContent === explanation) return;
    line.textContent = explanation;
    audio.read('lesson', ruleFeedbackLine(error.feedbackKey, rule.feedback));
  }

  function select(part: Part) {
    const text = labels.parts[part];
    const state = inspection.status(part);
    if (state === 'checked') return;
    if (message.classList.contains('garage-error')) {
      line.textContent = labels.intro;
      message.classList.remove('garage-error');
      audio.stopReading('lesson');
    }
    legend.hidden = true;
    for (const [id, target] of targets)
      target.setAttribute('aria-pressed', String(id === part));
    description.textContent = partLabel(part);
    choices.replaceChildren();
    function option(action: Action, label: string) {
      const choice = button(label, () => {
        const verdict = inspection.inspect(part, action);
        if (!verdict) return;
        if (verdict.kind !== 'good') {
          explain(verdict);
          return;
        }
        recordInspection(store, content.balans.mastery, verdict);
        say(inspection.remaining ? 'good' : 'ready');
        targets.get(part)!.setAttribute('aria-pressed', 'false');
        legend.hidden = false;
        description.textContent = '';
        choices.replaceChildren();
        draw();
        const next = [...targets.values()].find((target) => !target.disabled);
        (next ?? depart).focus();
      });
      choice.setAttribute('aria-describedby', description.id);
      choices.append(choice);
    }
    option('leave', labels.leave);
    if (part === 'reflector') option('triangle', labels.triangle);
    option('repair', text.repair);
    choices.querySelector('button')!.focus();
  }

  for (const [index, part] of parts.entries()) {
    const target = button('', () => select(part));
    const badge = document.createElement('span');
    badge.textContent = String(index + 1);
    target.append(badge);
    const [x, y] = pins[part];
    target.style.left = `${(x / 148) * 100}%`;
    target.style.top = `${(y / 94) * 100}%`;
    target.setAttribute('aria-pressed', 'false');
    target.setAttribute('aria-keyshortcuts', String(index + 1));
    targets.set(part, target);
    board.append(target);
  }

  dialog.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const part = parts[Number(event.key) - 1];
    if (part) select(part);
  });

  const footer = document.createElement('footer');
  const clock = document.createElement('span');
  clock.setAttribute('role', 'timer');
  function hideClock() {
    unlimited.setAttribute('aria-pressed', 'true');
    clock.hidden = true;
  }
  const unlimited = button(labels.time, hideClock);
  unlimited.setAttribute('aria-label', labels.time);
  footer.append(count, clock, unlimited, depart);
  const panel = document.createElement('div');
  panel.className = 'garage-panel';
  panel.append(message, legend, details);
  dialog.append(header, board, panel, footer);
  parent.append(dialog);
  dialog.onclose = () => {
    audio.stopReading('lesson');
    dialog.remove();
    if (dialog.returnValue !== 'done') mission?.exit();
  };
  draw();
  dialog.showModal();
  targets.get('helmet')!.focus();
  say('intro');

  // A soft target only. At zero continue the same round without a timer.
  unlimited.setAttribute('aria-pressed', 'false');
  const end = performance.now() + 60_000 * (100 / profile.gameSpeed);
  function tick() {
    if (!dialog.open || !dialog.isConnected || clock.hidden) return;
    const seconds = Math.ceil((end - performance.now()) / 1000);
    if (seconds <= 0) hideClock();
    else {
      clock.textContent = missionClock(seconds);
      window.setTimeout(tick, 1000);
    }
  }
  tick();
  return dialog;
}
