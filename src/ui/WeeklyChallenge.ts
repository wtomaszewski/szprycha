import dj from '../../assets/generated/portraits/dj_dzwonek.png?url';
import { translate, ui } from '../core/presentation';
import type { MissionProgress } from '../gameplay/MissionProgress';

export type WeeklyChallenge = NonNullable<
  ReturnType<MissionProgress['weeklyChallenge']>
>;

export function stickerIcon(id: string) {
  const icon = document.createElement('span');
  icon.className = `sticker-icon sticker-${id}`;
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

export function weeklyCard(challenge: WeeklyChallenge) {
  const card = document.createElement('section');
  card.className = 'weekly-challenge';
  const title = document.createElement('h3');
  title.textContent = translate('weekly.title', {
    city: ui.cityPicker[challenge.miasto],
  });
  card.setAttribute('aria-label', title.textContent);

  const speech = document.createElement('div');
  const portrait = document.createElement('span');
  portrait.className = 'dialogue-portrait';
  portrait.style.backgroundImage = `url("${dj}")`;
  portrait.setAttribute('aria-hidden', 'true');
  const caption = document.createElement('p');
  const speaker = document.createElement('strong');
  speaker.textContent = ui.dialogi.postacie.dj_dzwonek;
  const line = translate(challenge.zapowiedz);
  caption.append(speaker, line);
  speech.append(portrait, caption);

  const progress = document.createElement('div');
  const meter = document.createElement('progress');
  meter.max = challenge.ile;
  meter.value = challenge.count;
  meter.setAttribute('aria-label', line);
  progress.append(
    meter,
    challenge.completed ? ui.m5c.done : `${challenge.count} / ${challenge.ile}`,
  );

  const reward = document.createElement('p');
  const sticker = translate('weekly.reward', {
    sticker: ui.m5c.stickerNames[challenge.naklejka],
  });
  reward.append(
    stickerIcon(challenge.naklejka),
    `${ui.progression.tokens} +${challenge.zetony} · ${sticker}`,
  );
  card.append(title, speech, progress, reward);
  return card;
}
