import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { isGeneratedNickname } from '../../src/content/nicknames';
import {
  ProgressStore,
  type ProgressProfile,
} from '../../src/core/progressStore';
import { MissionProgress } from '../../src/gameplay/MissionProgress';
import { readContent } from '../../tools/content';
import { RankingClient } from '../../src/rankings/RankingClient';
import {
  inputHash,
  qualifies,
  RideEvidence,
} from '../../src/rankings/evidence';
import { rankingQueueLimit, rankingWeekStart } from '../../src/rankings/state';
import type { RankingVersions } from '../../src/rankings/versions';

const version = '1'.repeat(64);
const timing = { version };
const versions: RankingVersions = {
  missions: { 'WAW-A1-01': { ...timing, city: 'warszawa' } },
  ride: { warszawa: timing, wroclaw: timing },
  plac: timing,
  weeklyXp: timing,
};
const arcade = {
  kind: 'plac',
  ticks: 2_040,
  minor: 0,
  major: 0,
  speedPercent: 100,
} as const;
const hash = () => Promise.resolve('2'.repeat(64));
const ok = () => new Response(null, { status: 204 });

function addLocalData(p: ProgressProfile) {
  p.licencePassed = true;
  p.workshop = { owned: ['lime'], equipped: { rama: 'lime' } };
  p.season = {
    week: 43,
    cities: {
      warszawa: {
        generatorVersion: 2,
        mastery: { 'KASK-01': 82 },
        orders: ['a', 'b', 'c'].map((id) => ({ id, done: false })),
      },
    },
  };
  p.minimap = true;
  p.gameSpeedLocked = true;
  p.colorblind = true;
  p.stickers = ['sezon'];
  p.firstSituations = { 'KASK-01': { n: 10, bad: 0b11 } };
}

function expectNoSituations(fetcher: Mock<typeof fetch>) {
  for (const [, init] of fetcher.mock.calls) {
    const body = String(init?.body ?? '');
    expect(body).not.toContain('firstSituations');
    expect(body).not.toMatch(/"(n|bad)":/);
  }
}

async function fixture(remote = versions) {
  const db = new IDBFactory();
  const store = await ProgressStore.open(db);
  let online = false;
  const fetcher = vi
    .fn<typeof fetch>()
    .mockImplementation(async (url) =>
      new URL(String(url)).pathname.endsWith('/rules')
        ? Response.json(remote)
        : ok(),
    );
  const client = new RankingClient(
    store,
    'http://127.0.0.1:8787',
    versions,
    fetcher,
    () => online,
  );
  return {
    db,
    client,
    store,
    fetcher,
    connect: () => {
      online = true;
    },
  };
}

describe('ranking consent and uploads', () => {
  it('makes no requests before consent, even with the legacy placeholder enabled', async () => {
    const { client, store, fetcher, connect } = await fixture();
    store.change((profile) => {
      profile.onlineRankings = true;
    });
    connect();
    await client.flush();
    await expect(
      client.board({ board: 'plac' }, new AbortController().signal),
    ).rejects.toThrow();
    expect(await client.deleteProfile()).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('persists a bounded FIFO offline and retries transient failures after reload', async () => {
    const { client, db, fetcher, store } = await fixture();
    store.change((p) => {
      p.riderLook = 3;
    });
    client.setEnabled(true);
    for (let seed = 0; seed <= rankingQueueLimit; seed++)
      await client.record(arcade, seed, client.consent!, hash);
    await store.flush();
    expect(fetcher).not.toHaveBeenCalled();
    const reloaded = await ProgressStore.open(db);
    expect(reloaded.profile.rankings!.queue).toHaveLength(rankingQueueLimit);
    expect(reloaded.profile.rankings!.queue[0]!.seed).toBe(1);

    const flaky = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(versions))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockImplementation(async (url) =>
        new URL(String(url)).pathname.endsWith('/rules')
          ? Response.json(versions)
          : ok(),
      );
    const restored = new RankingClient(
      reloaded,
      'http://127.0.0.1:8787',
      versions,
      flaky,
    );
    await restored.flush();
    expect(reloaded.profile.rankings!.queue).toHaveLength(rankingQueueLimit);

    // A fresh client simulates restarting the app after the failed request.
    await new RankingClient(
      reloaded,
      'http://127.0.0.1:8787',
      versions,
      flaky,
    ).flush();
    expect(reloaded.profile.rankings!.queue).toEqual([]);
    const posts = flaky.mock.calls.filter(
      ([, init]) => init?.method === 'POST',
    );
    expect(posts).toHaveLength(rankingQueueLimit + 1);
    for (const [, init] of posts)
      expect(String(init?.body)).not.toContain('riderLook');
    expect(posts[0]![1]!.body).toEqual(posts[1]![1]!.body);
    expect(new Headers(posts[1]![1]!.headers).get('authorization')).toBe(
      'Bearer ' + store.profile.profileId,
    );
    expect(JSON.parse(String(posts[1]![1]!.body))).toMatchObject({
      nickname: store.profile.nickname,
      avatarId: store.profile.avatarId,
      score: { ...arcade, seed: 1, version, inputHash: await hash() },
    });
  });

  it.each([
    { server: 'legacy', remote: versions, supported: false, avatar: 'pink' },
    {
      server: 'unrelated feature',
      remote: { ...versions, features: ['other'] },
      avatar: 'pink',
      supported: false,
    },
    {
      server: 'title-aware',
      remote: { ...versions, features: ['legend'] },
      supported: true,
      avatar: 'pink',
    },
    {
      server: 'title and portrait',
      remote: { ...versions, features: ['legend', 'portraits'] },
      supported: true,
      avatar: 'echo',
    },
  ])(
    'delivers queued scores and weekly XP to a $server server and negotiates title-only changes',
    async ({ remote, supported, avatar }) => {
      const { client, store, db, connect, fetcher } = await fixture(remote);
      const { balans } = await readContent();
      vi.stubGlobal('window', {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        setInterval: vi.fn(),
        clearInterval: vi.fn(),
      });
      try {
        client.start([], balans);
        store.change((p) => {
          addLocalData(p);
          p.avatarId = 'pink';
          p.workshop = {
            owned: ['lime', 'echo'],
            equipped: { rama: 'lime', avatar: 'echo' },
          };
        });
        await store.addProfile();
        expect(isGeneratedNickname(store.profile.nickname)).toBe(true);
        expect(fetcher).not.toHaveBeenCalled();
        client.setEnabled(true);
        await client.record(arcade, 12, client.consent!, hash);
        store.change((p) => {
          p.quizXp += 8;
        });
        connect();
        await client.flush();
        const calls = () =>
          fetcher.mock.calls.map(([url, init]) => ({
            path: new URL(String(url)).pathname,
            method: init?.method ?? 'GET',
            body: init?.body && JSON.parse(String(init.body)),
          }));
        expect(calls()[0]).toMatchObject({ method: 'GET', path: '/v1/rules' });
        const posts = calls().filter((call) => call.method === 'POST');
        expect(posts).toHaveLength(2);
        expect(posts[0]!.body.score).toEqual({
          ...arcade,
          seed: 12,
          version,
          inputHash: await hash(),
        });
        expect(posts[1]!.body.score).toEqual({
          kind: 'weekly-xp',
          xp: 8,
          week: store.profile.rankings!.weekly!.week,
          seed: client.consent,
          version,
          inputHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        });
        for (const { body, path } of posts) {
          expect(path).toBe('/v1/scores');
          expect(body).toEqual({
            nickname: store.profile.nickname,
            avatarId: avatar,
            score: body.score,
            ...(supported ? { legend: true } : {}),
          });
        }
        await store.flush();
        expect((await ProgressStore.open(db)).profile.rankings).toMatchObject({
          queue: [],
          weekly: { sentXp: 8 },
        });
        store.change((p) => {
          p.hideLegend = true;
        });
        await client.flush();
        expect(calls().filter((call) => call.method === 'PUT')).toEqual(
          supported
            ? [true, false].map((legend) => ({
                method: 'PUT',
                path: '/v1/profile/title',
                body: { legend },
              }))
            : [],
        );
        expect(calls().filter((call) => call.method === 'POST')).toEqual(posts);
        expectNoSituations(fetcher);
        fetcher.mockClear();
        await client.flush();
        expect(fetcher).not.toHaveBeenCalled();
      } finally {
        client.stop();
        vi.unstubAllGlobals();
      }
    },
  );

  it('drops a run with a changed version and stops on opt-out', async () => {
    const { client, fetcher, store, connect } = await fixture();
    client.setEnabled(true);
    await client.record(arcade, 1, client.consent!, hash);
    fetcher.mockResolvedValueOnce(
      Response.json({ ...versions, plac: { version: '3'.repeat(64) } }),
    );
    connect();
    await client.flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(store.profile.rankings!.queue).toEqual([]);

    const oldConsent = client.consent!;
    client.setEnabled(false);
    await client.record(arcade, 2, oldConsent, hash);
    await client.flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('only publishes weekly XP earned during consent, with the Warsaw week', async () => {
    const { client, fetcher, store, connect } = await fixture();
    store.change((p) => {
      p.quizXp += 12;
    });
    client.setEnabled(true);
    store.change((p) => {
      p.missionPoints += 3;
    });
    store.change((p) => {
      p.quizXp += 4;
    });
    connect();
    await client.flush();
    await client.flush();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(String(fetcher.mock.calls[1]![1]!.body)).score,
    ).toMatchObject({
      kind: 'weekly-xp',
      xp: 5.5,
      week: rankingWeekStart(new Date()),
      version,
      inputHash: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
    expect(rankingWeekStart(new Date('2026-03-29T21:59:59Z'))).toBe(
      '2026-03-23',
    );
    expect(rankingWeekStart(new Date('2026-03-29T22:00:00Z'))).toBe(
      '2026-03-30',
    );
  });

  it('can delete after opt-out and preserves progress, including after an interrupted attempt', async () => {
    const { client, db, fetcher, store } = await fixture();
    store.change((p) => {
      p.completed.push('WAW-A1-01');
      p.quizXp = 45;
    });
    const { profileId, nickname, quizXp } = store.profile;
    client.setEnabled(true);
    await client.record(arcade, 1, client.consent!, hash);
    client.setEnabled(false);
    fetcher.mockRejectedValueOnce(new TypeError('offline'));
    expect(await client.deleteProfile()).toBe(false);
    const reloaded = await ProgressStore.open(db);
    expect(reloaded.profile.rankings).toMatchObject({
      queue: [],
      deleting: true,
    });
    expect(reloaded.profile.profileId).toBe(profileId);
    const restored = new RankingClient(
      reloaded,
      'http://127.0.0.1:8787',
      versions,
      fetcher,
    );
    expect(await restored.deleteProfile()).toBe(true);
    const request = fetcher.mock.calls[1]!;
    expect(String(request[0])).toBe('http://127.0.0.1:8787/v1/profile');
    expect(request[1]?.method).toBe('DELETE');
    expect(new Headers(request[1]?.headers).get('authorization')).toBe(
      'Bearer ' + profileId,
    );
    expect(request[1]?.body).toBeUndefined();
    expect((await ProgressStore.open(db)).profile).toMatchObject({
      profileId: expect.not.stringMatching(profileId),
      nickname,
      quizXp,
      completed: ['WAW-A1-01'],
      onlineRankings: false,
    });
    expect(reloaded.profile.rankings).toBeUndefined();
  });
});

it('limits timed boards to eligible results and measures series and clean distance per ride', async () => {
  expect(qualifies(arcade)).toBe(true);
  expect(qualifies({ ...arcade, minor: 1 })).toBe(false);
  const evidence = new RideEvidence(1, 2);
  const input = { x: 0, y: 1, brake: false, scheme: 'simple' } as const;
  const actions = { signal: null, lights: false, looking: false, bell: false };
  evidence.step(input, actions, false);
  const firstHash = await evidence.digest();
  evidence.road([{ kind: 'good' }, { kind: 'good' }], 22.5, false);
  expect(evidence.roadStats).toMatchObject({
    cleanMeters: 22,
    longestSeries: 2,
  });
  evidence.step(input, { ...actions, signal: 'left' }, false);
  expect(await evidence.digest()).not.toBe(firstHash);
  expect(await inputHash(new Uint8Array())).toBe(
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  );
  evidence.road([{ kind: 'minor' }, { kind: 'good' }], 10, false);
  expect(evidence.roadStats).toMatchObject({
    cleanMeters: 0,
    longestSeries: 2,
  });
  const mission = {
    ...evidence.roadStats,
    kind: 'mission',
    city: 'warszawa',
    missionId: 'WAW-A1-01',
    points: 100,
  } as const;
  expect(qualifies(mission)).toBe(true);
  expect(qualifies({ ...mission, major: 1 })).toBe(false);
});

it('requires consent to join, publishes limited class progress and can leave after opt-out', async () => {
  const { client, store, db, fetcher } = await fixture();
  const memberId = crypto.randomUUID();
  const signal = new AbortController().signal;
  const code = '23456789AC';
  await expect(client.joinClass(code)).rejects.toThrow('Rankings disabled');
  await expect(client.classBoard(signal)).rejects.toThrow('Rankings disabled');
  expect(fetcher).not.toHaveBeenCalled();
  store.change((profile) => {
    addLocalData(profile);
    profile.quizXp = 15;
    profile.ageBand = '10to15';
  });
  client.setEnabled(true);
  fetcher.mockResolvedValueOnce(Response.json({ memberId }, { status: 201 }));
  await client.joinClass(code.toLowerCase());
  expect(client.classJoined).toBe(true);
  expect((await ProgressStore.open(db)).profile.rankings?.classMemberId).toBe(
    memberId,
  );
  expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body))).toEqual({
    code,
    nickname: store.profile.nickname,
    xp: 15,
    practiceRuleIds: [],
    mastery: { M01: 0, M02: 0, M03: 0, M04: 0, M05: 0, M06: 0, M07: 0, M08: 0 },
  });
  fetcher.mockResolvedValueOnce(new Response(null, { status: 404 }));
  expect(await client.classBoard(signal)).toBeNull();
  client.setEnabled(false);
  await client.leaveClass();
  expect(fetcher.mock.calls[2]![1]!.method).toBe('DELETE');
  expect(client.classJoined).toBe(false);
  expect(
    (await ProgressStore.open(db)).profile.rankings?.classMemberId,
  ).toBeUndefined();
  expect(store.profile.quizXp).toBe(15);
});

it.each([75, 50] as const)(
  'keeps a %i%% ride local even after returning to full speed',
  async (speed) => {
    const { client, store, db, fetcher, connect } = await fixture();
    const progress = new MissionProgress(store);
    const { balans, misje } = await readContent();
    client.setEnabled(true);
    store.setGameSpeed(speed);
    store.rideTempo.steps(0.1, speed);
    const digest = vi.fn(hash);
    await client.record(arcade, 1, client.consent!, digest);
    store.setGameSpeed(100);
    store.rideTempo.steps(0.1, 100);
    const road = {
      ...new RideEvidence(2, client.consent!).roadStats,
      city: 'warszawa',
      ticks: 1200,
      cleanMeters: 80,
    } as const;
    await client.record({ ...road, kind: 'ride' }, 2, client.consent!, digest);
    await client.record(
      { ...road, kind: 'mission', missionId: 'WAW-A1-01', points: 1000 },
      3,
      client.consent!,
      digest,
    );
    expect(digest).not.toHaveBeenCalled();
    progress.complete(misje[0]!, {
      points: 1000,
      stars: 3,
      balance: balans.gwiazdki,
    });
    const good = [{ ruleId: 'ZNAK-STOP', kind: 'good' }] as const;
    progress.recordRide(good, 1, balans.mastery);
    store.rideTempo.reset();
    connect();
    await client.flush();
    expect(fetcher).not.toHaveBeenCalled();
    const saved = (await ProgressStore.open(db)).profile;
    expect(saved.missionPoints).toBe(1000);
    expect(saved.rankings?.weekly).toBeUndefined();
    expect(saved.rankings?.queue).toEqual([]);
    expect(saved.mastery['ZNAK-STOP']?.value).toBe(balans.mastery.good);
    expect(saved.rankedMastery).toEqual({});
    progress.recordRide(good, 1, balans.mastery);
    progress.complete(misje[0]!, {
      points: 150,
      stars: 1,
      balance: balans.gwiazdki,
    });
    fetcher.mockResolvedValueOnce(
      Response.json({ memberId: crypto.randomUUID() }, { status: 201 }),
    );
    await client.joinClass('23456789AC');
    expect(JSON.parse(String(fetcher.mock.calls[0]![1]!.body)).xp).toBe(75);
    const updated = (await ProgressStore.open(db)).profile;
    expect(updated.rankedMastery?.['ZNAK-STOP']?.value).toBe(
      balans.mastery.good,
    );
    expect(updated.rankings?.weekly?.xp).toBe(75);
  },
);

it.each([false, true])(
  'deletes local progress and only sends DELETE with recorded consent (%s)',
  async (enabled) => {
    const { client, store, fetcher } = await fixture();
    const progress = new MissionProgress(store);
    progress.rankings = client;
    const id = store.profile.profileId;
    store.change(addLocalData);
    const sibling = await store.addProfile();
    expect((await store.selectProfile(store.localId))?.profile).toMatchObject({
      workshop: { owned: ['lime'] },
      season: { week: 43 },
      minimap: true,
      licencePassed: true,
      gameSpeedLocked: true,
    });
    if (enabled) client.setEnabled(true);
    expect(await progress.deleteLocalProfile()).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(enabled ? 1 : 0);
    if (enabled) {
      const [url, init] = fetcher.mock.calls[0]!;
      expect(new URL(String(url)).pathname).toBe('/v1/profile');
      expect(init?.method).toBe('DELETE');
      expect(new Headers(init?.headers).get('Authorization')).toBe(
        'Bearer ' + id,
      );
    }
    expect(await store.selectProfile(store.localId)).toBeUndefined();
    expect((await store.listProfiles()).map((p) => p.id)).toEqual([
      sibling!.localId,
    ]);
    expect((await store.selectProfile(sibling!.localId))?.profile).toEqual(
      sibling!.profile,
    );
  },
);

it('keeps the original UUID on a failed remote deletion until the parent retries', async () => {
  const { client, store, fetcher } = await fixture();
  const progress = new MissionProgress(store);
  progress.rankings = client;
  const id = store.profile.profileId;
  client.setEnabled(true);
  fetcher.mockResolvedValueOnce(new Response(null, { status: 503 }));
  expect(await progress.deleteLocalProfile()).toBe(false);
  expect((await store.selectProfile(store.localId))?.profile.profileId).toBe(
    id,
  );
  expect(await progress.deleteLocalProfile()).toBe(true);
  expect(await store.listProfiles()).toEqual([]);
});

it('ignores malformed features without discarding the score or sending a portrait', async () => {
  const { client, store, connect, fetcher } = await fixture();
  store.change((p) => {
    p.avatarId = 'pink';
    p.workshop = { owned: ['echo'], equipped: { avatar: 'echo' } };
  });
  client.setEnabled(true);
  await client.record(arcade, 1, client.consent!, hash);
  fetcher.mockResolvedValueOnce(
    Response.json({ ...versions, features: 'portraits' }),
  );
  connect();
  await client.flush();
  expect(JSON.parse(String(fetcher.mock.calls[1]![1]!.body))).toEqual({
    nickname: store.profile.nickname,
    avatarId: 'pink',
    score: expect.objectContaining(arcade),
  });
});

it('syncs only the five weakest ranked rule IDs with consent and membership', async () => {
  const { client, store, fetcher, connect } = await fixture();
  const { przepisy, balans } = await readContent();
  const memberId = crypto.randomUUID();
  vi.stubGlobal('window', {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    setInterval: vi.fn(),
    clearInterval: vi.fn(),
  });
  try {
    client.start(przepisy.przepisy, balans);
    store.change((profile) => {
      profile.rankedMastery = Object.fromEntries(
        [
          'KASK-01',
          'WYP-01',
          'WYP-02',
          'WYP-03',
          'WYP-04',
          'WYP-05',
          'UNKNOWN',
        ].map((key, i) => [
          key,
          { value: [5, 60, 10, 5, 0, 20, 0][i]!, goodToday: 0 },
        ]),
      );
      profile.mastery = {
        ...profile.rankedMastery,
        'PIER-01': { value: 0, goodToday: 0 },
      };
      // Local errors-drop log (#323) never leaves the device.
      profile.firstSituations = {
        'KASK-01': { n: 10, bad: 0b11111 },
        'WYP-04': { n: 3, bad: 0b101 },
      };
    });
    client.setEnabled(true);
    connect();
    await client.flush();
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValueOnce(Response.json({ memberId }, { status: 201 }));
    await client.joinClass('23456789AC');
    const body = (n: number) =>
      JSON.parse(String(fetcher.mock.calls[n]![1]!.body));
    expect(body(0).practiceRuleIds).toEqual([
      'WYP-04',
      'KASK-01',
      'WYP-03',
      'WYP-02',
      'WYP-05',
    ]);
    store.change((p) => {
      p.rankedMastery!['WYP-01']!.value = 0;
      p.rankedMastery!['WYP-04']!.value = 60;
    });
    await client.flush();
    expect(body(1)).toEqual({
      memberId,
      nickname: store.profile.nickname,
      xp: 0,
      mastery: body(0).mastery,
      practiceRuleIds: ['WYP-01', 'KASK-01', 'WYP-03', 'WYP-02', 'WYP-05'],
    });
    store.change((p) => {
      for (const entry of Object.values(p.rankedMastery!))
        entry.value = balans.licencja.mastery_min_modul;
    });
    await client.flush();
    expect(body(2).practiceRuleIds).toEqual([]);
    client.setEnabled(false);
    store.change((p) => {
      p.rankedMastery = {};
    });
    await client.flush();
    expect(fetcher).toHaveBeenCalledTimes(3);
    expectNoSituations(fetcher);
  } finally {
    client.stop();
    vi.unstubAllGlobals();
  }
});
