import { collectionIds } from '../../src/progression/collections';
import { IDBDatabase, IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi } from 'vitest';
import { ProgressStore, type RideVerdict } from '../../src/core/progressStore';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { BreakReminder } from '../../src/progression/breakReminder';
import type { ModuleId } from '../../src/progression/mastery';
import { generateDailyChallenges } from '../../src/progression/milestones';
import { TICKS_PER_SECOND } from '../../src/rules/types';
import { readContent } from '../../tools/content';

const content = await readContent();
const { balans } = content;
const date = '2026-11-22';
const fakePhoto = 'data:image/png;base64,iVBORw0KGgo=';
const stop: RideVerdict = { ruleId: 'ZNAK-STOP', kind: 'good' };
const kurier = balans.rangi.find(({ id }) => id === 'kurier')!;

function configured(store = new ProgressStore()) {
  const progress = new MissionProgress(store);
  progress.milestones(content);
  return progress;
}

function ride(
  progress: MissionProgress,
  ruleId: string,
  times: number,
  day = date,
) {
  const verdict: RideVerdict = { ruleId, kind: 'good' };
  for (let n = 0; n < times; n++)
    progress.recordRide([verdict], n + 1, balans.mastery, day);
}

describe('docs/04 §8 — achievements and collection', () => {
  it('requires all main missions of act 3 in one city and both named campaigns', () => {
    const progress = configured();
    const awards = progress.store.profile.achievementXp;
    const act = content.misje.filter(
      (m) => m.miasto === 'zakopane' && m.akt === 3 && !m.poboczna,
    );
    for (const mission of act.slice(1)) progress.complete(mission);
    expect(awards.turbo_nawrocony).toBeUndefined();
    progress.complete(act[0]!);
    expect(awards.turbo_nawrocony).toBe(100);
    for (const mission of content.misje.filter(
      (m) => m.miasto === 'warszawa' && !m.poboczna,
    ))
      progress.complete(mission);
    const second = content.misje.filter(
      (m) => m.miasto === 'wroclaw' && !m.poboczna,
    );
    for (const mission of second.slice(1)) progress.complete(mission);
    expect(awards.dwa_miasta).toBeUndefined();
    progress.complete(second[0]!);
    progress.complete(second[0]!);
    expect(awards.dwa_miasta).toBe(200);
    expect(progress.tokens).toBe(150);
  });

  it.each([false, true])(
    'restores rewards once across reloads (licence %s)',
    async (licencePassed) => {
      const factory = new IDBFactory();
      const store = await ProgressStore.open(factory);
      store.change((profile) => {
        profile.completed = content.misje
          .filter(
            (m) => !m.poboczna && ['warszawa', 'wroclaw'].includes(m.miasto),
          )
          .map((m) => m.id);
        profile.licencePassed = licencePassed;
      });
      await store.flush();
      for (let i = 0; i < 2; i++) {
        const progress = new MissionProgress(await ProgressStore.open(factory));
        progress.restoreAchievements(content);
        expect(progress.store.profile.achievementXp).toEqual({
          turbo_nawrocony: 100,
          dwa_miasta: 200,
          ...(licencePassed ? { legenda: 400 } : {}),
        });
        expect(progress.tokens).toBe(licencePassed ? 350 : 150);
        await progress.store.flush();
      }
    },
  );

  it('pays once at the data threshold and makes the reward count toward XP', () => {
    const progress = configured();
    const award = content.osiagniecia.osiagniecia.find(
      ({ id }) => id === 'reka_w_gore',
    )!;
    expect(award.warunek).toEqual({ good: 'MAN-01', ile: 50 });
    const good: RideVerdict = { ruleId: 'MAN-01', kind: 'good' };
    const minor: RideVerdict = { ruleId: 'MAN-01', kind: 'minor' };
    for (let i = 0; i < 49; i++) {
      progress.recordRide([minor], 1, balans.mastery, date);
      progress.recordRide([good], 1, balans.mastery, date);
    }
    expect(progress.tokens).toBe(0);
    progress.recordRide([good], 2, balans.mastery, date);
    progress.recordRide([good], 3, balans.mastery, date);
    expect(progress.tokens).toBe(award.zetony);
    expect(progress.xp).toBe(award.zetony * balans.osiagniecia.xp_za_zeton);
    expect(progress.store.profile.mastery['MAN-01']?.goodToday).toBe(30);
  });

  it.each(['minor', 'major'] as const)(
    'ignores a %s and any good verdicts in the same tick for awards',
    (kind) => {
      const progress = configured();
      progress.store.profile.missionPoints = kurier.xp! * 2;
      progress.store.profile.nicknameSeed = 1;
      const today = progress.dailyChallenges(content, date);
      const challenge = today.find((item) => 'good' in item)!;
      for (let n = 0; n < 50; n++)
        progress.recordRide(
          [
            { ruleId: 'MAN-01', kind },
            { ruleId: 'MAN-01', kind: 'good' },
            { ruleId: challenge.good, kind: 'good' },
          ],
          n + 1,
          balans.mastery,
          date,
        );
      expect(progress.tokens).toBe(0);
      expect(progress.store.profile.achievementXp).toEqual({});
      expect(progress.store.profile.goodHabits).toEqual({});
      expect(progress.dailyChallenges(content, date)).toEqual(today);
    },
  );

  it('uses module totals, conjunctive conditions and clean series', () => {
    const progress = configured();
    ride(progress, 'PIER-09', 20);
    ride(progress, 'MSC-02', 9);
    expect(progress.store.profile.achievementXp).toHaveProperty('seria_5');
    expect(progress.store.profile.achievementXp).not.toHaveProperty(
      'tramwajarz',
    );
    ride(progress, 'MSC-02', 1);
    expect(progress.store.profile.achievementXp).toHaveProperty('tramwajarz');
    ride(progress, 'PIER-01', 79);
    expect(progress.store.profile.achievementXp).not.toHaveProperty(
      'pan_pierwszenstwo',
    );
    ride(progress, 'PIER-02', 100);
    expect(progress.store.profile.achievementXp).toMatchObject({
      pan_pierwszenstwo: 100,
      seria_100: 160,
    });
  });

  it('resets the achievement streak on a dirty tick, including its trailing good verdicts', () => {
    const progress = configured();
    ride(progress, 'MAN-04', 11);
    progress.recordRide(
      [
        { ruleId: 'MAN-01', kind: 'minor' },
        { ruleId: 'MAN-04', kind: 'good' },
      ],
      11,
      balans.mastery,
      date,
    );
    ride(progress, 'MAN-04', 11);
    expect(progress.store.profile.achievementSeries).toBe(11);
    expect(progress.store.profile.achievementXp).not.toHaveProperty('seria_5');
    ride(progress, 'MAN-04', 1);
    expect(progress.store.profile.achievementXp).toHaveProperty('seria_5');
  });

  it('counts clean completions and excludes control questions from achievements', () => {
    const progress = configured();
    const mission = content.misje.find(
      ({ zleceniodawca }) => zleceniodawca === 'pani_halina',
    )!;
    const reward = {
      points: 1000,
      stars: 0,
      balance: balans.gwiazdki,
    } as const;
    for (let i = 0; i < 20; i++) {
      progress.recordControlAnswer('ZNAK-STOP', true, balans.mastery);
      progress.complete(mission, { ...reward, clean: false });
    }
    expect(progress.store.profile.cleanMissions).toEqual({});
    expect(progress.tokens).toBe(0);
    for (let i = 0; i < 10; i++)
      progress.complete(mission, { ...reward, clean: true });
    expect(progress.store.profile.achievementXp).toEqual({ dobry_sasiad: 60 });
    expect(progress.store.profile.quiz.streak).toBe(0);
  });

  it.each([
    ['mermaids', 'syreni_spiew', 40],
    ['gnomes', 'krasnologia', 100],
  ] as const)(
    'pays for %s once and keeps finds on the active profile',
    async (field, award, tokens) => {
      const factory = new IDBFactory();
      const progress = configured(await ProgressStore.open(factory));
      const ids = collectionIds[field];
      const last = ids.at(-1)!;
      progress.store.change((p) => {
        p[field] = [...ids.slice(0, -1), ids[0]!, 'unknown'];
      });
      progress.restoreAchievements(content);
      expect(progress.tokens).toBe(0);
      progress.collect(content, field, last, ['GDZIE-01']);
      progress.collect(content, field, last, ['GDZIE-01']);
      await progress.store.flush();
      const loaded = configured(await ProgressStore.open(factory));
      loaded.restoreAchievements(content);
      expect(loaded.store.profile[field]?.filter((id) => id === last)).toEqual([
        last,
      ]);
      expect(loaded.tokens).toBe(tokens);
      expect(loaded.store.profile.achievementXp).toEqual({
        [award]: tokens * balans.osiagniecia.xp_za_zeton,
      });
      const second = (await loaded.store.addProfile())!;
      expect(second.profile[field]).toBeUndefined();
      expect(second.profile.achievementXp).toEqual({});
      configured(second).collect(content, field, last, ['GDZIE-01']);
      const first = (await second.selectProfile(loaded.store.localId))!;
      expect(first.profile[field]).toEqual(loaded.store.profile[field]);
      expect(second.profile[field]).toEqual([last]);
    },
  );

  it('restores a full pre-M19 collection once', () => {
    const progress = configured();
    progress.store.profile.gnomes = [...collectionIds.gnomes];
    progress.restoreAchievements(content);
    progress.restoreAchievements(content);
    expect(progress.tokens).toBe(100);
    expect(progress.store.profile.achievementXp.krasnologia).toBe(200);
  });

  it('stores unique catalog photos, pays the full-album award once and restores it on reload', async () => {
    const factory = new IDBFactory();
    const progress = configured(await ProgressStore.open(factory));
    expect(progress.photograph(content, 'B-9999', fakePhoto)).toBe(false);
    for (const { kod } of content.znaki.znaki.slice(0, -1))
      expect(progress.photograph(content, kod, fakePhoto)).toBe(true);
    expect(progress.tokens).toBe(0);
    const last = content.znaki.znaki.at(-1)!.kod;
    expect(progress.photograph(content, last, fakePhoto)).toBe(true);
    expect(progress.photograph(content, last, fakePhoto)).toBe(false);
    await progress.store.flush();
    const reloaded = await ProgressStore.open(factory);
    expect(reloaded.profile.signPhotos['A-7']).toBe(fakePhoto);
    expect(reloaded.profile.progression.tokens).toBe(100);
    expect(reloaded.profile.achievementXp).toEqual({ kolekcjoner: 200 });
  });
});

describe('docs/04 §9 — daily challenges', () => {
  it('is deterministic per date and seed and fills the priority slots with the weakest playable module', () => {
    const rules = content.przepisy.przepisy;
    const templates = content.wyzwania.wyzwania.map((item) => ({
      ...item,
      module:
        'quiz_modul' in item
          ? item.quiz_modul
          : rules.find(({ id }) => id === item.good)!.modul,
    }));
    const mastery = (module: ModuleId) => (module === 'M03' ? 13 : 50);
    const generate = (day: string, seed: number) =>
      generateDailyChallenges(
        day,
        seed,
        templates,
        mastery,
        balans.wyzwania_dzienne,
      );
    const today = generate(date, 42);
    expect(today).toEqual(generate(date, 42));
    expect(today).toHaveLength(3);
    expect(new Set(today.map(({ id }) => id)).size).toBe(3);
    expect(today.slice(0, 2).map(({ module }) => module)).toEqual([
      'M03',
      'M03',
    ]);
    expect(
      new Set(
        Array.from({ length: 16 }, (_, seed) =>
          JSON.stringify(generate(date, seed)),
        ),
      ).size,
    ).toBeGreaterThan(1);
    expect(
      new Set(
        Array.from({ length: 16 }, (_, day) =>
          JSON.stringify(
            generate(`2026-12-${String(day + 1).padStart(2, '0')}`, 42),
          ),
        ),
      ).size,
    ).toBeGreaterThan(1);
  });

  it('prioritizes the weakest quiz-only module, but only when enough cards are due', () => {
    const progress = configured();
    const profile = progress.store.profile;
    profile.missionPoints = kurier.xp! * 2;
    for (const { id, modul } of content.przepisy.przepisy)
      if (modul !== 'M07') profile.mastery[id] = { value: 100, goodToday: 0 };
    const [first] = progress.dailyChallenges(content, date);
    expect(first).toMatchObject({ quiz_modul: 'M07', ile: 5 });
    const questions = content.pytania.pytania.filter((q) => q.modul === 'M07');
    for (const q of questions.slice(4))
      profile.quiz.cards[q.id] = { box: 3, due: '2026-11-25' };
    const tomorrow = progress.dailyChallenges(content, '2026-11-23');
    expect(tomorrow).toHaveLength(3);
    expect(tomorrow.some((item) => item.module === 'M07')).toBe(false);
  });

  it('keeps three ride goals if the quiz unlocks later than daily challenges', () => {
    const delayed = structuredClone(content);
    const rank = delayed.balans.rangi.find((r) => r.id === 'kurier')!;
    rank.odblokuj = rank.odblokuj.filter((flag) => flag !== 'quiz');
    delayed.balans.rangi
      .find((r) => r.id === 'kurier_pro')!
      .odblokuj.push('quiz');
    const progress = new MissionProgress();
    progress.store.profile.missionPoints = kurier.xp! * 2;
    progress.store.profile.nicknameSeed = 0;
    const cards = progress.dailyChallenges(delayed, date);
    expect(cards).toHaveLength(3);
    expect(cards.every((item) => 'good' in item)).toBe(true);
  });

  it('counts unique correct cards across reloads and tabs, pays once and starts fresh next day', async () => {
    const factory = new IDBFactory();
    const progress = configured(await ProgressStore.open(factory));
    const questions = content.pytania.pytania.filter((q) => q.modul === 'M07');
    progress.store.change((profile) => {
      profile.missionPoints = kurier.xp! * 2;
      for (const { id, modul } of content.przepisy.przepisy)
        if (modul !== 'M07') profile.mastery[id] = { value: 100, goodToday: 0 };
      // Exactly five cards are due, including the first answer of the day.
      for (const q of questions.slice(5))
        profile.quiz.cards[q.id] = { box: 3, due: '2026-11-23' };
    });
    const first = questions[0]!;
    progress.answerPracticeQuestion(content, first, first.poprawna, date);
    const [goal] = progress.dailyChallenges(content, date);
    expect(goal).toMatchObject({ quiz_modul: 'M07', count: 1 });
    await progress.store.flush();
    const next = configured(await ProgressStore.open(factory));
    const second = questions[1]!;
    next.answerPracticeQuestion(content, first, first.poprawna, date);
    next.answerPracticeQuestion(
      content,
      second,
      (second.poprawna + 1) % second.odpowiedzi.length,
      date,
    );
    const other = content.pytania.pytania.find((q) => q.modul !== 'M07')!;
    next.answerPracticeQuestion(content, other, other.poprawna, date);
    expect(next.dailyChallenges(content, date)[0]?.count).toBe(1);
    for (const q of questions.slice(1, 4))
      next.answerPracticeQuestion(content, q, q.poprawna, date);
    expect(next.tokens).toBe(0);
    await next.store.flush();
    const tab = configured(await ProgressStore.open(factory));
    const last = questions[4]!;
    for (const player of [next, tab])
      player.answerPracticeQuestion(content, last, last.poprawna, date);
    await Promise.all([next.store.flush(), tab.store.flush()]);
    const saved = configured(await ProgressStore.open(factory));
    expect(saved.dailyChallenges(content, date)[0]).toMatchObject({
      completed: true,
      count: 5,
    });
    expect(saved.tokens).toBe(balans.wyzwania_dzienne.zetony);
    expect(saved.store.profile.stickers).toEqual([goal!.naklejka]);
    const tomorrow = '2026-11-23';
    saved.answerPracticeQuestion(content, second, second.poprawna, tomorrow);
    expect(saved.dailyChallenges(content, tomorrow)[0]).toMatchObject({
      quiz_modul: 'M07',
      count: 1,
    });
  });

  it('keeps the STOP ride and signs quiz independent on the same day', () => {
    const progress = configured();
    progress.store.profile.missionPoints = kurier.xp! * 2;
    progress.store.profile.nicknameSeed = 41;
    const cards = () => progress.dailyChallenges(content, date);
    const stopGoal = () => cards().find((item) => item.id === 'stop')!;
    const quizGoal = () => cards().find((item) => item.id === 'quiz_m03')!;
    const question = content.pytania.pytania.find((q) => q.modul === 'M03')!;
    progress.answerPracticeQuestion(content, question, question.poprawna, date);
    expect(stopGoal().count).toBe(0);
    ride(progress, stop.ruleId, stopGoal().ile + 1);
    expect(stopGoal()).toMatchObject({ count: 3, completed: true });
    expect(progress.tokens).toBe(balans.wyzwania_dzienne.zetony);
    expect(quizGoal()).toMatchObject({ count: 1, completed: false });
  });

  it('retains earned rewards across skipped days and only pays again for new good behavior', () => {
    const progress = configured();
    expect(progress.dailyChallenges(content, date)).toEqual([]);
    progress.store.profile.missionPoints = kurier.xp! * 2;
    progress.store.profile.nicknameSeed = 1;
    for (const { id, modul } of content.przepisy.przepisy)
      if (modul !== 'M03')
        progress.store.profile.mastery[id] = { value: 100, goodToday: 0 };
    const today = progress.dailyChallenges(content, date);
    const rides = today.filter((item) => 'good' in item);
    const first = rides.find(({ id }) => id === 'stop')!;
    const second = rides.find(({ id }) => id === 'swiatla')!;
    ride(progress, first.good, first.ile + 2);
    expect(
      progress.dailyChallenges(content, date).find(({ id }) => id === first.id),
    ).toMatchObject({
      count: first.ile,
      completed: true,
    });
    const tokens = progress.tokens;
    expect(tokens).toBe(balans.wyzwania_dzienne.zetony);
    expect(progress.store.profile.stickers).toEqual([first.naklejka]);
    const later = '2026-12-10';
    expect(progress.dailyChallenges(content, later)).toHaveLength(3);
    expect(
      progress
        .dailyChallenges(content, later)
        .every(({ count }) => count === 0),
    ).toBe(true);
    expect(progress.dailyChallenges(content, date)).toEqual([]);
    ride(progress, second.good, second.ile);
    expect(progress.tokens).toBe(tokens);
    expect(progress.store.profile.stickers).toEqual([first.naklejka]);
  });

  it('batches achievement and daily counters with mastery and merges payouts across tabs', async () => {
    const factory = new IDBFactory();
    const a = configured(await ProgressStore.open(factory));
    a.store.change((profile) => {
      profile.missionPoints = kurier.xp! * 2;
      profile.nicknameSeed = 1;
      for (const { id, modul } of content.przepisy.przepisy)
        if (modul !== 'M03') profile.mastery[id] = { value: 100, goodToday: 0 };
    });
    const challenge = a
      .dailyChallenges(content, date)
      .filter((item) => 'good' in item)
      .find(({ id }) => id === 'stop');
    expect(challenge).toBeDefined();
    await a.store.flush();
    const b = configured(await ProgressStore.open(factory));
    const transactions = vi.spyOn(IDBDatabase.prototype, 'transaction');
    try {
      for (const progress of [a, b]) {
        ride(progress, challenge!.good, challenge!.ile);
        ride(progress, stop.ruleId, 25);
      }
      expect(transactions).not.toHaveBeenCalled();
      await Promise.all([a.store.flush(), b.store.flush()]);
      expect(transactions).toHaveBeenCalledTimes(2);
    } finally {
      transactions.mockRestore();
    }
    const reloaded = await ProgressStore.open(factory);
    const profile = reloaded.profile;
    expect(
      profile.daily?.entries.find(({ id }) => id === challenge!.id),
    ).toEqual({ id: challenge!.id, count: challenge!.ile, completed: true });
    expect(profile.stickers).toEqual([challenge!.naklejka]);
    expect(profile.goodHabits['ZNAK-STOP']).toBe(50 + challenge!.ile * 2);
    expect(profile.achievementXp).toEqual({
      seria_5: 40,
      stop_znaczy_stop: 50,
    });
    expect(profile.progression.tokens).toBe(
      20 + 25 + balans.wyzwania_dzienne.zetony,
    );
  });

  it('replays a batch through midnight in date order', async () => {
    const factory = new IDBFactory();
    const progress = configured(await ProgressStore.open(factory));
    progress.store.change((profile) => {
      profile.missionPoints = kurier.xp! * 2;
      profile.nicknameSeed = 1;
    });
    const today = progress
      .dailyChallenges(content, date)
      .find((item) => 'good' in item);
    await progress.store.flush();
    const tomorrow = '2026-11-23';
    ride(progress, today!.good, today!.ile);
    for (let i = today!.ile; i < 5 * TICKS_PER_SECOND; i++)
      progress.recordRide([], 0, balans.mastery, tomorrow);
    progress.recordRide(
      [{ kind: 'minor', ruleId: 'MAN-01' }],
      0,
      balans.mastery,
      tomorrow,
    );
    const next = progress
      .dailyChallenges(content, tomorrow)
      .find((item) => 'good' in item);
    ride(progress, next!.good, next!.ile, tomorrow);
    await progress.store.flush();
    const profile = (await ProgressStore.open(factory)).profile;
    expect(profile.daily?.date).toBe(tomorrow);
    expect(profile.progression.tokens).toBe(2 * balans.wyzwania_dzienne.zetony);
    expect(profile.stickers).toContain(today!.naklejka);
    expect(profile.stickers).toContain(next!.naklejka);
  });
});

describe('docs/04 §10 — breaks', () => {
  it('suggests one break at 30 minutes of active play and keeps play and earnings independent', () => {
    const progress = configured();
    const minutes = progress.breakMinutes(balans.zdrowe_granie);
    expect(minutes).toBe(30);
    expect(progress.playFor(1799, minutes)).toBe(false);
    expect(progress.playFor(1, minutes)).toBe(true);
    expect(progress.playFor(1800, minutes)).toBe(false);
    expect(progress.tokens).toBe(0);
    expect(progress.xp).toBe(0);
    ride(progress, 'MAN-01', 50);
    expect(progress.store.profile.achievementXp).toHaveProperty('reka_w_gore');
  });

  it('uses and persists a supported time setting', async () => {
    const factory = new IDBFactory();
    const progress = configured(await ProgressStore.open(factory));
    const balance = balans.zdrowe_granie;
    progress.setBreakMinutes(15, balance);
    progress.setBreakMinutes(0, balance);
    await progress.store.flush();
    const next = configured(await ProgressStore.open(factory));
    expect(next.breakMinutes(balance)).toBe(15);
    const reminder = new BreakReminder();
    expect(reminder.advance(3600, null)).toBe(false);
    expect(reminder.advance(899, next.breakMinutes(balance))).toBe(false);
    expect(reminder.advance(1, next.breakMinutes(balance))).toBe(true);
  });
});
