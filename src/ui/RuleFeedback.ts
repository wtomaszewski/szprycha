import {
  localizedVoiceLine,
  ruleFeedbackLine,
  type VoiceLine,
} from '../audio/voiceLines';
import { audio } from '../audio/GameAudio';
import type { GameContent } from '../content/schemas';
import type { HintLevel } from '../core/progressStore';
import { translate, ui } from '../core/presentation';
import { RideMessages } from '../gameplay/RideMessages';
import type { TrafficEvents } from '../gameplay/TrafficEvents';
import type { RuleEngine } from '../rules/RuleEngine';
import type { Verdict } from '../rules/types';
import { signIllustration } from './SignIllustration';
import { eventText } from './TrafficEventNotice';

export class RuleFeedback {
  private readonly counts = document.createElement('output');
  private readonly badge = document.createElement('span');
  private readonly edge = document.createElement('div');
  private readonly strip = document.createElement('div');
  private readonly text = document.createElement('p');
  private readonly messages: RideMessages;
  private readonly lines = new Map<string, VoiceLine>();
  private readonly titles = new Map<string, string>();
  private displayed?: ReturnType<RideMessages['update']>;
  private badgeUntil = 0;
  private edgeUntil = 0;
  private lastEvent?: TrafficEvents['notice'];

  constructor(
    parent: HTMLElement,
    corner: HTMLElement,
    private readonly content: GameContent,
  ) {
    this.messages = new RideMessages(content.balans.komunikaty);
    for (const { id, tytul, feedback } of content.przepisy.przepisy) {
      const key = `przepisy.${id}.feedback`;
      this.lines.set(key, { id: key, text: feedback });
      this.titles.set(id, tytul);
    }
    // The same ride verdict can involve a cyclist or a scooter.
    for (const [id, title] of Object.entries(ui.rules.rideTitles))
      this.titles.set(id, title);
    this.lines.set(
      'przepisy.PIER-04.feedback',
      localizedVoiceLine('dialogi.reguly.PIER-04'),
    );
    this.counts.className = 'rule-counts';
    this.counts.hidden = true;
    this.counts.setAttribute('aria-label', ui.rules.counts);
    this.counts.setAttribute('aria-live', 'off');
    this.badge.className = 'rule-badge';
    this.badge.setAttribute('role', 'img');
    this.edge.className = 'rule-edge';
    this.edge.setAttribute('aria-hidden', 'true');
    this.strip.className = 'drive-notice';
    this.text.setAttribute('role', 'status');
    this.text.setAttribute('aria-label', ui.rules.notice);
    this.strip.append(this.text);
    corner.append(this.badge);
    parent.append(this.counts, this.strip, this.edge);
    audio.setRadioTip((line) => this.messages.radio(line));
  }

  setHints(level?: HintLevel) {
    this.messages.setHints(level);
    if (level === 'finish') audio.stopReading('radio');
  }

  setDebugVisible(visible: boolean) {
    this.counts.hidden = !visible;
  }

  ruleTitle(verdict: Pick<Verdict, 'ruleId'>) {
    return this.titles.get(verdict.ruleId) ?? verdict.ruleId;
  }

  explanation(verdict: Verdict) {
    return (
      this.lines.get(verdict.feedbackKey) ??
      this.lines.get(`przepisy.${verdict.ruleId}.feedback`)!
    );
  }

  escort(ruleId: string) {
    const rules: Readonly<Record<string, string>> = ui.rules.escortHints;
    const introduction = this.content.dialogi.zapowiedzi.find(
      ({ regula }) => regula === ruleId,
    );
    this.messages.escort(
      translate('rules.escort', {
        rule:
          rules[ruleId] ?? introduction?.tekst ?? this.ruleTitle({ ruleId }),
      }),
    );
  }

  notice(at: number, line: VoiceLine) {
    if (this.messages.notice(at, line) && line.id === 'driving.collision')
      audio.play('oops');
  }

  lesson(at: number, line: VoiceLine) {
    if (this.messages.lesson(at, line))
      audio.read(
        'lesson',
        this.lines.has(line.id) ? ruleFeedbackLine(line.id, line.text) : line,
      );
  }

  receive(verdict: Verdict, at: number, reduced: boolean) {
    if (verdict.kind === 'good') return;
    const { ruleId } = verdict;
    const count = this.messages.error(ruleId, this.explanation(verdict), at);
    let icon: HTMLImageElement | undefined;
    for (const sign of this.content.znaki.znaki) {
      if (!sign.reguly.includes(ruleId)) continue;
      icon = signIllustration(sign.kod, '');
      if (icon) break;
    }
    const suffix = count > 1 ? ` ×${count}` : '';
    this.badge.replaceChildren(ruleId + suffix);
    if (icon) this.badge.prepend(icon);
    this.badge.classList.toggle('no-sign', !icon);
    this.badge.dataset.rule = ruleId;
    this.badge.setAttribute('aria-label', this.ruleTitle(verdict) + suffix);
    this.badge.hidden = false;
    this.badgeUntil = at + 3;
    if (at >= this.edgeUntil + 0.25) {
      this.edge.hidden = reduced;
      this.edgeUntil = at + 0.16;
      audio.play('oops');
    }
  }

  reset(counts: RuleEngine['counts']) {
    this.messages.reset();
    this.hide();
    this.showCounts(counts);
  }

  hide() {
    this.displayed = undefined;
    this.edgeUntil = -Infinity;
    audio.stopReading('feedback');
    audio.stopReading('radio');
    this.strip.hidden = this.badge.hidden = this.edge.hidden = true;
  }

  showCounts({ good, minor, major }: RuleEngine['counts']) {
    const text = `${ui.rules.good} ${good} · ${ui.rules.minor} ${minor} · ${ui.rules.major} ${major}`;
    if (this.counts.textContent !== text) this.counts.textContent = text;
  }

  update(at: number, event: TrafficEvents['notice'], siren: boolean) {
    if (!this.badge.hidden && at >= this.badgeUntil) this.badge.hidden = true;
    if (!this.edge.hidden && at >= this.edgeUntil) this.edge.hidden = true;
    if (
      (event?.street ||
        event?.id === 'spacerowicze' ||
        event?.id === 'widzowie') &&
      event !== this.lastEvent
    ) {
      this.notice(at, {
        id: `trafficEvents.${event.id}`,
        text: ui.trafficEvents[event.id],
      });
    }
    this.lastEvent = event;
    const live = event?.id === 'polecenie_oli';
    const message = live ? undefined : this.messages.update(at);
    if (!live && message !== this.displayed) {
      this.displayed = message;
      if (message?.speak)
        audio.read(
          message.source === 'radio' ? 'radio' : 'feedback',
          message.line,
        );
    }
    const text =
      message?.line.text ??
      eventText(event) ??
      (siren ? ui.rules.emergencyApproaching : '');
    if (this.text.textContent !== text) this.text.textContent = text;
    if (this.strip.hidden === Boolean(text)) this.strip.hidden = !text;
  }
}
