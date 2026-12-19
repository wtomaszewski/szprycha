import { avatarIds } from '../content/avatars';
import { emptyInventory, inventorySchema } from '../content/workshop';
import { tutorialStates } from '../gameplay/Tutorial';
import { promisifyRequest } from 'idb-keyval';
import { z } from 'zod';
import { audioSettingsSchema, defaultAudio } from '../audio/settings';
import {
  generateNickname,
  isGeneratedNickname,
  maxNicknameLength,
  migrateNickname,
  nicknameAt,
} from '../content/nicknames';
import {
  campaignCity,
  missionCity,
  playableCity,
  type CampaignCity,
} from '../content/missions';
import type { GameContent } from '../content/schemas';
import { placRecordsSchema } from '../gameplay/plac/placRecords';
import { storyTemplates } from '../gameplay/procedural/storyTemplates';
import { leitnerBoxes } from '../gameplay/quiz/leitner';
import { recordSituation, situationLogSchema } from '../progression/errorDrop';
import { applyProfileMastery, localDay } from '../progression/mastery';
import type { Milestones } from '../progression/milestones';
import { reputationXp, showsLegend } from '../progression/reputation';
import { nextSeries } from '../progression/SafetySeries';
import {
  RideWeek,
  weekStatsFor,
  weekStatsSchema,
  type WeekStats,
} from '../progression/weekStats';
import { addWeeklyXp, rankingState, rankingWeekStart } from '../rankings/state';
import { gameSpeeds, RideTempo, type GameSpeed } from './RideTempo';
import { touchLayoutSchema } from './touchLayout';
import {
  helmetColors,
  riderLooks,
  type HelmetColor,
} from '../render/spriteFrames';
import { ageBands, TICKS_PER_SECOND, type Verdict } from '../rules/types';
import type {
  ProfileRecords,
  UpdateProgress,
} from '../platform/preferencesProgress';

export const progressDatabase = 'szprycha';
export const progressStoreName = 'progress';
export const progressRecordKey = 'profile';
export const legacyProgressKey = 'szprycha.mission-progress.v1';

const id = z.string().regex(/^[A-Za-z0-9_-]+$/);
const count = z.number().int().nonnegative();
const score = z.number().int();
const stars = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const missionProgressFields = {
  completed: z.array(id),
  introduced: z.array(id),
  progression: z.strictObject({
    bestStars: z.record(id, stars),
    tokens: count,
    longestSeries: count,
  }),
};

const legacySchema = z.strictObject({
  ...missionProgressFields,
  version: z.literal(1).optional(),
  introduced: missionProgressFields.introduced.optional(),
  progression: missionProgressFields.progression.partial().optional(),
});

const m5bProfileSchema = z.strictObject({
  ...missionProgressFields,
  version: z.literal(2),
  nicknameSeed: count.max(299),
  missionPoints: count,
  bestScores: z.record(id, score),
  quizXp: count,
  achievementXp: z.record(id, count),
  licencePassed: z.boolean(),
  mastery: z.record(
    id,
    z.strictObject({
      value: z.number().min(0).max(100),
      goodDay: z.iso.date().optional(),
      goodToday: z.number().nonnegative(),
    }),
  ),
});

const m5cProfileSchema = m5bProfileSchema.extend({
  version: z.literal(3),
  goodHabits: z.record(id, count),
  achievementSeries: count,
  cleanMissions: z.record(id, count),
  signPhotos: z.record(
    z.string().regex(/^[A-Z]-[0-9]+[a-z]?(?:\/[A-Z]-[0-9]+[a-z]?)?$/),
    z
      .string()
      .max(64_000)
      .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/),
  ),
  daily: z
    .strictObject({
      date: z.iso.date(),
      entries: z
        .array(z.strictObject({ id, count, completed: z.boolean() }))
        .refine(
          (entries) =>
            new Set(entries.map((entry) => entry.id)).size === entries.length,
        ),
    })
    .optional(),
  stickers: z.array(id),
  gnomes: z.array(id).optional(),
  selectedCity: missionCity.optional(),
  plac: placRecordsSchema.optional(),
  breakMinutes: count.positive().optional(),
});

const m7bProfileSchema = m5cProfileSchema.extend({
  version: z.literal(4),
  quiz: z.strictObject({
    cards: z.record(
      z.string().regex(/^Q\d+$/),
      z.strictObject({
        box: count.min(1).max(leitnerBoxes),
        due: z.iso.date(),
      }),
    ),
    streak: count,
  }),
});

const m7cProfileSchema = m7bProfileSchema.extend({
  version: z.literal(5),
  licence: z
    .strictObject({
      date: z.iso.date(),
      theory: z
        .strictObject({ correct: count, total: count.positive() })
        .refine(({ correct, total }) => correct <= total),
      practice: z
        .strictObject({
          points: z.number().nonnegative(),
          max: z.number().positive(),
        })
        .refine(({ points, max }) => points <= max),
    })
    .optional(),
});

const m8aProfileSchema = m7cProfileSchema.extend({
  version: z.literal(6),
  audio: audioSettingsSchema.catch(() => ({ ...defaultAudio })),
});

const m8cProfileSchema = m8aProfileSchema.extend({
  version: z.literal(7),
  reducedEffects: z.boolean().catch(false).default(false),
  reflectiveVest: z.boolean().catch(false).default(false),
  resultsTextSize: z
    .enum(['medium', 'large', 'largest'])
    .optional()
    .catch(undefined),
  resultsHighContrast: z.boolean().optional().catch(undefined),
});

const m9ProfileSchema = m8cProfileSchema.extend({
  version: z.literal(8),
  touchLayout: touchLayoutSchema,
  haptics: z.boolean().optional().catch(undefined),
});

export const cameraModes = ['overhead', 'intersections', 'always'] as const;

const identityProfileSchema = m9ProfileSchema.extend({
  version: z.literal(9),
  profileId: z.uuidv4(),
  nickname: z.string().max(maxNicknameLength).refine(isGeneratedNickname),
  avatarId: z.enum(helmetColors),
  ageBand: z.enum(ageBands).optional(),
  breakMinutes: count.positive().nullable().optional(),
  gentleFailure: z.boolean().optional().catch(undefined),
  cameraMode: z.enum(cameraModes).optional().catch(undefined),
  signalCountdowns: z.boolean().optional().catch(undefined),
  examSignalCountdowns: z.boolean().optional().catch(undefined),
  onlineRankings: z.boolean(),
  rankings: rankingState.optional().catch(undefined),
  tutorial: z.enum(tutorialStates).optional().catch(undefined),
});

const storyProfileSchema = identityProfileSchema.extend({
  version: z.literal(10),
  freeRideCity: z.literal('krakow').optional(),
  stories: z.partialRecord(
    missionCity,
    z
      .strictObject({
        seed: count.max(0xffffffff),
        finished: count.max(storyTemplates.length),
        step: count,
      })
      .refine(
        ({ finished, step }) =>
          step < (storyTemplates[finished]?.kinds.length ?? 1),
      ),
  ),
});

export const graphicsQualities = ['auto', 'full', 'lite'] as const;

const krakowProfileSchema = storyProfileSchema.extend({
  version: z.literal(11),
  selectedCity: campaignCity
    .exclude(['gdansk', 'wies', 'poznan', 'lodz', 'zakopane'])
    .optional(),
  freeRideCity: z.enum(['krakow', 'gdansk', 'wies']).optional(),
  obwarzanki: z.array(id).optional(),
  graphicsQuality: z.enum(graphicsQualities).optional().catch(undefined),
});

const campaignRideSchema = z.strictObject({
  after: id,
  map: id,
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  heading: z.number(),
  walking: z.boolean(),
  lights: z.boolean(),
  helmet: z.boolean(),
  scheme: z.enum(['simple', 'classic']).optional(),
});

export const hintLevels = ['many', 'few', 'finish'] as const;
export type HintLevel = (typeof hintLevels)[number];

const profileVersion = 24;
const profileSchema = krakowProfileSchema.extend({
  version: z.literal(profileVersion),
  riderLook: z.literal(riderLooks).catch(0),
  workshop: inventorySchema.catch(emptyInventory),
  weekStats: weekStatsSchema.optional().catch(undefined),
  localOnlyXp: z.number().nonnegative().optional(),
  rankedMastery: m5bProfileSchema.shape.mastery.optional(),
  gameSpeed: z.literal(gameSpeeds).catch(100),
  gameSpeedLocked: z.boolean().optional().catch(undefined),
  minimap: z.boolean().optional().catch(undefined),
  colorblind: z.boolean().optional().catch(undefined),
  daily: m5cProfileSchema.shape.daily
    .unwrap()
    .extend({
      quizCards: z.array(z.string().regex(/^Q\d+$/)).optional(),
    })
    .optional(),
  selectedCity: campaignCity.optional(),
  lastRideWasFree: z.boolean().optional(),
  hideLegend: z.boolean().optional(),
  season: z
    .strictObject({
      week: z.number().int(),
      cities: z.partialRecord(
        campaignCity,
        z.strictObject({
          generatorVersion: z.literal([1, 2]).default(1),
          mastery: z.record(id, z.number().min(0).max(100)),
          orders: z.array(z.strictObject({ id, done: z.boolean() })).length(3),
        }),
      ),
    })
    .optional()
    .catch(undefined),
  weekly: z
    .strictObject({
      week: z.number().int(),
      cities: z.partialRecord(
        campaignCity,
        z.strictObject({ id, count, completed: z.boolean() }),
      ),
    })
    .optional(),
  freeRideCity: playableCity.exclude(missionCity.options).optional(),
  bursztyny: z.array(id).optional(),
  szyszki: z.array(id).optional(),
  mermaids: z.array(id).optional(),
  rogale: z.array(id).optional(),
  szpulki: z.array(id).optional(),
  swierki: z.array(id).optional(),
  hints: z.enum(hintLevels).optional().catch(undefined),
  hintsLocked: z.boolean().optional().catch(undefined),
  startedMissions: z.array(id).optional().catch(undefined),
  campaignRides: z
    .partialRecord(campaignCity, campaignRideSchema)
    .optional()
    .catch(undefined),
  // First ten road verdicts per rule (#323). Local only, never sent to rankings.
  firstSituations: z.record(id, situationLogSchema).optional().catch(undefined),
});

function addStories(
  profile: z.infer<typeof identityProfileSchema>,
): ProgressProfile {
  return {
    ...profile,
    version: profileVersion,
    riderLook: 0,
    workshop: emptyInventory(),
    gameSpeed: 100,
    stories: {},
  };
}

export type ProgressProfile = z.infer<typeof profileSchema>;
export type CampaignRide = z.infer<typeof campaignRideSchema>;

export function showSignalCountdowns(profile: ProgressProfile, exam: boolean) {
  return exam
    ? (profile.examSignalCountdowns ?? false)
    : (profile.signalCountdowns ?? true);
}

export type RideVerdict = Pick<Verdict, 'kind' | 'ruleId'>;
type LegacyStorage = Pick<Storage, 'getItem' | 'removeItem'>;
type MasteryBalance = GameContent['balans']['mastery'];

function startWeek(profile: ProgressProfile, week: string) {
  profile.weekStats = weekStatsFor(profile.weekStats, week);
  return profile.weekStats;
}

function refreshWeek(profile: ProgressProfile) {
  if (!profile.weekStats) return false;
  const week = rankingWeekStart(new Date(Date.now()));
  if (week <= profile.weekStats.week) return false;
  const stats = startWeek(profile, week);
  if (!stats.previous) delete profile.weekStats;
  return true;
}

function trackXp<T>(
  profile: ProgressProfile,
  version: string | undefined,
  at: number,
  canRank: boolean,
  edit: () => T,
) {
  const state = profile.onlineRankings && profile.rankings;
  const before = reputationXp(profile);
  const result = edit();
  const delta = reputationXp(profile) - before;
  if (delta > 0) profile.weekStats!.xp += delta;
  if (!canRank && delta > 0)
    profile.localOnlyXp = (profile.localOnlyXp ?? 0) + delta;
  else if (version && state && !state.deleting)
    addWeeklyXp(state, version, delta, at);
  return result;
}

const rideSaveTicks = 5 * TICKS_PER_SECOND;

class RideBatch {
  // Copy only the replay inputs, without retaining the scene's reusable verdicts.
  readonly ruleIds: string[] = [];
  readonly kinds: RideVerdict['kind'][] = [];
  readonly balances: MasteryBalance[] = [];
  readonly days: string[] = [];
  readonly cities: (CampaignCity | undefined)[] = [];
  readonly cleanSeries: number[] = [];
  readonly times: number[] = [];
  readonly canRank: boolean[] = [];
  milestones?: Milestones;
  week = '';
  meters = 0;
  longest = 0;
  weekLongest = 0;
  ticks = 0;
  movingTicks = 0;

  get pending() {
    return this.ruleIds.length > 0 || this.meters > 0;
  }

  apply(profile: ProgressProfile, weeklyVersion?: string) {
    const stats = startWeek(profile, this.week);
    stats.meters += this.meters;
    stats.longestSeries = Math.max(stats.longestSeries, this.weekLongest);
    for (let i = 0; i < this.ruleIds.length; i++) {
      const rule = this.ruleIds[i]!;
      const day = this.days[i]!;
      const series = this.cleanSeries[i]!;
      if (series >= 0)
        trackXp(profile, weeklyVersion, this.times[i]!, this.canRank[i]!, () =>
          this.milestones?.good(profile, rule, series, day, this.cities[i]),
        );
      applyProfileMastery(
        profile,
        this.canRank[i]!,
        rule,
        this.kinds[i]!,
        this.balances[i]!,
        day,
      );
      recordSituation((profile.firstSituations ??= {}), rule, this.kinds[i]!);
    }
    profile.progression.longestSeries = Math.max(
      profile.progression.longestSeries,
      this.longest,
    );
  }
}

function addRidePreferences(
  profile: z.infer<typeof m8aProfileSchema>,
): z.infer<typeof m9ProfileSchema> {
  return {
    ...profile,
    version: 8,
    reducedEffects: false,
    reflectiveVest: false,
  };
}

function addAudio(profile: z.infer<typeof m7cProfileSchema>) {
  return addRidePreferences({
    ...profile,
    version: 6,
    audio: { ...defaultAudio },
  });
}

function addQuiz(profile: z.infer<typeof m5cProfileSchema>) {
  return addAudio({ ...profile, version: 5, quiz: { cards: {}, streak: 0 } });
}

function upgrade(profile: z.infer<typeof m5bProfileSchema>) {
  return addQuiz({
    ...profile,
    version: 3,
    goodHabits: {},
    achievementSeries: 0,
    cleanMissions: {},
    signPhotos: {},
    stickers: [],
  });
}

export function newProfileId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // WebViews can expose random bytes even when the document is not a secure context.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

function addLocalIdentity(
  profile: z.infer<typeof m9ProfileSchema>,
  avatarId: HelmetColor = helmetColors[0],
  nickname = migrateNickname(profile.nicknameSeed),
): ProgressProfile {
  return addStories({
    ...profile,
    version: 9,
    profileId: newProfileId(),
    nickname,
    avatarId,
    onlineRankings: false,
  });
}

function createProfile(
  legacy?: z.infer<typeof legacySchema>,
  avatarId?: HelmetColor,
): ProgressProfile {
  const profile = upgrade({
    version: 2,
    nicknameSeed: Math.floor(Math.random() * 300),
    completed: [...new Set(legacy?.completed)],
    introduced: [...new Set(legacy?.introduced)],
    progression: {
      bestStars: legacy?.progression?.bestStars ?? {},
      tokens: legacy?.progression?.tokens ?? 0,
      longestSeries: legacy?.progression?.longestSeries ?? 0,
    },
    missionPoints: 0,
    bestScores: {},
    quizXp: 0,
    achievementXp: {},
    licencePassed: false,
    mastery: {},
  });
  const identified = addLocalIdentity(
    profile,
    avatarId,
    legacy === undefined ? generateNickname() : undefined,
  );
  if (legacy === undefined) identified.tutorial = 'move';
  return identified;
}

function decodeProfile(
  raw: unknown,
  avatarId?: HelmetColor,
): {
  profile: ProgressProfile;
  reset: boolean;
} {
  if (raw && typeof raw === 'object' && 'handlebarView' in raw) {
    const { handlebarView, ...rest } = raw;
    raw = {
      cameraMode: handlebarView === true ? 'always' : 'overhead',
      ...rest,
    };
  }
  if (
    raw &&
    typeof raw === 'object' &&
    'version' in raw &&
    (raw.version === 12 ||
      raw.version === 13 ||
      raw.version === 14 ||
      raw.version === 15 ||
      raw.version === 16 ||
      raw.version === 17 ||
      raw.version === 18 ||
      raw.version === 19 ||
      raw.version === 20 ||
      raw.version === 21 ||
      raw.version === 22)
  )
    raw = { ...raw, version: profileVersion, riderLook: 0 };
  // v24 only adds the optional situation log (#323). Older riders start without one.
  else if (
    raw &&
    typeof raw === 'object' &&
    'version' in raw &&
    raw.version === 23
  )
    raw = { ...raw, version: profileVersion };
  const current = profileSchema.safeParse(raw);
  if (current.success) return { profile: current.data, reset: false };
  const krakow = krakowProfileSchema.safeParse(raw);
  if (krakow.success)
    return {
      profile: {
        ...krakow.data,
        version: profileVersion,
        riderLook: 0,
        workshop: emptyInventory(),
        gameSpeed: 100,
      },
      reset: false,
    };
  const stories = storyProfileSchema.safeParse(raw);
  if (stories.success)
    return {
      profile: {
        ...stories.data,
        version: profileVersion,
        riderLook: 0,
        workshop: emptyInventory(),
        gameSpeed: 100,
      },
      reset: false,
    };
  const identity = identityProfileSchema.safeParse(raw);
  if (identity.success)
    return { profile: addStories(identity.data), reset: false };
  const migrated = (profile: z.infer<typeof m9ProfileSchema>) => ({
    profile: addLocalIdentity(profile, avatarId),
    reset: false,
  });
  const m9 = m9ProfileSchema.safeParse(raw);
  if (m9.success) return migrated(m9.data);
  const m8c = m8cProfileSchema.safeParse(raw);
  if (m8c.success) return migrated({ ...m8c.data, version: 8 });
  const m8a = m8aProfileSchema.safeParse(raw);
  if (m8a.success) return migrated(addRidePreferences(m8a.data));
  const m7c = m7cProfileSchema.safeParse(raw);
  if (m7c.success) return migrated(addAudio(m7c.data));
  const m7b = m7bProfileSchema.safeParse(raw);
  if (m7b.success) return migrated(addAudio({ ...m7b.data, version: 5 }));
  const m5c = m5cProfileSchema.safeParse(raw);
  if (m5c.success) return migrated(addQuiz(m5c.data));
  const m5b = m5bProfileSchema.safeParse(raw);
  if (m5b.success) return migrated(upgrade(m5b.data));
  const legacy = legacySchema.safeParse(raw);
  return {
    profile: createProfile(legacy.data, avatarId),
    reset: raw !== undefined && !legacy.success,
  };
}

function hasFutureVersion(raw: unknown) {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    'version' in raw &&
    typeof raw.version === 'number' &&
    raw.version > profileVersion
  );
}

function openDatabase(factory: IDBFactory) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(progressDatabase, 1);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Progress database is blocked'));
    };
    request.onupgradeneeded = () =>
      request.result.createObjectStore(progressStoreName);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      if (blocked) database.close();
      else resolve(database);
    };
  });
}

function indexedStore(db: IDBDatabase): UpdateProgress {
  return async (edit) => {
    // Start synchronously so pagehide can submit the last ride batch.
    const tx = db.transaction(progressStoreName, 'readwrite');
    const records = tx.objectStore(progressStoreName);
    const done = promisifyRequest(tx);
    let wrote = false;
    const result = edit({
      get: (key) => promisifyRequest<unknown>(records.get(key)),
      async put(key, value) {
        // The transaction reports write failures. Queue all puts before yielding
        // to the browser, including the profile and its picker entry.
        records.put(value, key);
        wrote = true;
      },
      remove: (key) => promisifyRequest(records.delete(key)),
    }).then((value) => {
      // Start committing before navigation can discard pending request callbacks.
      if (wrote) tx.commit?.();
      return value;
    });
    try {
      const [value] = await Promise.all([result, done]);
      return value;
    } catch (error) {
      // A synchronous error (e.g. cloning a value) does not abort earlier puts.
      if (!tx.error) tx.abort();
      throw error;
    }
  };
}

export const profileLimit = 4;
export const profileIndexKey = 'profiles';
const profileIndex = z
  .array(
    z.strictObject({
      // The original record keeps its key. New keys are never recycled, even
      // when the ranking UUID rotates or another tab deletes the last rider.
      id: z.union([z.literal(progressRecordKey), z.uuidv4()]),
      nickname: profileSchema.shape.nickname,
      avatarId: z.enum(avatarIds),
      lastUsed: count,
    }),
  )
  .max(profileLimit);
export type LocalProfile = z.infer<typeof profileIndex>[number] & {
  legend?: boolean;
};

export function selectedAvatar(profile: ProgressProfile) {
  return profile.workshop.equipped.avatar ?? profile.avatarId;
}

function summary(id: string, profile: ProgressProfile): LocalProfile {
  return {
    id,
    nickname: profile.nickname,
    avatarId: selectedAvatar(profile),
    lastUsed: Date.now(),
  };
}

async function readIndex(records: ProfileRecords) {
  return profileIndex.parse(await records.get(profileIndexKey));
}

class FutureProfile extends Error {}

async function copyIndexedProfiles(
  factory: IDBFactory,
  target: ProfileRecords,
) {
  const db = await openDatabase(factory);
  try {
    const { index, profiles } = await indexedStore(db)(async (records) => {
      const raw = await records.get(profileIndexKey);
      const index = raw === undefined ? undefined : profileIndex.parse(raw);
      const keys = index?.map(({ id }) => id) ?? [progressRecordKey];
      const profiles = await Promise.all(
        keys.map(async (key) => {
          const profile = await records.get(key);
          if (hasFutureVersion(profile)) throw new FutureProfile();
          return { key, profile };
        }),
      );
      return { index, profiles };
    });
    for (const { key, profile } of profiles)
      if (profile !== undefined) await target.put(key, profile);
    if (index) await target.put(profileIndexKey, index);
    return { index, raw: profiles[0]?.profile };
  } finally {
    db.close();
  }
}

function retireLegacy(storage: LegacyStorage | undefined, hasLegacy: boolean) {
  if (!hasLegacy) return;
  try {
    storage?.removeItem(legacyProgressKey);
  } catch {
    // The committed profile takes precedence on subsequent loads.
  }
}

export class ProgressStore {
  private queue = Promise.resolve();
  private readonly calendar = new RideWeek();
  private ride = new RideBatch();
  private seriesWeek = '';
  private weekSeries = 0;
  private cleanStreak = 0;
  private readonly unusedMastery = new Map<
    string,
    ProgressProfile['mastery'][string]
  >();
  private readonly date = new Date();
  private day = '';
  private dayKey = NaN;
  reset = false;
  sessionOnly: boolean;
  rankingXpVersion?: string;
  readonly rideTempo = new RideTempo();

  get canRank() {
    return this.profile.gameSpeed === 100 && !this.rideTempo.slowed;
  }

  setGameSpeed(speed: GameSpeed, parent = false) {
    this.change((profile) => {
      if (parent || !profile.gameSpeedLocked) profile.gameSpeed = speed;
    });
  }

  constructor(
    readonly profile = createProfile(),
    private readonly updateProgress?: UpdateProgress,
    readonly localId = progressRecordKey,
  ) {
    this.sessionOnly = !updateProgress;
  }

  static async open(
    factory: IDBFactory | undefined,
    legacyStorage?: LegacyStorage,
    native?: UpdateProgress,
  ): Promise<ProgressStore> {
    let legacy: unknown;
    let hasLegacy = false;
    try {
      const raw = legacyStorage?.getItem(legacyProgressKey);
      if (raw != null) {
        hasLegacy = true;
        legacy = JSON.parse(raw) as unknown;
      }
    } catch {
      // Malformed legacy JSON is handled like a damaged IndexedDB record.
      if (hasLegacy) legacy = null;
    }

    let avatarId: HelmetColor | undefined;
    try {
      const savedColor = legacyStorage?.getItem('szprycha:helmet-color');
      avatarId = helmetColors.find((color) => color === savedColor);
    } catch {
      // Use the default avatar if the previous local setting is unavailable.
    }

    let fallback: ReturnType<typeof decodeProfile> | undefined;
    const getFallback = () => (fallback ??= decodeProfile(legacy, avatarId));
    const load = (update: UpdateProgress, source?: IDBFactory) =>
      update(async (records) => {
        const savedIndex = await records.get(profileIndexKey);
        let index =
          savedIndex === undefined ? undefined : profileIndex.parse(savedIndex);
        let raw =
          index?.length === 0
            ? undefined
            : await records.get(index?.[0]?.id ?? progressRecordKey);
        if (hasFutureVersion(raw)) throw new FutureProfile();
        if (
          source &&
          !index &&
          (raw === undefined || decodeProfile(raw, avatarId).reset)
        )
          ({ index, raw } = await copyIndexedProfiles(source, records));

        const key = index
          ? (index[0]?.id ?? newProfileId())
          : progressRecordKey;
        const { profile, reset } =
          raw === undefined && !index
            ? getFallback()
            : decodeProfile(raw, avatarId);
        if (refreshWeek(profile) || !profileSchema.safeParse(raw).success)
          await records.put(key, profile);
        if (!index || index.length <= 1 || reset) {
          const entries = index ?? [];
          entries[0] = summary(key, profile);
          await records.put(profileIndexKey, entries);
        }
        const store = new ProgressStore(profile, update, key);
        store.reset = reset;
        return store;
      });

    let database: IDBDatabase | undefined;
    try {
      if (native) {
        try {
          const store = await load(native, factory);
          retireLegacy(legacyStorage, hasLegacy);
          return store;
        } catch (error) {
          if (error instanceof FutureProfile) throw error;
          // A failed native migration leaves the original IndexedDB intact.
        }
      }
      if (factory) {
        database = await openDatabase(factory);
        const store = await load(indexedStore(database));
        retireLegacy(legacyStorage, hasLegacy);
        return store;
      }
    } catch {
      database?.close();
    }
    const { profile, reset } = getFallback();
    const progress = new ProgressStore(profile);
    progress.reset = reset;
    return progress;
  }

  async listProfiles(
    ranks?: GameContent['balans']['rangi'],
  ): Promise<LocalProfile[]> {
    await this.flush();
    if (!this.updateProgress || this.sessionOnly)
      return [summary(this.localId, this.profile)];
    return this.updateProgress(async (records) => {
      const index = await readIndex(records);
      if (!ranks) return index;
      // Derive the title on demand, even for an old index. Never activate or
      // start ranking sync for the other local riders.
      return Promise.all(
        index.map(async (entry) => {
          const raw = await records.get(entry.id);
          const { profile, reset } = decodeProfile(raw);
          return !reset && showsLegend(ranks, profile)
            ? { ...entry, legend: true }
            : entry;
        }),
      );
    });
  }

  async selectProfile(key: string) {
    await this.flush();
    const update = this.updateProgress;
    if (!update || this.sessionOnly) return;
    return update(async (records) => {
      const index = await readIndex(records);
      const entry = index.find(({ id }) => id === key);
      if (!entry) return;
      const raw = await records.get(key);
      if (!raw || hasFutureVersion(raw)) return;
      const { profile, reset } = decodeProfile(raw);
      if (reset) return;
      if (refreshWeek(profile) || !profileSchema.safeParse(raw).success)
        await records.put(key, profile);
      Object.assign(entry, summary(key, profile));
      await records.put(profileIndexKey, index);
      return new ProgressStore(profile, update, key);
    });
  }

  async addProfile() {
    await this.flush();
    const update = this.updateProgress;
    if (!update || this.sessionOnly) return;
    return update(async (records) => {
      const index = await readIndex(records);
      if (index.length >= profileLimit) return;
      const key = newProfileId();
      const color = helmetColors.find(
        (color) => !index.some((p) => p.avatarId === color),
      );
      const profile = createProfile(undefined, color);
      // Resolve a rare collision without retrying a random draw indefinitely.
      for (let i = 0; index.some((p) => p.nickname === profile.nickname); i++)
        profile.nickname = nicknameAt(i);
      await records.put(key, profile);
      await records.put(profileIndexKey, [...index, summary(key, profile)]);
      return new ProgressStore(profile, update, key);
    });
  }

  async removeLocalProfile() {
    await this.flush();
    if (!this.updateProgress || this.sessionOnly) return false;
    return this.updateProgress(async (records) => {
      const index = await readIndex(records);
      const saved = profileSchema.parse(await records.get(this.localId));
      // Recheck after remote deletion. Another tab may have enabled rankings.
      if (saved.rankings || saved.profileId !== this.profile.profileId)
        return false;
      await records.remove(this.localId);
      await records.put(
        profileIndexKey,
        index.filter(({ id }) => id !== this.localId),
      );
      return true;
    });
  }

  change<T>(
    edit: (profile: ProgressProfile, canRank: boolean, stats: WeekStats) => T,
  ): T {
    // Capture eligibility now, before asynchronous storage can observe another ride.
    const canRank = this.canRank;
    const version = this.rankingXpVersion;
    const at = Date.now();
    const week = this.calendar.at(at);
    const apply = (profile: ProgressProfile) => {
      const stats = startWeek(profile, week);
      const result = trackXp(profile, version, at, canRank, () =>
        edit(profile, canRank, stats),
      );
      // Settings-only edits should not create a week of activity.
      if (
        !stats.previous &&
        !stats.xp &&
        !stats.missions &&
        !stats.meters &&
        !stats.longestSeries &&
        !stats.improved.length
      )
        delete profile.weekStats;
      return result;
    };
    const result = apply(this.profile);
    this.save(apply);
    return result;
  }

  currentWeekStats() {
    const week = this.calendar.at(Date.now());
    if (this.profile.weekStats && this.profile.weekStats.week < week)
      return this.change((_profile, _canRank, stats) => stats);
    return weekStatsFor(this.profile.weekStats, week);
  }

  private rideStats(at: number) {
    const week = this.calendar.at(at);
    if (this.ride.pending && this.ride.week !== week) this.save();
    this.ride.week = week;
    return startWeek(this.profile, week);
  }

  recordDistance(meters: number) {
    if (!(meters > 0)) return;
    this.rideStats(Date.now()).meters += meters;
    if (!this.sessionOnly) {
      this.ride.meters += meters;
      if (++this.ride.movingTicks >= rideSaveTicks) this.save();
    }
  }

  prepareRide(rules: readonly { id: string }[]) {
    this.weekSeries = 0;
    for (const { id } of rules) {
      if (
        !Object.hasOwn(this.profile.mastery, id) &&
        !this.unusedMastery.has(id)
      )
        this.unusedMastery.set(id, { value: 0, goodToday: 0 });
    }
    this.currentDay();
  }

  recordRide(
    verdicts: readonly RideVerdict[],
    longest: number,
    balance: MasteryBalance,
    day?: string,
    milestones?: Milestones,
    city?: CampaignCity,
  ) {
    const persistent = !this.sessionOnly;
    if (verdicts.length) {
      const canRank = this.canRank;
      const rideDay = day ?? this.currentDay();
      const at = Date.now();
      const stats = this.rideStats(at);
      const batch = this.ride;
      if (this.seriesWeek !== stats.week) {
        this.seriesWeek = stats.week;
        this.weekSeries = 0;
      }
      let clean = Boolean(milestones);
      for (let i = 0; clean && i < verdicts.length; i++)
        clean = verdicts[i]!.kind === 'good';
      batch.milestones = milestones ?? batch.milestones;
      if (!clean) this.cleanStreak = 0;
      for (let i = 0; i < verdicts.length; i++) {
        const { kind, ruleId } = verdicts[i]!;
        // The HUD's longest includes the all-time record. Only road verdicts
        // earned this week contribute to this separate streak.
        if (longest > 0) {
          this.weekSeries = nextSeries(this.weekSeries, kind);
          stats.longestSeries = Math.max(stats.longestSeries, this.weekSeries);
          batch.weekLongest = Math.max(batch.weekLongest, this.weekSeries);
        }
        // A tick with any violation earns no milestone or challenge credit.
        const eligibleSeries = clean ? ++this.cleanStreak : -1;
        if (clean)
          trackXp(this.profile, this.rankingXpVersion, at, canRank, () =>
            milestones!.good(
              this.profile,
              ruleId,
              eligibleSeries,
              rideDay,
              city,
            ),
          );
        applyProfileMastery(
          this.profile,
          canRank,
          ruleId,
          kind,
          balance,
          rideDay,
          this.unusedMastery,
        );
        recordSituation((this.profile.firstSituations ??= {}), ruleId, kind);
        if (persistent) {
          batch.ruleIds.push(ruleId);
          batch.kinds.push(kind);
          batch.balances.push(balance);
          batch.days.push(rideDay);
          batch.cities.push(city);
          batch.cleanSeries.push(eligibleSeries);
          batch.canRank.push(canRank);
          batch.times.push(at);
        }
      }
      const { progression } = this.profile;
      progression.longestSeries = Math.max(progression.longestSeries, longest);
      batch.longest = Math.max(batch.longest, longest);
    }
    if (
      persistent &&
      this.ride.ruleIds.length &&
      ++this.ride.ticks >= rideSaveTicks
    )
      this.save();
  }

  private currentDay() {
    const { date } = this;
    date.setTime(Date.now());
    const key =
      date.getFullYear() * 10_000 + date.getMonth() * 100 + date.getDate();
    if (key !== this.dayKey) {
      this.day = localDay(date);
      this.dayKey = key;
    }
    return this.day;
  }

  private save(edit?: (profile: ProgressProfile) => unknown) {
    const batch = this.ride.pending ? this.ride : undefined;
    if (batch) this.ride = new RideBatch();
    const { updateProgress } = this;
    if (!updateProgress || this.sessionOnly || (!batch && !edit)) return;

    // IndexedDB orders readwrite transactions on this store across tabs. Start
    // immediately so pagehide can submit a write within the event handler.
    const write = updateProgress(async (records) => {
      const profile = (await records.get(this.localId)) as
        ProgressProfile | undefined;
      if (this.sessionOnly || profile?.version !== profileVersion)
        throw new Error('Progress record unavailable');
      const { nickname } = profile;
      const avatarId = selectedAvatar(profile);
      batch?.apply(profile, this.rankingXpVersion);
      edit?.(profile);
      const selected = selectedAvatar(profile);
      if (profile.nickname !== nickname || selected !== avatarId) {
        const index = await readIndex(records);
        const entry = index.find(({ id }) => id === this.localId);
        if (!entry) throw new Error('Missing local profile');
        entry.nickname = profile.nickname;
        entry.avatarId = selected;
        await records.put(profileIndexKey, index);
      }
      await records.put(this.localId, profile);
    }).catch(() => {
      this.sessionOnly = true;
      if (this.ride.pending) this.ride = new RideBatch();
    });
    this.queue = this.queue.then(() => write);
  }

  async rankingProfile(): Promise<ProgressProfile> {
    await this.flush();
    const update = this.updateProgress;
    if (update && !this.sessionOnly) {
      let saved: ProgressProfile | undefined;
      try {
        await update(async (records) => {
          const profile = (await records.get(this.localId)) as
            ProgressProfile | undefined;
          if (profile?.version === profileVersion) saved = profile;
          else this.sessionOnly = true;
        });
        if (saved) return saved;
      } catch {
        // In session-only mode the in-memory profile is the remaining copy.
        this.sessionOnly = true;
      }
    }
    return this.profile;
  }

  flush() {
    this.save();
    return this.queue;
  }
}
