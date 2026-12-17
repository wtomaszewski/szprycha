import type { GameContent } from '../content/schemas';
import type { Item } from '../content/workshop';
import type { ProgressProfile, ProgressStore } from '../core/progressStore';
import { reputationXp } from './reputation';

type Ranks = GameContent['balans']['rangi'];

export function available(profile: ProgressProfile, item: Item, ranks: Ranks) {
  if (!item.ranga) return true;
  const rank = ranks.find(({ id }) => id === item.ranga);
  return (
    !!rank &&
    (item.id !== 'bellGold' || rank.odblokuj.includes('zloty_dzwonek')) &&
    (rank.xp === null
      ? profile.licencePassed
      : reputationXp(profile) >= rank.xp)
  );
}

type Action = 'buy' | 'equip' | 'remove';

function apply(
  profile: ProgressProfile,
  item: Item,
  action: Action,
  ranks: Ranks,
) {
  const { owned, equipped } = profile.workshop;
  // A prize enters the inventory on first use, never via checkout.
  if (item.cena === 0) {
    if (item.id === 'bellGold') {
      if (!available(profile, item, ranks)) return 'locked';
    } else if (!profile.stickers.includes(item.id)) return 'missing';
    if (action === 'buy') return 'owned';
    if (!owned.includes(item.id)) owned.push(item.id);
  }
  if (action === 'buy') {
    if (owned.includes(item.id)) return 'owned';
    if (!available(profile, item, ranks)) return 'locked';
    if (profile.progression.tokens < item.cena) return 'short';
    profile.progression.tokens -= item.cena;
    owned.push(item.id);
    return 'bought';
  }
  if (!owned.includes(item.id)) return 'missing';
  if (action === 'remove') {
    if (equipped[item.kategoria] === item.id) delete equipped[item.kategoria];
    return 'removed';
  }
  Object.assign(equipped, { [item.kategoria]: item.id });
  return 'equipped';
}

// change replays the same edit on the latest record in one readwrite transaction.
// Only show its final result, including a refusal if another tab spent the balance.
export async function workshopAction(
  store: ProgressStore,
  item: Item,
  action: Action,
  ranks: Ranks,
) {
  let latest = store.profile;
  let result: ReturnType<typeof apply>;
  store.change((profile) => {
    latest = profile;
    result = apply(profile, item, action, ranks);
  });
  await store.flush();
  if (!store.sessionOnly) {
    store.profile.progression.tokens = latest.progression.tokens;
    store.profile.workshop = latest.workshop;
  }
  return result!;
}
