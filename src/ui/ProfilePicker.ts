import { isPortrait } from '../content/avatars';
import type { GameContent } from '../content/schemas';
import { displayNickname, ui } from '../core/presentation';
import {
  profileLimit,
  type LocalProfile,
  type ProgressStore,
} from '../core/progressStore';
import { avatar } from './Rankings';

const labels = ui.profiles;

export function profilePicker(
  store: ProgressStore,
  profiles: LocalProfile[],
  ranks: GameContent['balans']['rangi'],
  activate: (selected: ProgressStore) => void,
) {
  const panel = document.createElement('main');
  panel.className = 'profile-picker';
  panel.setAttribute('aria-labelledby', 'profile-title');
  const title = document.createElement('h1');
  title.id = 'profile-title';
  title.textContent = labels.title;
  title.tabIndex = -1;
  const cards = document.createElement('div');
  cards.className = 'profile-cards';
  const create = document.createElement('button');
  create.type = 'button';
  create.textContent = labels.add;
  create.addEventListener('click', () => void choose());
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  panel.append(title, cards, create, status);

  function render(entries: LocalProfile[]) {
    cards.replaceChildren();
    for (const { id, nickname, avatarId, legend } of entries) {
      const name = displayNickname(nickname, legend);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.setAttribute(
        'aria-label',
        (isPortrait(avatarId)
          ? [name, ui.workshop.categories.avatar, ui.workshop.items[avatarId]]
          : [name, ui.helmet.label, ui.helmet[avatarId]]
        ).join(', '),
      );
      tile.append(avatar(avatarId), name);
      tile.addEventListener('click', () => void choose(id));
      cards.append(tile);
    }
    create.disabled = entries.length >= profileLimit;
    status.textContent = create.disabled ? labels.limit : '';
  }

  async function choose(id?: string) {
    if (panel.inert) return;
    panel.inert = true;
    try {
      const next = await (id ? store.selectProfile(id) : store.addProfile());
      if (next) {
        activate(next);
        return;
      }
      // A second tab could have deleted a tile or taken the last slot.
      render(await store.listProfiles(ranks));
    } catch {
      status.textContent = labels.failed;
    }
    panel.inert = false;
    title.focus();
  }

  render(profiles);
  document.body.append(panel);
  title.focus();
  return panel;
}
