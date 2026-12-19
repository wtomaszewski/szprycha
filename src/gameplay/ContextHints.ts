import type { GameContent } from '../content/schemas';
import type { ProgressProfile } from '../core/progressStore';
import { lightsRequired } from '../rules/detectors/MSC-04';
import { distanceInto } from '../rules/priority/ConflictGeometry';
import type { EnvState, RiderState, Vec2 } from '../rules/types';
import {
  contains,
  distanceToLine,
  lateralOffset,
  type Crossing,
  type Lane,
  type WorldModel,
} from '../rules/world/WorldModel';

export type ContextHint =
  | 'GDZIE-06'
  | 'MAN-01'
  | 'MAN-07'
  | 'MSC-04'
  | 'PIER-01'
  | 'PIER-08'
  | 'ZNAK-STOP';
type Profile = Pick<ProgressProfile, 'mastery' | 'hints'>;

/** Controls worth highlighting right now (docs/08 §Sterowanie). */
export interface ControlCues {
  lights: boolean;
  dismount: boolean;
}

// Time to slow down and get off before the crossing, as for other approach hints.
const DISMOUNT_LOOKAHEAD_S = 4;
const DISMOUNT_MIN_M = 3;
const DISMOUNT_MAX_M = 20;
// Only a course at most 30° from the crossing's axis leads onto the stripes.
const DISMOUNT_COURSE_COS = Math.cos(Math.PI / 6);
// A course must hold briefly, so a sweep of the heading does not flash the cue.
const DISMOUNT_HOLD_S = 0.25;

/**
 * Distance to a pedestrian crossing entered through a stripe end (the face
 * across its axis), 0 when already on it, or Infinity. A ray that grazes the
 * side of the zebra while the rider follows the road does not count.
 */
function intoStripes(crossing: Crossing, pos: Vec2, dx: number, dy: number) {
  if (contains(crossing, pos)) return 0;
  const alongX = crossing.axis === 'x';
  const along = alongX ? dx : dy;
  if (Math.abs(along) < DISMOUNT_COURSE_COS) return Infinity;
  const start = alongX ? crossing.x : crossing.y;
  const size = alongX ? crossing.width : crossing.height;
  const distance =
    ((along > 0 ? start : start + size) - (alongX ? pos.x : pos.y)) / along;
  if (distance < 0) return Infinity;
  const side = alongX ? crossing.y : crossing.x;
  const hit = (alongX ? pos.y : pos.x) + (alongX ? dy : dx) * distance;
  return hit >= side && hit < side + (alongX ? crossing.height : crossing.width)
    ? distance
    : Infinity;
}

/** Kind of the first crossing the rider's current course enters. */
function crossingAhead(world: WorldModel, rider: RiderState) {
  const range = Math.min(
    DISMOUNT_MAX_M,
    Math.max(DISMOUNT_MIN_M, rider.speed * DISMOUNT_LOOKAHEAD_S),
  );
  const dx = Math.cos(rider.heading);
  const dy = Math.sin(rider.heading);
  const horizontal = Math.abs(dx) > Math.abs(dy);
  let nearest = range;
  let kind: Crossing['kind'] | undefined;
  for (const crossing of world.crossings) {
    let distance: number;
    if (crossing.kind === 'pedestrian')
      distance = intoStripes(crossing, rider.pos, dx, dy);
    else {
      // Any other crossing on the course, e.g. a bike crossing beside the
      // zebra, comes first. Same course test as ZoneTracker.
      if ((crossing.axis === 'x') !== horizontal) continue;
      distance = distanceInto(crossing, rider.pos, rider.heading);
    }
    if (distance < nearest || (distance === nearest && kind === 'pedestrian')) {
      nearest = distance;
      kind = crossing.kind;
    }
  }
  // Already on the crossing: GDZIE-06 has been decided.
  return nearest > 0 ? kind : undefined;
}

// SzprychaApp points to a waypoint, not a sequence of turns. Only suggest a
// turn when the waypoint lies down a permitted side arm of this junction.
function plannedTurn(world: WorldModel, lane: Lane, goal: Vec2) {
  const { intersection: j, forward } = lane;
  if (j.kind === 'roundabout') return;
  const dx = goal.x - (j.x + j.width / 2);
  const dy = goal.y - (j.y + j.height / 2);
  const across = dy * forward.x - dx * forward.y;
  const halfWidth =
    (Math.abs(forward.x) * j.height + Math.abs(forward.y) * j.width) / 2;
  if (
    Math.abs(across) <=
    Math.max(halfWidth, Math.abs(dx * forward.x + dy * forward.y))
  )
    return;
  const turn = across > 0 ? 'right' : 'left';
  for (const move of world.laneGraph.approach(lane)?.movements ?? [])
    if (move.maneuver === turn) return turn;
}

function remaining(lane: Lane, pos: Vec2) {
  if (lane.path.segments.length === 1) return distanceToLine(lane, pos);
  // A projection onto the last straight alone can fire before a long bend.
  let nearest = Infinity,
    distance = Infinity;
  for (const { start, direction, length, offset } of lane.path.segments) {
    const x = pos.x - start.x,
      y = pos.y - start.y;
    const along = Math.max(
      0,
      Math.min(length, x * direction.x + y * direction.y),
    );
    const gap = Math.hypot(x - along * direction.x, y - along * direction.y);
    if (gap < nearest) {
      nearest = gap;
      distance = lane.length - offset - along;
    }
  }
  return distance;
}

/** One instance per attempt. Observes the ride without issuing commands or verdicts. */
export class ContextHints {
  private readonly seen = new Set<string>();
  private lane?: Lane;
  private stoppedAt?: number;
  private current?: ContextHint;
  private priorityShown = false;
  private dismountSince?: number;
  private lightsHintShown = false;
  readonly cues: ControlCues = { lights: false, dismount: false };

  constructor(
    private readonly world: WorldModel,
    private readonly balance: GameContent['balans'],
    private readonly exam: boolean,
    /** MSC-04 reaction window from the rule engine, so both always agree. */
    private readonly lightsGraceUntil: () => number,
  ) {}

  // Missions defer profile updates until the end of the attempt.
  record(ruleId: string) {
    this.seen.add(ruleId);
  }

  private eligible(id: ContextHint, profile: Profile) {
    const entry = profile.mastery[id];
    return (
      (entry?.value ?? 0) < this.balance.mastery.progi_odznak.braz &&
      (profile.hints === 'many' ||
        (!entry && (this.current === id || !this.seen.has(id))))
    );
  }

  update(
    rider: RiderState,
    lane: Lane | undefined,
    at: number,
    env: EnvState,
    profile: Profile,
    goal?: Vec2,
  ) {
    if (lane !== this.lane) {
      this.lane = lane;
      this.stoppedAt = undefined;
      // Crossings and lights do not belong to an approach lane.
      if (this.current !== 'GDZIE-06' && this.current !== 'MSC-04')
        this.current = undefined;
      this.priorityShown = false;
    }
    const enabled = !this.exam && profile.hints !== 'finish';
    const riding = rider.mode === 'riding';
    const lightsOff =
      !!rider.lights && !(rider.lights.front && rider.lights.rear);
    this.cues.lights = enabled && lightsRequired(env) && lightsOff;
    const ahead =
      enabled && riding && crossingAhead(this.world, rider) === 'pedestrian';
    if (!ahead) this.dismountSince = undefined;
    else if (this.dismountSince === undefined || at < this.dismountSince)
      this.dismountSince = at;
    this.cues.dismount =
      this.dismountSince !== undefined &&
      at - this.dismountSince >= DISMOUNT_HOLD_S;
    // A lane hint may cover the whole reaction window. Then the lights hint
    // follows it once, for as long as the window lasts.
    const graceUntil = this.lightsGraceUntil();
    const lightsWindow =
      at < graceUntil ||
      (!this.lightsHintShown &&
        at < graceUntil + this.balance.silnik.swiatla_okno_reakcji_s);
    let next: ContextHint | undefined;
    if (enabled && riding) {
      if (this.cues.dismount && this.eligible('GDZIE-06', profile))
        next = 'GDZIE-06';
      else if (lane) next = this.select(rider, lane, at, env, profile, goal);
      if (
        !next &&
        this.cues.lights &&
        lightsWindow &&
        this.eligible('MSC-04', profile)
      )
        next = 'MSC-04';
    }
    if (next === 'MSC-04') this.lightsHintShown = true;
    if (next && next !== this.current) this.seen.add(next);
    this.current = next;
    return next;
  }

  private select(
    rider: RiderState,
    lane: Lane,
    at: number,
    env: EnvState,
    profile: Profile,
    goal?: Vec2,
  ): ContextHint | undefined {
    const { silnik } = this.balance;
    if (rider.speed < silnik.stop_predkosc_ms) {
      // MAN-07 evaluates starts from the curb. Departure time is player-controlled.
      if (lateralOffset(lane, rider.pos) < lane.width / 4) {
        this.stoppedAt = undefined;
        return;
      }
      this.stoppedAt ??= at;
      const elapsed = at - this.stoppedAt;
      if (
        elapsed >= silnik.stop_czas_s &&
        elapsed < silnik.stop_czas_s + silnik.obejrzenie_okno_s &&
        at - (rider.shoulderCheck?.lastLeftAt ?? -Infinity) >
          silnik.obejrzenie_okno_s &&
        this.eligible('MAN-07', profile)
      )
        return 'MAN-07';
      return;
    }
    this.stoppedAt = undefined;
    const eta = remaining(lane, rider.pos) / rider.speed;
    if (eta < 2 || eta > 4) return;

    let priority: ContextHint | undefined;
    if (this.world.trafficPhase(lane, at, env) === 'off') {
      if (lane.stopSign?.code === 'B-20') priority = 'ZNAK-STOP';
      else if (lane.priorityClass === 'roundabout_in') priority = 'PIER-08';
      else if (lane.priorityClass === 'equal') priority = 'PIER-01';
    }
    if (priority && !this.eligible(priority, profile)) priority = undefined;
    // On a shared approach show the hand first, then the right-of-way cue.
    // Braking must not switch the cue back to the hand.
    if (
      goal &&
      !this.priorityShown &&
      (!priority || eta > 3) &&
      this.eligible('MAN-01', profile)
    ) {
      const turn = plannedTurn(this.world, lane, goal);
      if (turn && rider.signal !== turn) return 'MAN-01';
    }
    if (priority) this.priorityShown = true;
    return priority;
  }
}
