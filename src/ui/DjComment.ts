import dj from '../../assets/generated/portraits/dj_dzwonek.png?url';
import { ui } from '../core/presentation';

/**
 * Kwestia DJ-a Dzwonka na ekranie wyniku lub porażki misji.
 * `lineId` nadaje id samej kwestii, żeby okno mogło ją wskazać w
 * `aria-describedby` (sekcja z `aria-label` dałaby tylko etykietę).
 */
export function djCommentElement(text: string, lineId?: string) {
  const box = document.createElement('section');
  box.className = 'dj-comment';
  box.setAttribute('aria-label', ui.dj.after.label);
  const portrait = document.createElement('span');
  portrait.className = 'dialogue-portrait';
  portrait.style.backgroundImage = `url("${dj}")`;
  portrait.setAttribute('aria-hidden', 'true');
  const caption = document.createElement('p');
  if (lineId) caption.id = lineId;
  const speaker = document.createElement('strong');
  speaker.textContent = ui.dialogi.postacie.dj_dzwonek;
  caption.append(speaker, text);
  box.append(portrait, caption);
  return box;
}
