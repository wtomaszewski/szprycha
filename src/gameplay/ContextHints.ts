import type { GameContent } from '../content/schemas';
import type { ProgressProfile } from '../core/progressStore';
import type { EnvState, RiderState, Vec2 } from '../rules/types';
import {
  distanceToLine,
  lateralOffset,
  type Lane,
  type WorldModel,
} from '../rules/world/WorldModel';

export type ContextHint =
  'MAN-01' | 'MAN-07' | 'PIER-01' | 'PIER-08' | 'ZNAK-STOP';
type Profile = Pick<ProgressProfile, 'mastery' | 'hints'>;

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

  constructor(
    private readonly world: WorldModel,
    private readonly balance: GameContent['balans'],
    private readonly exam: boolean,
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
      this.stoppedAt = this.current = undefined;
      this.priorityShown = false;
    }
    const next =
      !this.exam &&
      profile.hints !== 'finish' &&
      rider.mode === 'riding' &&
      lane
        ? this.select(rider, lane, at, env, profile, goal)
        : undefined;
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
