import { collectionIds } from '../src/progression/collections.ts';
import { validateCollectionRoutes } from './collection-routes.ts';
import { textAt } from '../src/content/translation.ts';
import { streetEvents } from '../src/gameplay/StreetSites.ts';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { campaignCity } from '../src/content/missions.ts';
import { examRoute } from '../src/gameplay/exam/route.ts';
import type { GameContent } from '../src/content/schemas.ts';
import { MissionSystem } from '../src/gameplay/MissionSystem.ts';
import {
  eventRules,
  supportsForcedEvent,
  type TrafficEventId,
} from '../src/gameplay/TrafficEvents.ts';
import { WorldModel } from '../src/rules/world/WorldModel.ts';
import { checkSignPlaces } from './sign-places.ts';

export async function readMaps(root: string, metersPerTile: number) {
  const directory = resolve(root, 'maps');
  const worlds = new Map<string, WorldModel>();
  for (const file of await readdir(directory)) {
    if (!file.endsWith('.tmj')) continue;
    try {
      const world = new WorldModel(
        JSON.parse(await readFile(resolve(directory, file), 'utf8')),
        metersPerTile,
      );
      worlds.set(file.slice(0, -4), world);
    } catch (cause) {
      throw new Error(`Invalid Tiled map: ${file}`, { cause });
    }
  }
  return worlds;
}

// Probe actual starts, including narrow one-tile paths. A district name or
// road type alone does not establish a clear run or a legal alternate route.
export function availableStreetEvents(world: WorldModel) {
  return streetEvents.filter((id) =>
    world.zones.some((zone) => {
      if (
        id === 'ptaki_na_sciezce'
          ? zone.kind !== 'bike_path' && zone.kind !== 'shared_path'
          : zone.kind !== 'roadway' &&
            (id !== 'dorozka' || zone.kind !== 'living_zone')
      )
        return false;
      const tile = world.metersPerPixel * 32;
      for (let x = tile / 2; x < zone.width; x += tile)
        for (let y = tile / 2; y < zone.height; y += tile) {
          if (
            supportsForcedEvent(id, world, {
              id: zone.id,
              x: zone.x + x,
              y: zone.y + y,
              width: 0,
              height: 0,
            })
          )
            return true;
        }
      return false;
    }),
  );
}

export async function validateMaps(root: string, content: GameContent) {
  const worlds = await readMaps(root, content.balans.silnik.kafel_m);
  for (const { miasto, good } of content.wyzwania.tygodniowe) {
    const world = worlds.get(miasto);
    if (!world) throw new Error(`Missing challenge map: ${miasto}`);
    const available = {
      'GDZIE-06': world.crossings.some(
        (crossing) => crossing.kind === 'pedestrian',
      ),
      'ZNAK-STOP': world.lanes.some((lane) => lane.stopSign?.code === 'B-20'),
      'SYG-01': world.lanes.some((lane) => lane.mainSignal),
      // Only a passive crossing rewards a safe passage in RailwayDetector.
      'MSC-01': world.crossings.some((crossing) => crossing.rail?.passive),
      'MSC-02': world.tramStops.length > 0,
      'MSC-03': world.driveways.length > 0,
      'MSC-04': Number.isFinite(world.duskAt),
      'PIER-08': world.lanes.some(
        (lane) =>
          lane.priorityClass === 'roundabout_in' &&
          lane.stopSign?.code === 'A-7' &&
          !lane.mainSignal &&
          lane.intersection.lanes.some(
            (other) =>
              other.priorityClass === 'roundabout_ring' && !other.mainSignal,
          ),
      ),
      'PIER-10': world.crossings.some((crossing) => crossing.tramPlatform),
    };
    if (!available[good])
      throw new Error(`Map ${miasto}: unavailable weekly habit ${good}`);
  }
  for (const [map, world] of worlds)
    for (const { id, unlock } of world.districts) {
      if (!unlock) continue;
      if (
        !content.misje.some(
          (mission) =>
            mission.id === unlock.missionId &&
            (mission.mapa ?? mission.miasto) === map,
        )
      )
        throw new Error(
          `Map ${map}: unknown unlock mission for district ${id}`,
        );
    }
  const questionIds = new Set(content.pytania.pytania.map(({ id }) => id));
  for (const [map, world] of worlds)
    for (const item of world.collectibles.values())
      if (!questionIds.has(item.question))
        throw new Error(
          `Map ${map}: unknown question ${item.question} for ${item.id}`,
        );
  const translations: unknown = JSON.parse(
    await readFile(resolve(root, 'i18n/pl.json'), 'utf8'),
  );
  for (const [city, kind, ids] of [
    ['warszawa', 'mermaid', collectionIds.mermaids],
    ['wroclaw', 'gnome', collectionIds.gnomes],
  ] as const) {
    const world = worlds.get(city);
    if (
      !world ||
      world.collectibles.size !== ids.length ||
      ids.some((id) => world.collectibles.get(id)?.kind !== kind)
    )
      throw new Error(`Invalid collection: ${city}`);
    if (kind === 'mermaid')
      for (const id of ids) {
        const fact = textAt(translations, `driving.mermaidFacts.${id}`);
        if (!fact || fact.length > 140)
          throw new Error(`Invalid mermaid fact: ${id}`);
      }
    validateCollectionRoutes(city, world, content);
  }
  const signCodes = new Set(content.znaki.znaki.map(({ kod }) => kod));
  checkSignPlaces(worlds, [...signCodes]);
  const examRoutes = campaignCity.options.map((city) =>
    examRoute(city, content.balans.licencja),
  );
  const collectibleKinds = {
    zbierz_krasnala: 'gnome',
    zbierz_obwarzanka: 'obwarzanek',
    zbierz_bursztyn: 'bursztyn',
    zbierz_szyszke: 'szyszka',
    zbierz_rogala: 'rogal',
    zbierz_szpulke: 'szpulka',
    zbierz_swierk: 'swierk',
  } as const;
  for (const mission of [...content.misje, ...examRoutes]) {
    const map = mission.mapa ?? mission.miasto;
    const world = worlds.get(map);
    if (!world) throw new Error(`Mission ${mission.id}: unknown map ${map}`);
    new MissionSystem(mission, world, content.balans);
    for (const goal of mission.cele) {
      if (
        goal.typ === 'zbierz_krasnala' ||
        goal.typ === 'zbierz_obwarzanka' ||
        goal.typ === 'zbierz_bursztyn' ||
        goal.typ === 'zbierz_szyszke' ||
        goal.typ === 'zbierz_rogala' ||
        goal.typ === 'zbierz_szpulke' ||
        goal.typ === 'zbierz_swierk'
      ) {
        const kind = collectibleKinds[goal.typ];
        const item = world.collectibles.get(goal.poi);
        const poi = world.pois.get(goal.poi)!;
        if (
          item?.kind !== kind ||
          Math.hypot(item.x - poi.x, item.y - poi.y) > 1.5
        )
          throw new Error(
            `Mission ${mission.id}: missing ${kind} at ${goal.poi}`,
          );
      }
      if (goal.typ !== 'sfotografuj') continue;
      const photographed = [
        goal.znak,
        ...(goal.wabiki ?? []).map((d) => d.znak),
      ];
      for (const id of photographed) {
        const sign = world.signs.find((entry) => entry.id === id);
        if (!sign || !signCodes.has(sign.code))
          throw new Error(
            `Mission ${mission.id}: photographed sign ${id} is missing from the catalog`,
          );
      }
    }
    for (const { typ, przy, regula } of mission.zdarzenia_wymuszone) {
      const id = typ as TrafficEventId;
      const area =
        world.pois.get(przy) ??
        world.triggers.get(przy) ??
        world.zones.find(({ id }) => id === przy);
      if (
        !Object.hasOwn(eventRules, id) ||
        !(eventRules[id] as readonly string[]).includes(regula)
      )
        throw new Error(
          `Mission ${mission.id}: invalid event or rule ${typ}/${regula}`,
        );
      if (!area || !supportsForcedEvent(id, world, area))
        throw new Error(
          `Mission ${mission.id}: event ${typ} has no suitable site at ${przy}`,
        );
    }
  }
}
