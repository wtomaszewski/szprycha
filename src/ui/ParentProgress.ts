import { Capacitor } from '@capacitor/core';
import type { GameContent } from '../content/schemas';
import { translate, ui } from '../core/presentation';
import type { MissionProgress } from '../gameplay/MissionProgress';
import {
  errorDropSummary,
  situationLimit,
  situationWindow,
} from '../progression/errorDrop';
import { weakestRules } from '../progression/mastery';
import { licenceDate, showCertificate } from './Certificate';
import { moduleLevels } from './SkillMap';

const labels = ui.parentZone;

export function practiceRules(progress: MissionProgress, content: GameContent) {
  const { mastery } = progress.store.profile;
  return weakestRules(
    mastery,
    content.przepisy.przepisy,
    content.balans.licencja.mastery_min_modul,
  ).map(({ id, dla_dziecka, detektor }) => {
    const places: string[] = [];
    const mission = content.misje.find(
      (m) => m.reguly_cwiczone.includes(id) && progress.isAvailable(m, content),
    );
    if (mission)
      places.push(translate('parentZone.mission', { title: mission.tytul }));
    if (content.pytania.pytania.some((q) => q.przepisy.includes(id)))
      places.push(ui.progression.wiseHead);
    if (detektor === 'garaz') places.push(labels.garage);
    if (detektor === 'plac') places.push(ui.exam.practice);
    return { id, description: dla_dziecka, places };
  });
}

const shownLearningRules = 3;

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function mistakes(count: number) {
  const form = new Intl.PluralRules('pl').select(count);
  return translate(`parentZone.learningErrors.${form}`, {
    count: String(count),
  });
}

/** Local errors-drop measure (docs/01, #323). Texts only, no DOM. */
export function learningReport(
  progress: MissionProgress,
  content: GameContent,
) {
  const threshold = content.balans.postep.spadek_bledow_min;
  const rules = content.przepisy.przepisy;
  const { measured, learning, share } = errorDropSummary(
    progress.store.profile.firstSituations,
    rules.map(({ id }) => id),
    threshold,
  );
  const half = String(situationWindow);
  if (share === undefined)
    return {
      rules: [],
      summary: translate('parentZone.learningEmpty', {
        count: String(situationLimit),
      }),
    };
  return {
    rules: learning
      .slice(0, shownLearningRules)
      .map(({ ruleId, first, next }) => ({
        id: ruleId,
        description: rules.find(({ id }) => id === ruleId)!.dla_dziecka,
        change: translate('parentZone.learningRule', {
          count: half,
          first: mistakes(first),
          next: mistakes(next),
        }),
      })),
    summary: translate(
      `parentZone.learningShare.${measured === 1 ? 'one' : 'other'}`,
      {
        percent: percent(threshold),
        learning: String(learning.length),
        measured: String(measured),
        share: percent(share),
      },
    ),
    note: translate('parentZone.learningNote', { count: half }),
  };
}

export function certificateAccess(
  passed: boolean,
  native: boolean,
  printable: boolean,
) {
  if (!passed) return 'pending';
  // Capacitor WebViews can expose a no-op window.print without a native print bridge.
  return !native && printable ? 'available' : 'unsupported';
}

function text(tag: 'h3' | 'h4' | 'span' | 'p' | 'small', value: string) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

export function parentProgress(
  progress: MissionProgress,
  content: GameContent,
  dialog: HTMLDialogElement,
) {
  const profile = progress.store.profile;
  const section = document.createElement('section');
  section.className = 'parent-progress';
  const modules = document.createElement('ul');
  for (const { module, value, percent } of moduleLevels(progress, content)) {
    const row = document.createElement('li');
    const name = `${module} · ${ui.skillMap.modules[module]}`;
    const meter = document.createElement('meter');
    meter.max = 100;
    meter.value = value;
    meter.setAttribute('aria-hidden', 'true');
    row.append(text('span', name), text('span', percent), meter);
    modules.append(row);
  }
  section.append(text('h3', labels.progress), modules);
  const access = certificateAccess(
    profile.licencePassed,
    Capacitor.isNativePlatform(),
    typeof window.print === 'function',
  );
  const status = text(
    'p',
    access === 'pending' ? labels.pending : labels.passed,
  );
  if (profile.licencePassed && profile.licence)
    status.append(' · ', licenceDate(profile.licence));
  section.append(status);
  if (access === 'available') {
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = ui.exam.certificate;
    open.addEventListener('click', () =>
      showCertificate(progress.store.profile, dialog),
    );
    section.append(open);
  } else if (access === 'unsupported')
    section.append(text('small', labels.noPrint));

  const rules = document.createElement('ol');
  for (const { description, places } of practiceRules(progress, content)) {
    const item = document.createElement('li');
    item.textContent = description;
    if (places.length) item.append(text('small', places.join(' · ')));
    rules.append(item);
  }
  section.append(
    text('h4', labels.practice),
    rules.childElementCount ? rules : text('p', labels.empty),
  );

  const learning = learningReport(progress, content);
  const learned = document.createElement('section');
  learned.className = 'parent-learning';
  const heading = text('h4', labels.learning);
  heading.id = 'parent-learning-title';
  learned.setAttribute('aria-labelledby', heading.id);
  learned.append(heading, text('p', learning.summary));
  if (learning.rules.length) {
    const list = document.createElement('ol');
    for (const { description, change } of learning.rules) {
      const item = document.createElement('li');
      item.textContent = description;
      item.append(text('small', change));
      list.append(item);
    }
    learned.append(list);
  }
  if (learning.note) learned.append(text('small', learning.note));
  section.append(learned);
  return section;
}
