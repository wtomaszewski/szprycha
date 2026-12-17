import { RivalNotice } from './RivalNotice';
import { missionClock, translate, ui } from '../core/presentation';
import type { Moment } from '../gameplay/MissionReplays';
import type { RuleFeedback } from './RuleFeedback';

const labels = ui.replay;
function momentCount(count: number) {
  const form = new Intl.PluralRules('pl').select(count);
  return translate(`replay.${form}`, { count: String(count) });
}

/** Reuse the open summary dialog, including on failure. No stacked modals. */
export class ReplayDialog {
  readonly rival = new RivalNotice();
  readonly button = document.createElement('button');
  private readonly panel = document.createElement('div');
  private readonly list = document.createElement('select');
  private readonly text = document.createElement('p');
  private readonly play = document.createElement('button');
  private autoplay = false;
  private restore?: () => void;

  constructor(
    private readonly moments: readonly Moment[],
    private readonly feedback: RuleFeedback,
    private readonly select: (moment: Moment) => void,
    toggle: () => void,
    private readonly back: () => void,
  ) {
    this.button.type = 'button';
    this.button.addEventListener('click', () => this.open());
    this.panel.className = 'replay-panel';
    this.list.id = 'replay-reason';
    this.list.setAttribute('aria-label', labels.title);
    this.list.addEventListener('change', () => this.choose());
    this.text.id = 'replay-feedback';
    this.text.setAttribute('role', 'status');
    this.play.type = 'button';
    this.play.addEventListener('click', toggle);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = labels.back;
    close.addEventListener('click', back);
    const actions = document.createElement('div');
    actions.className = 'replay-actions';
    actions.append(this.play, close);
    this.panel.append(this.list, this.text, this.rival.root, actions);
  }

  prepare(failure?: Moment['verdict']) {
    this.autoplay = Boolean(failure);
    this.button.hidden = !this.moments.length;
    this.button.textContent = failure
      ? labels.play
      : momentCount(this.moments.length);
    for (const [index, moment] of this.moments.entries()) {
      const { verdict } = moment;
      const time = missionClock(
        Math.floor(verdict ? verdict.at : moment.waterAt),
      );
      this.list.add(
        new Option(
          `${index + 1}. ${time} · ${verdict ? this.feedback.ruleTitle(verdict) : ui.driving.waterTitle}`,
          String(index),
          false,
          !!failure && verdict === failure,
        ),
      );
    }
  }

  private open() {
    const dialog = this.button.closest('dialog')!;
    const cancel = (event: Event) => {
      event.preventDefault();
      this.back();
    };
    dialog.addEventListener('cancel', cancel);
    const original = [...dialog.childNodes];
    const className = dialog.className;
    const title = dialog.getAttribute('aria-labelledby')!;
    const description = dialog.getAttribute('aria-describedby');
    dialog.className = 'game-dialog replay-dialog';
    dialog.removeAttribute('aria-labelledby');
    dialog.setAttribute('aria-label', labels.title);
    dialog.setAttribute('aria-describedby', this.text.id);
    dialog.replaceChildren(this.panel);
    this.restore = () => {
      dialog.removeEventListener('cancel', cancel);
      dialog.className = className;
      dialog.removeAttribute('aria-label');
      dialog.setAttribute('aria-labelledby', title);
      if (description) dialog.setAttribute('aria-describedby', description);
      else dialog.removeAttribute('aria-describedby');
      dialog.replaceChildren(...original);
      this.button.focus();
    };
    this.choose();
    this.play.focus();
    if (this.autoplay) this.play.click();
  }

  private choose() {
    const moment = this.moments[this.list.selectedIndex]!;
    this.text.textContent = moment.verdict
      ? this.feedback.explanation(moment.verdict).text
      : ui.driving.waterHint;
    this.setPlaying(false);
    this.select(moment);
  }

  setPlaying(playing: boolean) {
    this.panel.classList.toggle('replay-playing', playing);
    this.play.setAttribute('aria-pressed', String(playing));
    this.play.textContent = playing ? labels.stop : labels.play;
  }

  close() {
    this.restore?.();
    this.restore = undefined;
  }
}
