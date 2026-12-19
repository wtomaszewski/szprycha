import { collectionCount, collectionIds } from '../progression/collections';
import type { GameContent } from '../content/schemas';
import { translate, ui } from '../core/presentation';
import type { ModuleId } from '../progression/mastery';
import type { MissionProgress } from '../gameplay/MissionProgress';
import {
  accessibilityPreferences,
  ridePreference,
  handlebarPreference,
  hintPreference,
  signalCountdownPreference,
} from './RidePreferences';
import { audioSettings } from './AudioControls';
import { touchLayoutEditor } from './TouchLayout';
import { stickerIcon, weeklyCard } from './WeeklyChallenge';
import { signIllustration } from './SignIllustration';
import { signHint } from './SignHint';

const signDescriptions: Readonly<Record<string, string>> = ui.quiz.signAlt;
const cardId = (code: string, part: string) =>
  `album-${code.replaceAll('/', '_')}-${part}`;

/**
 * Shape only: the symbol stays hidden until the photo is taken. Screen readers
 * get the description of the sign instead (#317).
 */
function silhouette(code: string) {
  const image = signIllustration(code, signDescriptions[code] ?? '');
  if (!image) return [];
  image.className = 'album-silhouette';
  image.id = cardId(code, 'image');
  return [image];
}

/**
 * Every card is a stop for Tab and the gamepad, so the whole Album can be
 * browsed without touch. It is named by its heading and described by the
 * look of the sign and the text below it.
 */
function albumCard(
  card: HTMLLIElement,
  code: string,
  title: HTMLHeadingElement,
  text: HTMLParagraphElement,
) {
  title.id = cardId(code, 'title');
  text.id = cardId(code, 'text');
  card.tabIndex = 0;
  card.setAttribute('aria-labelledby', title.id);
  card.setAttribute(
    'aria-describedby',
    [card.querySelector('img[id]')?.id, text.id].filter(Boolean).join(' '),
  );
}

function paragraph(text: string) {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
}

function heading(text: string) {
  const h = document.createElement('h3');
  h.textContent = text;
  return h;
}

export function progressPanels(
  progress: MissionProgress,
  content: GameContent,
  about: HTMLButtonElement,
  openQuiz: (module: ModuleId) => void,
) {
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog progress-panel';
  dialog.setAttribute('aria-labelledby', 'progress-panel-title');

  const title = document.createElement('h2');
  title.id = 'progress-panel-title';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = ui.m5c.close;
  close.autofocus = true;
  close.addEventListener('click', () => dialog.close());
  const header = document.createElement('header');
  header.append(title, close);
  const body = document.createElement('div');
  dialog.append(header, body);

  const editor = touchLayoutEditor(progress.store);
  const settings = () => [
    heading(ui.settings.accessibility),
    ...accessibilityPreferences(progress.store),
    ...(progress.unlocks(content).has('tytul_przy_nicku')
      ? [ridePreference(progress.store, 'hideLegend')]
      : []),
    hintPreference(progress.store),
    signalCountdownPreference(progress.store),
    handlebarPreference(progress.store),
    editor.open,
    audioSettings(progress.store),
    heading(ui.settings.equipment),
    ridePreference(progress.store, 'reflectiveVest'),
    about,
  ];

  function showPanel(label: string, ...elements: HTMLElement[]) {
    title.textContent = label;
    dialog.classList.toggle('settings-panel', label === ui.settings.title);
    body.replaceChildren(...elements);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    body.scrollTop = 0;
  }

  const navigation = document.createElement('nav');
  navigation.className = 'menu-progress';
  for (const [label, render] of [
    [ui.m5c.album, () => album(progress, content)],
    [ui.m5c.achievements, () => achievements(progress, content)],
    [
      ui.m5c.daily,
      () =>
        challenges(progress, content, (module) => {
          dialog.close();
          openQuiz(module);
        }),
    ],
    [ui.settings.title, settings],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => showPanel(label, ...render()));
    navigation.append(button);
  }

  dialog.append(editor.dialog);
  return { dialog, navigation };
}

function album(progress: MissionProgress, content: GameContent) {
  const { signPhotos } = progress.store.profile;
  const found: HTMLElement[] = [];
  const missing: HTMLElement[] = [];
  const cards = document.createElement('ul');
  cards.className = 'album-cards';
  for (const { kod, nazwa, dla_dziecka } of content.znaki.znaki) {
    const card = document.createElement('li');
    const photo = signPhotos[kod];
    if (photo) {
      const image = new Image(64, 64);
      image.src = photo;
      image.alt = nazwa;
      const images = document.createElement('div');
      images.className = 'album-images';
      images.append(image);
      const illustration = signIllustration(kod, signDescriptions[kod] ?? '');
      if (illustration) {
        illustration.id = cardId(kod, 'image');
        images.append(illustration);
      }
      const title = heading(`${kod} · ${nazwa}`);
      const text = paragraph(dla_dziecka);
      card.append(images, title, text);
      albumCard(card, kod, title, text);
      found.push(card);
    } else {
      card.className = 'album-missing';
      const title = heading(kod);
      const text = paragraph(signHint(kod));
      card.append(...silhouette(kod), title, text);
      albumCard(card, kod, title, text);
      missing.push(card);
    }
  }
  cards.append(...found);
  const parts: HTMLElement[] = [
    paragraph(
      `${ui.m5c.albumProgress} ${found.length} / ${content.znaki.znaki.length}`,
    ),
    paragraph(
      `${ui.driving.mermaids} ${collectionCount(progress.store.profile, 'mermaids')}/${collectionIds.mermaids.length} · ${ui.driving.gnomes} ${collectionCount(progress.store.profile, 'gnomes')}/${collectionIds.gnomes.length}`,
    ),
    paragraph(ui.m5c.albumHint),
    paragraph(ui.m5c.signalCountdownHint),
  ];
  if (found.length) parts.push(cards);
  if (missing.length) {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `${ui.m5c.lockedSign} (${missing.length})`;
    const unseen = document.createElement('ul');
    unseen.className = 'album-cards';
    unseen.append(...missing);
    details.append(summary, unseen);
    parts.push(details);
  }
  return parts;
}

function achievements(progress: MissionProgress, content: GameContent) {
  const list = document.createElement('ul');
  list.className = 'progress-cards';
  for (const { id, nazwa, opis, aktywne, zetony } of content.osiagniecia
    .osiagniecia) {
    const item = document.createElement('li');
    const earned = Object.hasOwn(progress.store.profile.achievementXp, id);
    const status = earned
      ? ui.m5c.earned
      : aktywne
        ? ui.m5c.inProgress
        : ui.m5c.inactive;
    item.append(
      heading(nazwa),
      paragraph(opis),
      paragraph(
        aktywne ? `${status} · ${ui.progression.tokens} ${zetony}` : status,
      ),
    );
    list.append(item);
  }
  return [list];
}

function challenges(
  progress: MissionProgress,
  content: GameContent,
  openQuiz: (module: ModuleId) => void,
) {
  if (!progress.milestones(content).canPlayDaily(progress.store.profile))
    return [paragraph(ui.m5c.dailyLocked)];
  const weekly = progress.weeklyChallenge(content);
  const quizUnlocked = progress.unlocks(content).has('quiz');
  const cards = document.createElement('ul');
  cards.className = 'progress-cards daily-challenges';
  cards.setAttribute('aria-label', ui.m5c.dailyTitle);
  for (const challenge of progress.dailyChallenges(content)) {
    const item = document.createElement('li');
    const meter = document.createElement('progress');
    meter.max = challenge.ile;
    meter.value = challenge.count;
    meter.setAttribute('aria-label', challenge.opis);
    item.append(
      heading(challenge.opis),
      paragraph(ui.skillMap.modules[challenge.module]),
      meter,
      paragraph(
        challenge.completed
          ? ui.m5c.done
          : `${challenge.count} / ${challenge.ile} · ${ui.progression.tokens} +${content.balans.wyzwania_dzienne.zetony}`,
      ),
    );
    if ('quiz_modul' in challenge && quizUnlocked && !challenge.completed) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = ui.m5c.goToQuiz;
      button.setAttribute(
        'aria-label',
        `${ui.m5c.goToQuiz} · ${ui.skillMap.modules[challenge.module]}`,
      );
      button.setAttribute('aria-haspopup', 'dialog');
      button.addEventListener('click', () => openQuiz(challenge.quiz_modul));
      item.append(button);
    }
    cards.append(item);
  }
  const stickers = document.createElement('ul');
  stickers.className = 'sticker-list';
  for (const id of progress.store.profile.stickers) {
    const name = translate(`m5c.stickerNames.${id}`);
    if (name === `m5c.stickerNames.${id}`) continue;
    const sticker = document.createElement('li');
    sticker.append(stickerIcon(id), name);
    stickers.append(sticker);
  }
  return [
    ...(weekly ? [weeklyCard(weekly)] : []),
    heading(ui.m5c.dailyTitle),
    cards,
    paragraph(ui.m5c.dailyRest),
    heading(ui.m5c.stickers),
    stickers.childElementCount ? stickers : paragraph(ui.m5c.noStickers),
  ];
}
