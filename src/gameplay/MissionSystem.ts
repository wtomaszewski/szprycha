import { Inspection } from './garage/Inspection.ts';
import { orderSeed } from './procedural/seed.ts';
import type {
  ForcedMissionEvent,
  MissionDefinition,
  MissionGoal,
} from '../content/missions.ts';
import type { GameContent } from '../content/schemas.ts';
import { MissionScore } from '../progression/missionScore.ts';
import { missionStars, type Stars } from '../progression/missionRewards.ts';
import { MissionChase, type ChaseWorld } from './MissionChase.ts';
import type { MissionRace, RivalPenalty } from './MissionRace.ts';
import { TICKS_PER_SECOND, type Vec2, type Verdict } from '../rules/types.ts';
import {
  boxCenter,
  contains,
  type Box,
  type PointOfInterest,
  type WorldModel,
  type Zone,
} from '../rules/world/WorldModel.ts';

export interface MissionSpawn extends Vec2 {
  heading: number;
}

type Failure =
  | MissionDefinition['warunki_porazki'][number]
  | 'jazda_w_tlumie'
  | 'major'
  | 'uwaga_drogowki'
  | 'wstrzasy_paczki'
  | 'wynik_wyscigu';
type Equipment = { helmet: boolean; lights: boolean; vest?: boolean };
type Outcome =
  | { status: 'completed' }
  | { status: 'failed'; reason: Failure; verdict?: Verdict };

export type MissionResult = Outcome & {
  missionId: string;
  elapsedSeconds: number;
  par_s: number;
  goodHabits: number;
  verdicts: readonly Verdict[];
  timeBonusEligible: boolean;
  timeBonusEnabled?: false;
  illegalShortcut: boolean;
  fellInWater?: true;
  /** Powrót do punktu kontrolnego po pominiętym wymaganym nawyku. */
  missedHabit?: true;
  points: number;
  completionPoints: number;
  habitPoints: number;
  penaltyPoints: number;
  questionPoints: number;
  timeBonus: number;
  stars: Stars;
  longestSeries: number;
  opponentScore?: number;
  rivalPenalty?: RivalPenalty;
  shocks?: number;
  smoothBonus?: number;
  photos?: number;
};

interface TickEffects {
  respawn?: MissionSpawn;
  events?: ForcedMissionEvent[];
  missingHabit?: { hintKey?: string };
}

interface PhotoSubject extends Vec2 {
  id: string;
  explanation?: string;
}

/**
 * A photo taken during a photo goal. Without decoys it always shows the
 * target. With decoys it shows the nearest sign: a decoy explains why it fits
 * the place, and after the second decoy a hint points at the odd one out.
 */
export type MissionPhoto =
  | { sign: string; correct: true; explanation?: string }
  | { sign: string; correct: false; explanation: string; hint?: string };

interface Checkpoint {
  spawn: MissionSpawn;
  goalIndex: number;
}

function spawnAt(poi: PointOfInterest): MissionSpawn {
  return { ...boxCenter(poi), heading: poi.heading };
}

export function reachedMissionPoint(area: Box, position: Vec2): boolean {
  if (area.width === 0 && area.height === 0)
    return Math.hypot(position.x - area.x, position.y - area.y) <= 1.5;
  return contains(area, position);
}

/** One step per simulation tick. Positions and map areas use metres. */
export class MissionSystem {
  readonly start: MissionSpawn;
  readonly chase?: MissionChase;
  readonly walkingZone?: {
    area: Box;
    group: NonNullable<MissionDefinition['strefa_prowadzenia']>['grupa'];
  };
  readonly inspection?: Inspection;
  private readonly goals: {
    goal: MissionGoal;
    area: Box;
    position: Vec2;
    eventWaypoint?: boolean;
  }[];
  private forcedWaypoint?: MissionSystem['goals'][number];
  private readonly checkpoints: PointOfInterest[];
  private readonly forced: {
    event: ForcedMissionEvent;
    area: Box;
    position: Vec2;
    fired: boolean;
  }[];
  private readonly goalTicks: number[];
  private readonly verdicts: Verdict[] = [];
  private readonly shortcutSign?: { id: string; ruleId: string };
  private readonly roughSurfaces: readonly Zone[];
  private readonly fragileCargo?: { pickup: number; delivery: number };
  private readonly photos = new Set<string>();
  /** Photo goals with decoys: the target first, then every decoy. */
  private readonly photoSubjects = new Map<
    MissionGoal,
    { range: number; signs: PhotoSubject[] }
  >();
  private photoMistakes = 0;
  private choice?: { position: Vec2; correct: boolean };
  private readonly evaluatedChoices = new Set<number>();
  private fellInWater = false;
  private missedHabit = false;
  private previousSpeed = 0;
  private shocks = 0;
  private readonly failureConditions: ReadonlySet<Failure>;
  private checkpoint: Checkpoint;
  private nextCheckpoint = 0;
  private ticks = 0;
  private goalIndex = 0;
  private requiredHabitSeen = false;
  private readonly score: MissionScore;
  private completionPending = false;
  private outcome?: MissionResult;

  constructor(
    readonly definition: MissionDefinition,
    world: Pick<WorldModel, 'pois' | 'triggers'> &
      ChaseWorld &
      Partial<Pick<WorldModel, 'signs'>>,
    private readonly balance: Pick<
      GameContent['balans'],
      'misja' | 'combo' | 'gwiazdki'
    > &
      Partial<Pick<GameContent['balans'], 'album'>>,
    readonly race?: MissionRace,
    initialStreak = 0,
    private readonly options: { cleanTimeBonus?: boolean } = {},
  ) {
    if (definition.cele[0]?.typ === 'przeglad_garaz')
      this.inspection = new Inspection(
        orderSeed(definition.id),
        definition.typ === 'przeglad',
        definition.reguly_cwiczone[0],
      );
    this.score = new MissionScore(balance, initialStreak);
    const poi = (id: string) => {
      const point = world.pois.get(id);
      if (!point)
        throw new Error(`Mission ${definition.id}: unknown POI ${id}`);
      return point;
    };
    const zone = definition.strefa_prowadzenia;
    if (zone) this.walkingZone = { area: poi(zone.poi), group: zone.grupa };
    let area = poi(definition.start.poi);
    this.start = spawnAt(area);
    this.checkpoint = { spawn: this.start, goalIndex: 0 };
    const first = definition.cele[0];
    if (first?.typ === 'dogon') this.chase = new MissionChase(first, world);
    this.goals = definition.cele.map((goal) => {
      if ('poi' in goal && goal.poi) area = poi(goal.poi);
      if (goal.typ === 'sfotografuj') {
        const subjects = [
          { znak: goal.znak, wyjasnienie: goal.wyjasnienie },
          ...(goal.wabiki ?? []),
        ].map(({ znak, wyjasnienie }) => {
          const sign = world.signs?.find(({ id }) => id === znak);
          if (!sign || !reachedMissionPoint(area, sign))
            throw new Error(
              `Mission ${definition.id}: sign ${znak} is outside its photo POI`,
            );
          return {
            id: znak,
            x: sign.x,
            y: sign.y,
            explanation: wyjasnienie,
          };
        });
        if (goal.wabiki) {
          const range = balance.album?.zasieg_zdjecia_m;
          if (range === undefined)
            throw new Error(
              `Mission ${definition.id}: decoys need the album photo range`,
            );
          this.photoSubjects.set(goal, { range, signs: subjects });
        }
      }
      return { goal, area, position: this.chase?.rider.pos ?? boxCenter(area) };
    });
    this.goalTicks = this.goals.map(() => 0);
    this.checkpoints = definition.checkpointy.map(poi);
    this.forced = definition.zdarzenia_wymuszone.map((event) => {
      const area =
        world.pois.get(event.przy) ??
        world.triggers.get(event.przy) ??
        world.zones.find(({ id }) => id === event.przy);
      if (!area)
        throw new Error(
          `Mission ${definition.id}: unknown event location ${event.przy}`,
        );
      return { event, area, fired: false, position: boxCenter(area) };
    });
    this.failureConditions = new Set(definition.warunki_porazki);
    const shortcut = definition.skrot?.odcinek;
    if (shortcut) {
      const sign = world.signs?.find(
        ({ affects, code, exceptBicycles, displayOnly }) =>
          !displayOnly &&
          affects === shortcut &&
          (code === 'B-1' || code === 'B-2') &&
          !exceptBicycles,
      );
      if (!sign || !world.zones.some(({ id }) => id === shortcut))
        throw new Error(
          `Mission ${definition.id}: shortcut ${shortcut} needs a B-1 or B-2 zone`,
        );
      this.shortcutSign = {
        id: sign.id,
        ruleId: sign.code === 'B-1' ? 'ZNAK-B1' : 'ZNAK-B2T22',
      };
    }
    this.roughSurfaces = definition.przesylka?.delikatna
      ? world.zones.filter(({ surface }) => surface === 'rough')
      : [];
    if (definition.przesylka?.delikatna) {
      const pickup = definition.cele.findIndex(({ typ }) => typ === 'odbierz');
      const cargo = definition.cele[pickup];
      if (cargo?.typ === 'odbierz') {
        const delivery = definition.cele.findIndex(
          (goal, index) =>
            index > pickup &&
            goal.typ === 'oddaj' &&
            goal.przedmiot === cargo.przedmiot,
        );
        this.fragileCargo = { pickup, delivery };
      }
    }
    if (definition.wyscig) {
      const { trasa_rywala, konsekwencja } = definition.wyscig;
      const route = world.raceRoutes?.get(trasa_rywala);
      if (
        !route ||
        !reachedMissionPoint(this.goals.at(-1)!.area, route.path.end)
      )
        throw new Error(
          `Mission ${definition.id}: rival route must end at the finish`,
        );
      const sign = world.signs?.find(({ id }) => id === konsekwencja.przy);
      if (
        !sign ||
        sign.displayOnly ||
        sign.exceptBicycles ||
        (sign.code !== 'B-1' && sign.code !== 'B-2') ||
        (this.shortcutSign && sign.id !== this.shortcutSign.id) ||
        konsekwencja.do_punktu > route.path.points.length
      )
        throw new Error(
          `Mission ${definition.id}: invalid rival sign or route point`,
        );
    }
  }

  private get goalTarget() {
    return this.outcome || this.completionPending
      ? undefined
      : this.goals[this.goalIndex];
  }

  get target() {
    const target = this.goalTarget;
    if (!target || this.goalIndex !== this.goals.length - 1) return target;
    const pending = this.forced.find(({ fired }) => !fired);
    if (!pending) return target;
    if (this.forcedWaypoint?.area !== pending.area)
      this.forcedWaypoint = {
        ...target,
        area: pending.area,
        position: this.chase?.rider.pos ?? pending.position,
        eventWaypoint: true,
      };
    return this.forcedWaypoint;
  }

  get collectibleTarget() {
    const goal = this.goalTarget?.goal;
    return goal?.typ === 'zbierz_krasnala' ||
      goal?.typ === 'zbierz_obwarzanka' ||
      goal?.typ === 'zbierz_bursztyn' ||
      goal?.typ === 'zbierz_szyszke' ||
      goal?.typ === 'zbierz_rogala' ||
      goal?.typ === 'zbierz_szpulke' ||
      goal?.typ === 'zbierz_swierk'
      ? goal.poi
      : undefined;
  }

  finishInspection() {
    if (this.goalTarget?.goal.typ !== 'przeglad_garaz' || !this.inspection)
      return false;
    const error = this.inspection.departureError();
    if (error) {
      // Only an unsafe departure counts as a violation in a clean-ride order.
      if (
        error.kind === 'major' &&
        this.failureConditions.has('dowolny_blad')
      ) {
        const verdict = { ...error, pos: this.start };
        this.verdicts.push(verdict);
        this.finish({ status: 'failed', reason: 'dowolny_blad', verdict });
      }
      return false;
    }
    this.goalIndex++;
    // A rewind on the road must not award mastery for the same inspection twice.
    this.checkpoint.goalIndex = this.goalIndex;
    return true;
  }

  get preparingBike() {
    return this.goalTarget?.goal.typ === 'przygotuj_rower';
  }

  get preparingVest() {
    const goal = this.goalTarget?.goal;
    return goal?.typ === 'przygotuj_rower' && goal.wymagana_kamizelka === true;
  }

  get pendingChoice() {
    const goal = this.goalTarget?.goal;
    return this.choice && !this.choice.correct && goal?.typ === 'wybor'
      ? goal
      : undefined;
  }

  answerChoice(index: number) {
    const goal = this.pendingChoice;
    const choice = this.choice;
    if (
      !goal ||
      !choice ||
      choice.correct ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= goal.odpowiedzi.length
    )
      return;
    const correct = index === goal.poprawna;
    let verdict: Verdict | undefined;
    if (!this.evaluatedChoices.has(this.goalIndex)) {
      this.evaluatedChoices.add(this.goalIndex);
      const kind = correct ? 'good' : 'minor';
      this.score.receive(kind);
      verdict = {
        kind,
        ruleId: goal.regula,
        at: this.elapsedSeconds,
        pos: choice.position,
        evidence: { answer: index },
        feedbackKey: `przepisy.${goal.regula}.feedback`,
      };
      this.verdicts.push(verdict);
    }
    choice.correct = correct;
    return { correct, ruleId: goal.regula, verdict };
  }

  get shakeLevel() {
    return this.definition.przesylka?.delikatna ? this.shocks : undefined;
  }

  canPhotograph(position: Vec2, speed: number) {
    const target = this.target;
    return (
      target?.goal.typ === 'sfotografuj' &&
      speed === 0 &&
      !target.eventWaypoint &&
      reachedMissionPoint(target.area, position) &&
      !this.photos.has(target.goal.znak) &&
      (!this.photoSubjects.has(target.goal) ||
        Boolean(this.photoSubject(target.goal, position)))
    );
  }

  /** The nearest target or decoy within the album photo range. */
  private photoSubject(goal: MissionGoal, position: Vec2) {
    const subjects = this.photoSubjects.get(goal);
    if (!subjects) return;
    let closest: PhotoSubject | undefined;
    let distance = subjects.range;
    for (const sign of subjects.signs) {
      const next = Math.hypot(sign.x - position.x, sign.y - position.y);
      // A tie keeps the earlier sign: the target, then decoys in content order.
      if (next < distance || (!closest && next === distance)) {
        closest = sign;
        distance = next;
      }
    }
    return closest;
  }

  /** Decoy photos so far. Two or more show the goal's hint. */
  get photoHint() {
    const goal = this.target?.goal;
    return goal?.typ === 'sfotografuj' && this.photoMistakes >= 2
      ? goal.podpowiedz
      : undefined;
  }

  photograph(position: Vec2, speed: number): MissionPhoto | undefined {
    const goal = this.goalTarget?.goal;
    if (goal?.typ !== 'sfotografuj' || !this.canPhotograph(position, speed))
      return;
    // canPhotograph() already found a sign in range when the goal has decoys.
    const subject = this.photoSubject(goal, position);
    if (!subject || subject.id === goal.znak) {
      this.photos.add(goal.znak);
      this.photoMistakes = 0;
      return {
        sign: goal.znak,
        correct: true,
        ...(goal.wyjasnienie && { explanation: goal.wyjasnienie }),
      };
    }
    this.photoMistakes++;
    return {
      sign: subject.id,
      correct: false,
      explanation: subject.explanation!,
      ...(this.photoMistakes >= 2 &&
        goal.podpowiedz && { hint: goal.podpowiedz }),
    };
  }

  get elapsedSeconds() {
    return this.ticks / TICKS_PER_SECOND;
  }

  get remainingSeconds() {
    const whole = this.definition.limit_s ?? Infinity;
    const stage = this.goalTarget?.goal.limit_s ?? Infinity;
    const remaining = Math.min(
      whole - this.elapsedSeconds,
      stage - (this.goalTicks[this.goalIndex] ?? 0) / TICKS_PER_SECOND,
    );
    return remaining === Infinity ? undefined : Math.max(0, remaining);
  }

  rewindCheckpoint() {
    this.goalIndex = this.checkpoint.goalIndex;
    this.choice = undefined;
    this.requiredHabitSeen = false;
    this.previousSpeed = 0;
    return this.checkpoint.spawn;
  }

  get result() {
    return this.outcome;
  }

  get points() {
    return this.outcome?.points ?? this.score.points;
  }

  atServicePoint(position: Vec2) {
    // Pickup and delivery can advance the goal on the very tick the rider stops.
    for (let i = Math.max(0, this.goalIndex - 1); i <= this.goalIndex; i++) {
      const target = this.goals[i];
      if (
        target &&
        (target.goal.typ === 'odbierz' || target.goal.typ === 'oddaj') &&
        reachedMissionPoint(target.area, position)
      )
        return true;
    }
    return false;
  }

  atTrainingCheckpoint(position: Vec2) {
    return (
      this.definition.mapa === 'miasteczko' &&
      this.definition.ruch_ai === false &&
      this.checkpoints.some((area) => reachedMissionPoint(area, position))
    );
  }

  get waitingForQuestion() {
    return this.completionPending;
  }

  answerQuestion(points: number) {
    if (this.outcome) return;
    this.score.answerQuestion(points);
    if (this.completionPending) this.finish({ status: 'completed' });
  }

  failControlQuestion(ruleId: string) {
    if (this.outcome) return;
    let verdict: Verdict | undefined;
    for (let index = this.verdicts.length - 1; index >= 0; index--) {
      const entry = this.verdicts[index]!;
      if (entry.ruleId === ruleId && entry.kind !== 'good') {
        verdict = entry;
        break;
      }
    }
    this.finish({ status: 'failed', reason: 'uwaga_drogowki', verdict });
  }

  step(
    position: Vec2,
    verdicts: readonly Verdict[],
    startEvent?: (event: ForcedMissionEvent, area: Box) => void,
    forcedPending?: () => boolean,
    equipment?: Equipment,
    speed = 0,
    questionPending = false,
    collectibleFound = false,
    recoveringBike = false,
    walking = false,
  ): TickEffects | undefined {
    const target = this.goalTarget;
    if (!target || target.goal.typ === 'przeglad_garaz') return;

    this.fellInWater ||= recoveringBike;
    this.ticks++;
    this.race?.step();
    if (
      this.fragileCargo &&
      this.goalIndex > this.fragileCargo.pickup &&
      this.goalIndex <= this.fragileCargo.delivery
    ) {
      const deceleration = this.previousSpeed - speed;
      const cobbles = this.roughSurfaces.some((zone) =>
        contains(zone, position),
      );
      // A crawl over the stones leaves the parcel steady. Sharp stops and curb
      // impacts both produce a larger speed drop than ordinary coasting.
      const vibration = cobbles
        ? Math.max(0, speed - 2.5) / (3 * TICKS_PER_SECOND)
        : 0;
      const jolt = Math.max(0, deceleration - 3.5 / TICKS_PER_SECOND) * 0.07;
      this.shocks = Math.min(1, this.shocks + vibration + jolt);
      this.previousSpeed = speed;
    }
    this.goalTicks[this.goalIndex] = this.goalTicks[this.goalIndex]! + 1;
    let major: Verdict | undefined;
    for (const verdict of verdicts) {
      this.verdicts.push(verdict);
      this.score.receive(verdict.kind);
      if (
        verdict.kind === 'good' &&
        verdict.ruleId === target.goal.wymagany_nawyk
      )
        this.requiredHabitSeen = true;
      if (verdict.kind === 'major') major ??= verdict;
    }

    if (major && this.score.tooManyMajor) {
      this.finish({ status: 'failed', reason: 'major', verdict: major });
      return;
    }
    const violation =
      this.failureConditions.has('dowolny_blad') &&
      verdicts.find(({ kind }) => kind !== 'good');
    if (violation) {
      this.finish({
        status: 'failed',
        reason: 'dowolny_blad',
        verdict: violation,
      });
      return;
    }
    if (
      this.failureConditions.has('czas_minal') &&
      this.remainingSeconds === 0
    ) {
      this.finish({ status: 'failed', reason: 'czas_minal' });
      return;
    }
    if (
      this.shakeLevel !== undefined &&
      this.shakeLevel >= this.balance.misja.prog_wstrzasow_porazka
    ) {
      this.finish({ status: 'failed', reason: 'wstrzasy_paczki' });
      return;
    }
    // Time, the race and failure conditions still run during a water fall.
    if (recoveringBike) return;
    // The walking requirement still applies after reaching the goal inside the group.
    if (
      this.walkingZone &&
      !walking &&
      contains(this.walkingZone.area, position)
    ) {
      this.finish({ status: 'failed', reason: 'jazda_w_tlumie' });
      return;
    }
    const atTarget = this.chase
      ? this.chase.canCatch(position, speed)
      : this.preparingBike
        ? Boolean(
            equipment?.helmet &&
            equipment.lights &&
            (!this.preparingVest || equipment.vest),
          )
        : target.goal.typ === 'sfotografuj'
          ? this.photos.has(target.goal.znak)
          : target.goal.typ === 'wybor'
            ? Boolean(this.choice?.correct)
            : reachedMissionPoint(target.area, position) &&
              (!this.collectibleTarget || collectibleFound);
    if (
      target.goal.typ === 'wybor' &&
      speed === 0 &&
      reachedMissionPoint(target.area, position)
    )
      this.choice ??= { position: { ...position }, correct: false };
    const missingHabit =
      atTarget && target.goal.wymagany_nawyk && !this.requiredHabitSeen;
    let effects: TickEffects | undefined;
    for (const forced of this.forced) {
      if (forced.fired || !reachedMissionPoint(forced.area, position)) continue;
      forced.fired = true;
      effects ??= {};
      (effects.events ??= []).push(forced.event);
      startEvent?.(forced.event, forced.area);
    }
    if (major || missingHabit) {
      if (missingHabit) this.missedHabit = true;
      this.goalIndex = this.checkpoint.goalIndex;
      this.choice = undefined;
      this.requiredHabitSeen = false;
      this.previousSpeed = 0;
      return {
        ...effects,
        respawn: this.checkpoint.spawn,
        missingHabit: missingHabit
          ? { hintKey: target.goal.wskazowka_powrotu }
          : undefined,
      };
    }

    if (
      atTarget &&
      (this.goalIndex < this.goals.length - 1 ||
        (!this.forced.some(({ fired }) => !fired) &&
          !forcedPending?.() &&
          (!this.race || this.race.opponentScore !== undefined)))
    ) {
      this.chase?.stop();
      this.goalIndex++;
      this.choice = undefined;
      this.requiredHabitSeen = false;
      if (this.goalIndex === this.goals.length) {
        if (questionPending) this.completionPending = true;
        else this.finish({ status: 'completed' });
      }
    }

    this.saveCheckpoint(position);
    return effects;
  }

  private saveCheckpoint(position: Vec2) {
    const checkpoint = this.checkpoints[this.nextCheckpoint];
    if (checkpoint && reachedMissionPoint(checkpoint, position)) {
      this.checkpoint = {
        spawn: spawnAt(checkpoint),
        goalIndex: this.goalIndex,
      };
      this.nextCheckpoint++;
    } else {
      const previous = this.checkpoints[this.nextCheckpoint - 1];
      if (
        previous &&
        this.goalIndex > this.checkpoint.goalIndex &&
        reachedMissionPoint(previous, position)
      )
        this.checkpoint.goalIndex = this.goalIndex;
    }
  }

  private finish(outcome: Outcome) {
    this.completionPending = false;
    const illegalShortcut = this.verdicts.some(
      ({ kind, ruleId, highlight }) =>
        kind !== 'good' &&
        ruleId === this.shortcutSign?.ruleId &&
        highlight?.signId === this.shortcutSign?.id,
    );
    const allowsTimeBonus =
      this.definition.premia_czasowa !== false &&
      !illegalShortcut &&
      !this.fellInWater &&
      (!this.options.cleanTimeBonus || this.score.minor === 0);
    const { smoothBonus, ...score } = this.score.result(
      this.definition,
      this.elapsedSeconds,
      outcome.status === 'completed',
      this.shakeLevel,
      allowsTimeBonus,
    );
    const opponent = this.race?.opponentScore;
    if (
      outcome.status === 'completed' &&
      opponent !== undefined &&
      score.points <= opponent
    )
      outcome = { status: 'failed', reason: 'wynik_wyscigu' };
    this.outcome = {
      ...outcome,
      missionId: this.definition.id,
      elapsedSeconds: this.elapsedSeconds,
      par_s: this.definition.par_s,
      goodHabits: this.score.goodHabits,
      verdicts: this.verdicts,
      ...score,
      ...(outcome.status === 'failed' && {
        points: 0,
        completionPoints: 0,
        habitPoints: 0,
        questionPoints: 0,
        timeBonus: 0,
      }),
      stars: missionStars(
        this.balance.gwiazdki,
        this.definition,
        this.elapsedSeconds,
        outcome.status === 'completed',
        this.score,
      ),
      longestSeries: this.score.longest,
      ...(opponent !== undefined && {
        opponentScore: opponent,
        rivalPenalty: this.race?.penalty,
      }),
      ...(this.shakeLevel !== undefined && {
        shocks: this.shakeLevel,
        smoothBonus: outcome.status === 'completed' ? smoothBonus : 0,
      }),
      ...(this.photos.size > 0 && { photos: this.photos.size }),
      illegalShortcut,
      ...(this.fellInWater && { fellInWater: true }),
      ...(this.missedHabit && { missedHabit: true }),
      ...(this.definition.premia_czasowa === false && {
        timeBonusEnabled: false,
      }),
      timeBonusEligible:
        outcome.status === 'completed' &&
        this.score.major === 0 &&
        allowsTimeBonus,
    };
  }
}
