import { readFileSync } from 'node:fs';
import type { MissionDefinition } from '../../src/content/missions';
import { readContent } from '../../tools/content';
import { missionEnvironment } from '../../src/gameplay/missionEnvironment';
import { MissionRace } from '../../src/gameplay/MissionRace';
import { parts } from '../../src/gameplay/garage/Inspection';
import { MissionSystem } from '../../src/gameplay/MissionSystem';
import { TrafficEvents } from '../../src/gameplay/TrafficEvents';
import {
  BRAKE_DECELERATION,
  FIXED_STEP,
  stepRider,
  type Obstacle,
  type Rider,
} from '../../src/gameplay/bicycle';
import { lightsRequired } from '../../src/rules/detectors/MSC-04';
import { RuleEngine } from '../../src/rules/RuleEngine';
import { IntersectionManager } from '../../src/rules/priority/IntersectionManager';
import {
  TICKS_PER_SECOND,
  type RiderState,
  type EnvState,
  type Verdict,
} from '../../src/rules/types';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { TrafficParticipants } from '../../src/sim/TrafficParticipants';
import {
  createTrafficObstacles,
  placeTrafficObstacles,
} from '../../src/gameplay/trafficObstacles';
import { approachWaypoint, type Waypoint } from './warsaw-routes';

export const missionContent = await readContent();

interface TiledMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: {
    name: string;
    objects?: (Omit<Obstacle, 'kind'> & {
      properties?: { name: string; value: unknown }[];
    })[];
  }[];
}

function crossingRedWithTime(
  world: WorldModel,
  id: string,
  at: number,
  env: EnvState,
) {
  const crossing = world.crossings.find((entry) => entry.id === id)!;
  return (
    world.crossingPhase(crossing, at, env) === 'red' &&
    (world.crossingCountdown(crossing, at, env) ?? 0) >= 4
  );
}

function mainRedWithTime(
  world: WorldModel,
  id: string,
  at: number,
  env: EnvState,
) {
  const lane = world.getLane(id)!;
  return (
    world.phase(lane, at, env) === 'red' &&
    (world.signalCountdown(lane, 'S-1', at, env) ?? 0) >= 4
  );
}

export function runMissionRoute(
  missionOrId: string | MissionDefinition,
  route: readonly Waypoint[],
  afterViolation?: readonly Waypoint[],
  stopOnRewind = false,
  seed?: number,
) {
  const definition =
    typeof missionOrId === 'string'
      ? missionContent.misje.find((mission) => mission.id === missionOrId)!
      : missionOrId;
  const { id } = definition;
  const map = JSON.parse(
    readFileSync(`maps/${definition.mapa ?? definition.miasto}.tmj`, 'utf8'),
  ) as TiledMap;
  const settings = missionContent.balans;
  const world = new WorldModel(map, settings.silnik.kafel_m);
  const scale = world.metersPerPixel;
  const manager = new IntersectionManager(world);
  const traffic = new TrafficParticipants(
    world,
    manager,
    settings.silnik,
    seed,
    definition.ruch_ai === false ? 'mission-only' : 'scheduled',
  );
  const mission = new MissionSystem(
    definition,
    world,
    settings,
    definition.wyscig &&
      new MissionRace(
        definition.wyscig.trasa_rywala,
        definition,
        world,
        missionContent,
      ),
  );
  const events = new TrafficEvents(
    world,
    traffic,
    seed,
    undefined,
    definition.ruch_ai === false ? undefined : settings.zdarzenia_losowe,
    traffic.road.agents,
    true,
    [],
    mission.walkingZone,
  );
  if (mission.inspection) {
    for (const part of parts)
      mission.inspection.inspect(
        part,
        mission.inspection.status(part) === 'fault' ? 'repair' : 'leave',
      );
    mission.finishInspection();
  }
  let engine = new RuleEngine(world, missionContent, manager);
  const rider: Rider = {
    x: mission.start.x / scale,
    y: mission.start.y / scale,
    heading: mission.start.heading,
    speed: 0,
    walking: false,
  };
  const player: RiderState = {
    id: 'player',
    pos: { ...mission.start },
    heading: rider.heading,
    speed: 0,
    mode: 'riding',
    signal: 'none',
    ageBand: '10to15',
    helmet: { worn: true, fastened: definition.start.kask_zapiety ?? true },
    lights: { front: false, rear: false },
    shoulderCheck: { lastLeftAt: -Infinity },
  };
  const env = missionEnvironment(world, definition);
  const tuning = {
    world,
    brakeForce: BRAKE_DECELERATION * settings.silnik.przyczepnosc[env.weather],
  };
  if (!mission.preparingBike && lightsRequired(env))
    player.lights!.front = player.lights!.rear = true;
  const obstacles: Obstacle[] = map.layers.flatMap(({ name, objects }) =>
    name === 'blocks' || name === 'collisions'
      ? (objects ?? []).map((box) => ({
          ...box,
          kind:
            name === 'blocks' ||
            box.properties?.some(
              ({ name, value }) =>
                name === 'kind' && (value === 'wall' || value === 'water'),
            )
              ? 'wall'
              : 'curb',
        }))
      : [],
  );
  for (const car of world.parkedCars)
    obstacles.push({
      x: car.x / scale,
      y: car.y / scale,
      width: car.width / scale,
      height: car.height / scale,
      kind: 'wall',
    });
  const chase = mission.chase ? [mission.chase.rider] : [];
  const dynamic = [...traffic.road.agents, ...traffic.routed, ...chase].map(
    (agent) => ({
      agent,
      parts: createTrafficObstacles(agent, scale),
    }),
  );
  obstacles.push(...dynamic.flatMap(({ parts }) => parts));
  const verdicts: Verdict[] = [];
  const fired: string[] = [];
  const seenAgents = new Set<string>();
  const observe = () => engine.onVerdict((verdict) => verdicts.push(verdict));
  observe();
  let resumed = false;
  let attempt = 0;
  let waited = 0;
  let collision = false;
  let prepTicks = 0;
  let tramStopped = false;
  const foundCollectibles = new Set<string>();
  for (let tick = 0; tick < 310 * TICKS_PER_SECOND && !mission.result; tick++) {
    const point = route[attempt];
    if (point?.walking !== undefined && rider.speed === 0)
      rider.walking = point.walking;
    player.mode = rider.walking ? 'walking_bike' : 'riding';
    const preparing = mission.preparingBike;
    const drive =
      point && !preparing
        ? approachWaypoint(
            rider,
            point,
            definition.przesylka?.delikatna && point.maxInput !== 1,
          )
        : {
            x: 0,
            y: 0,
            brake: true,
            arrived: false,
            scheme: 'simple' as const,
          };
    if (preparing) {
      if (++prepTicks === 10) player.helmet.fastened = true;
      if (prepTicks === 30) player.lights!.front = player.lights!.rear = true;
      if (prepTicks === 40 && mission.preparingVest)
        player.reflectiveVest = true;
    }
    if (point?.helmet !== undefined) player.helmet.fastened = point.helmet;
    if (point?.lights !== undefined)
      player.lights!.front = player.lights!.rear = point.lights;
    player.signal = point?.signal ?? 'none';
    if (point?.look) player.shoulderCheck!.lastLeftAt = engine.at;
    for (const { agent, parts } of dynamic)
      placeTrafficObstacles(parts, agent, scale);
    collision =
      Boolean(
        stepRider(
          rider,
          drive,
          obstacles,
          map.width * map.tilewidth,
          map.height * map.tileheight,
          FIXED_STEP,
          rider.walking ? undefined : tuning,
        ),
      ) || collision;
    player.pos.x = rider.x * scale;
    player.pos.y = rider.y * scale;
    player.speed = rider.speed * scale;
    player.heading = rider.heading;
    events.step(player);
    env.officerOrders = events.officerOrders;
    traffic.step(env, player);
    const active = [
      ...traffic.road.agents,
      ...traffic.routed.filter(({ active }) => active),
      ...chase,
    ];
    for (const { id } of active) seenAgents.add(id);
    verdicts.length = 0;
    mission.chase?.step(player.pos, active, mission.elapsedSeconds, env);
    engine.step(player, active, env, events.hazards);
    const collectible = mission.collectibleTarget;
    if (collectible && rider.walking) {
      const area = world.collectibles.get(collectible)!;
      if (
        Math.hypot(area.x - player.pos.x, area.y - player.pos.y) <=
        16 * scale
      )
        foundCollectibles.add(collectible);
    }
    const effects = mission.step(
      player.pos,
      verdicts,
      (forced, area) => events.force(forced, area, player),
      () => events.hasPendingForced,
      {
        helmet: player.helmet.fastened,
        lights: player.lights!.front && player.lights!.rear,
        vest: player.reflectiveVest,
      },
      player.speed,
      false,
      collectible !== undefined && foundCollectibles.has(collectible),
      false,
      rider.walking,
    );
    fired.push(...(effects?.events?.map(({ typ }) => typ) ?? []));
    if (effects?.respawn) {
      if (
        afterViolation &&
        !resumed &&
        verdicts.some(({ kind }) => kind === 'major')
      ) {
        resumed = true;
        route = afterViolation;
        attempt = 0;
        waited = 0;
        Object.assign(rider, {
          x: effects.respawn.x / scale,
          y: effects.respawn.y / scale,
          speed: 0,
          walking: false,
          heading: effects.respawn.heading,
        });
        engine = engine.afterCheckpoint();
        observe();
        continue;
      }
      if (stopOnRewind) break;
      throw new Error(
        `${id} rewound at ${rider.x.toFixed(0)},${rider.y.toFixed(0)} after ${mission.elapsedSeconds}s: ${JSON.stringify(engine.recent)}`,
      );
    }
    const tramAtStop = active.some(
      ({ kind, stopId }) => kind === 'tram' && stopId,
    );
    tramStopped ||= tramAtStop;
    if (
      point &&
      !preparing &&
      ((drive.arrived && rider.speed === 0) ||
        (point.coast &&
          Math.hypot(point.x - rider.x, point.y - rider.y) < 11)) &&
      (point.until !== 'driveway-stop' || engine.drivewayStopReady) &&
      (point.until !== 'signaled' || engine.signalReady) &&
      (!point.crossingGreen ||
        world.crossingAllowsEntry(
          world.crossings.find(({ id }) => id === point.crossingGreen)!,
          engine.at,
          env,
        )) &&
      (!point.crossingRed ||
        crossingRedWithTime(world, point.crossingRed, engine.at, env)) &&
      (!point.mainRed ||
        mainRedWithTime(world, point.mainRed, engine.at, env)) &&
      (!point.mainGreen ||
        world.phase(world.getLane(point.mainGreen)!, engine.at, env) ===
          'green') &&
      (!point.railOpen ||
        !world.railState(
          world.crossings.find(({ id }) => id === point.railOpen)!,
          engine.at,
          env,
        )?.flashing) &&
      (point.until !== 'officer-go' || events.notice?.officerCleared) &&
      (point.until !== 'traffic-ended' ||
        (fired.length > 0 && !events.notice)) &&
      (point.until !== 'bike-green' ||
        world.crossingAllowsEntry(
          world.crossings.find(({ id }) => id === 'pod-palacem-przejazd')!,
          engine.at,
          env,
        )) &&
      ((point.until !== 'main-east-red' && point.until !== 'main-east-green') ||
        world.phase(
          world.lanes.find(({ id }) => id === 'pod-palacem-E')!,
          engine.at,
          env,
        ) === (point.until === 'main-east-red' ? 'red' : 'green')) &&
      (point.until !== 'arrow' ||
        world.phase(
          world.lanes.find(({ id }) => id === 'pod-palacem-N')!,
          engine.at,
          env,
        ) === 'arrow') &&
      ((point.until !== 'rail-open' && point.until !== 'rail-closed') ||
        world.railState(
          world.crossings.find(
            ({ id }) => id === 'mokotow-przejazd-z-zaporami',
          )!,
          engine.at,
          env,
        )?.flashing ===
          (point.until === 'rail-closed')) &&
      (point.until !== 'rail-south-open' ||
        !world.railState(
          world.crossings.find(
            ({ id }) => id === 'mokotow-przejazd-bez-zapor',
          )!,
          engine.at,
          env,
        )?.flashing) &&
      (point.until !== 'tram-stopped' || tramAtStop) &&
      (point.until !== 'tram-cleared' || (tramStopped && !tramAtStop)) &&
      (point.answer === undefined || mission.pendingChoice) &&
      ++waited >= Math.max(1, (point.wait ?? 0) * TICKS_PER_SECOND)
    ) {
      if (point.photo) mission.photograph(player.pos, player.speed);
      if (point.answer !== undefined) mission.answerChoice(point.answer);
      attempt++;
      waited = 0;
    }
  }
  return {
    zones: world.zones,
    signs: world.signs,
    pedestrianPaths: world.trafficRoutes
      .filter(({ kind }) => kind === 'pedestrian')
      .map(({ id, path }) => ({ id, points: path.points })),
    props: events.props,
    mission,
    fired,
    seenAgents,
    collision,
    rider,
    target: mission.target?.area.id,
    verdicts: engine.recent,
    attempt,
  };
}
