import { gameSpeeds } from '../core/RideTempo';
import { hasHaptics } from '../platform/haptics';
import { ui } from '../core/presentation';
import {
  cameraModes,
  hintLevels,
  showSignalCountdowns,
  type ProgressProfile,
  type ProgressStore,
} from '../core/progressStore';

export function applyAccessibility(profile: ProgressProfile) {
  const html = document.documentElement;
  html.dataset.textSize = profile.resultsTextSize ?? 'medium';
  html.toggleAttribute('data-contrast', profile.resultsHighContrast ?? false);
  html.toggleAttribute('data-reduced-effects', profile.reducedEffects);
}

export function accessibilityPreferences(
  store: ProgressStore,
  reduce?: () => void,
) {
  const labels = ui.missionResults;
  const size = document.createElement('label');
  size.className = 'ride-preference';
  const select = document.createElement('select');
  for (const key of ['medium', 'large', 'largest'] as const)
    select.add(new Option(labels[key], key));
  select.value = store.profile.resultsTextSize ?? 'medium';
  select.addEventListener('change', () => {
    const value = select.value;
    if (value !== 'medium' && value !== 'large' && value !== 'largest') return;
    store.change((profile) => {
      profile.resultsTextSize = value;
    });
    applyAccessibility(store.profile);
  });
  size.append(labels.textSize, select);
  const options = [
    size,
    gameSpeedPreference(store),
    preference(store, labels.highContrast, 'resultsHighContrast'),
    preference(store, labels.colorblind, 'colorblind'),
    preference(store, ui.settings.minimap, 'minimap'),
    preference(store, ui.settings.reducedEffects, 'reducedEffects', reduce),
  ];
  if (hasHaptics)
    options.push(preference(store, ui.settings.haptics, 'haptics'));
  return options;
}

export function ridePreference(
  store: ProgressStore,
  key: 'reflectiveVest' | 'hideLegend',
) {
  return preference(store, ui.settings[key], key);
}

export function gameSpeedPreference(store: ProgressStore, parent = false) {
  const label = document.createElement('label');
  label.className = parent ? 'parent-zone-setting' : 'ride-preference';
  const select = document.createElement('select');
  for (const speed of gameSpeeds)
    select.add(new Option(ui.settings.gameSpeeds[speed], String(speed)));
  select.value = String(store.profile.gameSpeed);
  select.disabled = !parent && !!store.profile.gameSpeedLocked;
  select.addEventListener('change', () => {
    const speed = gameSpeeds.find((value) => String(value) === select.value);
    if (speed) store.setGameSpeed(speed, parent);
    select.value = String(store.profile.gameSpeed);
  });
  label.append(ui.settings.gameSpeed, select);
  if (select.disabled) {
    const note = document.createElement('small');
    note.textContent = ui.settings.gameSpeedLocked;
    select.setAttribute('aria-label', ui.settings.gameSpeed);
    select.setAttribute('aria-description', ui.settings.gameSpeedLocked);
    label.append(note);
  }
  return label;
}

export function hintPreference(store: ProgressStore, parent = false) {
  const label = document.createElement('label');
  label.className = parent ? 'parent-zone-setting' : 'ride-preference';
  const select = document.createElement('select');
  for (const level of hintLevels)
    select.add(new Option(ui.settings.hintLevels[level], level));
  select.value = store.profile.hints ?? 'few';
  select.disabled = !parent && !!store.profile.hintsLocked;
  select.addEventListener('change', () => {
    const value = hintLevels.find((level) => level === select.value);
    if (!value) return;
    store.change((profile) => {
      if (parent || !profile.hintsLocked) profile.hints = value;
    });
    select.value = store.profile.hints ?? 'few';
  });
  label.append(ui.settings.hints, select);
  if (select.disabled) {
    const note = document.createElement('small');
    note.textContent = ui.settings.hintsLocked;
    label.append(note);
  }
  return label;
}

export function handlebarPreference(store: ProgressStore) {
  const group = document.createElement('div');
  const label = document.createElement('label');
  label.className = 'ride-preference';
  const select = document.createElement('select');
  for (const mode of cameraModes)
    select.add(new Option(ui.settings.cameraModes[mode], mode));
  select.value = store.profile.cameraMode ?? 'overhead';
  select.addEventListener('change', () => {
    const mode = cameraModes.find((mode) => mode === select.value);
    if (mode)
      store.change((profile) => {
        profile.cameraMode = mode;
      });
  });
  label.append(ui.settings.camera, select);
  const warning = document.createElement('small');
  warning.id = 'handlebar-warning';
  warning.textContent =
    ui.settings.handlebarWarning + ' ' + ui.settings.handlebarHelp;
  select.setAttribute('aria-describedby', warning.id);
  group.append(label, warning);
  return group;
}

export function signalCountdownPreference(store: ProgressStore, exam = false) {
  const key = exam ? 'examSignalCountdowns' : 'signalCountdowns';
  return preference(
    store,
    ui.settings.signalCountdowns,
    key,
    undefined,
    showSignalCountdowns(store.profile, exam),
  );
}

function preference(
  store: ProgressStore,
  text: string,
  key:
    | 'resultsHighContrast'
    | 'colorblind'
    | 'minimap'
    | 'reducedEffects'
    | 'hideLegend'
    | 'reflectiveVest'
    | 'haptics'
    | 'signalCountdowns'
    | 'examSignalCountdowns',
  onEnable?: () => void,
  checked = store.profile[key] ?? key === 'haptics',
) {
  const label = document.createElement('label');
  label.className = 'ride-preference';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.addEventListener('change', () => {
    const checked = input.checked;
    store.change((profile) => {
      profile[key] = checked;
    });
    applyAccessibility(store.profile);
    if (checked) onEnable?.();
  });
  label.append(input, text);
  return label;
}
