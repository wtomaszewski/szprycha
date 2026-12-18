import type { CollectionField } from '../progression/collections';
import {
  storySeed,
  storySticker,
  storyTemplates,
  type StoryOrder,
} from './procedural/storyTemplates';
import {
  seasonGeneratorVersion,
  type DailyOrder,
  type DailyOrderGenerator,
} from './procedural/orders';
import type { MissionResult } from './MissionSystem';
import type { RankingClient } from '../rankings/RankingClient';
import { nativeProgress } from '../platform/preferencesProgress';
import type { DialogueLine, Dialogues } from '../content/dialogues';
import {
  campaignCity,
  isCampaignCity,
  type MissionCity,
  type MissionDefinition,
  type PlayableCity,
  type CampaignCity,
} from '../content/missions';
import type { GameContent } from '../content/schemas';
import { BreakReminder } from '../progression/breakReminder';
import { isoWeekIndex, Milestones } from '../progression/milestones';
import {
  ProgressStore,
  type CampaignRide,
  type ProgressProfile,
  type RideVerdict,
} from '../core/progressStore';
import {
  applyProfileMastery,
  localDay,
  masteryWeight,
  moduleMastery,
  type ModuleId,
} from '../progression/mastery';
import {
  tokensForImprovement,
  type Stars,
} from '../progression/missionRewards';
import {
  rankUnlocks,
  reputationRank,
  reputationXp,
} from '../progression/reputation';
import {
  evaluateExam,
  licenceRequirements,
  type ExamResult,
} from './exam/exam';
import type { Ghost, scorePlac } from './plac/PlacRun';
import { rankPlac } from './plac/placRecords';
import { reviewCard, type QuizQuestion } from './quiz/leitner';

type MissionReward = {
  points: number;
  stars: Stars;
  clean?: boolean;
  balance: GameContent['balans']['gwiazdki'];
  campaignRide?: CampaignRide;
};

// Wrong quiz answers affect the score but are not traffic violations.
export function legalOrderRide(result: MissionResult) {
  return (
    result.status === 'completed' &&
    !result.fellInWater &&
    !result.illegalShortcut &&
    !result.verdicts.some(
      ({ kind, evidence }) =>
        kind !== 'good' && !Object.hasOwn(evidence, 'answer'),
    )
  );
}

export const canOpenPhone = (speed: number) => speed === 0;

function recordAnswer(
  profile: ProgressProfile,
  canRank: boolean,
  ruleIds: readonly string[],
  correct: boolean,
  balance: GameContent['balans']['mastery'],
  day: string,
  xpAwarded: number,
) {
  for (const id of ruleIds)
    applyProfileMastery(
      profile,
      canRank,
      id,
      correct ? 'quiz_ok' : 'quiz_zle',
      balance,
      day,
    );
  if (correct) profile.quizXp += xpAwarded;
}

export class MissionProgress {
  rankings?: RankingClient;
  private catalog?: Milestones;
  private readonly breakReminder = new BreakReminder();

  constructor(readonly store = new ProgressStore()) {}

  async deleteLocalProfile() {
    // Keep the UUID for a retry if the server doesn't confirm deletion.
    if (this.store.profile.rankings && !(await this.rankings?.deleteProfile()))
      return false;
    return this.store.removeLocalProfile();
  }

  milestones(content: GameContent) {
    return (this.catalog ??= new Milestones(content));
  }

  dailyChallenges(content: GameContent, date = localDay(new Date())) {
    const milestones = this.milestones(content);
    const profile = this.store.profile;
    if (
      (!profile.daily || profile.daily.date < date) &&
      milestones.canPlayDaily(profile)
    )
      this.store.change((p) => milestones.daily(p, date));
    return milestones.dailyCards(
      profile.daily?.date === date ? profile.daily : undefined,
    );
  }

  get challengeCity() {
    return this.store.profile.lastRideWasFree
      ? this.freeRideCity
      : this.selectedCity;
  }

  weeklyChallenge(
    content: GameContent,
    city = this.challengeCity,
    date = localDay(new Date()),
  ) {
    const milestones = this.milestones(content);
    const profile = this.store.profile;
    if (!milestones.canPlayDaily(profile)) return;
    const week = isoWeekIndex(date);
    const goal =
      profile.weekly?.week === week && profile.weekly.cities[city]
        ? milestones.weekly(profile, city, week)
        : this.store.change((p) => milestones.weekly(p, city, week));
    if (goal) return { ...goal.template, ...goal.entry };
  }

  collect(
    content: GameContent,
    field: CollectionField,
    id: string,
    rules: readonly string[],
  ) {
    const milestones = this.milestones(content);
    const day = localDay(new Date());
    this.store.change((profile, canRank) => {
      const found = (profile[field] ??= []);
      if (found.includes(id)) return;
      found.push(id);
      recordAnswer(
        profile,
        canRank,
        rules,
        true,
        content.balans.mastery,
        day,
        0,
      );
      if (field === 'mermaids' || field === 'gnomes')
        milestones.awardProgress(profile);
    });
  }

  photograph(content: GameContent, code: string, image: string) {
    const milestones = this.milestones(content);
    if (
      !milestones.signs.has(code) ||
      Object.hasOwn(this.store.profile.signPhotos, code)
    )
      return false;
    return this.store.change((profile) =>
      milestones.photograph(profile, code, image),
    );
  }

  breakMinutes(balance: GameContent['balans']['zdrowe_granie']) {
    const minutes = this.store.profile.breakMinutes;
    return minutes === null ||
      (minutes !== undefined && balance.opcje_min.includes(minutes))
      ? minutes
      : balance.przypomnienie_po_min;
  }

  setBreakMinutes(
    minutes: number | null,
    balance: GameContent['balans']['zdrowe_granie'],
  ) {
    if (minutes === null || balance.opcje_min.includes(minutes))
      this.store.change((profile) => {
        profile.breakMinutes = minutes;
      });
  }

  playFor(seconds: number, minutes: number | null) {
    return this.breakReminder.advance(seconds, minutes);
  }

  get tokens() {
    return this.store.profile.progression.tokens;
  }

  get longestSeries() {
    return this.store.profile.progression.longestSeries;
  }

  get xp() {
    return reputationXp(this.store.profile);
  }

  rank(content: GameContent) {
    return reputationRank(
      content.balans.rangi,
      this.xp,
      this.store.profile.licencePassed,
    );
  }

  unlocks(content: GameContent) {
    const { balans } = content;
    const { cities, rankMet, missingModules } = licenceRequirements(
      this.store.profile,
      content,
    );
    return rankUnlocks(
      balans.rangi,
      this.xp,
      this.store.profile.licencePassed,
      cities.length > 0 && rankMet && missingModules.length === 0,
    );
  }

  restoreAchievements(content: GameContent) {
    const milestones = this.milestones(content);
    if (milestones.hasPendingProgress(this.store.profile))
      this.store.change((profile) => milestones.awardProgress(profile));
  }

  recordPlac(
    content: GameContent,
    score: ReturnType<typeof scorePlac>,
    ghost: Ghost,
  ) {
    if (!this.store.canRank || !score.clean) return;
    const milestones = this.milestones(content);
    this.store.change((profile) => {
      profile.plac = rankPlac(
        profile.plac,
        milestones.courseKey,
        content.balans.plac,
        score,
        ghost,
      )!;
      milestones.awardProgress(profile);
    });
  }

  complete(mission: MissionDefinition, reward?: MissionReward) {
    return this.recordCompletion(mission, reward).tokens;
  }

  completeRide(
    mission: MissionDefinition,
    result: MissionResult,
    balance: MissionReward['balance'],
    campaignRide?: CampaignRide,
  ) {
    if (result.status !== 'completed' || result.missionId !== mission.id)
      return { tokens: 0, tip: 0 };
    return this.recordCompletion(
      mission,
      {
        points: result.points,
        stars: result.stars,
        balance,
        clean:
          !result.fellInWater &&
          result.verdicts.every(({ kind }) => kind === 'good'),
        campaignRide,
      },
      legalOrderRide(result),
    );
  }

  private recordCompletion(
    mission: MissionDefinition,
    reward?: MissionReward,
    legal = false,
  ) {
    return this.store.change((profile, _canRank, stats) => {
      stats.missions++;
      if (!profile.completed.includes(mission.id)) {
        profile.completed.push(mission.id);
        if (!mission.poboczna) this.catalog?.awardProgress(profile);
      }
      if (!reward) return { tokens: 0, tip: 0 };
      if (reward.campaignRide && isCampaignCity(mission.miasto))
        (profile.campaignRides ??= {})[mission.miasto] = reward.campaignRide;
      profile.missionPoints += Math.max(0, reward.points);
      const best = profile.bestScores[mission.id];
      if (best === undefined || reward.points > best)
        profile.bestScores[mission.id] = reward.points;

      const progression = profile.progression;
      const previous = progression.bestStars[mission.id] ?? 0;
      const tokens = tokensForImprovement(
        reward.balance,
        previous,
        reward.stars,
      );
      if (reward.stars !== 0 && reward.stars > previous)
        progression.bestStars[mission.id] = reward.stars;
      const tip = tokens > 0 && legal ? (mission.napiwek?.zetony ?? 0) : 0;
      progression.tokens += tokens + tip;
      if (reward.clean) this.catalog?.completeCleanMission(profile, mission);
      return { tokens, tip };
    });
  }

  seasonOrders(
    content: GameContent,
    generator: DailyOrderGenerator,
    city: CampaignCity,
    day = localDay(new Date()),
  ) {
    if (!this.unlocks(content).has('sezon')) return;
    const week = isoWeekIndex(day);
    const profile = this.store.profile;
    if (profile.season && profile.season.week > week) return;
    const saved = profile.season?.week === week && profile.season.cities[city];
    const mastery = saved
      ? saved.mastery
      : Object.fromEntries(
          Object.entries(profile.mastery).map(([id, state]) => [
            id,
            state.value,
          ]),
        );
    const orders = generator.generateSeason(
      week,
      profile.nicknameSeed,
      mastery,
      saved ? saved.generatorVersion : seasonGeneratorVersion,
    );
    if (
      orders.length !== 3 ||
      orders.some((order) => order.definition.miasto !== city)
    )
      return;
    if (!saved)
      this.store.change((p) => {
        if (p.season && p.season.week > week) return;
        if (p.season?.week !== week) p.season = { week, cities: {} };
        p.season.cities[city] ??= {
          generatorVersion: seasonGeneratorVersion,
          mastery,
          orders: orders.map(({ definition }) => ({
            id: definition.id,
            done: false,
          })),
        };
      });
    const entries = profile.season?.cities[city]?.orders;
    return orders.map((order) => ({
      order,
      done:
        entries?.some(
          (entry) => entry.id === order.definition.id && entry.done,
        ) ?? false,
    }));
  }

  completeSeasonOrder(
    content: GameContent,
    order: DailyOrder,
    result: MissionResult,
    day = localDay(new Date()),
  ): { tokens: number; sticker?: string } {
    const { definition, seasonWeek } = order;
    if (
      !this.unlocks(content).has('sezon') ||
      seasonWeek !== isoWeekIndex(day) ||
      result.missionId !== definition.id ||
      !legalOrderRide(result)
    )
      return { tokens: 0 };
    return this.store.change((profile, _canRank, stats) => {
      if (profile.season?.week !== seasonWeek) return { tokens: 0 };
      const entries = profile.season.cities[definition.miasto]?.orders;
      const entry = entries?.find(({ id }) => id === definition.id);
      if (!entry || entry.done) return { tokens: 0 };
      entry.done = true;
      stats.missions++;
      profile.missionPoints += Math.max(0, result.points);
      if (!entries?.every((item) => item.done)) return { tokens: 0 };
      const tokens = content.balans.sezon.zetony;
      profile.progression.tokens += tokens;
      if (profile.stickers.includes('sezon')) return { tokens };
      profile.stickers.push('sezon');
      return { tokens, sticker: 'sezon' };
    });
  }

  completeDailyOrder(
    city: MissionCity,
    points: number,
    clean: boolean,
    story?: StoryOrder,
  ) {
    return this.store.change(
      (
        profile,
        _canRank,
        stats,
      ): { tokens: number; unlocked?: boolean; sticker?: string } => {
        const progress = profile.stories[city];
        if (!story) {
          stats.missions++;
          profile.missionPoints += Math.max(0, points);
          if (progress || !clean) return { tokens: 0 };
          profile.stories[city] = {
            seed: storySeed(city, profile.nicknameSeed),
            finished: 0,
            step: 0,
          };
          return { tokens: 0, unlocked: true };
        }
        const template = storyTemplates[story.index];
        if (
          !clean ||
          !template ||
          !progress ||
          progress.seed !== story.seed ||
          progress.finished !== story.index ||
          progress.step !== story.step
        )
          return { tokens: 0 };

        stats.missions++;
        profile.missionPoints += Math.max(0, points);
        progress.step++;
        if (progress.step < template.kinds.length) return { tokens: 0 };

        progress.finished++;
        progress.step = 0;
        const sticker = storySticker(city, template.id);
        profile.progression.tokens += template.tokens;
        if (!profile.stickers.includes(sticker)) profile.stickers.push(sticker);
        return { tokens: template.tokens, sticker };
      },
    );
  }

  bestScore(missionId: string) {
    return this.store.profile.bestScores[missionId];
  }

  ruleMastery(ruleId: string) {
    return this.store.profile.mastery[ruleId]?.value ?? 0;
  }

  moduleMastery(module: ModuleId, content: GameContent) {
    const ids = content.przepisy.przepisy
      .filter(({ modul }) => modul === module)
      .map(({ id }) => id);
    return moduleMastery(this.store.profile.mastery, ids);
  }

  eventWeight(ruleId: string, balance: GameContent['balans']['mastery']) {
    return masteryWeight(this.ruleMastery(ruleId), balance);
  }

  recordRide(
    verdicts: readonly RideVerdict[],
    longest: number,
    balance: GameContent['balans']['mastery'],
    day?: string,
    city?: CampaignCity,
  ) {
    this.store.recordRide(verdicts, longest, balance, day, this.catalog, city);
  }

  recordControlAnswer(
    ruleId: string,
    correct: boolean,
    balance: GameContent['balans']['mastery'],
  ) {
    if (correct) this.recordQuizAnswer(ruleId, true, balance);
  }

  recordQuizAnswer(
    ruleId: string,
    correct: boolean,
    balance: GameContent['balans']['mastery'],
    xpAwarded = 0,
  ) {
    const day = localDay(new Date());
    this.store.change((profile, canRank) =>
      recordAnswer(
        profile,
        canRank,
        [ruleId],
        correct,
        balance,
        day,
        xpAwarded,
      ),
    );
  }

  answerPracticeQuestion(
    content: GameContent,
    question: QuizQuestion,
    answer: number,
    day = localDay(new Date()),
  ) {
    const correct = answer === question.poprawna;
    const { balans } = content;
    const milestones = this.milestones(content);
    return this.store.change((profile, canRank) => {
      const { quiz } = profile;
      quiz.streak = correct ? quiz.streak + 1 : 0;
      // Select today's goals before this answer changes mastery and the due pool.
      const achievements = milestones.quiz(profile, question, correct, day);
      quiz.cards[question.id] = reviewCard(
        quiz.cards[question.id],
        correct,
        day,
        balans.leitner_odstepy_dni,
      );
      recordAnswer(
        profile,
        canRank,
        question.przepisy,
        correct,
        balans.mastery,
        day,
        balans.quiz.xp_za_poprawna,
      );
      return { correct, card: quiz.cards[question.id]!, achievements };
    });
  }

  awardAchievement(id: string, xp: number) {
    this.store.change((profile) => {
      if (!Object.hasOwn(profile.achievementXp, id))
        profile.achievementXp[id] = xp;
    });
  }

  recordLicence(
    content: GameContent,
    result: ExamResult,
    date = localDay(new Date()),
  ) {
    const { passed, practice } = evaluateExam(result, content.balans);
    if (!passed) return false;
    const isEligible = (profile: ProgressProfile) => {
      const { cities, rankMet, missingModules } = licenceRequirements(
        profile,
        content,
      );
      return (
        cities.includes(result.city) && rankMet && missingModules.length === 0
      );
    };
    if (!isEligible(this.store.profile)) return false;
    return this.store.change((profile) => {
      if (!isEligible(profile)) return false;
      profile.licencePassed = true;
      this.milestones(content).awardProgress(profile);
      profile.licence ??= {
        date,
        theory: { correct: result.theory.correct, total: result.theory.total },
        practice: { points: practice.points, max: practice.max },
      };
      return true;
    });
  }

  get selectedCity(): CampaignCity {
    return this.store.profile.selectedCity ?? 'warszawa';
  }

  get freeRideCity(): PlayableCity {
    return this.store.profile.freeRideCity ?? this.selectedCity;
  }

  async selectCity(city: PlayableCity, freeRide = false) {
    this.store.change((profile) => {
      if (freeRide && city !== 'warszawa' && city !== 'wroclaw') {
        profile.freeRideCity = city;
        profile.lastRideWasFree = true;
      } else {
        delete profile.lastRideWasFree;
        if (freeRide) delete profile.freeRideCity;
        if (isCampaignCity(city)) profile.selectedCity = city;
      }
    });
    await this.store.flush();
  }

  nextMission(city: PlayableCity, content: GameContent) {
    let next: MissionDefinition | undefined;
    for (const mission of content.misje) {
      if (
        mission.miasto === city &&
        !mission.poboczna &&
        (!next || mission.akt < next.akt) &&
        !this.store.profile.completed.includes(mission.id) &&
        this.isAvailable(mission, content)
      )
        next = mission;
    }
    return next;
  }

  nextCampaignDestination(
    city: CampaignCity,
    after: string,
    content: GameContent,
  ) {
    const next = this.nextMission(city, content);
    if (next) return next;
    for (const other of campaignCity.options) {
      if (other === city) continue;
      const candidate = this.nextMission(other, content);
      if (candidate?.wymagania?.misje_ukonczone?.includes(after))
        return candidate;
    }
  }

  campaignRide(city: CampaignCity) {
    const profile = this.store.profile;
    const ride = profile.campaignRides?.[city];
    return ride && profile.completed.includes(ride.after) ? ride : undefined;
  }

  saveCampaignRide(city: CampaignCity, ride: CampaignRide) {
    this.store.change((profile) => {
      (profile.campaignRides ??= {})[city] = ride;
    });
  }

  isAvailable(mission: MissionDefinition, content: GameContent) {
    const { ranga_min, misje_ukonczone } = mission.wymagania ?? {};
    if (
      misje_ukonczone?.some((id) => !this.store.profile.completed.includes(id))
    )
      return false;
    if (!ranga_min) return true;
    const rank = content.balans.rangi.find(({ id }) => id === ranga_min);
    if (!rank) return false;
    return rank.xp === null
      ? this.store.profile.licencePassed
      : this.xp >= rank.xp;
  }

  opening(
    mission: MissionDefinition,
    content: Dialogues,
    mode: 'start' | 'offer' | 'accepted' = 'start',
  ): DialogueLine[] {
    const script = missionLines(content, mission.dialog_start);
    const { completed, startedMissions } = this.store.profile;
    const repeat =
      completed.includes(mission.id) || startedMissions?.includes(mission.id);
    if (repeat) return mode === 'accepted' ? [] : script.slice(0, 1);

    const lines: DialogueLine[] = [];
    const newRules: string[] = [];
    for (const ruleId of mission.reguly_cwiczone) {
      if (
        this.store.profile.introduced.includes(ruleId) ||
        newRules.includes(ruleId)
      )
        continue;
      const tip = content.zapowiedzi.find(({ regula }) => regula === ruleId);
      if (!tip) continue;
      const { emocja, tekst, lektor } = tip;
      lines.push({ postac: 'sierzant_ola', emocja, tekst, lektor });
      newRules.push(ruleId);
    }
    // An offer can be declined. Record its script and tips only on acceptance.
    if (mode === 'offer') return [...script, ...lines];
    // Procedural orders have a single client card and a new ID every day.
    const remember = mission.dialog_start !== undefined;
    if (newRules.length || remember)
      this.store.change((profile) => {
        if (remember && !profile.startedMissions?.includes(mission.id))
          (profile.startedMissions ??= []).push(mission.id);
        for (const id of newRules)
          if (!profile.introduced.includes(id)) profile.introduced.push(id);
      });
    return mode === 'accepted' ? [] : [...lines, ...script];
  }
}

export function missionLines(content: Dialogues, id?: string): DialogueLine[] {
  return content.dialogi.find((dialogue) => dialogue.id === id)?.linie ?? [];
}

export async function loadMissionProgress() {
  let indexedDb: IDBFactory | undefined;
  let legacyStorage: Storage | undefined;
  try {
    indexedDb = window.indexedDB;
  } catch {
    // Some browser settings disallow access to the property itself.
  }
  try {
    legacyStorage = window.localStorage;
  } catch {
    // The IndexedDB profile can still load without localStorage.
  }
  return new MissionProgress(
    await ProgressStore.open(indexedDb, legacyStorage, nativeProgress),
  );
}
