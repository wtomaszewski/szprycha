import type { MissionGoal } from '../content/missions';
import {
  TICKS_PER_SECOND,
  type AgentState,
  type EnvState,
  type Vec2,
} from '../rules/types.ts';
import { trafficFootprints } from '../rules/world/Footprint.ts';
import type { RoadPath } from '../rules/world/RoadPath';
import { contains, type WorldModel } from '../rules/world/WorldModel.ts';

type ChaseGoal = Extract<MissionGoal, { typ: 'dogon' }>;
export type ChaseWorld = Pick<WorldModel, 'zones'> &
  Partial<Pick<WorldModel, 'crossings' | 'crossingAllowsEntry' | 'raceRoutes'>>;
type Route = { path: RoadPath; speed: number };

const sight = 15;
const stopMargin = 1.2;

function gap(a: Vec2, b: Vec2) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function caughtUp(
  player: Vec2,
  speed: number,
  target: Vec2,
  radius: number,
) {
  return speed === 0 && gap(player, target) <= radius;
}

export function chaseSignal({ path, speed }: Route, distance: number) {
  for (let i = 1; i < path.segments.length; i++) {
    const next = path.segments[i]!;
    if (next.offset <= distance) continue;
    if (next.offset - distance > speed * 2) break;
    const turn = Math.sin(next.heading - path.segments[i - 1]!.heading);
    if (Math.abs(turn) > 0.1) return turn > 0 ? 'right' : 'left';
  }
  return 'straight';
}

// All distances are measured along the path. Only stop BEFORE a crossing,
// never strand a rider inside when the light changes.
export function chaseDistance(
  { path, speed }: Route,
  distance: number,
  player: Vec2,
  agents: readonly AgentState[],
  redLine: number,
) {
  let next = Math.min(path.length, distance + speed / TICKS_PER_SECOND);
  next = Math.min(next, Math.max(distance, redLine - stopMargin));

  // Intermediate route vertices are safe places to wait for a lost player.
  for (const { offset, start } of path.segments)
    if (
      offset > 0 &&
      distance <= offset &&
      next >= offset &&
      gap(player, start) > sight
    )
      next = offset;

  for (const agent of agents)
    if (agent.kind === 'pedestrian')
      next = Math.min(
        next,
        distance + path.obstacleAhead(distance, agent.pos, 1.8),
      );

  return Math.min(
    next,
    distance +
      path.obstacleAhead(distance, player, 0.9, trafficFootprints.cyclist),
  );
}

export class MissionChase {
  readonly rider: AgentState;
  private readonly route: Route;
  private readonly signals;
  private readonly allowsEntry: WorldModel['crossingAllowsEntry'];
  private readonly cycleZones;
  private stopped = false;
  private distance = 0;

  constructor(
    readonly goal: ChaseGoal,
    world: ChaseWorld,
  ) {
    const route = world.raceRoutes?.get(goal.trasa);
    if (!route) throw new Error(`Unknown chase route: ${goal.trasa}`);
    if (!world.crossings || !world.crossingAllowsEntry)
      throw new Error(`Missing crossing data for chase: ${goal.trasa}`);
    this.route = route;
    this.cycleZones = world.zones.filter(
      ({ kind }) => kind === 'bike_path' || kind === 'bike_lane',
    );
    this.allowsEntry = world.crossingAllowsEntry.bind(world);
    const { path } = route;
    this.signals = world.crossings
      .filter((crossing) => crossing.kind === 'bike' && crossing.signal)
      .map((crossing) => ({ crossing, line: path.boxAhead(0, crossing, 0) }))
      .filter(({ line }) => Number.isFinite(line));
    this.rider = {
      id: goal.postac,
      kind: 'cyclist',
      pos: { ...path.start },
      heading: path.segments[0]!.heading,
      speed: 0,
      bikeInfrastructure: true,
    };
  }

  step(player: Vec2, agents: readonly AgentState[], at: number, env: EnvState) {
    if (this.stopped) return;
    let redLine = Infinity;
    for (const { crossing, line } of this.signals)
      if (this.distance < line && !this.allowsEntry(crossing, at, env))
        redLine = Math.min(redLine, line);
    const next = chaseDistance(
      this.route,
      this.distance,
      player,
      agents,
      redLine,
    );
    this.rider.speed = (next - this.distance) * TICKS_PER_SECOND;
    this.distance = next;
    this.rider.heading = this.route.path.place(next, this.rider.pos);
    this.rider.maneuver = chaseSignal(this.route, next);
    this.rider.signalActive = this.rider.maneuver !== 'straight';
  }

  canCatch(player: Vec2, speed: number) {
    return (
      caughtUp(player, speed, this.rider.pos, this.goal.odleglosc_m) &&
      this.cycleZones.some((zone) => contains(zone, player))
    );
  }

  stop() {
    this.stopped = true;
    this.rider.speed = 0;
    this.rider.signalActive = false;
    this.rider.maneuver = 'straight';
  }
}
