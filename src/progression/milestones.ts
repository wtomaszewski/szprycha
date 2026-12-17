import { collectionCount } from './collections';
import type { Condition, GameContent } from '../content/schemas';
import type { ProgressProfile } from '../core/progressStore';
import { campaignCompleted } from '../gameplay/exam/exam';
import { placMedal } from '../gameplay/plac/PlacRun';
import { placCourseKey } from '../gameplay/plac/courseKey';
import {
  campaignCity,
  type CampaignCity,
  type MissionDefinition,
} from '../content/missions';
import { moduleMastery, type ModuleId } from './mastery';
import { dueQuestions, type QuizQuestion } from '../gameplay/quiz/leitner';
import { rankUnlocks, reputationXp } from './reputation';
import { seriesMultiplier } from './SafetySeries';

type Template = GameContent['wyzwania']['wyzwania'][number];
type Challenge = Template & { module: ModuleId };
type DailyBalance = GameContent['balans']['wyzwania_dzienne'];
type Trigger = 'ride' | 'photo' | 'mission' | 'quiz' | 'progress';
type WeeklyTemplate = GameContent['wyzwania']['tygodniowe'][number];
type Day = NonNullable<ProgressProfile['daily']>;
type Achievement = GameContent['osiagniecia']['osiagniecia'][number];

function seededOrder(id: string, seed: string) {
  let hash = 2166136261;
  for (const char of `${seed}:${id}`)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return Math.imul(hash ^ (hash >>> 16), 0x45d9f3b) >>> 0;
}

export function generateDailyChallenges(
  date: string,
  nicknameSeed: number,
  templates: readonly Challenge[],
  mastery: (module: ModuleId) => number,
  balance: DailyBalance,
) {
  const seed = `${date}:${nicknameSeed}`;
  const shuffled = [...templates].sort(
    (a, b) => seededOrder(a.id, seed) - seededOrder(b.id, seed),
  );
  const weakest = shuffled.reduce<ModuleId | undefined>(
    (module, candidate) =>
      !module || mastery(candidate.module) < mastery(module)
        ? candidate.module
        : module,
    undefined,
  );
  const priority = shuffled
    .filter(({ module }) => module === weakest)
    .slice(0, balance.z_najslabszego_modulu);
  return [
    ...priority,
    ...shuffled.filter((item) => !priority.includes(item)),
  ].slice(0, balance.liczba);
}

// Count ISO weeks continuously from Monday of 1970-W01. The input is already
// a local calendar day. UTC arithmetic avoids daylight-saving and year boundaries.
export function isoWeekIndex(day: string) {
  return Math.floor(
    (Date.parse(day) - Date.UTC(1969, 11, 29)) / (7 * 86400000),
  );
}

function awardChallenge(
  profile: ProgressProfile,
  tokens: number,
  sticker: string,
) {
  profile.progression.tokens += tokens;
  if (!profile.stickers.includes(sticker)) profile.stickers.push(sticker);
}

function respondsTo(condition: Condition, trigger: Trigger): boolean {
  if ('all' in condition)
    return condition.all.some((child) => respondsTo(child, trigger));
  if (trigger === 'progress')
    return (
      'kolekcja' in condition ||
      'plac_zloto' in condition ||
      'akt' in condition ||
      'kampanie' in condition ||
      'licencja' in condition
    );
  if (trigger === 'ride')
    return (
      'good' in condition ||
      'good_modul' in condition ||
      'combo' in condition ||
      'seria' in condition
    );
  if (trigger === 'mission')
    return (
      'misje_typ' in condition ||
      'zleceniodawca' in condition ||
      'scenka_pp' in condition
    );
  if (trigger === 'quiz') return 'quiz_seria' in condition;
  return 'album' in condition;
}

export class Milestones {
  readonly courseKey: string;
  private readonly weeklyByCity = new Map<CampaignCity, WeeklyTemplate[]>();
  private readonly challenges: Challenge[];
  private readonly templatesById: Map<string, Challenge>;
  private readonly rulesByModule = new Map<ModuleId, string[]>();
  private readonly achievements: Record<
    Trigger,
    GameContent['osiagniecia']['osiagniecia']
  >;
  private readonly dailyRanks: GameContent['balans']['rangi'];
  readonly signs: ReadonlyMap<string, GameContent['znaki']['znaki'][number]>;

  constructor(private readonly content: GameContent) {
    this.courseKey = placCourseKey(content.plac, content.balans.plac);
    const modulesByRule = new Map<string, ModuleId>();
    for (const { id, modul } of content.przepisy.przepisy) {
      modulesByRule.set(id, modul);
      let rules = this.rulesByModule.get(modul);
      if (!rules) this.rulesByModule.set(modul, (rules = []));
      rules.push(id);
    }
    this.challenges = content.wyzwania.wyzwania.map((template) => ({
      ...template,
      module:
        'good' in template
          ? modulesByRule.get(template.good)!
          : template.quiz_modul,
    }));
    this.templatesById = new Map(
      this.challenges.map((item) => [item.id, item]),
    );
    for (const template of content.wyzwania.tygodniowe) {
      const city = template.miasto;
      let pool = this.weeklyByCity.get(city);
      if (!pool) this.weeklyByCity.set(city, (pool = []));
      pool.push(template);
    }
    const active = content.osiagniecia.osiagniecia.filter(
      ({ aktywne }) => aktywne,
    );
    this.achievements = {
      progress: active.filter(({ warunek }) => respondsTo(warunek, 'progress')),
      ride: active.filter(({ warunek }) => respondsTo(warunek, 'ride')),
      photo: active.filter(({ warunek }) => respondsTo(warunek, 'photo')),
      mission: active.filter(({ warunek }) => respondsTo(warunek, 'mission')),
      quiz: active.filter(({ warunek }) => respondsTo(warunek, 'quiz')),
    };
    this.dailyRanks = content.balans.rangi.filter(({ odblokuj }) =>
      odblokuj.includes('wyzwania_dzienne'),
    );
    this.signs = new Map(content.znaki.znaki.map((sign) => [sign.kod, sign]));
  }

  canPlayDaily(profile: ProgressProfile) {
    const xp = reputationXp(profile);
    for (const rank of this.dailyRanks)
      if (rank.xp === null ? profile.licencePassed : xp >= rank.xp) return true;
    return false;
  }

  daily(profile: ProgressProfile, date: string): Day | undefined {
    if (profile.daily && profile.daily.date >= date)
      return profile.daily.date === date ? profile.daily : undefined;
    if (!this.canPlayDaily(profile)) return;
    const quizUnlocked = rankUnlocks(
      this.content.balans.rangi,
      reputationXp(profile),
      profile.licencePassed,
      false,
    ).has('quiz');
    const due = new Map<ModuleId, number>();
    if (quizUnlocked) {
      for (const { modul } of dueQuestions(
        this.content.pytania.pytania,
        profile.quiz.cards,
        date,
      ))
        due.set(modul, (due.get(modul) ?? 0) + 1);
    }
    const templates = generateDailyChallenges(
      date,
      profile.nicknameSeed,
      this.challenges.filter(
        (item) => 'good' in item || (due.get(item.quiz_modul) ?? 0) >= item.ile,
      ),
      (module) =>
        moduleMastery(profile.mastery, this.rulesByModule.get(module) ?? []),
      this.content.balans.wyzwania_dzienne,
    );
    return (profile.daily = {
      date,
      entries: templates.map(({ id }) => ({ id, count: 0, completed: false })),
    });
  }

  dailyCards(day: Day | undefined) {
    return (day?.entries ?? []).flatMap((entry) => {
      const template = this.templatesById.get(entry.id);
      return template ? [{ ...template, ...entry }] : [];
    });
  }

  weekly(profile: ProgressProfile, city: CampaignCity, week: number) {
    if (!this.canPlayDaily(profile)) return;
    if (profile.weekly && profile.weekly.week > week) return;
    if (profile.weekly?.week !== week) profile.weekly = { week, cities: {} };
    const pool = this.weeklyByCity.get(city)!;
    let entry = profile.weekly.cities[city];
    if (!entry) {
      // Rotate from a stable offset so consecutive weeks always differ.
      const offset = seededOrder(city, String(profile.nicknameSeed));
      const template = pool[(offset + week) % pool.length]!;
      entry = profile.weekly.cities[city] = {
        id: template.id,
        count: 0,
        completed: false,
      };
    }
    const template = pool.find((item) => item.id === entry.id);
    if (template) return { template, entry };
  }

  good(
    profile: ProgressProfile,
    rule: string,
    series: number,
    date: string,
    city?: CampaignCity,
  ) {
    const day = this.daily(profile, date);
    if (city) {
      const goal = this.weekly(profile, city, isoWeekIndex(date));
      if (
        goal &&
        !goal.entry.completed &&
        goal.template.good === rule &&
        ++goal.entry.count >= goal.template.ile
      ) {
        goal.entry.completed = true;
        awardChallenge(profile, goal.template.zetony, goal.template.naklejka);
      }
    }
    profile.goodHabits[rule] = (profile.goodHabits[rule] ?? 0) + 1;
    if (series > profile.achievementSeries) profile.achievementSeries = series;
    this.awardAchievements(profile, 'ride');
    if (!day) return;
    for (const entry of day.entries) {
      if (entry.completed) continue;
      const template = this.templatesById.get(entry.id);
      if (template && 'good' in template && template.good === rule)
        this.advanceDaily(profile, entry, template);
    }
  }

  private advanceDaily(
    profile: ProgressProfile,
    entry: Day['entries'][number],
    template: Challenge,
  ) {
    if (++entry.count < template.ile) return;
    entry.completed = true;
    awardChallenge(
      profile,
      this.content.balans.wyzwania_dzienne.zetony,
      template.naklejka,
    );
  }

  completeCleanMission(profile: ProgressProfile, mission: MissionDefinition) {
    profile.cleanMissions[mission.id] =
      (profile.cleanMissions[mission.id] ?? 0) + 1;
    this.awardAchievements(profile, 'mission');
  }

  photograph(profile: ProgressProfile, code: string, image: string) {
    if (!this.signs.has(code) || Object.hasOwn(profile.signPhotos, code))
      return false;
    profile.signPhotos[code] = image;
    this.awardAchievements(profile, 'photo');
    return true;
  }

  quiz(
    profile: ProgressProfile,
    question: QuizQuestion,
    correct: boolean,
    date: string,
  ) {
    const day = this.daily(profile, date);
    if (correct && day && !day.quizCards?.includes(question.id)) {
      let counted = false;
      for (const entry of day.entries) {
        if (entry.completed) continue;
        const template = this.templatesById.get(entry.id);
        if (
          template &&
          'quiz_modul' in template &&
          template.quiz_modul === question.modul
        ) {
          this.advanceDaily(profile, entry, template);
          counted = true;
        }
      }
      if (counted) (day.quizCards ??= []).push(question.id);
    }

    const earned: Achievement[] = [];
    this.awardAchievements(profile, 'quiz', earned);
    return earned;
  }

  hasPendingProgress(profile: ProgressProfile) {
    return this.achievements.progress.some(
      ({ id, warunek }) =>
        !Object.hasOwn(profile.achievementXp, id) && this.met(profile, warunek),
    );
  }

  awardProgress(profile: ProgressProfile) {
    this.awardAchievements(profile, 'progress');
  }

  private awardAchievements(
    profile: ProgressProfile,
    trigger: Trigger,
    earned?: Achievement[],
  ) {
    for (const achievement of this.achievements[trigger]) {
      const { id, zetony, warunek } = achievement;
      if (
        Object.hasOwn(profile.achievementXp, id) ||
        !this.met(profile, warunek)
      )
        continue;
      profile.achievementXp[id] =
        zetony * this.content.balans.osiagniecia.xp_za_zeton;
      profile.progression.tokens += zetony;
      earned?.push(achievement);
    }
  }

  private met(profile: ProgressProfile, condition: Condition): boolean {
    if ('all' in condition)
      return condition.all.every((child) => this.met(profile, child));
    if ('kolekcja' in condition)
      return (
        collectionCount(
          profile,
          condition.kolekcja === 'krasnale' ? 'gnomes' : 'mermaids',
        ) >= condition.ile
      );
    if ('plac_zloto' in condition)
      return (
        profile.plac?.course === this.courseKey &&
        placMedal(profile.plac.times[0]!, this.content.balans.plac) === 'gold'
      );
    if ('akt' in condition)
      return campaignCity.options.some((city) =>
        campaignCompleted(city, profile, this.content, condition.akt),
      );
    if ('kampanie' in condition)
      return condition.kampanie.every((city) =>
        campaignCompleted(city, profile, this.content),
      );
    if ('licencja' in condition) return profile.licencePassed;
    if ('good' in condition)
      return (profile.goodHabits[condition.good] ?? 0) >= condition.ile;
    if ('good_modul' in condition) {
      let total = 0;
      for (const rule of this.rulesByModule.get(condition.good_modul) ?? [])
        total += profile.goodHabits[rule] ?? 0;
      return total >= condition.ile;
    }
    if ('album' in condition) {
      let count = 0;
      for (const code of this.signs.keys())
        if (Object.hasOwn(profile.signPhotos, code)) count++;
      return count * 100 >= this.signs.size * condition.album;
    }
    if ('combo' in condition)
      return (
        seriesMultiplier(
          this.content.balans.combo,
          profile.achievementSeries,
        ) >= condition.combo
      );
    if ('seria' in condition)
      return profile.achievementSeries >= condition.seria;
    if ('quiz_seria' in condition)
      return profile.quiz.streak >= condition.quiz_seria;
    if ('scenka_pp' in condition)
      return this.content.misje.some(
        ({ id, typ }) =>
          typ === 'pierwsza_pomoc' && (profile.cleanMissions[id] ?? 0) > 0,
      );
    if ('misje_typ' in condition || 'zleceniodawca' in condition) {
      let total = 0;
      for (const mission of this.content.misje) {
        if (
          'misje_typ' in condition
            ? mission.typ === condition.misje_typ
            : mission.zleceniodawca === condition.zleceniodawca
        )
          total += profile.cleanMissions[mission.id] ?? 0;
      }
      return total >= condition.ile;
    }
    return false;
  }
}
