import {
  mkdtemp,
  cp,
  symlink,
  readFile,
  writeFile,
  rm,
} from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildContent, readContent, contentFiles } from '../tools/content';
import { contentSchema, questionsSchema } from '../src/content/schemas';
import bank from '../content/pytania.json';

describe('canonical content', () => {
  let canonical: Awaited<ReturnType<typeof readContent>>;
  beforeAll(async () => {
    canonical = await readContent();
  });

  it('loads the canonical files and mission data', () => {
    const content = canonical;
    expect(contentFiles).toContain('wyzwania.yaml');
    expect(content.przepisy.przepisy.length).toBeGreaterThan(0);
    expect(content.znaki.znaki.length).toBeGreaterThanOrEqual(40);
    expect(content.pytania.pytania.length).toBeGreaterThanOrEqual(108);
    expect(
      new Set(content.pytania.pytania.map(({ zrodlo }) => zrodlo)),
    ).toEqual(new Set(['wlasne']));
    expect(content.osiagniecia.osiagniecia.length).toBeGreaterThan(0);
    expect(content.misje.some(({ id }) => id === 'WAW-T-01')).toBe(true);
  });

  it('requires a forced event in every mission except the schoolyard quizzes', () => {
    const withoutEvents = canonical.misje.filter(
      ({ zdarzenia_wymuszone }) => zdarzenia_wymuszone.length === 0,
    );
    expect(withoutEvents.map(({ id }) => id)).toEqual(['WIE-A1-02']);
    expect(
      withoutEvents[0]!.cele.every(({ typ }) => typ === 'zbierz_szyszke'),
    ).toBe(true);
    expect(withoutEvents[0]!.reguly_cwiczone).toEqual(['GDZIE-12', 'MAN-13']);
  });

  it.each(['sign', 'question', 'achievement', 'nested achievement'])(
    'rejects unknown rule in %s',
    (kind) => {
      const c = structuredClone(canonical);
      if (kind === 'sign') c.znaki.znaki[0]!.reguly = ['MISSING-01'];
      if (kind === 'question') c.pytania.pytania[0]!.przepisy = ['MISSING-01'];
      if (kind === 'achievement')
        c.osiagniecia.osiagniecia[0]!.warunek = { good: 'MISSING-01', ile: 1 };
      if (kind === 'nested achievement')
        c.osiagniecia.osiagniecia[0]!.warunek = {
          all: [{ all: [{ good: 'MISSING-01', ile: 1 }] }],
        };
      expect(() => contentSchema.parse(c)).toThrow('Unknown rule ID');
    },
  );
  it('requires real practice rules, and unique templates', () => {
    const c = structuredClone(canonical);
    const first = c.wyzwania.wyzwania.find((item) => 'good' in item)!;
    c.wyzwania.wyzwania.push(first);
    expect(() => contentSchema.parse(c)).toThrow('Duplicate ID');
    c.wyzwania.wyzwania.pop();
    first.good = 'PP-01';
    expect(() => contentSchema.parse(c)).toThrow('Expected a simulated rule');
  });
  it('requires exactly one daily goal, a known quiz module and a short description', () => {
    const c = structuredClone(canonical);
    const { good, ...base } = c.wyzwania.wyzwania.find(
      (item) => 'good' in item,
    )!;
    for (const invalid of [
      base,
      { ...base, good, quiz_modul: 'M01' },
      { ...base, quiz_modul: 'M09' },
      { ...base, good, opis: 'x'.repeat(141) },
    ]) {
      const wyzwania = [invalid, ...c.wyzwania.wyzwania.slice(1)];
      expect(
        contentSchema.safeParse({ ...c, wyzwania: { ...c.wyzwania, wyzwania } })
          .success,
      ).toBe(false);
    }
  });

  it('requires a reachable quiz challenge for every question module', () => {
    const c = structuredClone(canonical);
    const quiz = c.wyzwania.wyzwania.find((item) => 'quiz_modul' in item)!;
    quiz.ile =
      c.pytania.pytania.filter((q) => q.modul === quiz.quiz_modul).length + 1;
    expect(() => contentSchema.parse(c)).toThrow('Too few quiz questions');
    c.wyzwania.wyzwania = c.wyzwania.wyzwania.filter((item) => item !== quiz);
    expect(() => contentSchema.parse(c)).toThrow(
      'Missing daily quiz challenge',
    );
  });
  it.each(['warszawa_przystanek', 'wroclaw_stop'])(
    'requires both local and common weekly habits (missing %s)',
    (id) => {
      const c = structuredClone(canonical);
      const weekly = c.wyzwania.tygodniowe;
      const missing = weekly.find((item) => item.id === id)!;
      c.wyzwania.tygodniowe = weekly.filter((item) => item !== missing);
      expect(() => contentSchema.parse(c)).toThrow(
        `Missing weekly challenges for ${missing.miasto}`,
      );
    },
  );
  it('validates the primary module, unique rule links and the whole quiz-only curriculum', () => {
    const content = structuredClone(canonical);
    const crossModule = content.pytania.pytania.find(
      ({ id }) => id === 'Q006',
    )!;
    expect(crossModule.przepisy).toContain('MSC-04');
    crossModule.modul = 'M06';
    expect(() => contentSchema.parse(content)).toThrow(
      'Question module must match its primary rule (M01)',
    );
    crossModule.modul = 'M01';
    crossModule.przepisy.push('MSC-04');
    expect(() => contentSchema.parse(content)).toThrow('Duplicate ID: MSC-04');
    crossModule.przepisy.pop();
    content.pytania.pytania = content.pytania.pytania.filter(
      ({ id }) => id !== 'Q062',
    );
    expect(() => contentSchema.parse(content)).toThrow(
      'Missing quiz question for ZNAK-P23',
    );
  });
  it('rejects duplicate IDs and normalizes question text before checking for duplicates', () => {
    const content = structuredClone(canonical);
    const [first, second] = content.pytania.pytania;
    const secondId = second!.id;
    second!.id = first!.id;
    expect(() => contentSchema.parse(content)).toThrow(
      `Duplicate ID: ${first!.id}`,
    );
    second!.id = secondId;
    second!.pytanie = first!.pytanie
      .toLocaleUpperCase('pl')
      .normalize('NFD')
      .replaceAll(' ', '   ')
      .replace('?', ' !');
    expect(() => contentSchema.parse(content)).toThrow(
      'Duplicate question text',
    );
  });
  it('requires enough questions in every module and all three difficulty levels', () => {
    const questions = structuredClone(bank);
    questions.pytania.find(({ modul }) => modul === 'M08')!.modul = 'M01';
    expect(() => questionsSchema.parse(questions)).toThrow(
      'M08 requires at least 6 questions',
    );
    for (const question of questions.pytania)
      if (question.modul === 'M01' && question.poziom === 3)
        question.poziom = 2;
    expect(() => questionsSchema.parse(questions)).toThrow(
      'M01 requires all three difficulty levels',
    );
  });
  it('rejects a bank where a correct answer index exceeds 40%', () => {
    const questions = structuredClone(bank);
    for (const question of questions.pytania) question.poprawna = 1;
    expect(() => questionsSchema.parse(questions)).toThrow(
      'Correct answer index 1 exceeds 40%',
    );
  });
  it('requires a review flag when even a secondary rule needs verification', () => {
    const content = structuredClone(canonical);
    const question = content.pytania.pytania.find(({ id }) => id === 'Q049')!;
    expect(question.weryfikacja).toBe(true);
    delete question.weryfikacja;
    expect(() => contentSchema.parse(content)).toThrow(
      'Question must inherit the review flag from its rules',
    );
  });
  it('validates each sign and the order of a quiz illustration composition', () => {
    const content = structuredClone(canonical);
    const composition = content.pytania.pytania.find(
      ({ id }) => id === 'Q024',
    )!;
    expect(composition.obrazek).toBe('B-2+T-22');
    composition.obrazek = 'B-2+T-99';
    expect(() => contentSchema.parse(content)).toThrow(
      'Unknown sign or invalid plate: T-99',
    );
    composition.obrazek = 'T-22+B-2';
    expect(() => contentSchema.parse(content)).toThrow(
      'Unknown sign or invalid plate: B-2',
    );
  });
  it.each([
    'Co oznacza ten znak?',
    'Co oznacza napis na tej tabliczce?',
    'Kogo dotyczy ten sygnalizator?',
    'Jak reagujesz na zieloną strzałkę?',
    'Co oznacza A-17?',
  ])('requires an illustration for "%s"', (pytanie) => {
    const question = { ...bank.pytania[0]!, pytanie };
    const result = questionsSchema.safeParse({ ...bank, pytania: [question] });
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({
        path: ['pytania', 0, 'obrazek'],
        message: 'Question about a sign requires an illustration (obrazek)',
      }),
    );
  });
  it('rejects duplicate rules, invalid answer indexes, bad balance and unknown fields', () => {
    const c = structuredClone(canonical);
    c.przepisy.przepisy.push(c.przepisy.przepisy[0]!);
    expect(() => contentSchema.parse(c)).toThrow('Duplicate ID');
    c.przepisy.przepisy.pop();
    c.pytania.pytania[0]!.poprawna = 99;
    expect(() => contentSchema.parse(c)).toThrow('Answer index');
    c.pytania.pytania[0]!.poprawna = 0;
    c.balans.licencja.teoria_prog = 80;
    expect(contentSchema.safeParse(c).success).toBe(false);
    expect(contentSchema.safeParse({ ...c, typo: true }).success).toBe(false);
  });
});

describe('invalid content builds', () => {
  // Validation runs in Vite's buildStart. build-web.test.ts covers the full npm build.
  const vite = fileURLToPath(
    new URL('./bin/vite.js', import.meta.resolve('vite/package.json')),
  );
  let root: string;
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'szprycha-invalid-'));
    for (const entry of [
      'content',
      'src',
      'tools',
      'i18n',
      'assets',
      'maps',
      'index.html',
      'LICENSE',
      'package.json',
      'tsconfig.json',
      'vite.config.ts',
    ]) {
      await cp(entry, join(root, entry), { recursive: true });
    }
    await symlink(
      join(process.cwd(), 'node_modules'),
      join(root, 'node_modules'),
      'dir',
    );
    await buildContent(root);
  });

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it.each([
    {
      file: 'warsztat.yaml',
      from: 'workshop.items.lime',
      to: 'workshop.items.missing',
      message: 'Missing workshop translation: workshop.items.missing',
    },
    {
      file: 'wyzwania.yaml',
      from: 'miasto: warszawa, good: MSC-02',
      to: 'miasto: warszawa, good: MSC-01',
      message: 'Map warszawa: unavailable weekly habit MSC-01',
    },
    {
      file: 'wyzwania.yaml',
      from: 'weekly.dj.warszawa_zebra',
      to: 'weekly.dj.missing',
      message: 'Missing or invalid DJ translation: weekly.dj.missing',
    },
    ...[
      [
        'miasto: warszawa, good: GDZIE-06',
        'miasto: warszawa, good: MISSING-01',
      ],
      ['miasto: warszawa', 'miasto: missing'],
      ['naklejka: slonce', 'naklejka: missing'],
    ].map(([from, to]) => ({
      file: 'wyzwania.yaml',
      from: from!,
      to: to!,
      message: 'tygodniowe',
    })),
    {
      file: 'pytania.json',
      from: '"obrazek": "A-17",',
      to: '',
      message: 'Question about a sign requires an illustration (obrazek)',
    },
    {
      file: 'sklep.yaml',
      from: 'Ruszaj w miasto',
      to: 'GTA2',
      message: 'Store copy contains a forbidden name',
    },
    {
      file: 'znaki.yaml',
      from: '[MAN-08]',
      to: '[MISSING-01]',
      message: 'Unknown rule ID: MISSING-01',
    },
    {
      file: 'dialogi/warszawa.yaml',
      from: 'dialogi.WAW-T-01.powitanie',
      to: 'dialogi.WAW-T-01.missing',
      message: 'Dialogue: missing translation dialogi.WAW-T-01.missing',
    },
    {
      file: 'misje/warszawa.yaml',
      from: 'limit_s: 90',
      to: 'limit_s: -1',
      message: 'Invalid mission content in warszawa.yaml',
    },
    {
      file: 'misje/warszawa.yaml',
      from: 'poi: tutorial_start',
      to: 'poi: missing_start',
      message: 'Mission WAW-T-01: unknown POI missing_start',
    },
    {
      file: 'misje/warszawa.yaml',
      from: 'misje.WAW-T-01.jazda',
      to: 'misje.WAW-T-01.missing',
      message: 'Mission WAW-T-01: missing translation misje.WAW-T-01.missing',
    },
  ])(
    'build rejects $file ($to) even with stale generated JSON',
    async ({ file, from, to, message }) => {
      const source = join(root, 'content', file);
      const original = await readFile(source, 'utf8');
      try {
        await writeFile(source, original.replace(from, to));
        const result = spawnSync(process.execPath, [vite, 'build'], {
          cwd: root,
          encoding: 'utf8',
          timeout: 25000,
        });
        expect(result.error).toBeUndefined();
        expect(result.status).toBe(1);
        expect(result.stdout + result.stderr).toContain(message);
      } finally {
        await writeFile(source, original);
      }
    },
    30000,
  );
});
