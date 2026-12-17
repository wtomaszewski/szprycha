import { audio } from '../audio/GameAudio';
import { localizedVoiceLine } from '../audio/voiceLines';
import turbo from '../../assets/generated/portraits/turbo.png?url';
import { portraitEmotions } from '../content/dialogues';
import { translate, ui } from '../core/presentation';
import type { RivalPenalty } from '../gameplay/MissionRace';

export function rivalLoss({ type, points }: RivalPenalty) {
  return {
    label: ui.missionUi.turboPenalty[type],
    loss: translate('missionUi.turboLoss', { points: `−${points}` }),
  };
}

export class RivalNotice {
  readonly root = document.createElement('div');
  private active?: RivalPenalty['type'];

  constructor(private readonly live = false) {
    this.root.className = 'rival-notice';
    this.root.setAttribute('role', 'status');
    this.root.setAttribute('aria-label', ui.dialogi.postacie.turbo);
    this.root.style.setProperty('--turbo-face', `url("${turbo}")`);
    this.root.style.setProperty(
      '--worried',
      `${(100 * portraitEmotions.indexOf('worried')) / (portraitEmotions.length - 1)}%`,
    );
  }

  show(type?: RivalPenalty['type']) {
    if (type === this.active) return;
    this.active = type;
    this.root.textContent = type ? ui.missionUi.turboNotice[type] : '';
    if (type && this.live)
      audio.read(
        'feedback',
        localizedVoiceLine(`missionUi.turboNotice.${type}`),
      );
  }
}
