import type {
  CampaignCity,
  MissionDefinition,
  MissionGoal,
} from '../../content/missions';
import type { GameContent } from '../../content/schemas';
import type { ProgressProfile } from '../../core/progressStore';
import {
  masteryWeight,
  moduleMastery,
  type ModuleId,
} from '../../progression/mastery';
import type { Vec2 } from '../../rules/types';
import { garageRules } from '../garage/Inspection';
import type { QuizQuestion } from '../quiz/leitner';
import { ClientGenerator, type DailyClient } from './clients';
import { orderSeed } from './seed';
import { signRules } from './focus';
import type { CertifiedRoute, RouteCatalogData } from './RouteCatalog';
import {
  storyStepKey,
  storyTemplates,
  type StoryOrder,
} from './storyTemplates';

export { orderSeed } from './seed';

export const seasonGeneratorVersion = 2;
const inspectionRules = [...new Set(Object.values(garageRules))];

export const orderKinds = [
  'delivery',
  'pickup',
  'escort',
  'photo',
  'collect',
  'race',
  'fragile',
] as const;
export type OrderKind = (typeof orderKinds)[number];
export type OrderText = {
  place: string;
  item: string;
  sign: string;
};
export type DailyOrder = {
  definition: MissionDefinition & { opis: string };
  client: DailyClient;
  clientPosition: Vec2;
  kind: OrderKind;
  route: CertifiedRoute;
  text: OrderText;
  question?: QuizQuestion;
  story?: StoryOrder;
  seasonWeek?: number;
};
type Content = Pick<
  GameContent,
  'balans' | 'pytania' | 'przepisy' | 'zleceniodawcy'
>;
type Candidate = Pick<DailyOrder, 'kind' | 'route' | 'clientPosition'> & {
  night?: boolean;
  inspection?: boolean;
  sign?: CertifiedRoute['signs'][number];
  ruleId: string;
  module: ModuleId;
};

const types: Record<OrderKind, string> = {
  delivery: 'dostawa_na_czas',
  pickup: 'odbior',
  escort: 'eskorta',
  photo: 'detektyw_znakow',
  collect: 'kolekcja',
  race: 'wyscig',
  fragile: 'delikatna_przesylka',
};
const items = ['map', 'notebook', 'envelope'] as const;

// Finishing a clean daily race within par always beats the rival, even
// without habit points. The campaign keeps its original rival scoring.
export function dailyRivalScoreLimit(balance: Content['balans']['misja']) {
  return balance.ukonczenie + balance.bonus_czasu_max - 1;
}

export class DailyOrderGenerator {
  private readonly clients: ClientGenerator;
  private readonly roadCandidates: readonly Candidate[];
  private readonly candidates: readonly Candidate[];
  private readonly rulesByModule = new Map<ModuleId, string[]>();
  private readonly questionsByRule = new Map<string, QuizQuestion[]>();

  constructor(
    private readonly city: CampaignCity,
    catalog: RouteCatalogData,
    private readonly content: Content,
  ) {
    this.clients = new ClientGenerator(content.zleceniodawcy);
    const modules = new Map<string, ModuleId>();
    for (const { id, modul } of content.przepisy.przepisy) {
      if (modul === 'M08') continue;
      modules.set(id, modul);
      const rules = this.rulesByModule.get(modul) ?? [];
      rules.push(id);
      this.rulesByModule.set(modul, rules);
    }
    for (const question of content.pytania.pytania)
      for (const id of question.przepisy) {
        const questions = this.questionsByRule.get(id) ?? [];
        questions.push(question);
        this.questionsByRule.set(id, questions);
      }
    const candidates: Candidate[] = [];
    const add = (
      kind: OrderKind,
      route: CertifiedRoute,
      ruleIds: readonly string[],
      options: Pick<Candidate, 'night' | 'sign' | 'inspection'> = {},
    ) => {
      const clientPosition = catalog.clientPositions[route.steps[0]!.poi.id];
      if (!clientPosition) return;
      for (const ruleId of new Set(ruleIds)) {
        const module = modules.get(ruleId);
        if (module)
          candidates.push({
            kind,
            route,
            ruleId,
            module,
            night: false,
            ...options,
            clientPosition,
          });
      }
    };
    const aidRules = (this.rulesByModule.get('M07') ?? []).filter((id) =>
      this.questionsByRule.has(id),
    );
    for (const route of catalog.routes) {
      if (route.race) {
        add('race', route, route.rules);
        continue;
      }
      const rules = route.safeStop
        ? [...route.rules, ...aidRules]
        : route.rules;
      add('delivery', route, rules);
      add('pickup', route, rules);
      if (route.steps.length >= 3) add('collect', route, rules);
      if (route.steps.every(({ walking }) => !walking)) {
        add('escort', route, rules);
        add('fragile', route, rules);
      }
      for (const sign of route.signs) {
        const ruleId = signRules[sign.code];
        if (route.safeStop && ruleId) add('photo', route, [ruleId], { sign });
      }
    }
    for (const route of catalog.nightRoutes)
      add('delivery', route, ['WYP-04', 'WYP-05', 'MSC-04'], { night: true });
    // Stories and pre-M17b seasons must replay the original pool in its original order.
    this.roadCandidates = candidates.slice();
    for (const route of catalog.routes) {
      if (route.race) add('race', route, inspectionRules, { inspection: true });
      else {
        add('delivery', route, inspectionRules, { inspection: true });
        add('pickup', route, inspectionRules, { inspection: true });
      }
    }
    this.candidates = candidates;
  }

  generate(
    seed: number,
    mastery: ProgressProfile['mastery'],
    count = 3,
  ): DailyOrder[] {
    const balance = this.content.balans.mastery;
    const modules = new Map(
      [...this.rulesByModule].map(([id, rules]) => [
        id,
        moduleMastery(mastery, rules),
      ]),
    );
    const score = ({ ruleId, module }: Candidate) =>
      (mastery[ruleId]?.value ?? 0) + (modules.get(module) ?? 0);
    const result: DailyOrder[] = [];
    const ranked = this.candidates.map((candidate) => {
      const { kind, route, ruleId, night } = candidate;
      const weakness = score(candidate);
      const draw =
        (orderSeed(`${seed}/${route.id}/${kind}/${ruleId}/${night}`) + 1) /
        (2 ** 32 + 1);
      return {
        candidate,
        weakness,
        draw: -Math.log(draw) / masteryWeight(weakness / 2, balance),
      };
    });
    const minimum = ranked.reduce(
      (min, { weakness }) => Math.min(min, weakness),
      Infinity,
    );
    const kinds = orderKinds
      .map((kind) => ({ kind, draw: orderSeed(`${seed}/${kind}`) }))
      .sort((a, b) => a.draw - b.draw);
    const weakest = kinds.find(({ kind }) =>
      ranked.some(
        ({ candidate, weakness }) =>
          candidate.kind === kind && weakness === minimum,
      ),
    );
    if (!weakest || count <= 0) return result;
    const usedRoutes = new Set<string>();
    for (const choice of [
      weakest,
      ...kinds.filter((kind) => kind !== weakest),
    ]) {
      const isFirst = choice === weakest;
      let best: (typeof ranked)[number] | undefined;
      for (const entry of ranked) {
        const { candidate, weakness, draw } = entry;
        if (
          candidate.kind !== choice.kind ||
          usedRoutes.has(candidate.route.id) ||
          (isFirst && weakness !== minimum)
        )
          continue;
        if (!best || draw < best.draw) best = entry;
      }
      if (best) {
        usedRoutes.add(best.candidate.route.id);
        result.push(this.create(best.candidate, seed));
      }
      if (result.length >= count) break;
    }
    return result;
  }

  generateSeason(
    week: number,
    nicknameSeed: number,
    mastery: Record<string, number>,
    version: 1 | 2 = seasonGeneratorVersion,
  ) {
    const seed = orderSeed(`${this.city}/season/${week}/${nicknameSeed}`);
    const pool = version === 1 ? this.roadCandidates : this.candidates;
    const ranked = pool
      .map((candidate) => ({
        candidate,
        value: mastery[candidate.ruleId] ?? 0,
        draw: orderSeed(
          `${seed}/${candidate.route.id}/${candidate.kind}/${candidate.ruleId}/${candidate.night}`,
        ),
      }))
      .sort((a, b) => a.value - b.value || a.draw - b.draw);
    const chosen: Candidate[] = [];
    // Prioritize distinct weak rules. Break mastery ties with a new kind
    // where possible, and never send the rider down the same route twice.
    while (chosen.length < 3) {
      let best: (typeof ranked)[number] | undefined;
      for (const entry of ranked) {
        const { candidate } = entry;
        if (best && entry.value > best.value) break;
        if (
          chosen.some(
            (c) =>
              c.route.id === candidate.route.id ||
              c.ruleId === candidate.ruleId,
          )
        )
          continue;
        best ??= entry;
        if (!chosen.some((c) => c.kind === candidate.kind)) {
          best = entry;
          break;
        }
      }
      if (!best) break;
      chosen.push(best.candidate);
    }
    return chosen.map((candidate) =>
      this.create(candidate, seed, undefined, undefined, week),
    );
  }

  generateStory(seed: number, index: number): DailyOrder[] {
    const template = storyTemplates[index];
    if (!template) return [];
    const kinds: readonly OrderKind[] = template.kinds;
    const total = kinds.length;
    const stages = kinds.map((kind, step) =>
      this.roadCandidates
        .filter((candidate) => candidate.kind === kind && !candidate.night)
        .map((candidate) => ({
          candidate,
          draw: orderSeed(
            `${seed}/${template.id}/${step}/${candidate.route.id}/${candidate.ruleId}`,
          ),
        }))
        .sort(
          (a, b) =>
            Math.floor(a.candidate.route.proof.seconds / 5) -
              Math.floor(b.candidate.route.proof.seconds / 5) ||
            a.draw - b.draw,
        )
        .map(({ candidate }) => candidate),
    );

    // Leave room for a harder route at each step. Track the focused modules
    // until three are covered, so even the shortest story teaches three.
    const missing = new Set<string>();
    const find = (
      step: number,
      minimumSeconds: number,
      modules: ReadonlySet<ModuleId>,
    ): Candidate[] | undefined => {
      if (step === total) return modules.size >= 3 ? [] : undefined;
      if (modules.size + total - step < 3) return;
      const key = `${step}/${minimumSeconds}/${[...modules].sort().join(',')}`;
      if (missing.has(key)) return;
      for (const candidate of stages[step]!) {
        const seconds = candidate.route.proof.seconds;
        if (seconds < minimumSeconds) continue;
        const nextModules =
          modules.size >= 3 ? modules : new Set([...modules, candidate.module]);
        const next = find(step + 1, seconds + 3, nextModules);
        if (next) return [candidate, ...next];
      }
      missing.add(key);
    };

    const chain = find(0, 0, new Set());
    if (!chain) return [];
    const client = this.clients.atPoi(
      this.city,
      chain[0]!.route.steps[0]!.poi.id,
    );
    return chain.map((candidate, step) =>
      this.create(candidate, seed, client, {
        seed,
        index,
        step,
        total,
        template: template.id,
      }),
    );
  }

  private create(
    { kind, route, ruleId, night, sign, clientPosition, inspection }: Candidate,
    seed: number,
    storyClient?: DailyClient,
    story?: StoryOrder,
    seasonWeek?: number,
  ): DailyOrder {
    const hash = orderSeed(
      `${this.city}/${seed}/${kind}/${route.id}/${ruleId}`,
    );
    const type = story
      ? `story-${story.template}-${story.step + 1}`
      : seasonWeek !== undefined
        ? `season-${kind}`
        : `daily-${kind}`;
    const id = `${this.city}-${type}-${hash.toString(36)}`;
    const storyItem = story && kind !== 'photo' && kind !== 'escort';
    const item = storyItem
      ? `${story.template}-${story.step}`
      : kind === 'fragile'
        ? 'model'
        : items[hash % items.length]!;
    const start = route.steps[0]!.poi.id;
    const finish = route.steps.at(-1)!.poi.id;
    const client = storyClient ?? this.clients.atPoi(this.city, start);
    const labels = story ? storyStepKey(story) : `procedural.templates.${kind}`;
    const goals: MissionGoal[] = [];
    if (inspection)
      goals.push({ typ: 'przeglad_garaz', opis: 'misje.WAW-T-02.garaz' });
    if (night) goals.push({ typ: 'przygotuj_rower' });
    if (kind === 'delivery' || kind === 'fragile')
      goals.push({
        typ: 'odbierz',
        przedmiot: item,
        opis: 'procedural.goals.pickup',
      });
    for (const { poi, walking } of route.steps.slice(1)) {
      if (kind === 'collect' && poi.id !== finish) {
        goals.push({
          typ: 'odbierz',
          poi: poi.id,
          przedmiot: `${item}-${goals.length}`,
          opis: walking
            ? 'procedural.goals.collectWalk'
            : 'procedural.goals.collect',
        });
      } else {
        goals.push({
          typ: 'dojedz',
          poi: poi.id,
          opis: walking ? 'procedural.goals.walk' : 'procedural.goals.ride',
        });
      }
    }
    if (kind === 'pickup' || kind === 'collect')
      goals.push({
        typ: 'odbierz',
        przedmiot: item,
        opis: 'procedural.goals.pickup',
      });
    if (kind === 'delivery' || kind === 'fragile')
      goals.push({
        typ: 'oddaj',
        przedmiot: item,
        opis: 'procedural.goals.deliver',
      });
    if (sign)
      goals.push({
        typ: 'sfotografuj',
        poi: finish,
        znak: sign.id,
        opis: 'procedural.goals.photo',
      });
    const questions =
      route.safeStop &&
      !sign &&
      !route.race &&
      !night &&
      !inspection &&
      !route.proof.habits.includes(ruleId)
        ? this.questionsByRule.get(ruleId)
        : undefined;
    const question = questions?.[hash % questions.length];
    if (question)
      goals.push({
        typ: 'wybor',
        poi: finish,
        regula: ruleId,
        poprawna: question.poprawna,
        opis: 'procedural.goals.question',
        pytanie: question.id,
        odpowiedzi: question.odpowiedzi.map((_, i) => `${question.id}-${i}`),
        wyjasnienie: question.id,
      });
    const par = Math.max(
      30,
      Math.ceil(Math.max(route.proof.seconds, route.race?.seconds ?? 0) * 1.45),
    );
    const timed = kind === 'delivery' || kind === 'race';
    return {
      kind,
      route,
      question,
      ...(story && { story }),
      ...(seasonWeek !== undefined && { seasonWeek }),
      client,
      clientPosition,
      text: {
        place:
          route.district &&
          (this.city === 'warszawa' || this.city === 'wroclaw')
            ? `procedural.places.${this.city}.${route.district}`
            : `cityPicker.${this.city}`,
        item: storyItem ? `${labels}.item` : `procedural.items.${item}`,
        sign: sign?.code ?? '',
      },
      definition: {
        id,
        miasto: this.city,
        akt: 0,
        tytul: `${labels}.title`,
        opis: `${labels}.description`,
        zleceniodawca: client.id,
        typ: types[kind],
        start: { poi: start, ...(night && { noc: true, kask_zapiety: false }) },
        cele: goals,
        ruch_ai: false,
        ...(timed && {
          limit_s: par + Math.max(30, Math.ceil(route.proof.seconds)),
        }),
        ...(kind === 'escort' && { towarzysze: 1 }),
        ...(kind === 'fragile' && { przesylka: { delikatna: true } }),
        ...(route.race && { wyscig: { trasa_rywala: route.race.rival } }),
        ...(route.race?.shortcut && {
          skrot: { odcinek: route.race.shortcut },
        }),
        warunki_porazki: [
          ...(timed ? ['czas_minal' as const] : []),
          ...(kind === 'race' || story || seasonWeek !== undefined
            ? ['dowolny_blad' as const]
            : []),
        ],
        checkpointy: route.steps
          .slice(1, -1)
          .filter(({ through }, index) => !through && index % 3 === 2)
          .map(({ poi }) => poi.id),
        reguly_cwiczone: [ruleId],
        zdarzenia_wymuszone: [],
        par_s: par,
        min_dobre_nawyki: 0,
        nagrody: { xp: 0, zetony: 0 },
      },
    };
  }
}
