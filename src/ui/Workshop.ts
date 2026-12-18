import { Inspection } from '../gameplay/garage/Inspection';
import { showGarage } from './Garage';
import kazik from '../../assets/generated/portraits/pan_kazik.png?url';
import { audio } from '../audio/GameAudio';
import type { GameContent } from '../content/schemas';
import { categories, earnedDecals, type Item } from '../content/workshop';
import { translate, ui } from '../core/presentation';
import type { ProgressStore } from '../core/progressStore';
import { available, workshopAction } from '../progression/workshop';
import { riderLooks } from '../render/spriteFrames';
import {
  previewRider,
  itemIcon,
  previewBike,
  portraitCanvas,
} from '../render/workshopArt';

const labels = ui.workshop;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function workshopPanel(store: ProgressStore, content: GameContent) {
  const { profile } = store;
  const ranks = content.balans.rangi;
  const button = element('button', labels.title);
  const dialog = element('dialog', undefined, 'game-dialog workshop');
  dialog.setAttribute('aria-label', labels.title);
  const header = element('header');
  const balance = element('strong');
  const close = element('button', ui.skillMap.close);
  close.onclick = () => dialog.close();
  header.append(element('h2', labels.title), balance, close);
  const host = element('div', undefined, 'workshop-host');
  const portrait = element('span', undefined, 'dialogue-portrait');
  portrait.style.backgroundImage = `url("${kazik}")`;
  const line = element('span', labels.greeting);
  line.setAttribute('role', 'status');
  const speech = element('div');
  speech.append(element('strong', ui.dialogi.postacie.pan_kazik), line);
  const train = element('button', ui.garage.train);
  train.setAttribute('aria-haspopup', 'dialog');
  train.onclick = () =>
    showGarage(
      dialog,
      store,
      content,
      new Inspection(crypto.getRandomValues(new Uint32Array(1))[0]!),
    );
  host.append(portrait, speech, train);

  const body = element('div', undefined, 'workshop-body');
  const grid = element('div', undefined, 'workshop-grid');
  const appearance = element('label', undefined, 'workshop-look');
  const rider = element('canvas');
  rider.setAttribute('aria-hidden', 'true');
  const look = element('select');
  for (const id of riderLooks)
    look.add(new Option(labels.looks[id], String(id)));
  appearance.append(rider, element('span', labels.look), look);
  look.onfocus = () => {
    grid.scrollTop = 0;
  };
  look.onchange = () => {
    const id = riderLooks[look.selectedIndex];
    if (id === undefined) return;
    store.change((p) => {
      p.riderLook = id;
    });
    render();
  };
  const fitting = element('div', undefined, 'workshop-preview');
  fitting.setAttribute('role', 'group');
  fitting.setAttribute('aria-label', labels.preview);
  const bike = element('canvas');
  bike.setAttribute('aria-hidden', 'true');
  const details = element('div');
  details.setAttribute('aria-live', 'polite');
  const name = element('strong');
  const info = element('span');
  const listen = element('button', labels.listen);
  const action = element('button', undefined, 'workshop-primary');
  details.append(name, info);
  const actions = element('div');
  actions.append(details, listen, action);
  const preview = element('div', undefined, 'workshop-art');
  fitting.append(preview, actions);
  body.append(grid, fitting);
  const confirm = element('dialog', undefined, 'game-dialog workshop-confirm');
  const question = element('h2');
  question.id = 'workshop-question';
  confirm.setAttribute('aria-labelledby', question.id);
  const bill = element('p');
  bill.id = 'workshop-bill';
  confirm.setAttribute('aria-describedby', bill.id);
  const cancel = element('button', labels.cancel);
  cancel.autofocus = true;
  cancel.onclick = () => confirm.close();
  const buy = element('button', labels.confirm, 'workshop-primary');
  confirm.append(question, bill, cancel, buy);
  dialog.append(header, host, body, confirm);

  const tiles = new Map<Item, HTMLButtonElement>();
  let selected: Item = content.warsztat[0]!;
  let pending = false;
  const price = (item: Item) =>
    item.id === 'bellGold'
      ? labels.forLicence
      : translate('workshop.price', { price: String(item.cena) });
  const owned = (item: Item) =>
    item.cena === 0
      ? available(profile, item, ranks)
      : profile.workshop.owned.includes(item.id);
  const wearing = (item: Item) =>
    profile.workshop.equipped[item.kategoria] === item.id;

  function render() {
    look.value = String(profile.riderLook);
    const tokens = profile.progression.tokens;
    balance.textContent = translate('workshop.balance', {
      count: String(tokens),
    });
    for (const [item, tile] of tiles) {
      tile.setAttribute('aria-pressed', String(item === selected));
      tile.lastElementChild!.textContent = wearing(item)
        ? labels.wearing
        : owned(item)
          ? labels.owned
          : price(item);
    }
    const item = selected;
    const locked = !available(profile, item, ranks);
    const short = tokens < item.cena;
    const status =
      item.id === 'bellGold'
        ? labels.forLicence
        : locked
          ? translate('workshop.rank', { rank: `skillMap.ranks.${item.ranga}` })
          : short
            ? translate('workshop.need', { count: String(item.cena - tokens) })
            : price(item);
    name.textContent = translate(item.nazwa);
    info.textContent = owned(item)
      ? wearing(item)
        ? labels.wearing
        : labels.owned
      : status;
    const outfit = { ...profile.workshop.equipped, [item.kategoria]: item.id };
    previewRider(rider, profile.avatarId, outfit, profile.riderLook);
    if (item.kategoria === 'avatar')
      preview.replaceChildren(portraitCanvas(item.id));
    else {
      previewBike(bike, profile.avatarId, outfit);
      preview.replaceChildren(bike);
    }
    listen.hidden = item.kategoria !== 'dzwonek';
    action.textContent =
      item.cena === 0 || owned(item)
        ? wearing(item)
          ? labels.remove
          : labels.equip
        : labels.buy;
    action.disabled = pending || (!owned(item) && (short || locked));
  }

  async function commit(operation: 'buy' | 'remove' | 'equip') {
    if (pending) return;
    pending = true;
    action.disabled = true;
    const result = await workshopAction(store, selected, operation, ranks);
    pending = false;
    render();
    line.textContent =
      result === 'bought'
        ? `${labels.bought} ${balance.textContent}`
        : labels[result];
    if (dialog.open && !action.disabled) action.focus();
  }

  listen.onclick = () => {
    if (selected.kategoria !== 'dzwonek') return;
    if (audio.effectsAudible) audio.play(selected.id);
    else line.textContent = labels.quiet;
  };
  action.onclick = () => {
    if (owned(selected))
      return void commit(wearing(selected) ? 'remove' : 'equip');
    question.textContent = translate('workshop.ask', { name: selected.nazwa });
    const after = translate('workshop.after', {
      count: String(profile.progression.tokens - selected.cena),
    });
    bill.textContent = [price(selected), balance.textContent, after].join(
      ' · ',
    );
    confirm.showModal();
  };
  buy.onclick = () => {
    confirm.close();
    void commit('buy');
  };

  button.onclick = () => {
    const catalog = [...content.warsztat, ...earnedDecals(profile.stickers)];
    selected = catalog.find((item) => item.id === selected.id) ?? catalog[0]!;
    grid.replaceChildren(appearance);
    tiles.clear();
    line.textContent = labels.greeting;
    for (const category of categories) {
      const group = element('section');
      const heading = element('h3', labels.categories[category]);
      heading.id = 'workshop-' + category;
      group.setAttribute('aria-labelledby', heading.id);
      group.append(heading);
      for (const item of catalog) {
        if (item.kategoria !== category) continue;
        const tile = element('button');
        tile.append(
          itemIcon(item, profile.avatarId),
          element('span', translate(item.nazwa)),
          element('small'),
        );
        tile.onclick = () => {
          selected = item;
          line.textContent = labels.greeting;
          render();
        };
        tiles.set(item, tile);
        group.append(tile);
      }
      grid.append(group);
    }
    render();
    dialog.showModal();
    tiles.get(selected)?.focus();
  };
  dialog.onclose = () => {
    preview.replaceChildren();
    grid.replaceChildren();
    tiles.clear();
  };
  return { button, dialog };
}
