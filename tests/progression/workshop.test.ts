import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { expect, it, vi } from 'vitest';
import {
  workshopSchema,
  pricesSchema,
  earnedDecals,
  inventorySchema,
} from '../../src/content/workshop';
import { ProgressStore } from '../../src/core/progressStore';
import { workshopAction } from '../../src/progression/workshop';
import { readContent } from '../../tools/content';

const {
  warsztat,
  balans: { rangi, warsztat: prices },
} = await readContent();
const first = warsztat.find((item) => item.id === 'lime')!;
const second = warsztat.find((item) => item.id === 'stripe')!;
const locked = warsztat.find((item) => item.ranga === 'kurier')!;
const buy = (store: ProgressStore, item = first) =>
  workshopAction(store, item, 'buy', rangi);

it('validates unique IDs, matching categories and positive prices', () => {
  expect(first.cena).toBe(prices.start);
  expect(workshopSchema.safeParse([...warsztat, first]).success).toBe(false);
  for (const field of [
    { cena: 0 },
    { cena: -1 },
    { kategoria: 'lights' },
    { kategoria: 'kask' },
    { id: 'brake' },
  ])
    expect(
      workshopSchema.safeParse([{ ...first, ...field }, ...warsztat.slice(1)])
        .success,
    ).toBe(false);
  expect(pricesSchema.safeParse({ ...prices, start: 0 }).success).toBe(false);
});

it('checks funds and rank, never charges twice and lets owners switch back for free', async () => {
  const store = new ProgressStore();
  const { progression, workshop } = store.profile;
  progression.tokens = first.cena - 1;
  expect(await buy(store)).toBe('short');
  expect(progression.tokens).toBe(first.cena - 1);
  expect(await workshopAction(store, first, 'equip', rangi)).toBe('missing');
  progression.tokens = locked.cena;
  expect(await buy(store, locked)).toBe('locked');
  expect(workshop.owned).toEqual([]);
  store.profile.quizXp = 2000;
  expect(await buy(store, locked)).toBe('bought');
  expect(await buy(store, locked)).toBe('owned');
  await workshopAction(store, locked, 'equip', rangi);
  expect(workshop.equipped.kask).toBe(locked.id);
  await workshopAction(store, locked, 'remove', rangi);
  expect(workshop.equipped).toEqual({});
  expect(workshop.owned).toEqual([locked.id]);
  expect(progression.tokens).toBe(0);
});

it.each([first, second])(
  'serializes competing purchases for $id and reconciles the losing tab',
  async (other) => {
    const db = new IDBFactory();
    const a = await ProgressStore.open(db);
    a.change((p) => {
      p.progression.tokens = second.cena;
    });
    await a.flush();
    const b = await ProgressStore.open(db);
    const writes = vi.spyOn(IDBObjectStore.prototype, 'put');
    try {
      expect(await Promise.all([buy(a), buy(b, other)])).toEqual([
        'bought',
        other === first ? 'owned' : 'short',
      ]);
      expect(writes).toHaveBeenCalledTimes(2);
      for (const [record] of writes.mock.calls)
        expect(record).toMatchObject({
          progression: { tokens: second.cena - first.cena },
          workshop: { owned: [first.id] },
        });
    } finally {
      writes.mockRestore();
    }
    const saved = await ProgressStore.open(db);
    expect(b.profile.workshop).toEqual(saved.profile.workshop);
    expect(b.profile.progression.tokens).toBe(saved.profile.progression.tokens);
    await workshopAction(a, first, 'equip', rangi);
    const otherRider = (await a.addProfile())!;
    expect(otherRider.profile.workshop).toEqual({ owned: [], equipped: {} });
    expect(
      (await otherRider.selectProfile(a.localId))?.profile.workshop.equipped
        .rama,
    ).toBe(first.id);
  },
);

it('loads the original v18 workshop and checks ownership and category on new slots', async () => {
  const legacy = {
    owned: ['lime', 'dots', 'bellGlass'],
    equipped: { rama: 'lime', kask: 'dots', dzwonek: 'bellGlass' },
  };
  const db = new IDBFactory();
  const store = await ProgressStore.open(db, {
    getItem: () =>
      JSON.stringify({
        ...new ProgressStore().profile,
        version: 18,
        workshop: legacy,
      }),
    removeItem: () => {},
  });
  expect(store.profile.workshop).toEqual(legacy);
  for (const equipped of [
    { avatar: 'echo' },
    { slad: 'heart' },
    { naklejka: 'ice' },
    { avatar: 'data:image/png;base64,xyz' },
  ])
    expect(
      inventorySchema.safeParse({ owned: ['ice', 'heart'], equipped }).success,
    ).toBe(false);
});

it('persists new purchases on one rider, independently of helmet and other riders', async () => {
  const db = new IDBFactory();
  const store = await ProgressStore.open(db);
  const items = warsztat.filter((item) =>
    ['heart', 'ice', 'echo'].includes(item.id),
  );
  store.change((p) => {
    p.progression.tokens = items.reduce((sum, item) => sum + item.cena, 0);
    p.avatarId = 'blue';
  });
  for (const item of items) {
    expect(await workshopAction(store, item, 'equip', rangi)).toBe('missing');
    expect(await buy(store, item)).toBe('bought');
    expect(await workshopAction(store, item, 'equip', rangi)).toBe('equipped');
  }
  expect((await store.listProfiles())[0]?.avatarId).toBe('echo');
  const other = (await store.addProfile())!;
  expect(other.profile.workshop).toEqual({ owned: [], equipped: {} });
  const restored = (await other.selectProfile(store.localId))!;
  expect(restored.profile).toMatchObject({
    avatarId: 'blue',
    progression: { tokens: 0 },
    workshop: { equipped: { naklejka: 'heart', slad: 'ice', avatar: 'echo' } },
  });
  for (const item of items)
    expect(await workshopAction(restored, item, 'remove', rangi)).toBe(
      'removed',
    );
  expect((await restored.listProfiles())[0]?.avatarId).toBe('blue');
  expect(restored.profile.workshop.equipped).toEqual({});
});

it('only fits earned challenge and season decals for free, one at a time', async () => {
  const store = new ProgressStore();
  const prizes = earnedDecals([
    'slonce',
    'ksiezyc',
    'sniezynka',
    'sezon',
    'unknown',
  ]);
  expect(prizes).toHaveLength(4);
  for (const prize of prizes) {
    expect(await workshopAction(store, prize, 'equip', rangi)).toBe('missing');
    store.profile.stickers.push(prize.id);
    expect(await workshopAction(store, prize, 'equip', rangi)).toBe('equipped');
    expect(store.profile.workshop.equipped).toEqual({ naklejka: prize.id });
    expect(inventorySchema.safeParse(store.profile.workshop).success).toBe(
      true,
    );
  }
  expect(store.profile.progression.tokens).toBe(0);
});
