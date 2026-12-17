import { Capacitor } from '@capacitor/core';
import type { GameContent } from '../content/schemas';
import { translate, ui } from '../core/presentation';
import type { MissionProgress } from '../gameplay/MissionProgress';
import { licenceDate, showCertificate } from './Certificate';
import { moduleLevels } from './SkillMap';

const labels = ui.parentZone;

export function practiceRules(progress: MissionProgress, content: GameContent) {
  const { mastery } = progress.store.profile;
  return content.przepisy.przepisy
    .filter(({ id }) => Object.hasOwn(mastery, id))
    .sort((a, b) => mastery[a.id]!.value - mastery[b.id]!.value)
    .slice(0, 5)
    .map(({ id, dla_dziecka, detektor }) => {
      const places: string[] = [];
      const mission = content.misje.find(
        (m) =>
          m.reguly_cwiczone.includes(id) && progress.isAvailable(m, content),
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
  return section;
}
