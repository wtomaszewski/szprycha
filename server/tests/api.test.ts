import {
  avatarIds,
  portraitAccept,
  isPortrait,
} from '../../src/content/avatars.ts';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { nicknameAt, migrateNickname } from '../../src/content/nicknames.ts';
import type { RankingScore } from '../../src/content/rankings.ts';
import { rankingVersions } from '../../src/rankings/versions.ts';
import { buildRankingRules } from '../../tools/ranking-rules.ts';
import { createRankingServer } from '../src/http.ts';
import type { RankingRules } from '../src/rules.ts';
import { RankingStore } from '../src/store.ts';

const root = fileURLToPath(new URL('../../', import.meta.url));
const id = (n: number) =>
  `9bdc4111-a502-4aaf-b77d-${String(n).padStart(12, '0')}`;
const hash = (n: number) =>
  createHash('sha256').update(String(n)).digest('hex');
const fixed = '2026-03-28T17:00:00Z';
const origin = 'https://gra.example';
const season = { anchor: '2026-03-30', weeks: 2 };
let rules: RankingRules;
const close: (() => Promise<void>)[] = [];

beforeAll(async () => {
  rules = await buildRankingRules(root);
});
afterEach(async () => {
  for (const dispose of close.splice(0).reverse()) await dispose();
});

async function fixture({
  file = ':memory:',
  initial = fixed,
  limit = 240,
  catalog = rules,
} = {}) {
  let now = new Date(initial);
  const store = new RankingStore(file);
  const server = createRankingServer({
    store,
    rules: catalog,
    season,
    now: () => now,
    origins: [origin],
    requestsPerMinute: limit,
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let open = true;
  const stop = async () => {
    if (!open) return;
    open = false;
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    store.close();
  };
  close.push(stop);
  const address = server.address();
  if (typeof address !== 'object' || !address)
    throw new Error('No server address');
  const base = `http://127.0.0.1:${address.port}/v1`;
  const request = (path: string, options?: RequestInit) =>
    fetch(base + path, options);
  const submit = (
    score: RankingScore | object,
    player = 1,
    nickname = nicknameAt(player),
  ) =>
    request('/scores', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + id(player),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ nickname, avatarId: 'gold', score }),
    });
  const get = async (path: string, player?: number) => {
    const response = await request(
      path,
      player === undefined
        ? {}
        : { headers: { Authorization: 'Bearer ' + id(player) } },
    );
    expect(response.status).toBe(200);
    return response.json();
  };
  return {
    setClock: (time: string) => {
      now = new Date(time);
    },
    submit,
    get,
    request,
    stop,
  };
}

function mission(): Extract<RankingScore, { kind: 'mission' }> {
  const entry = rules.missions['WAW-A1-01']!;
  return {
    kind: 'mission',
    city: 'warszawa',
    missionId: 'WAW-A1-01',
    seed: 42,
    inputHash: hash(1),
    version: entry.version,
    ticks: entry.minTicks + 240,
    good: 2,
    minor: 0,
    major: 0,
    longestSeries: 2,
    cleanMeters: 100,
    points: 1600,
    speedPercent: 100,
  };
}

const plac = (ticks = rules.plac.minTicks, proof = 101): RankingScore => ({
  kind: 'plac',
  ticks,
  speedPercent: 100,
  minor: 0,
  major: 0,
  seed: 7,
  inputHash: hash(proof),
  version: rules.plac.version,
});
const xp = (amount: number, week = '2026-03-23'): RankingScore => ({
  kind: 'weekly-xp',
  week,
  xp: amount,
  seed: 10,
  inputHash: hash(99),
  version: rules.weeklyXp.version,
});

it('stores a single best result per player and returns the top 50 and own placement', async () => {
  const server = await fixture();
  const score = mission();
  const players = Array.from({ length: 52 }, (_, n) => n + 1);
  const responses = await Promise.all(
    players.map((player) =>
      server.submit({ ...score, points: 1652 - player }, player),
    ),
  );
  expect(responses.every(({ status }) => status === 201)).toBe(true);
  expect((await server.submit(score, 52)).status).toBe(200);
  expect(
    (await server.submit({ ...score, inputHash: hash(2), points: 1599 }, 52))
      .status,
  ).toBe(201);

  const path = '/rankings?board=mission&city=warszawa&missionId=WAW-A1-01';
  const board = await server.get(path, 52);
  expect(board.top).toHaveLength(50);
  expect(board.top[0]).toEqual({
    position: 1,
    nickname: nicknameAt(1),
    avatarId: 'gold',
    value: 1651,
  });
  expect(board.self).toEqual({
    position: 52,
    nickname: nicknameAt(52),
    avatarId: 'gold',
    value: 1600,
  });
  expect((await server.get(path)).self).toBeNull();
  expect(JSON.stringify(board)).not.toContain(id(52));
  expect(
    (
      await server.request(
        '/rankings?board=mission&city=wroclaw&missionId=WAW-A1-01',
      )
    ).status,
  ).toBe(404);
});

it('rejects unknown fields, invented nicknames, inconsistent versions and impossible or unclean rides', async () => {
  const server = await fixture();
  const score = mission();
  expect(rules.missions[score.missionId]!.minTicks).toBeGreaterThan(60);
  expect(rules.plac.minTicks).toBeGreaterThan(60);
  expect((await server.submit(score, 1, 'Szybki Jeż 101')).status).toBe(400);
  expect((await server.submit(score, 1, 'Dzielny Jeż 12')).status).toBe(400);
  expect((await server.submit(score, 1, migrateNickname(299))).status).toBe(
    201,
  );

  for (const bad of [
    { ...score, email: 'name@example.test' },
    { ...score, inputHash: 'plaintext' },
    { ...score, seed: 2 ** 32 },
    { ...score, speedPercent: 75 },
  ])
    expect((await server.submit(bad)).status).toBe(400);

  for (const bad of [
    { ...score, ticks: rules.missions[score.missionId]!.minTicks - 1 },
    { ...score, city: 'wroclaw' },
    { ...score, missionId: 'WAW-A1-99' },
    { ...score, version: hash(7) },
    { ...score, major: 1, cleanMeters: 0 },
    { ...score, minor: 1, cleanMeters: 10 },
    { ...score, cleanMeters: 1000 },
    { ...score, longestSeries: score.good + 1 },
    { ...score, points: 10_000 },
    { ...score, points: -10_000 },
    { ...plac(), major: 1 },
    { ...plac(), minor: 1 },
    { ...plac(), ticks: rules.plac.minTicks - 1 },
    { ...plac(), version: hash(8) },
    { ...xp(500), version: hash(9) },
  ])
    expect((await server.submit(bad)).status).toBe(422);

  expect(
    (
      await server.submit({
        ...score,
        minor: 1,
        cleanMeters: 0,
        inputHash: hash(23),
        points: 1450,
      })
    ).status,
  ).toBe(201);
  expect((await server.get('/rankings?board=cities', 1)).self).toEqual([
    { city: 'warszawa', position: 1, value: 100, contributedMeters: 100 },
  ]);
});

it('ranks clean plac times and safety streaks and sums clean distances once', async () => {
  const server = await fixture();
  expect((await server.submit(mission())).status).toBe(201);
  expect((await server.submit(mission())).status).toBe(200);
  const freeRide: RankingScore = {
    kind: 'ride',
    city: 'wroclaw',
    speedPercent: 100,
    version: rules.ride.wroclaw.version,
    seed: 42,
    inputHash: hash(3),
    ticks: 2400,
    good: 7,
    minor: 0,
    major: 0,
    longestSeries: 7,
    cleanMeters: 140,
  };
  expect((await server.submit(freeRide, 2)).status).toBe(201);

  const { minTicks } = rules.plac;
  expect((await server.submit(plac(minTicks + 5), 1)).status).toBe(201);
  expect((await server.submit(plac(minTicks + 3, 102), 1)).status).toBe(201);
  expect((await server.submit(plac(minTicks + 1), 2)).status).toBe(201);
  expect((await server.get('/rankings?board=plac', 1)).self).toMatchObject({
    position: 2,
    value: minTicks + 3,
  });
  expect((await server.get('/rankings?board=safety', 2)).self).toMatchObject({
    position: 1,
    value: 7,
  });
  expect(await server.get('/rankings?board=cities', 2)).toMatchObject({
    top: [
      { city: 'wroclaw', position: 1, value: 140 },
      { city: 'warszawa', position: 2, value: 100 },
    ],
    self: [
      { city: 'wroclaw', position: 1, value: 140, contributedMeters: 140 },
    ],
  });
});

it('promotes the top 20% of each league once and resets XP at Warsaw Monday across DST', async () => {
  const server = await fixture();
  for (let player = 1; player <= 5; player++)
    expect((await server.submit(xp(100 - player), player)).status).toBe(201);
  expect((await server.submit(xp(99), 1)).status).toBe(200);
  expect((await server.submit(xp(50), 1)).status).toBe(200);
  expect((await server.submit(xp(101.5), 1)).status).toBe(201);
  server.setClock('2026-03-29T21:59:59.999Z');
  expect(await server.get('/leagues', 1)).toMatchObject({
    week: '2026-03-23',
    league: 'bronze',
  });
  expect(
    (await server.get('/rankings?board=weekly-xp&league=bronze', 1)).self,
  ).toMatchObject({ position: 1, value: 101.5 });
  server.setClock('2026-03-29T22:00:00Z');
  expect(await server.get('/leagues', 1)).toMatchObject({
    week: '2026-03-30',
    league: 'silver',
  });
  expect((await server.get('/leagues', 2)).league).toBe('bronze');
  expect(
    (await server.get('/rankings?board=weekly-xp&league=silver', 1)).top,
  ).toEqual([]);
  expect((await server.submit(xp(400), 1)).status).toBe(409);
  expect((await server.submit(xp(200, '2026-03-30'), 1)).status).toBe(201);
  expect((await server.submit(xp(100, '2026-03-30'), 2)).status).toBe(201);
  server.setClock('2026-04-05T22:00:00Z');
  expect((await server.get('/leagues', 1)).league).toBe('gold');
  expect((await server.get('/leagues', 2)).league).toBe('silver');
  server.setClock('2026-04-26T22:00:00Z');
  expect((await server.get('/leagues', 2)).league).toBe('silver');
});

it('resets seasonal results independently and applies the current plac version', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'ranking-rules-'));
  close.push(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, 'scores.sqlite');
  const server = await fixture({ file, initial: '2026-04-01T13:00:00Z' });
  expect((await server.submit(mission())).status).toBe(201);
  expect((await server.submit(plac())).status).toBe(201);
  server.setClock('2026-04-05T22:00:00Z');
  expect((await server.get('/rankings?board=cities', 1)).self).toEqual([]);
  expect((await server.get('/rankings?board=safety', 1)).self.value).toBe(2);
  expect((await server.get('/rankings?board=plac', 1)).top).toHaveLength(1);

  await server.stop();
  const updated = await fixture({
    file,
    initial: '2026-04-12T21:59:59.999Z',
    catalog: { ...rules, plac: { ...rules.plac, version: hash(102) } },
  });
  expect((await updated.get('/rankings?board=plac', 1)).top).toEqual([]);
  expect((await updated.get('/rankings?board=safety', 1)).top).toHaveLength(1);
  updated.setClock('2026-04-12T22:00:00Z');
  for (const query of [
    'board=safety',
    'board=plac',
    'board=mission&city=warszawa&missionId=WAW-A1-01',
  ])
    expect(await updated.get('/rankings?' + query, 1)).toMatchObject({
      top: [],
      self: null,
      season: { start: '2026-04-13', end: '2026-04-27' },
    });
});

it('deletes profile data, contributions and metadata in one request without storing addresses', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'ranking-data-'));
  close.push(() => rm(folder, { recursive: true, force: true }));
  const log = vi.spyOn(console, 'error');
  try {
    const file = join(folder, 'scores.sqlite');
    const server = await fixture({ file });
    await server.submit(mission());
    await server.submit(plac());
    await server.submit(xp(50));
    await server.request('/profile/title', {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer ' + id(1),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ legend: true }),
    });
    const forwarded = '203.0.113.108';
    await server.request('/rankings?board=safety', {
      headers: { 'X-Forwarded-For': forwarded },
    });
    const inspect = async () =>
      Buffer.concat(
        await Promise.all(
          (await readdir(folder)).map((entry) => readFile(join(folder, entry))),
        ),
      ).toString();
    const before = await inspect();
    expect(before).toContain(id(1));
    expect(before).not.toContain(forwarded);
    expect(before).not.toContain('127.0.0.1');
    expect(before).not.toContain(mission().inputHash);
    expect(
      (await server.request('/profile', { method: 'DELETE' })).status,
    ).toBe(401);
    const options = {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + id(1) },
    };
    expect((await server.request('/profile', options)).status).toBe(204);
    expect((await server.request('/profile', options)).status).toBe(204);
    expect((await server.get('/leagues', 1)).league).toBeNull();
    expect(
      (await server.get('/rankings?board=weekly-xp&league=bronze')).top,
    ).toEqual([]);
    expect((await server.get('/rankings?board=plac')).top).toEqual([]);
    expect(
      (await server.get('/rankings?board=cities')).top.every(
        (city: { value: number }) => city.value === 0,
      ),
    ).toBe(true);
    await server.stop();
    const db = new DatabaseSync(file, { readOnly: true });
    for (const table of ['profiles', 'runs', 'weekly_xp', 'legend_titles'])
      expect(
        db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get()?.count,
      ).toBe(0);
    db.close();
    expect(await inspect()).not.toContain(id(1));
    expect(log).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});

it('enforces exact CORS origins, a body limit and rate limits', async () => {
  const server = await fixture({ limit: 4 });
  expect(await server.get('/health')).toEqual({ status: 'ok' });
  const preflight = await server.request('/scores', {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization, content-type',
    },
  });
  expect(preflight.status).toBe(204);
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(origin);
  expect(preflight.headers.get('Access-Control-Allow-Credentials')).toBeNull();
  const denied = await server.request('/rankings?board=safety', {
    headers: { Origin: origin + '.other.test' },
  });
  expect(denied.status).toBe(403);
  expect(denied.headers.get('Access-Control-Allow-Origin')).toBeNull();
  expect(
    (await server.request('/rankings?board=safety&board=safety')).status,
  ).toBe(400);
  expect(
    (
      await server.request('/scores', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + id(1),
          'Content-Type': 'application/json',
        },
        body: ' '.repeat(4097),
      })
    ).status,
  ).toBe(413);
  expect((await server.request('/rules')).status).toBe(200);
  expect((await server.request('/rules')).status).toBe(200);
  const throttled = await server.request('/rules', {
    headers: { 'X-Forwarded-For': '203.0.113.45' },
  });
  expect(throttled.status).toBe(429);
  expect(Number(throttled.headers.get('Retry-After'))).toBeGreaterThan(0);
});

const password = 'test-classroom-password';
const mastery = {
  M01: 20,
  M02: 30,
  M03: 0,
  M04: 0,
  M05: 0,
  M06: 0,
  M07: 0,
  M08: 0,
};

function classRequests(
  request: Awaited<ReturnType<typeof fixture>>['request'],
) {
  const call = (method: string, path: string, token?: string, body?: object) =>
    request(path, {
      method,
      headers: {
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
    });
  const register = async (email: string) => {
    const response = await call('POST', '/teacher/register', undefined, {
      email,
      password,
      adult: true,
    });
    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toBeNull();
    const session = (await response.json()) as { token: string };
    return session.token;
  };
  const create = async (token: string, name: string) => {
    const response = await call('POST', '/teacher/classes', token, { name });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; code: string };
  };
  return { call, register, create };
}

it('scopes class results to members and the owner and removes roster data on leave or profile deletion', async () => {
  const { call, register, create } = classRequests((await fixture()).request);
  const teacher = await register('teacher@example.test');
  const another = await register('another@example.test');
  const room = await create(teacher, 'Klasa 4A');
  const otherRoom = await create(another, 'Klasa 4B');
  const path = '/teacher/classes/' + room.id;
  const progress = { nickname: nicknameAt(3), xp: 12.5, mastery };
  expect(room.code).toMatch(/^[23456789ACDEFHJKMNPQRTVWXY]{10}$/);
  expect((await call('GET', '/teacher/classes')).status).toBe(401);
  expect((await call('GET', '/class/board', teacher)).status).toBe(401);
  expect((await call('GET', path, another)).status).toBe(404);
  expect((await call('DELETE', path, another)).status).toBe(404);
  expect((await call('GET', '/class/board', id(3))).status).toBe(404);
  expect(
    (
      await call('POST', '/class/join', id(3), {
        ...progress,
        code: room.code,
        label: 'prawdziwe imię',
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await call('POST', '/class/join', id(3), {
        ...progress,
        code: room.code,
        nickname: 'Dowolny Tekst',
      })
    ).status,
  ).toBe(400);
  const join = await call('POST', '/class/join', id(3), {
    ...progress,
    code: room.code,
  });
  expect(join.status).toBe(201);
  const { memberId } = (await join.json()) as { memberId: string };
  expect(memberId).not.toBe(id(3));
  const repeated = await call('POST', '/class/join', id(3), {
    ...progress,
    code: room.code,
  });
  expect(repeated.status).toBe(200);
  expect(await repeated.json()).toEqual({ memberId });
  expect(
    (
      await call('POST', '/class/join', id(3), {
        ...progress,
        code: otherRoom.code,
      })
    ).status,
  ).toBe(409);
  expect((await call('GET', '/class/board', id(4))).status).toBe(404);
  const expected = { ...progress, position: 1 };
  expect(await (await call('GET', '/class/board', id(3))).json()).toEqual({
    top: [expected],
    self: expected,
  });
  expect(
    (await call('PUT', '/profile/title', id(3), { legend: true })).status,
  ).toBe(204);
  expect(await (await call('GET', '/class/board', id(3))).json()).toMatchObject(
    { self: { legend: true } },
  );
  const teacherResult = await (await call('GET', path, teacher)).json();
  expect(teacherResult).toMatchObject({ rows: [{ ...expected, memberId }] });
  expect(JSON.stringify(teacherResult)).not.toContain(id(3));
  expect(
    (await call('PUT', '/class/progress', id(4), { ...progress, memberId }))
      .status,
  ).toBe(404);

  expect((await call('POST', path + '/reset', another)).status).toBe(404);
  expect((await call('POST', path + '/reset', teacher)).status).toBe(204);
  expect(
    (
      await call('PUT', '/class/progress', id(3), {
        ...progress,
        memberId,
        xp: 21,
        mastery: { ...mastery, M01: 34, M02: 25 },
      })
    ).status,
  ).toBe(204);
  expect(await (await call('GET', '/class/board', id(3))).json()).toMatchObject(
    {
      self: { xp: 8.5, mastery: { M01: 14, M02: 0 } },
    },
  );

  expect((await call('DELETE', '/class/membership', id(3))).status).toBe(204);
  expect((await call('GET', '/class/membership', id(3))).status).toBe(204);
  expect((await call('GET', '/class/board', id(3))).status).toBe(404);
  const rejoin = await call('POST', '/class/join', id(3), {
    ...progress,
    code: room.code,
  });
  expect(rejoin.status).toBe(201);
  expect(await rejoin.json()).not.toEqual({ memberId });
  expect(await (await call('GET', '/class/board', id(3))).json()).toMatchObject(
    {
      self: { xp: 0, mastery: { M01: 0 } },
    },
  );
  expect(
    (await call('PUT', '/class/progress', id(3), { ...progress, memberId }))
      .status,
  ).toBe(404);
  expect((await call('DELETE', '/profile', id(3))).status).toBe(204);
  expect((await call('GET', '/class/membership', id(3))).status).toBe(204);
  expect(await (await call('GET', path, teacher)).json()).toMatchObject({
    rows: [],
  });
});

const teacherTest = it.extend('school', async () => {
  const server = await fixture();
  const { call, register, create } = classRequests(server.request);
  const email = 'school@example.test';
  const teacher = await register(email.toUpperCase());
  const login = (secret = password) =>
    call('POST', '/teacher/login', undefined, { email, password: secret });
  const startSession = async () => {
    const response = await login();
    expect(response.status).toBe(200);
    return ((await response.json()) as { token: string }).token;
  };
  return {
    server,
    call,
    register,
    create,
    email,
    teacher,
    login,
    startSession,
  };
});

teacherTest(
  'rejects incorrect passwords and invalidates logged-out and expired sessions',
  async ({ school }) => {
    const { server, call, teacher, login, startSession } = school;
    expect((await login('incorrect-password')).status).toBe(401);
    const token = await startSession();
    expect((await call('DELETE', '/teacher/session', token)).status).toBe(204);
    expect((await call('GET', '/teacher/classes', token)).status).toBe(401);
    server.setClock('2026-03-29T08:00:00Z');
    expect((await call('GET', '/teacher/classes', teacher)).status).toBe(401);
  },
);

teacherTest('rotates codes and cascades deletions', async ({ school }) => {
  const {
    server,
    call,
    teacher,
    login,
    register,
    create,
    email,
    startSession,
  } = school;
  const room = await create(teacher, 'Klasa 5A');
  const linked = await create(teacher, 'Klasa 5B');
  const path = '/teacher/classes/' + room.id;
  const payload = {
    nickname: nicknameAt(5),
    xp: 20,
    mastery,
    code: room.code,
  };
  expect((await call('POST', '/class/join', id(5), payload)).status).toBe(201);
  expect(
    await (await call('DELETE', path + '/code', teacher)).json(),
  ).toMatchObject({ code: null });
  expect((await call('POST', '/class/join', id(6), payload)).status).toBe(404);
  const opened = (await (
    await call('POST', path + '/code', teacher)
  ).json()) as { code: string };
  const rotated = (await (
    await call('POST', path + '/code', teacher)
  ).json()) as { code: string };
  expect(rotated.code).not.toBe(opened.code);
  expect(
    (
      await call('POST', '/class/join', id(6), {
        ...payload,
        code: opened.code,
      })
    ).status,
  ).toBe(404);
  expect((await call('GET', '/class/board', id(5))).status).toBe(200);
  expect(
    (
      await call('POST', '/class/join', id(6), {
        ...payload,
        code: linked.code,
      })
    ).status,
  ).toBe(201);
  expect((await call('DELETE', path, teacher)).status).toBe(204);
  expect((await call('GET', '/class/board', id(5))).status).toBe(404);
  expect((await call('GET', '/class/board', id(6))).status).toBe(200);

  server.setClock('2026-03-29T08:00:00Z');
  const [active, second] = await Promise.all([startSession(), startSession()]);
  expect(active).not.toBe(second);
  expect((await call('DELETE', '/teacher/account', active)).status).toBe(204);
  expect((await call('GET', '/teacher/classes', second)).status).toBe(401);
  expect((await call('GET', '/class/board', id(6))).status).toBe(404);
  expect(
    (
      await call('POST', '/class/join', id(7), {
        ...payload,
        code: linked.code,
      })
    ).status,
  ).toBe(404);
  expect((await login()).status).toBe(401);
  const recreated = await register(email);
  expect(
    await (await call('GET', '/teacher/classes', recreated)).json(),
  ).toEqual([]);
});

it('requires adult confirmation and limits attempts to use class codes', async () => {
  const { call } = classRequests((await fixture()).request);
  expect(
    (
      await call('POST', '/teacher/register', undefined, {
        email: 'teacher@example.test',
        password,
        adult: false,
      })
    ).status,
  ).toBe(400);
  const payload = {
    nickname: nicknameAt(6),
    xp: 0,
    mastery,
    code: '23456789AC',
  };
  for (let i = 0; i < 60; i++)
    expect((await call('POST', '/class/join', id(i), payload)).status).toBe(
      404,
    );
  const blocked = await call('POST', '/class/join', id(60), payload);
  expect(blocked.status).toBe(429);
  expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
});

it('advertises both features and keeps the rules compatible with older server responses', async () => {
  const server = await fixture();
  const { features, ...legacy } = await server.get('/rules');
  expect(features).toEqual(['legend', 'portraits']);
  const base = rankingVersions.parse(legacy);
  expect(base.features).toBeUndefined();
  for (const advertised of [['legend'], features]) {
    expect(rankingVersions.parse({ ...legacy, features: advertised })).toEqual({
      ...base,
      features: advertised,
    });
  }
});

it('accepts only built-in avatars and keeps both top and self readable by legacy clients', async () => {
  const server = await fixture();
  const submit = (avatarId: string, player: number) =>
    server.request('/scores', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + id(player),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nickname: nicknameAt(player),
        avatarId,
        legend: true,
        score: plac(),
      }),
    });
  expect((await submit('data:image/png;base64,xyz', 1)).status).toBe(400);
  for (const [i, avatarId] of avatarIds.entries()) {
    const player = i + 1;
    expect((await submit(avatarId, player)).status).toBe(201);
    const path = '/rankings?board=plac';
    const modern = await server.request(path, {
      headers: {
        Authorization: 'Bearer ' + id(player),
        Accept: portraitAccept,
      },
    });
    const board = await modern.json();
    expect(board.self).toMatchObject({ avatarId, legend: true });
    expect(board.top[i].avatarId).toBe(avatarId);
    const legacy = await server.get(path, player);
    const fallback = isPortrait(avatarId) ? 'gold' : avatarId;
    expect(legacy.self).toMatchObject({ avatarId: fallback, legend: true });
    expect(legacy.top[i].avatarId).toBe(fallback);
  }
});

it('accepts legacy scores, exposes only the optional rank flag and can hide it without another score', async () => {
  const { request, submit, get } = await fixture();
  const path = '/rankings?board=plac';
  const headers = {
    Authorization: 'Bearer ' + id(1),
    'Content-Type': 'application/json',
  };
  expect((await submit(plac())).status).toBe(201);
  const old = await get(path, 1);
  expect(old.self).not.toHaveProperty('legend');
  const post = (legend: unknown, extra: Record<string, unknown> = {}) =>
    request('/scores', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        nickname: nicknameAt(1),
        avatarId: 'gold',
        score: plac(),
        legend,
        ...extra,
      }),
    });
  expect((await post('custom title')).status).toBe(400);
  for (const extra of [
    { workshop: { owned: ['lime'] } },
    { season: { week: 43 } },
    { hideLegend: false },
    { gameSpeed: 75 },
    { minimap: true },
    { localId: id(2) },
    { profiles: [] },
  ]) {
    expect((await post(true, extra)).status).toBe(400);
    expect(
      (
        await request('/profile/title', {
          method: 'PUT',
          headers,
          body: JSON.stringify({ legend: true, ...extra }),
        })
      ).status,
    ).toBe(400);
  }
  expect(await get(path, 1)).toEqual(old);
  expect((await post(true)).status).toBe(200);
  const titled = await get(path, 1);
  expect(titled.top[0]).toEqual({ ...old.self, legend: true });
  expect(titled.self).toEqual(titled.top[0]);
  const hide = { method: 'PUT', body: JSON.stringify({ legend: false }) };
  expect((await request('/profile/title', hide)).status).toBe(401);
  expect((await request('/profile/title', { ...hide, headers })).status).toBe(
    204,
  );
  expect(await get(path, 1)).toEqual(old);
});

teacherTest(
  'counts distinct students only and never associates practice rules with a roster row',
  async ({ school }) => {
    const { call, teacher, create } = school;
    const room = await create(teacher, '4A');
    const path = '/teacher/classes/' + room.id;
    const board = async () => (await call('GET', path, teacher)).json();
    const progress = { nickname: nicknameAt(1), xp: 10, mastery };
    const joinStudent = (n: number, practiceRuleIds: string[]) =>
      call('POST', '/class/join', id(n), {
        ...progress,
        code: room.code,
        practiceRuleIds,
      });
    const stop = 'ZNAK-STOP';
    const helmet = 'KASK-01';
    for (const invalid of [
      [stop, stop],
      ['UNKNOWN-01'],
      ['free text'],
      rules.ruleIds.slice(0, 6),
    ]) {
      expect((await joinStudent(1, invalid)).status).toBe(400);
    }
    const members: string[] = [];
    for (const n of [1, 2, 3, 4]) {
      const response = await joinStudent(
        n,
        n <= 2 ? [helmet, stop] : n === 3 ? [helmet] : [stop],
      );
      expect(response.status).toBe(201);
      members.push((await response.json()).memberId);
      if (n <= 2)
        expect(await board()).toMatchObject({
          practiceRules: [],
          tooFewStudents: true,
        });
      if (n === 3)
        expect((await board()).practiceRules).toEqual([
          { ruleId: helmet, students: 3 },
        ]);
    }
    const update = (n: number, practiceRuleIds: string[]) =>
      call('PUT', '/class/progress', id(n), {
        ...progress,
        memberId: members[n - 1],
        practiceRuleIds,
      });
    expect((await update(3, [stop, helmet])).status).toBe(204);
    expect((await update(3, ['OTHER'])).status).toBe(400);
    const { practiceRules, ...rest } = await board();
    expect(practiceRules).toEqual([
      { ruleId: stop, students: 4 },
      { ruleId: helmet, students: 3 },
    ]);
    expect(rest.tooFewStudents).toBe(false);
    expect(rest.rows).toHaveLength(4);
    for (const row of rest.rows)
      expect(Object.keys(row).sort()).toEqual([
        'mastery',
        'memberId',
        'nickname',
        'position',
        'xp',
      ]);
    expect(JSON.stringify(rest)).not.toContain(stop);
    const student = await call('GET', '/class/board', id(1));
    expect(student.status).toBe(200);
    expect(await student.text()).not.toMatch(
      /practice|students|ruleId|ZNAK-STOP|KASK-01|memberId/i,
    );

    expect((await update(1, ['WYP-01'])).status).toBe(204);
    expect((await update(2, [])).status).toBe(204);
    expect(await board()).toMatchObject({
      practiceRules: [],
      tooFewStudents: false,
    });
    expect((await update(1, [stop])).status).toBe(204);
    expect((await board()).practiceRules).toEqual([
      { ruleId: stop, students: 3 },
    ]);
    expect((await call('POST', path + '/reset', teacher)).status).toBe(204);
    expect((await board()).practiceRules).toEqual([]);
    for (const n of [1, 3, 4])
      expect((await update(n, [stop, 'WYP-02'])).status).toBe(204);
    expect((await board()).practiceRules).toEqual([
      { ruleId: 'WYP-02', students: 3 },
    ]);
    expect((await joinStudent(5, ['WYP-02'])).status).toBe(201);
    expect((await board()).practiceRules).toEqual([
      { ruleId: 'WYP-02', students: 3 },
    ]);
  },
);

teacherTest(
  'caps a class report at ten and orders ties by rule ID',
  async ({ school }) => {
    const { call, teacher, create } = school;
    const room = await create(teacher, '4B');
    const ids = rules.ruleIds.slice(0, 12);
    for (let i = 0; i < 9; i++) {
      const offset = (i % 3) * 4;
      const response = await call('POST', '/class/join', id(i), {
        code: room.code,
        nickname: nicknameAt(i),
        xp: 1,
        mastery,
        practiceRuleIds: ids.slice(offset, offset + 4),
      });
      expect(response.status).toBe(201);
    }
    const board = await (
      await call('GET', '/teacher/classes/' + room.id, teacher)
    ).json();
    expect(board.practiceRules).toEqual(
      ids
        .sort()
        .slice(0, 10)
        .map((ruleId) => ({ ruleId, students: 3 })),
    );
  },
);

it('upgrades a populated class database and cascades practice deletion through each removal path', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'class-practice-'));
  close.push(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, 'classes.db');
  const old = await fixture({ file });
  const setup = classRequests(old.request);
  const teacher = await setup.register('owner@example.test');
  const room = await setup.create(teacher, '4A');
  const progress = { nickname: nicknameAt(1), xp: 20, mastery };
  const joined = await setup.call('POST', '/class/join', id(1), {
    ...progress,
    code: room.code,
  });
  const { memberId } = await joined.json();
  const resetRoom = await setup.create(teacher, '4C');
  const resetPath = '/teacher/classes/' + resetRoom.id;
  const legacy = [];
  for (const n of [5, 6, 7]) {
    const response = await setup.call('POST', '/class/join', id(n), {
      ...progress,
      code: resetRoom.code,
    });
    legacy.push({ profile: id(n), memberId: (await response.json()).memberId });
  }
  expect((await setup.call('POST', resetPath + '/reset', teacher)).status).toBe(
    204,
  );
  await old.stop();
  const db = new DatabaseSync(file);
  close.push(async () => db.close());
  db.exec('DROP TABLE class_practice');
  const { call, create } = classRequests((await fixture({ file })).request);
  const path = '/teacher/classes/' + room.id;
  expect(await (await call('GET', path, teacher)).json()).toMatchObject({
    rows: [{ ...progress, memberId }],
    practiceRules: [],
  });
  const payload = { ...progress, practiceRuleIds: ['KASK-01'] };
  expect(
    (await call('PUT', '/class/progress', id(1), { ...payload, memberId }))
      .status,
  ).toBe(204);
  for (const { profile, memberId } of legacy) {
    expect(
      (await call('PUT', '/class/progress', profile, { ...payload, memberId }))
        .status,
    ).toBe(204);
  }
  expect(
    (await (await call('GET', resetPath, teacher)).json()).practiceRules,
  ).toEqual([]);
  for (const { profile, memberId } of legacy) {
    expect(
      (
        await call('PUT', '/class/progress', profile, {
          ...payload,
          memberId,
          practiceRuleIds: ['KASK-01', 'PIER-01'],
        })
      ).status,
    ).toBe(204);
  }
  expect(
    (await (await call('GET', resetPath, teacher)).json()).practiceRules,
  ).toEqual([{ ruleId: 'PIER-01', students: 3 }]);
  expect((await call('DELETE', resetPath, teacher)).status).toBe(204);
  const other = await create(teacher, '4B');
  for (const n of [2, 3, 4]) {
    expect(
      (
        await call('POST', '/class/join', id(n), {
          ...payload,
          code: n === 4 ? other.code : room.code,
        })
      ).status,
    ).toBe(201);
  }
  const count = () =>
    db.prepare('SELECT COUNT(*) AS n FROM class_practice').get()!.n;
  expect(count()).toBe(4);
  const report = async () =>
    (await (await call('GET', path, teacher)).json()).practiceRules;
  expect(await report()).toEqual([{ ruleId: 'KASK-01', students: 3 }]);
  expect((await call('DELETE', '/class/membership', id(1))).status).toBe(204);
  expect(count()).toBe(3);
  expect(await report()).toEqual([]);
  expect((await call('DELETE', '/profile', id(2))).status).toBe(204);
  expect(count()).toBe(2);
  expect((await call('DELETE', path, teacher)).status).toBe(204);
  expect(count()).toBe(1);
  expect((await call('DELETE', '/teacher/account', teacher)).status).toBe(204);
  expect(count()).toBe(0);
});
