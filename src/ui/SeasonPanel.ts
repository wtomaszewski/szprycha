import routes from 'virtual:season-routes';
import {
  campaignCity,
  missionCity,
  type CampaignCity,
} from '../content/missions';
import type { GameContent } from '../content/schemas';
import { translate, ui } from '../core/presentation';
import type { MissionProgress } from '../gameplay/MissionProgress';
import {
  DailyOrderGenerator,
  type DailyOrder,
} from '../gameplay/procedural/orders';
import { localDay } from '../progression/mastery';
import { isoWeekIndex } from '../progression/milestones';
import { stickerIcon, weeklyCard } from './WeeklyChallenge';
import type { rankingsPanel } from './Rankings';

const labels = ui.season;
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '') =>
  Object.assign(document.createElement(tag), { textContent: text });

export function seasonPanel(
  progress: MissionProgress,
  content: GameContent,
  rankings: ReturnType<typeof rankingsPanel>,
  start: (order: DailyOrder) => void,
) {
  const panel = node('dialog');
  panel.className = 'game-dialog progress-panel season-panel';
  panel.setAttribute('aria-labelledby', 'season-title');
  const header = node('header');
  const title = node('h2', labels.title);
  title.id = 'season-title';
  const close = node('button', ui.m5c.close);
  close.autofocus = true;
  close.addEventListener('click', () => panel.close());
  const label = node('label', ui.rankings.city);
  const city = node('select');
  for (const id of campaignCity.options)
    city.add(new Option(ui.cityPicker[id], id));
  label.append(city);
  header.append(title, label, close);
  const body = node('div');
  const boards = node('button', labels.boards);
  boards.setAttribute('aria-haspopup', 'dialog');
  boards.addEventListener('click', () =>
    rankings.openSeason(missionCity.safeParse(city.value).data),
  );
  panel.append(header, body, boards);

  function render() {
    const id = campaignCity.parse(city.value);
    const day = localDay(new Date());
    const generator = new DailyOrderGenerator(id, routes[id], content);
    const entries = progress.seasonOrders(content, generator, id, day);
    if (!entries) return panel.close();
    const weekly = progress.weeklyChallenge(content, id, day);
    const count = entries.filter((entry) => entry.done).length;
    const heading = node('h3', labels.orders);
    heading.id = 'season-orders';
    const list = node('ol');
    list.setAttribute('aria-labelledby', heading.id);
    for (const { order, done } of entries) {
      const row = node('li');
      const name = translate(order.definition.tytul, order.text);
      const rule = content.przepisy.przepisy.find(
        (r) => r.id === order.definition.reguly_cwiczone[0],
      )!;
      const info = node('div');
      info.append(node('strong', name), node('span', rule.tytul));
      const inspection = order.definition.cele[0]?.typ === 'przeglad_garaz';
      if (inspection) info.append(node('span', ui.procedural.templates.garage));
      row.append(info);
      if (done) row.append(node('strong', ui.m5c.done));
      else {
        const ride = node('button', labels.start);
        ride.setAttribute(
          'aria-label',
          [labels.start, name, rule.tytul].join(' · '),
        );
        if (inspection)
          ride.setAttribute('aria-description', ui.procedural.templates.garage);
        ride.addEventListener('click', () => {
          if (isoWeekIndex(localDay(new Date())) !== order.seasonWeek)
            return render();
          if (progress.unlocks(content).has('sezon')) start(order);
        });
        row.append(ride);
      }
      list.append(row);
    }
    const reward = node('p');
    reward.className = 'season-reward';
    reward.append(
      stickerIcon('sezon'),
      count === entries.length
        ? labels.earned
        : translate(
            progress.store.profile.stickers.includes('sezon')
              ? 'season.repeatReward'
              : 'season.reward',
            {
              tokens: String(content.balans.sezon.zetony),
              sticker: ui.m5c.stickerNames.sezon,
            },
          ),
    );
    body.replaceChildren(heading, node('p', labels.instructions), list, reward);
    if (weekly) body.append(weeklyCard(weekly));
    boards.hidden = !progress.rankings?.enabled;
  }
  city.addEventListener('change', render);
  function open(selected: CampaignCity) {
    if (!progress.unlocks(content).has('sezon')) return;
    city.value = selected;
    panel.showModal();
    render();
    panel.scrollTop = 0;
  }
  return { panel, open };
}
