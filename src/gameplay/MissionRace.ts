import type { MissionDefinition, RaceConsequence } from '../content/missions';
import type { GameContent } from '../content/schemas';
import { missionScore } from '../progression/missionScore';
import { RuleEngine } from '../rules/RuleEngine';
import {
  TICKS_PER_SECOND,
  type EnvState,
  type RiderState,
  type Verdict,
} from '../rules/types';
import type { WorldModel } from '../rules/world/WorldModel';

const daytime: EnvState = {
  time: 'day',
  weather: 'clear',
  visibilityLow: false,
};

export type RivalPenalty = {
  type: RaceConsequence['typ'];
  points: number;
};

export class MissionRace {
  readonly rider: RiderState;
  private readonly rules: RuleEngine;
  private readonly verdicts: Verdict[] = [];
  private distance = 0;
  private ticks = 0;
  private readonly route: NonNullable<
    ReturnType<WorldModel['raceRoutes']['get']>
  >;
  private readonly consequence: RaceConsequence;
  private readonly slowUntil: number;
  private slowdown?: {
    start: number;
    resumeTick: number;
    endTick: number;
    speed: number;
  };
  penalty?: RivalPenalty;
  opponentScore?: number;

  constructor(
    routeId: string,
    private readonly definition: MissionDefinition,
    world: WorldModel,
    private readonly content: GameContent,
    private readonly scoreCeiling = Infinity,
    opponentId = definition.zleceniodawca,
  ) {
    const route = world.raceRoutes.get(routeId);
    if (!route) throw new Error(`Unknown race route: ${routeId}`);
    this.route = route;
    const consequence = definition.wyscig?.konsekwencja;
    const segment =
      consequence && route.path.segments[consequence.do_punktu - 2];
    if (!consequence || !segment)
      throw new Error(`Invalid race consequence: ${routeId}`);
    this.consequence = consequence;
    this.slowUntil = segment.offset + segment.length;
    this.rider = {
      id: opponentId,
      pos: { ...this.route.path.start },
      heading: 0,
      speed: this.route.speed,
      mode: 'riding',
      signal: 'none',
      ageBand: '10to15',
      helmet: { worn: true, fastened: true },
    };
    this.rules = new RuleEngine(world, content);
    this.rules.onVerdict((entry) => {
      this.verdicts.push(entry);
      if (
        this.penalty ||
        entry.kind === 'good' ||
        entry.highlight?.signId !== consequence.przy
      )
        return;
      const { kara_major, kara_minor } = content.balans.misja;
      this.penalty = {
        type: consequence.typ,
        points: entry.kind === 'major' ? kara_major : kara_minor,
      };
      this.startSlowdown();
    });
  }

  get activeConsequence() {
    return this.slowdown && this.consequence.typ;
  }

  private startSlowdown() {
    const { kara_s, postoj_s, typ } = this.consequence;
    const normalTicks = Math.ceil(
      ((this.slowUntil - this.distance) * TICKS_PER_SECOND) / this.route.speed,
    );
    if (normalTicks <= 0)
      throw new Error('Race consequence ends before its sign');
    const resumeTick = this.ticks + postoj_s * TICKS_PER_SECOND;
    const endTick = this.ticks + normalTicks + kara_s * TICKS_PER_SECOND;
    // Cover exactly the original number of riding steps, stretched over the
    // remaining ticks. The stop is part of the delay, not an extra penalty.
    const speed = (this.route.speed * normalTicks) / (endTick - resumeTick);
    this.slowdown = { start: this.distance, resumeTick, endTick, speed };
    this.rider.mode = typ === 'korek' ? 'riding' : 'walking_bike';
    this.rider.speed = postoj_s ? 0 : speed;
  }

  get opponentVerdicts(): readonly Verdict[] {
    return this.verdicts;
  }

  get distanceTravelled() {
    return this.distance;
  }

  step() {
    if (this.opponentScore !== undefined) return;
    this.ticks++;
    const { path, speed } = this.route;
    const slow = this.slowdown;
    if (slow) {
      const movingTicks = Math.max(0, this.ticks - slow.resumeTick);
      this.distance = Math.min(
        path.length,
        slow.start + (movingTicks * slow.speed) / TICKS_PER_SECOND,
      );
      if (this.ticks >= slow.resumeTick) this.rider.speed = slow.speed;
      if (this.ticks === slow.endTick) {
        this.slowdown = undefined;
        if (this.distance < path.length) this.rider.mode = 'riding';
        this.rider.speed = speed;
      }
    } else {
      this.distance = Math.min(
        path.length,
        this.distance + speed / TICKS_PER_SECOND,
      );
    }
    this.rider.heading = path.place(this.distance, this.rider.pos);
    this.rules.step(this.rider, [], daytime);
    if (this.distance !== path.length) return;

    this.rules.finish();
    const score = missionScore(
      this.content.balans,
      this.definition,
      this.ticks / TICKS_PER_SECOND,
      this.verdicts,
      true,
      undefined,
      !this.penalty,
    ).points;
    this.opponentScore = Math.min(score, this.scoreCeiling);
    this.rider.speed = 0;
  }
}
