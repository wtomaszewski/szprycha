import { streetSite, type StreetSite } from './StreetSites.ts';
import {
  agentFootprint,
  trafficFootprints,
  footprintsOverlap,
} from '../rules/world/Footprint.ts';
import type { GameContent } from '../content/schemas';
import type { ForcedMissionEvent } from '../content/missions';
import type { MissionSystem } from './MissionSystem';
import type { ReplayProp } from './ReplayBuffer';
import type { RoadHazard } from '../rules/detectors/MAN-08';
import {
  TICKS_PER_SECOND,
  type AgentState,
  type EnvState,
  type RiderState,
  type Vec2,
} from '../rules/types.ts';
import {
  contains,
  sideVector,
  type Box,
  type Lane,
  distanceToLine,
  lateralOffset,
  type WorldModel,
} from '../rules/world/WorldModel.ts';
import { RoadPath } from '../rules/world/RoadPath.ts';
import type { TrafficRoute } from '../rules/world/TrafficRoutes';

export const eventRules = {
  cwiczenie_stop: ['ZNAK-STOP'],
  czytaj_oznakowanie: [
    'ZNAK-A7',
    'ZNAK-D1',
    'ZNAK-P23',
    'ZNAK-B9',
    'ZNAK-B1',
    'ZNAK-B2T22',
  ],
  cwiczenie_trasy: [
    'PIER-08',
    'GDZIE-02',
    'GDZIE-03b',
    'GDZIE-11',
    'MAN-03',
    'MAN-05',
    'MAN-08',
    'MAN-14',
  ],
  swiatla_palac: ['SYG-01', 'SYG-02'],
  zielona_strzalka: ['ZNAK-S2'],
  delikatny_czujnik: ['GDZIE-01', 'MAN-08'],
  wskazowka_na_moscie: ['ZNAK-C13'],
  ulewa: ['GDZIE-04'],
  eskorta_franka: ['GDZIE-10'],
  przejazd_kolejowy: ['MSC-01'],
  po_zdarzeniu: ['PP-01'],
  start_kolumny: ['MSC-05'],
  start_finalu: ['GDZIE-01', 'MAN-04'],
  kontrola_swiatel: ['WYP-04', 'WYP-05'],
  pojazd_na_skrzyzowaniu: ['PIER-01', 'PIER-02', 'PIER-08'],
  widzowie: ['GDZIE-11'],
  pieszy_przy_bramie: ['PIER-06', 'MSC-03'],
  spacerowicze: ['GDZIE-11', 'PIER-04'],
  turysci_na_starowce: ['GDZIE-05', 'MAN-08'],
  piesi_na_chodniku: ['GDZIE-05', 'MAN-08'],
  rowerzysta_na_moscie: ['MAN-04'],
  polecenie_oli: ['SYG-03'],
  pojazd_uprzywilejowany: ['PIER-07'],
  pieszy_na_pasach: ['PIER-04', 'PIER-10', 'MAN-08'],
  pilka_na_jezdni: ['MAN-08'],
  drzwi_auta: ['MAN-06'],
  tramwaj_bez_wysepki: ['MSC-02'],
  kolega_podwozka: ['MAN-10'],
  rowerzysta_pod_prad: ['MAN-08', 'GDZIE-03'],
  roboty_drogowe: ['MAN-08', 'MAN-04'],
  dorozka: ['MAN-04', 'MAN-12', 'MAN-08'],
  ptaki_na_sciezce: ['MAN-08'],
} as const;

export type TrafficEventId = keyof typeof eventRules;
const forcedOnly = new Set<TrafficEventId>([
  'cwiczenie_stop',
  'czytaj_oznakowanie',
  'cwiczenie_trasy',
  'swiatla_palac',
  'zielona_strzalka',
  'delikatny_czujnik',
  'wskazowka_na_moscie',
  'ulewa',
  'eskorta_franka',
  'przejazd_kolejowy',
  'po_zdarzeniu',
  'start_kolumny',
  'start_finalu',
  'kontrola_swiatel',
  'pojazd_na_skrzyzowaniu',
  'pieszy_przy_bramie',
  'spacerowicze',
  'widzowie',
  'turysci_na_starowce',
  'piesi_na_chodniku',
  'polecenie_oli',
]);
export const eventIds = Object.keys(eventRules) as TrafficEventId[];
export const solidPropIds = [
  'pilka_na_jezdni',
  'drzwi_auta',
  'rowerzysta_pod_prad',
  'roboty_drogowe',
  'dorozka',
] as const;
export const propIds = [
  ...solidPropIds,
  'ptaki_na_sciezce',
  'A-14',
  'pigeon-left',
  'pigeon-right',
  'peacock',
  'park-left',
  'park-right',
  'fans-north',
  'fans-south',
] as const;
type PropId = (typeof propIds)[number];
export const hazardCyclistId = 'event-wrong-way-cyclist';
export const hazardBallId = 'event-ball';
export const DEFAULT_EVENT_SEED = 24;
const noticeTicks = 6 * TICKS_PER_SECOND;

export type EventWeight = (
  ruleIds: readonly string[],
  event: TrafficEventId,
) => number;
type Location = Pick<RiderState, 'pos' | 'heading'>;
type Site =
  | StreetSite
  | { type: 'route'; route: TrafficRoute; distance: number }
  | { type: 'prop'; path: RoadPath }
  | { type: 'door'; pos: Vec2; heading: number }
  | { type: 'officer'; lane: Lane }
  | { type: 'notice'; messageKey?: string };

export interface EventRouteLauncher {
  startEventRoute(
    route: TrafficRoute,
    distance: number,
    player: RiderState,
  ): boolean;
}

function distanceTo(box: Box, pos: Vec2) {
  return Math.hypot(
    Math.max(box.x - pos.x, 0, pos.x - box.x - box.width),
    Math.max(box.y - pos.y, 0, pos.y - box.y - box.height),
  );
}

function routeSite(
  id: TrafficEventId,
  world: WorldModel,
  pos: Vec2,
): Site | undefined {
  let closest = 12;
  let site: Site | undefined;
  for (const route of world.trafficRoutes) {
    if (id === 'pojazd_na_skrzyzowaniu' && route.kind === 'car') {
      for (const { lane } of route.junctions) {
        const gap = distanceTo(lane.intersection, pos);
        if (gap >= closest) continue;
        closest = gap;
        site = { type: 'route', route, distance: 0 };
      }
    }
    if (
      route.event_only &&
      (id === 'spacerowicze' ||
      id === 'widzowie' ||
      id === 'pieszy_przy_bramie' ||
      id === 'turysci_na_starowce' ||
      id === 'piesi_na_chodniku'
        ? route.kind === 'pedestrian'
        : id === 'rowerzysta_na_moscie' && route.kind === 'cyclist')
    ) {
      const start = route.path.start;
      const gap = Math.hypot(start.x - pos.x, start.y - pos.y);
      if (gap < closest) {
        closest = gap;
        site = { type: 'route', route, distance: 0 };
      }
    }
    if (id === 'pojazd_uprzywilejowany' && route.kind === 'emergency') {
      for (const { start, direction, length, offset } of route.path.segments) {
        const along = Math.max(
          0,
          Math.min(
            length,
            (pos.x - start.x) * direction.x + (pos.y - start.y) * direction.y,
          ),
        );
        const gap = Math.hypot(
          start.x + along * direction.x - pos.x,
          start.y + along * direction.y - pos.y,
        );
        if (gap < closest) {
          closest = gap;
          site = {
            type: 'route',
            route,
            distance: Math.max(0, offset + along - 10),
          };
        }
      }
    } else if (id === 'pieszy_na_pasach' && route.kind === 'pedestrian') {
      for (const crossing of route.crossings) {
        const gap = distanceTo(crossing, pos);
        if (gap < closest) {
          closest = gap;
          site = {
            type: 'route',
            route,
            distance: Math.max(0, route.path.boxAhead(0, crossing, 0.4) - 0.8),
          };
        }
      }
    } else if (id === 'tramwaj_bez_wysepki' && route.kind === 'tram') {
      for (const stop of route.stops) {
        const gap = distanceTo(stop, pos);
        if (gap < closest) {
          closest = gap;
          site = {
            type: 'route',
            route,
            distance: Math.max(0, stop.distance - 8),
          };
        }
      }
    }
  }
  return site;
}

function eventSite(
  id: TrafficEventId,
  world: WorldModel,
  { pos, heading }: Location,
  locked?: readonly Box[],
): Site | undefined {
  switch (id) {
    case 'roboty_drogowe':
    case 'dorozka':
    case 'ptaki_na_sciezce':
      return streetSite(id, world, { pos, heading }, locked);
    case 'pojazd_na_skrzyzowaniu':
    case 'pieszy_przy_bramie':
    case 'spacerowicze':
    case 'widzowie':
    case 'turysci_na_starowce':
    case 'piesi_na_chodniku':
    case 'rowerzysta_na_moscie':
    case 'pojazd_uprzywilejowany':
    case 'pieszy_na_pasach':
    case 'tramwaj_bez_wysepki':
      return routeSite(id, world, pos);
    case 'polecenie_oli': {
      const lane = world.approachAt(pos, heading);
      if (lane?.mainSignal && distanceToLine(lane, pos) < 7)
        return { type: 'officer', lane };
      return;
    }
    case 'drzwi_auta': {
      const car = world.parkedCars.find((box) => distanceTo(box, pos) < 7);
      if (!car) return;
      const horizontal = car.width >= car.height;
      const x = car.x + car.width / 2;
      const y = car.y + car.height / 2;
      const side = horizontal ? (pos.y >= y ? 1 : -1) : pos.x >= x ? 1 : -1;
      return horizontal
        ? {
            type: 'door',
            pos: { x, y: y + (side * car.height) / 2 },
            heading: (side * Math.PI) / 2,
          }
        : {
            type: 'door',
            pos: { x: x + (side * car.width) / 2, y },
            heading: side > 0 ? 0 : Math.PI,
          };
    }
    case 'pilka_na_jezdni':
    case 'rowerzysta_pod_prad': {
      if (world.intersections.some((area) => contains(area, pos, 2))) return;
      const dx = Math.cos(heading);
      const dy = Math.sin(heading);
      const ahead = { x: pos.x + dx * 8, y: pos.y + dy * 8 };
      const wrongWay = id === 'rowerzysta_pod_prad';
      const road =
        (wrongWay &&
          world.zones.find(
            (zone) =>
              zone.kind === 'bike_lane' &&
              contains(zone, pos) &&
              contains(zone, ahead),
          )) ||
        world.zones.find(
          (zone) =>
            zone.kind === 'roadway' &&
            contains(zone, pos) &&
            contains(zone, ahead),
        );
      if (!road || world.intersections.some((area) => contains(area, ahead, 2)))
        return;
      if (wrongWay) {
        // A random encounter challenges riders following the lane direction.
        const centerX = road.x + road.width / 2;
        const centerY = road.y + road.height / 2;
        const direction = road.direction
          ? sideVector[road.direction]
          : road.width >= road.height
            ? { x: Math.sign(pos.y - centerY), y: 0 }
            : { x: 0, y: Math.sign(centerX - pos.x) };
        if (direction.x * dx + direction.y * dy < 0.92) return;
        const start = {
          x: pos.x + direction.x * 8,
          y: pos.y + direction.y * 8,
        };
        if (
          !contains(road, start) ||
          world.intersections.some((area) => contains(area, start, 2))
        )
          return;
        return { type: 'prop', path: new RoadPath(id, [start, pos]) };
      }
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      const nearLowEdge = horizontal
        ? pos.y < road.y + road.height / 2
        : pos.x < road.x + road.width / 2;
      const start = horizontal
        ? { x: ahead.x, y: road.y + (nearLowEdge ? 0 : road.height) }
        : { x: road.x + (nearLowEdge ? 0 : road.width), y: ahead.y };
      if (Math.hypot(ahead.x - start.x, ahead.y - start.y) < 0.1) return;
      return { type: 'prop', path: new RoadPath(id, [start, ahead]) };
    }
    default:
      return { type: 'notice' };
  }
}

function siteAtArea(
  id: TrafficEventId,
  world: WorldModel,
  area: Box,
  locked?: readonly Box[],
) {
  const pos = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
  const preferred =
    'heading' in area && typeof area.heading === 'number' ? area.heading : 0;
  for (const heading of [preferred, 0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const site = eventSite(id, world, { pos, heading }, locked);
    if (site) return site;
  }
}

export function supportsForcedEvent(
  id: TrafficEventId,
  world: WorldModel,
  area: Box,
) {
  return Boolean(siteAtArea(id, world, area));
}

interface Encounter {
  messageKey?: string;
  id: TrafficEventId;
  source: 'forced' | 'random';
  endsAt: number;
  street?: StreetSite;
  flightAt?: number;
  startedAt: number;
  officer?: {
    lane: Lane;
    stoppedTicks: number;
    orders: Record<string, 'stop' | 'go'>;
  };
  officerCleared?: boolean;
}

interface Prop extends ReplayProp {
  path?: RoadPath;
  distance: number;
  direction: number;
}

/** Simulation ticks drive both the seeded draws and the active encounters. */
export class TrafficEvents {
  readonly props: readonly Prop[] = propIds.map(() => ({
    x: 0,
    y: 0,
    heading: 0,
    active: false,
    distance: 0,
    direction: 0,
  }));
  readonly cyclist: AgentState = {
    id: hazardCyclistId,
    kind: 'cyclist',
    pos: { x: 0, y: 0 },
    heading: 0,
    speed: 0,
  };
  readonly hazards: RoadHazard[] = [];
  private readonly movingHazards: readonly RoadHazard[] = [
    hazardBallId,
    hazardCyclistId,
  ].map((id) => ({
    id,
    pos: { x: 0, y: 0 },
    heading: 0,
    speed: 0,
    warned: false,
  }));
  // Use the car envelope for traffic braking only. Workers are static scenery.
  private readonly blocker: AgentState & RoadHazard = {
    kind: 'car',
    id: '',
    pos: { x: 0, y: 0 },
    heading: 0,
    speed: 0,
    warned: false,
    body: trafficFootprints.car,
  };
  private readonly flock = {
    id: 'ptaki_na_sciezce',
    contactRadius: 0.9,
    pos: { x: 0, y: 0 },
    heading: 0,
    speed: 0,
    warned: false,
  };
  private active?: Encounter;
  private readonly pending: { id: TrafficEventId; site: Site }[] = [];
  private state = 0;
  private tick = 0;
  private nextRandom = 0;
  private randomCount = 0;

  constructor(
    private readonly world: WorldModel,
    private readonly routes: EventRouteLauncher,
    private readonly seed = DEFAULT_EVENT_SEED,
    private readonly weight: EventWeight = () => 1,
    private readonly schedule?: GameContent['balans']['zdarzenia_losowe'],
    private readonly roadUsers: readonly AgentState[] = [],
    private readonly inMission = false,
    private readonly locked: readonly Box[] = [],
    private readonly walkingZone?: MissionSystem['walkingZone'],
  ) {
    this.reset();
  }

  get notice(): Encounter | undefined {
    if (this.active?.street && this.tick - this.active.startedAt >= noticeTicks)
      return;
    return this.active;
  }

  get officerOrders(): EnvState['officerOrders'] {
    return this.active?.officer?.orders;
  }

  get hasPendingForced() {
    return (
      this.pending.length > 0 ||
      (this.active?.source === 'forced' &&
        (this.active.officer
          ? !this.active.officerCleared
          : this.tick - this.active.startedAt < TICKS_PER_SECOND))
    );
  }

  get detour() {
    const site = this.active?.street;
    return site?.type === 'works' ? site.detour : undefined;
  }

  get trafficObstacle() {
    const site = this.active?.street;
    return site && site.type !== 'birds' ? this.blocker : this.wrongWayCyclist;
  }

  get wrongWayCyclist() {
    return this.props[2]!.active ? this.cyclist : undefined;
  }

  reset(seed = this.seed) {
    this.state = seed >>> 0;
    this.tick = 0;
    this.randomCount = 0;
    this.scheduleDraw();
    this.pending.length = 0;
    this.hazards.length = 0;
    this.active = undefined;
    this.resetProps();
  }

  private resetProps() {
    for (const prop of this.props) prop.active = false;
    if (!this.walkingZone) return;
    const { area, group } = this.walkingZone;
    const place = (id: PropId, x: number, y: number) => {
      const prop = this.prop(id);
      prop.active = true;
      prop.x = area.x + area.width * x;
      prop.y = area.y + area.height * y;
    };
    if (group === 'pawie') {
      place('park-left', 0.18, 0.18);
      place('park-right', 0.82, 0.73);
    } else if (group === 'kibice') {
      place('fans-north', 0.25, 0.23);
      place('fans-south', 0.75, 0.77);
    }
  }

  force(event: ForcedMissionEvent, area: Box, player: RiderState) {
    const id = event.typ as TrafficEventId;
    const site =
      id === 'polecenie_oli'
        ? siteAtArea(id, this.world, area, this.locked)
        : (eventSite(id, this.world, player, this.locked) ??
          siteAtArea(id, this.world, area, this.locked));
    if (!site || !Object.hasOwn(eventRules, id))
      throw new Error(`Event ${id} has no suitable site at ${area.id}`);
    if (site.type === 'notice') site.messageKey = event.komunikat;
    if (this.pending.length || !this.start(id, site, 'forced', player))
      this.pending.push({ id, site });
  }

  private random() {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0;
    return this.state / 0x1_0000_0000;
  }

  private scheduleDraw() {
    if (!this.schedule) return;
    const { odstep_min_s, odstep_max_s } = this.schedule;
    const seconds =
      odstep_min_s +
      Math.floor(this.random() * (odstep_max_s - odstep_min_s + 1));
    this.nextRandom = this.tick + seconds * TICKS_PER_SECOND;
  }

  step(player: RiderState) {
    this.tick++;
    const encounter = this.active;
    const officer = encounter?.officer;
    if (officer && !encounter.officerCleared) {
      const distance = distanceToLine(officer.lane, player.pos);
      const stopped =
        player.speed === 0 &&
        distance > 0 &&
        distance < 3 &&
        Math.abs(lateralOffset(officer.lane, player.pos)) <=
          officer.lane.width / 2;
      officer.stoppedTicks = stopped ? officer.stoppedTicks + 1 : 0;
      encounter.endsAt = this.tick + noticeTicks;
      if (officer.stoppedTicks >= TICKS_PER_SECOND) {
        officer.orders[officer.lane.id] = 'go';
        encounter.officerCleared = true;
      }
    }
    // A long-lived narrowing must not hold up the next scripted encounter.
    if (this.active?.street && this.pending.length && !this.notice)
      this.active.endsAt = this.tick;
    if (this.active && this.tick >= this.active.endsAt) {
      this.resetProps();
      this.active = undefined;
    }
    const next = this.pending[0];
    if (next && this.start(next.id, next.site, 'forced', player))
      this.pending.shift();
    if (
      this.schedule &&
      (!this.inMission || this.randomCount < this.schedule.limit_na_misje) &&
      !this.active &&
      this.pending.length === 0 &&
      this.tick >= this.nextRandom
    ) {
      this.nextRandom = this.tick + TICKS_PER_SECOND;
      if (player.mode === 'riding' && player.speed >= 1) this.draw(player);
    }
    this.moveProps(player);
  }

  private draw(player: RiderState) {
    const candidates = [];
    let total = 0;
    for (const id of eventIds) {
      if (forcedOnly.has(id)) continue;
      const site = eventSite(id, this.world, player, this.locked);
      const weight = site ? this.weight(eventRules[id], id) : 0;
      if (site && Number.isFinite(weight) && weight > 0) {
        total += weight;
        candidates.push({ id, site, weight });
      }
    }
    let draw = this.random() * total;
    for (const { id, site, weight } of candidates) {
      draw -= weight;
      if (draw < 0) {
        if (this.start(id, site, 'random', player)) {
          this.randomCount++;
          this.scheduleDraw();
        }
        break;
      }
    }
  }

  private start(
    id: TrafficEventId,
    site: Site,
    source: Encounter['source'],
    player: RiderState,
  ) {
    if (
      this.active ||
      (site.type === 'route' &&
        !this.routes.startEventRoute(site.route, site.distance, player))
    )
      return false;
    if (
      id === 'rowerzysta_pod_prad' &&
      site.type === 'prop' &&
      this.roadUsers.some(
        (other) =>
          this.present(other) &&
          site.path.obstacleAhead(0, other.pos, 1.3) < 0.2,
      )
    )
      return false;
    const street =
      site.type === 'works' || site.type === 'carriage' || site.type === 'birds'
        ? site
        : undefined;
    if (street && street.type !== 'birds') {
      const body = this.blocker;
      body.id = id;
      body.warned = false;
      body.speed = 0;
      body.heading = street.path.place(0, body.pos);
      // A queued request may be starting after the rider has reached its site.
      if (
        Math.hypot(body.pos.x - player.pos.x, body.pos.y - player.pos.y) < 3.5
      )
        return false;
      if (
        this.roadUsers.some(
          (other) => this.present(other) && footprintsOverlap(body, other, 0.3),
        )
      )
        return false;
    }
    const index = propIds.indexOf(id as PropId);
    if (index !== -1) {
      const prop = this.props[index]!;
      prop.active = true;
      prop.distance = 0;
      if (street) {
        prop.path = street.path;
        prop.heading = street.path.place(0, prop);
        if (street.type === 'works') {
          Object.assign(this.prop('A-14'), street.sign, {
            active: true,
            heading: prop.heading,
          });
        } else if (street.type === 'birds') {
          Object.assign(this.flock.pos, street.path.start);
          this.flock.warned = false;
          const peacock = this.random() < 0.25;
          prop.active = !peacock;
          this.prop('peacock').active = peacock;
          this.prop('pigeon-left').active = this.prop('pigeon-right').active =
            !peacock;
          this.placeBirds(street.path, 0);
        }
      } else if (site.type === 'prop') {
        prop.path = site.path;
        this.movingHazards[index === 0 ? 0 : 1]!.warned = false;
        prop.heading = site.path.place(0, prop);
      } else if (site.type === 'door') {
        prop.x = site.pos.x;
        prop.y = site.pos.y;
        prop.direction = site.heading;
        prop.heading = site.heading - Math.PI / 2;
      }
    }
    this.active = {
      id,
      messageKey: site.type === 'notice' ? site.messageKey : undefined,
      source,
      startedAt: this.tick,
      street,
      endsAt:
        this.tick +
        (street?.type === 'works'
          ? 60 * TICKS_PER_SECOND
          : street?.type === 'carriage'
            ? 10 * TICKS_PER_SECOND
            : noticeTicks),
      officer:
        site.type === 'officer'
          ? {
              lane: site.lane,
              stoppedTicks: 0,
              orders: { [site.lane.id]: 'stop' },
            }
          : undefined,
    };
    return true;
  }

  private prop(id: PropId) {
    return this.props[propIds.indexOf(id)]!;
  }

  private present(other: AgentState) {
    return !('active' in other) || other.active;
  }

  private placeBirds(path: RoadPath, flight: number) {
    const { x, y } = path.start;
    const { direction, heading } = path.segments[0]!;
    const place = (id: PropId, forward: number, side: number) => {
      const bird = this.prop(id);
      bird.x = x + direction.x * forward - direction.y * side;
      bird.y = y + direction.y * forward + direction.x * side;
      bird.heading = heading;
    };
    place('peacock', flight, flight * 3);
    place('ptaki_na_sciezce', flight * 3, -flight * 3);
    place('pigeon-left', 0.45 + flight, -0.5 - flight * 4);
    place('pigeon-right', 0.25 + flight * 2, 0.54 + flight * 4);
  }

  private moveStreet(
    encounter: Encounter,
    site: StreetSite,
    player: RiderState,
  ) {
    const { path } = site;
    if (site.type === 'birds') {
      const gap = Math.hypot(
        player.pos.x - path.start.x,
        player.pos.y - path.start.y,
      );
      if (encounter.flightAt === undefined) {
        if (
          gap <= this.flock.contactRadius ||
          (gap < 5 && player.speed <= 2.2) ||
          this.tick >= encounter.endsAt - TICKS_PER_SECOND
        )
          encounter.flightAt = this.tick;
        // Keep contact visible to MAN-08 on the departure tick only.
        this.hazards.push(this.flock);
      }
      if (encounter.flightAt !== undefined) {
        this.placeBirds(
          path,
          (this.tick - encounter.flightAt) / TICKS_PER_SECOND,
        );
        encounter.endsAt = encounter.flightAt + TICKS_PER_SECOND;
      }
      return;
    }
    const body = this.blocker;
    if (site.type === 'works') site.detour.advance(player.pos);
    else {
      const prop = this.prop('dorozka');
      const footprint = trafficFootprints.car;
      let gap = path.obstacleAhead(
        prop.distance,
        player.pos,
        0.25,
        footprint,
        0,
        trafficFootprints.cyclist,
        player.heading,
      );
      for (const other of this.roadUsers) {
        if (this.present(other))
          gap = Math.min(
            gap,
            path.obstacleAhead(
              prop.distance,
              other.pos,
              0.25,
              footprint,
              0,
              agentFootprint(other),
              other.heading,
            ),
          );
      }
      const step = Math.min(
        1.5 / TICKS_PER_SECOND,
        gap,
        path.length - prop.distance,
      );
      prop.distance += step;
      body.speed = step * TICKS_PER_SECOND;
      path.place(prop.distance, body.pos);
      prop.x = body.pos.x;
      prop.y = body.pos.y;
    }
    this.hazards.push(body);
  }

  private moveProps(player: RiderState) {
    const door = this.active;
    if (door?.id === 'drzwi_auta') {
      const prop = this.props[1]!;
      const remaining = door.endsAt - this.tick;
      const open = Math.min(1, (noticeTicks - remaining) / 30, remaining / 30);
      prop.heading = prop.direction - ((1 - open) * Math.PI) / 2;
    }
    this.hazards.length = 0;
    if (this.active?.street)
      this.moveStreet(this.active, this.active.street, player);
    for (
      let hazardIndex = 0;
      hazardIndex < this.movingHazards.length;
      hazardIndex++
    ) {
      const index = hazardIndex * 2;
      const prop = this.props[index]!;
      if (!prop.active) continue;
      const path = prop.path!;
      let gap = path.obstacleAhead(prop.distance, player.pos, 0.9);
      if (index === 2)
        for (const other of this.roadUsers)
          if (this.present(other))
            gap = Math.min(
              gap,
              path.obstacleAhead(prop.distance, other.pos, 1.3),
            );
      const distance = Math.min(
        path.length - prop.distance,
        gap,
        (index === 0 ? 4 : 2.5) / TICKS_PER_SECOND,
      );
      prop.distance += distance;
      prop.heading = path.place(prop.distance, prop);
      const hazard = this.movingHazards[hazardIndex]!;
      hazard.pos.x = prop.x;
      hazard.pos.y = prop.y;
      hazard.heading = prop.heading;
      hazard.speed = distance * TICKS_PER_SECOND;
      this.hazards.push(hazard);
      if (index === 2) {
        this.cyclist.pos.x = prop.x;
        this.cyclist.pos.y = prop.y;
        this.cyclist.heading = hazard.heading;
        this.cyclist.speed = hazard.speed;
      }
    }
  }
}
