import pl from '../../i18n/pl.json';
import { textAt } from '../content/translation';
export const ui = pl;
export function translate(
  key: string,
  values?: Readonly<Record<string, string>>,
): string {
  const text = textAt(pl, key) ?? key;
  if (!values) return text;
  return text.replace(/\{([a-z]+)\}/g, (placeholder, name: string) => {
    const value = Object.hasOwn(values, name) ? values[name] : undefined;
    return value === undefined ? placeholder : (textAt(pl, value) ?? value);
  });
}

export function displayNickname(nickname: string, legend?: boolean) {
  return legend ? `${nickname} · ${ui.skillMap.ranks.legenda}` : nickname;
}

export function missionClock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
export function showError(error: unknown) {
  console.error(error);
  document.getElementById('pwa-splash')?.remove();
  const status = document.getElementById('status');
  if (status) {
    status.textContent = ui.loadError;
    status.setAttribute('role', 'alert');
  }
}
