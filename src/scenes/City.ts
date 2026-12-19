import collectionUrl from '../../assets/generated/collections-16.png?url';
import closeCollectionUrl from '../../assets/generated/collections-64.png?url';
import { collectionSize } from '../render/collectionFrames';
import streetUrl from '../../assets/generated/street-events.png?url';
import { streetFrameSize } from '../render/streetFrames';
import { Approach } from '../render/handlebar/Approach';
import { HandlebarCamera } from '../render/handlebar/HandlebarCamera';
import { startScene } from './startScene';
import { cacheAfterInstall } from '../platform/pwa';
import { showsLegend } from '../progression/reputation';
import { djComment, type DjRide } from '../progression/djComment';
import { recordingUrls } from '../audio/recordings';
import proceduralRoutes from 'virtual:procedural-routes';
import {
  DailyOrderGenerator,
  dailyRivalScoreLimit,
  orderSeed,
  type DailyOrder,
} from '../gameplay/procedural/orders';
import {
  storyStepKey,
  storyTemplates,
} from '../gameplay/procedural/storyTemplates';
import { localDay } from '../progression/mastery';
import {
  ContextHints,
  type ContextHint,
  type ControlCues,
} from '../gameplay/ContextHints';
import { CityTutorial } from './CityTutorial';
import type { TutorialStep } from '../gameplay/Tutorial';
import {
  examRideIntro,
  localizedVoiceLine,
  resultVoiceIds,
  ruleFeedbackLine,
  type VoiceLine,
  trainingSignHints,
  type voiceNoticeIds,
} from '../audio/voiceLines';
import { rankingSeed, RideEvidence } from '../rankings/evidence';
import { showBreakReminder } from '../ui/BreakReminder';
import { verdictHaptics } from '../platform/haptics';
import { CANVAS, Scene, GameObjects, Loader } from 'phaser';
import { drawMapDecorations } from '../render/MapDecorations';
import type { PalaceReflection } from '../render/LandmarkArt';
import type { TownHallGoats } from '../render/TownHallGoats';
import { Lamplighter } from '../render/Lamplighter';
import {
  lamplighterAt,
  lamplighterRoute,
  planLamplighter,
  unlitLamps,
  type LamplighterPlan,
  type LamplighterState,
} from '../gameplay/lamplighter';
import { DistrictGates } from '../render/DistrictGates';
import giewontUrl from '../../assets/generated/giewont.png?url';
import {
  defaultMap,
  defaultRideMap,
  isMap,
  mapUrls,
  type MapDownload,
  type MapId,
} from './cityMaps';
import blockWallsUrl from '../../assets/generated/walls.png?url';
import blockRoofsUrl from '../../assets/generated/roofs.png?url';
import roofDetailsUrl from '../../assets/generated/roof-details.png?url';
import propsUrl from '../../assets/generated/props.png?url';
import tilesUrl from '../../assets/generated/tiles.png?url';
import {
  BRAKE_DECELERATION,
  canRide,
  FIXED_STEP,
  METERS_PER_PIXEL,
  riddenMeters,
  stepRider,
  type Obstacle,
  type Rider,
  type WaterEntry,
} from '../gameplay/bicycle';
import {
  advanceWater,
  fallTicks,
  pickupRadius,
  planWaterFall,
  skipAfter,
  swimming,
  type WaterFrame,
} from '../gameplay/water';
import {
  createTrafficObstacles,
  placeTrafficObstacles,
} from '../gameplay/trafficObstacles';
import { Blocks, type Block } from '../render/Blocks';
import { viaductDecks } from '../render/viaductArt';
import { CityAtmosphere } from '../render/CityAtmosphere';
import { NightLighting, loadCityEffects } from '../render/NightLighting';
import { CityProps, readProps } from '../render/CityProps';
import { DailyClientSprites } from '../render/DailyClientSprites';
import { cullMapChunks, drawMapGround } from '../render/MapGround';
import { DrivingControls } from '../ui/DrivingControls';
import { readingFont } from '../core/fonts';
import { RivalArt } from '../render/RivalArt';
import { showError, translate, ui } from '../core/presentation';
import { showSignalCountdowns, type CampaignRide } from '../core/progressStore';

import { nearbyPhotoSubject, photoCenter } from '../gameplay/signPhoto';
import {
  campaignCompleted,
  type ExamResult,
  type ExamRide,
} from '../gameplay/exam/exam';
import { examRoute } from '../gameplay/exam/route';
import { aidApproach, trainingFirstAid } from '../gameplay/trainingFirstAid';
import { SchoolQuizEntrance } from '../gameplay/schoolQuiz';
import { quizPanel } from '../ui/QuizPanel';
import { MissionRace } from '../gameplay/MissionRace';
import {
  duskStartsAt,
  missionEnvironment,
  missionTime,
} from '../gameplay/missionEnvironment';
import {
  MissionSystem,
  reachedMissionPoint,
  type MissionResult,
  type MissionSpawn,
} from '../gameplay/MissionSystem';
import {
  canOpenPhone,
  legalOrderRide,
  missionLines,
  type MissionProgress,
} from '../gameplay/MissionProgress';
import {
  isCampaignCity,
  missionCity,
  type CampaignCity,
  type MissionCity,
  type PlayableCity,
} from '../content/missions';
import type { GameContent } from '../content/schemas';
import { RuleDebugOverlay } from '../render/RuleDebugOverlay';
import { TrainingRoad } from '../render/TrainingRoad';
import { ExhibitBoards } from '../render/ExhibitBoards';
import { IntersectionManager } from '../rules/priority/IntersectionManager';
import { RuleEngine } from '../rules/RuleEngine';
import { lightsRequired } from '../rules/detectors/MSC-04';
import type {
  AgentState,
  EnvState,
  RiderState,
  Vec2,
  Verdict,
} from '../rules/types';
import { TICKS_PER_SECOND } from '../rules/types';
import {
  boxCenter,
  contains,
  WorldModel,
  type PointOfInterest,
  sideVector,
  type Sign,
} from '../rules/world/WorldModel';
import { TrafficParticipants } from '../sim/TrafficParticipants';
import { CityCollectibles } from '../render/CityCollectibles';
import { drawCyclist, loadTrafficArt, TrafficArt } from '../render/TrafficArt';
import { RiderArt } from '../render/RiderArt';
import { pixelScroll } from '../render/pixelCamera';
import { audio } from '../audio/GameAudio';
import { CitySound } from '../audio/CitySound';
import { activeDialog, cancelDialog, gamepadMenu } from '../ui/KeyboardGamepad';
import { radioControls } from '../ui/AudioControls';
import { RuleFeedback } from '../ui/RuleFeedback';
import { DrivingHud } from '../ui/DrivingHud';
import { hintKey } from '../ui/ControlHint';
import { GoalArrow } from '../ui/GoalArrow';
import { showGarage } from '../ui/Garage';
import { Minimap } from '../ui/Minimap';
import { PhoneMap } from '../ui/PhoneMap';
import { showMinimap, showPhoneMap } from '../gameplay/minimap';
import { ControlQuestionDialog } from '../ui/ControlQuestionDialog';
import { QuestionStop, safeQuestionStop } from '../gameplay/QuestionStop';
import { RoadAttention } from '../progression/RoadAttention';
import { SafetySeries } from '../progression/SafetySeries';
import { MissionHud } from '../ui/MissionHud';
import { MissionFailureDialog } from '../ui/MissionFailureDialog';
import { MissionResults } from '../ui/MissionResults';
import { MissionPhone, type PhoneStory } from '../ui/MissionPhone';
import { DialogueWindow } from '../ui/DialogueWindow';
import { companionDelay, emptyEscort, stepEscort } from '../gameplay/escort';
import { ReplayBuffer, type ReplayFrame } from '../gameplay/ReplayBuffer';
import { GloryReplay, type GloryClip } from '../gameplay/GloryReplay';
import {
  TrafficEvents,
  propIds,
  solidPropIds,
} from '../gameplay/TrafficEvents';
import { ReplayDialog } from '../ui/ReplayDialog';
import { MissionReplays, type Moment } from '../gameplay/MissionReplays';
import { EventArt } from '../render/EventArt';
import { ReplayHighlight } from '../render/ReplayHighlight';
import type {
  ForcedMissionEvent,
  MissionDefinition,
} from '../content/missions';
import type { Box } from '../rules/world/WorldModel';

const standardDrivingZoom = 0.75;
const noControlCues: ControlCues = { lights: false, dismount: false };
const nativeCanvasZoomArea = 640 * 432;

type RidePose = Omit<CampaignRide, 'after' | 'map'>;
export type Ride = {
  missionId?: string;
  map?: string;
  city?: PlayableCity;
  examRide?: ExamRide;
  freeRide?: boolean;
  dailyOrder?: DailyOrder;
  tutorial?: TutorialStep;
  guidedAfter?: string;
  pose?: RidePose;
  scheme?: DrivingControls['scheme'];
  briefed?: boolean;
};

class DownloadingTilemap extends Loader.FileTypes.TilemapJSONFile {
  constructor(
    loader: Loader.LoaderPlugin,
    private readonly download: MapDownload,
  ) {
    super(loader, download.id, mapUrls[download.id]);
  }

  override load() {
    // Let Phaser load the atlases while the already-started map request finishes.
    void this.download.data.then((map) => {
      if (!this.loader?.inflight?.contains(this)) return;
      if (map) {
        this.data = map;
        this.state = Loader.FILE_POPULATED;
      }
      this.loader.nextFile(this, map !== undefined);
    });
  }
}

/** Numer przejazdu misji w tej sesji: ziarno komentarza DJ-a po misji. */
const djRides = new Map<string, number>();

export class City extends Scene {
  private readonly environment: EnvState = {
    time: 'day',
    weather: 'clear',
    visibilityLow: false,
  };
  private readonly renderEnvironment = { ...this.environment };
  private readonly graphics = { lite: false, rain: false };
  private readonly mobile = matchMedia('(any-pointer: coarse)').matches;
  private autoLite = this.mobile && navigator.hardwareConcurrency <= 4;
  private measuredFrames = 0;
  private slowFrames = 0;
  private ready = false;
  private rider!: Rider;
  private readonly cameraFocus = { x: 0, y: 0 };
  private readonly ridingTuning = {
    brakeForce: BRAKE_DECELERATION,
    world: undefined as WorldModel | undefined,
    agents: [] as AgentState[],
  };
  private riderArt!: RiderArt;
  private controls!: DrivingControls;
  private blocks!: Blocks;
  private readonly approach = new Approach();
  private handlebarIntroduced = false;
  private handlebar?: HandlebarCamera;
  private createHandlebar?: () => HandlebarCamera;
  private props!: CityProps;
  private lighting!: NightLighting;
  private atmosphere!: CityAtmosphere;
  private hud!: DrivingHud;
  private obstacles: Obstacle[] = [];
  private water?: WaterFrame;
  private waterAt = 0;
  private skipWater = false;
  private worldWidth = 0;
  private worldHeight = 0;
  private spawn = { x: 512, y: 1024, heading: -Math.PI / 2 };
  private hudAt = 0;
  private world!: WorldModel;
  private rules!: RuleEngine;
  private stopListeningForVerdicts?: () => void;
  private intersectionManager!: IntersectionManager;
  private traffic!: TrafficParticipants;
  private citySound!: CitySound;
  private townHallGoats?: TownHallGoats;
  /** Ostrów Tumski lamplighter (#336): lights the gas lamps on his route at dusk. */
  private lamplighter?: {
    plan: LamplighterPlan;
    art: Lamplighter;
    state: LamplighterState;
    dark: Set<number>;
  };
  private previewNightSince?: number;
  private palaceReflection?: PalaceReflection;
  private sirenArt!: GameObjects.Graphics;
  private readonly activeAgents: AgentState[] = [];
  private agents!: readonly (AgentState & { active?: boolean })[];
  private actorObstacles!: Obstacle[][];
  private actors!: TrafficArt[];
  private collectibles?: CityCollectibles;
  private askedCollectible?: string;
  private road!: TrainingRoad;
  private debug!: RuleDebugOverlay;
  private feedback!: RuleFeedback;
  private trainingSigns: Sign[] = [];
  private contextHints!: ContextHints;
  private contextHint?: ContextHint;
  private readonly controlCues: ControlCues = {
    lights: false,
    dismount: false,
  };
  private content!: GameContent;
  private progress!: MissionProgress;
  private mapChunks: GameObjects.Image[] = [];
  private ground?: ReturnType<typeof drawMapGround>;
  private mission?: MissionSystem;
  private firstAid?: { exercise: MissionSystem; area: Box };
  private school?: SchoolQuizEntrance;
  private schoolQuiz?: ReturnType<typeof quizPanel>;
  private schoolMarker?: GameObjects.Graphics;
  private minimap?: Minimap;
  private phoneMap?: PhoneMap;
  private campaignArrow?: GoalArrow;
  private detourArrow?: GoalArrow;
  private campaignPanel?: HTMLElement;
  private campaignTarget?: {
    mission: MissionDefinition;
    point: PointOfInterest;
    center: Vec2;
    offered: boolean;
  };
  private tutorial?: CityTutorial;
  private tutorialMarker?: GameObjects.Graphics;
  private series!: SafetySeries;
  private attention!: RoadAttention;
  private readonly questionStop = new QuestionStop();
  private garage?: HTMLDialogElement;
  private questionDialog!: ControlQuestionDialog;
  private city!: PlayableCity;
  private mapId!: MapId;
  private cachedMap?: MapId;
  private definition?: MissionDefinition;
  private districtGates?: DistrictGates;
  private examRide?: ExamRide;
  private freeRidePoints = 0;
  private rankingRide?: RideEvidence;
  private rankingCity?: MissionCity;
  private resultPresented = false;
  private results?: MissionResults;
  private failureDialog?: MissionFailureDialog;
  private readonly missionVerdictBatches: Verdict[][] = [];
  private glory?: GloryReplay;
  private gloryClip?: GloryClip;
  private resultsElapsed?: number;
  private masteryAtStart = new Map<string, number>();
  private readonly compactResults = matchMedia('(max-width: 760px)');
  private shortcutApproach?: Box;
  private chaseLabel?: GameObjects.Text;
  private rivalArt?: RivalArt;
  private escort = emptyEscort;
  private companions: GameObjects.Image[] = [];
  private phone!: MissionPhone;
  private freeRide = false;
  private dailyOrder?: DailyOrder;
  private dailyClientSprites?: DailyClientSprites;
  private dailyOffers: readonly DailyOrder[] = [];
  private phoneStory?: PhoneStory;
  private readonly dailyGenerators = new Map<
    MissionCity,
    DailyOrderGenerator
  >();
  private dialogue!: DialogueWindow;
  private phoneFeedback!: VoiceLine;
  private missionHud?: MissionHud;
  private missionHudAt = -Infinity;
  private photoPending = false;
  private breakMinutes: number | null = null;
  private missionMarker?: GameObjects.Graphics;
  private displayedTarget?: MissionSystem['target'];
  private missionInterrupted = false;
  private checkpointHint?: string;
  private replay!: ReplayBuffer;
  private replayDialog!: ReplayDialog;
  private highlight!: ReplayHighlight;
  private eventArt!: EventArt;
  private trafficEvents!: TrafficEvents;
  private eventObstacles!: Obstacle[];
  private replays!: MissionReplays;
  private review?: {
    moment: Moment;
    playback?: number;
    index: number;
  };
  private readonly reducedMotion = matchMedia(
    '(prefers-reduced-motion: reduce)',
  );
  private readonly startForced = (event: ForcedMissionEvent, area: Box) =>
    this.trafficEvents.force(event, area, this.rulesRider);
  private readonly forcedPending = () => this.trafficEvents.hasPendingForced;
  private readonly flushProgress = () => {
    void this.progress.store.flush();
  };
  private readonly tickVerdicts: Verdict[] = [];
  private readonly rulesRider: RiderState = {
    id: 'player',
    pos: { x: 0, y: 0 },
    heading: 0,
    speed: 0,
    mode: 'riding',
    ageBand: '10to15',
    signal: 'none',
    helmet: { worn: true, fastened: true },
    shoulderCheck: { lastLeftAt: -Infinity },
    lights: { front: false, rear: false },
  };
  constructor() {
    super('City');
  }
  private mapDownload?: MapDownload;

  init(data: Ride & { mapDownload?: MapDownload }) {
    const { missionId, map, city, examRide, dailyOrder, tutorial } = data;
    this.mapDownload = data.mapDownload;
    delete data.mapDownload;
    this.ready = false;
    this.content = this.registry.get('content') as GameContent;
    this.progress = this.registry.get('missionProgress') as MissionProgress;
    this.city = examRide?.city ?? city ?? this.progress.selectedCity;
    if (!tutorial) this.progress.milestones(this.content);
    this.definition = examRide
      ? examRoute(examRide.city, this.content.balans.licencja)
      : (dailyOrder?.definition ??
        this.availableOrders().find(({ id }) => id === missionId));
    const mapId =
      this.definition?.mapa ??
      this.definition?.miasto ??
      map ??
      defaultRideMap(this.city);
    if (!isMap(mapId)) throw new Error(`Unknown ride map: ${mapId}`);
    this.mapId = mapId;
  }

  preload() {
    const mapId = this.mapId;
    const download = this.mapDownload;
    this.mapDownload = undefined;
    if (!this.cache.tilemap.exists(mapId)) {
      const url = mapUrls[mapId];
      const early = download?.id === mapId ? download : undefined;
      if (early) this.load.addFile(new DownloadingTilemap(this.load, early));
      else this.load.tilemapTiledJSON(mapId, url);
      if (
        mapId !== defaultMap &&
        (early?.startedWithoutWorker ?? !navigator.serviceWorker?.controller)
      )
        cacheAfterInstall([url]);
    }
    for (const [key, url] of [
      ['training', tilesUrl],
      ['collections-close', closeCollectionUrl],
      ['block-walls', blockWallsUrl],
      ['block-roofs', blockRoofsUrl],
      ['roof-details', roofDetailsUrl],
    ] as const)
      if (!this.textures.exists(key)) this.load.image(key, url);
    if (!this.textures.exists('collections'))
      this.load.spritesheet('collections', collectionUrl, {
        frameWidth: collectionSize,
        frameHeight: collectionSize,
      });
    if (!this.textures.exists('street-events'))
      this.load.spritesheet('street-events', streetUrl, {
        frameWidth: streetFrameSize,
        frameHeight: streetFrameSize,
      });
    if (!this.textures.exists('props'))
      this.load.spritesheet('props', propsUrl, {
        frameWidth: 48,
        frameHeight: 48,
      });
    if (mapId === 'zakopane' && !this.textures.exists('zakopane-giewont'))
      this.load.image('zakopane-giewont', giewontUrl);
    loadTrafficArt(this);
    loadCityEffects(this);
    const onError = ({ key }: { key: string }) => {
      if (key !== mapId) showError(key);
    };
    this.load.on('loaderror', onError);
    this.load.once('complete', () => this.load.off('loaderror', onError));
  }

  create({
    examRide,
    freeRide = false,
    dailyOrder,
    tutorial,
    guidedAfter,
    pose,
    briefed,
    scheme,
  }: Ride) {
    const mapId = this.mapId;
    const definition = this.definition;
    const previous = this.cachedMap;
    if (previous && previous !== mapId) {
      // Keep textures for same-map restarts. Map-owned keys begin with the map ID.
      this.cache.tilemap.remove(previous);
      const prefix = `${previous}-`;
      for (const key of this.textures.getTextureKeys())
        if (key.startsWith(prefix)) this.textures.remove(key);
    }
    this.cachedMap = mapId;
    const cached = this.cache.tilemap.get(mapId) as
      { data: unknown } | undefined;
    if (!cached) {
      this.scene.start('MainMenu', { mapUnavailable: mapId });
      return;
    }
    this.freeRide = freeRide;
    this.campaignArrow = undefined;
    this.campaignPanel = undefined;
    this.campaignTarget = undefined;
    this.dailyOrder = dailyOrder;
    this.dailyOffers = [];
    this.phoneStory = undefined;
    this.examRide = examRide;
    this.sys.settings.data = {};
    this.obstacles = [];
    this.water = undefined;
    this.progress.store.rideTempo.reset();
    this.hudAt = 0;
    this.breakMinutes = this.progress.breakMinutes(
      this.content.balans.zdrowe_granie,
    );
    this.photoPending = false;
    this.askedCollectible = undefined;
    if (!tutorial)
      this.progress.store.prepareRide(this.content.przepisy.przepisy);
    if (
      !this.series ||
      (!examRide && (definition || this.mission || guidedAfter))
    ) {
      this.series = new SafetySeries(
        this.content.balans.combo,
        0,
        this.progress.longestSeries,
      );
      this.attention = new RoadAttention(
        this.content.balans.uwaga_drogowki,
        this.content.pytania.pytania,
        Boolean(definition),
      );
    }
    this.resultPresented = false;
    this.failureDialog =
      this.results =
      this.gloryClip =
      this.resultsElapsed =
        undefined;
    this.rankingCity =
      mapId === 'warszawa' || mapId === 'wroclaw' ? mapId : undefined;
    if (guidedAfter) this.rankingRide = undefined;
    else this.startRankingRide(Boolean(definition));
    const rankingSeed = this.rankingRide?.seed;
    this.world = new WorldModel(
      cached.data,
      this.content.balans.silnik.kafel_m,
    );
    this.districtGates =
      dailyOrder?.seasonWeek === undefined &&
      this.world.districts.some(({ unlock }) => unlock)
        ? new DistrictGates(this, this.world, this.obstacles)
        : undefined;
    this.districtGates?.update(this.progress.store.profile.completed);
    this.phoneFeedback = ruleFeedbackLine(
      'przepisy.MAN-11.feedback',
      this.content.przepisy.przepisy.find(({ id }) => id === 'MAN-11')!
        .feedback,
    );
    this.mission = definition ? this.createMission(definition) : undefined;
    Object.assign(this.environment, missionEnvironment(this.world, definition));
    Object.assign(this.renderEnvironment, this.environment);
    this.activeAgents.length = 0;
    this.ridingTuning.agents = this.activeAgents;
    this.ridingTuning.world = this.world;
    this.ridingTuning.brakeForce =
      BRAKE_DECELERATION *
      this.content.balans.silnik.przyczepnosc[this.environment.weather];
    const ambientTraffic = !tutorial && definition?.ruch_ai !== false;
    this.review = undefined;
    this.missionInterrupted = false;
    this.checkpointHint = undefined;
    this.missionHud = undefined;
    this.missionHudAt = -Infinity;
    this.missionMarker = undefined;
    this.schoolMarker = undefined;
    this.displayedTarget = undefined;
    this.rulesRider.helmet.fastened =
      definition?.start.kask_zapiety ?? pose?.helmet ?? true;
    this.intersectionManager = new IntersectionManager(this.world);
    this.traffic = new TrafficParticipants(
      this.world,
      this.intersectionManager,
      this.content.balans.silnik,
      rankingSeed,
      !ambientTraffic
        ? 'mission-only'
        : (mapId === 'wroclaw' ||
              mapId === 'krakow' ||
              mapId === 'gdansk' ||
              mapId === 'poznan' ||
              mapId === 'lodz' ||
              mapId === 'zakopane' ||
              mapId === 'wies') &&
            !definition
          ? 'ambient'
          : 'scheduled',
      this.environment.time,
    );
    this.trafficEvents = new TrafficEvents(
      this.world,
      this.traffic,
      rankingSeed,
      (rules) =>
        rules.reduce(
          (sum, ruleId) =>
            sum +
            this.progress.eventWeight(ruleId, this.content.balans.mastery),
          0,
        ) / rules.length,
      ambientTraffic ? this.content.balans.zdarzenia_losowe : undefined,
      [...this.traffic.road.agents, ...this.traffic.routed],
      Boolean(definition),
      this.world.districts.filter(
        ({ unlock }) =>
          unlock &&
          !this.progress.store.profile.completed.includes(unlock.missionId),
      ),
      this.mission?.walkingZone,
    );
    const tilemap = this.make.tilemap({ key: mapId });
    const scenery = drawMapDecorations(this, tilemap, mapId, definition?.id);
    this.citySound = new CitySound(
      this.world,
      scenery.peacocks,
      this.progress.store.profile.workshop,
    );
    this.townHallGoats = scenery.townHallGoats;
    this.palaceReflection = scenery.palaceReflection;
    this.townHallGoats?.draw(0, this.reducedEffects);
    this.worldWidth = tilemap.widthInPixels;
    this.worldHeight = tilemap.heightInPixels;
    this.road = new TrainingRoad(
      this,
      this.world,
      mapId !== defaultMap
        ? { key: mapId, width: this.worldWidth, height: this.worldHeight }
        : undefined,
    );
    new ExhibitBoards(this, this.world);
    const spawn = tilemap
      .getObjectLayer('spawns')
      ?.objects.find((o) => o.name === 'player');
    const heading = spawn?.properties?.find(
      (p: { name: string; value: unknown }) => p.name === 'heading',
    )?.value;
    this.spawn = {
      x: spawn?.x ?? 512,
      y: spawn?.y ?? 1024,
      heading: typeof heading === 'number' ? heading : -Math.PI / 2,
    };
    const buildings: Block[] = [];
    for (const obj of tilemap.getObjectLayer('blocks')?.objects ?? []) {
      const b = {
        x: obj.x ?? 0,
        y: obj.y ?? 0,
        width: obj.width ?? 0,
        height: obj.height ?? 0,
      };
      this.obstacles.push({ ...b, kind: 'wall' });
      const properties = obj.properties as
        { name: string; value: unknown }[] | undefined;
      const floors = Number(
        properties?.find((p) => p.name === 'height')?.value ?? 1,
      );
      const landmarkId = properties?.find(
        (p) => p.name === 'landmarkId',
      )?.value;
      buildings.push({
        ...b,
        floors,
        id: obj.name || String(obj.id),
        roof: properties?.find((p) => p.name === 'roof')?.value as
          string | undefined,
        wall: properties?.find((p) => p.name === 'wall')?.value as
          string | undefined,
        landmarkId: typeof landmarkId === 'string' ? landmarkId : undefined,
      });
    }
    // Viaduct decks hang over the road: drawn as blocks, never obstacles.
    buildings.push(
      ...viaductDecks(tilemap.getObjectLayer('map_decorations')?.objects ?? []),
    );
    for (const o of tilemap.getObjectLayer('collisions')?.objects ?? []) {
      const kind = o.properties?.find(
        (p: { name: string }) => p.name === 'kind',
      )?.value;
      const obstacle: Obstacle = {
        x: o.x ?? 0,
        y: o.y ?? 0,
        width: o.width ?? 0,
        height: o.height ?? 0,
        kind: kind === 'water' || kind === 'wall' ? kind : 'curb',
      };
      this.obstacles.push(obstacle);
    }
    for (const car of this.world.parkedCars) {
      const scale = 1 / this.world.metersPerPixel;
      this.obstacles.push({
        x: car.x * scale,
        y: car.y * scale,
        width: car.width * scale,
        height: car.height * scale,
        kind: 'wall',
      });
    }
    const props = readProps(tilemap.getObjectLayer('props')?.objects ?? []);
    this.ground = drawMapGround(
      this,
      tilemap,
      mapId,
      this.world,
      buildings,
      props,
      this.environment.weather === 'snow',
    );
    this.mapChunks = [
      ...this.ground.water,
      ...this.road.staticChunks,
      ...scenery.chunks,
    ];
    this.props = new CityProps(this, props);
    this.blocks = new Blocks(this, buildings, mapId, this.world);
    this.lighting = new NightLighting(this, this.props, scenery.neons);
    const lamplighter = lamplighterRoute(
      tilemap.getObjectLayer('map_decorations')?.objects ?? [],
    );
    if (lamplighter)
      this.lamplighter = {
        plan: planLamplighter(
          lamplighter,
          props.filter(({ kind }) => kind === 'lamp'),
        ),
        art: new Lamplighter(this),
        state: { x: 0, y: 0, heading: 0, pose: 'idle', lit: 0 },
        dark: new Set(),
      };
    this.atmosphere = new CityAtmosphere(this, this.blocks, props, (at) =>
      this.citySound.pigeon(at),
    );
    const chase = this.mission?.chase;
    this.agents = [
      ...this.traffic.road.agents,
      ...this.traffic.routed,
      ...(chase ? [chase.rider] : []),
      ...(this.traffic.coach ? [this.traffic.coach] : []),
    ];
    this.replay = new ReplayBuffer(this.agents.length, propIds.length);
    this.glory =
      this.mission && !examRide
        ? new GloryReplay(
            this.replay,
            this.content.balans.silnik.stop_predkosc_ms /
              this.world.metersPerPixel,
          )
        : undefined;
    this.rememberMastery();
    this.actorObstacles = this.agents.map((agent) =>
      createTrafficObstacles(agent, this.world.metersPerPixel),
    );
    this.eventObstacles = solidPropIds.map((id) => {
      if (id === 'roboty_drogowe' || id === 'dorozka') {
        return createTrafficObstacles(
          { id, kind: 'car', pos: { x: 0, y: 0 }, speed: 0, heading: 0 },
          this.world.metersPerPixel,
        )[0]!;
      }
      const size = id === 'rowerzysta_pod_prad' ? 16 : 10;
      return { x: -1000, y: -1000, width: size, height: size, kind: 'wall' };
    });
    this.obstacles.push(...this.actorObstacles.flat(), ...this.eventObstacles);
    const variants = {
      car: 0,
      bus: 0,
      tractor: 0,
      tram: 0,
      pedestrian: 0,
      cyclist: 0,
      escooter: 0,
      emergency: 0,
    };
    this.actors = this.agents.map(
      (agent) =>
        new TrafficArt(
          this,
          agent.kind,
          variants[agent.kind]++,
          mapId,
          agent.cycleBody,
          agent === chase?.rider,
          agent === this.traffic.coach ? this.world.metersPerPixel : undefined,
        ),
    );
    this.chaseLabel = chase
      ? this.add
          .text(0, 0, translate(`dialogi.postacie.${chase.goal.postac}`), {
            color: '#ffcd75',
            fontFamily: readingFont,
            fontSize: '20px',
            padding: { x: 4, y: 1 },
            backgroundColor: '#1a1c2c',
          })
          .setOrigin(0.5, 1)
          .setDepth(24)
      : undefined;
    this.rivalArt = definition?.wyscig
      ? new RivalArt(this, this.world, definition.wyscig.konsekwencja)
      : undefined;
    this.escort = emptyEscort;
    this.companions = Array.from({ length: definition?.towarzysze ?? 0 }, () =>
      this.add.image(0, 0, 'traffic-cyclist').setDepth(17).setVisible(false),
    );
    this.sirenArt = this.add.graphics().setDepth(23);
    this.eventArt = new EventArt(this);
    this.highlight = new ReplayHighlight(this, this.world, this.agents);
    this.syncActorObstacles();
    this.rider = {
      ...this.spawn,
      speed: 0,
      walking: false,
    };
    if (pose) {
      const { x, y, heading, walking } = pose;
      Object.assign(this.rider, { x, y, heading, walking });
    } else if (this.mission) this.placeRider(this.mission.start);
    this.riderArt = new RiderArt(
      this,
      this.progress.store.profile.avatarId,
      this.progress.store.profile.riderLook,
      this.progress.store.profile.workshop.equipped,
      this.progress.store.profile.licencePassed,
    );
    this.cameras.main
      .setZoom(this.drivingZoom)
      .setBounds(0, 0, this.worldWidth, this.worldHeight)
      // Phaser floors scroll in world space and expands Canvas image quads
      // with roundPixels. City instead aligns the view in canvas space.
      .setRoundPixels(false);
    this.centerRideCamera(this.rider.x, this.rider.y);
    const areaTitle =
      mapId === 'warszawa'
        ? ui.driving.warsawTitle
        : mapId === 'wroclaw'
          ? ui.driving.wroclawTitle
          : mapId === 'krakow'
            ? ui.driving.krakowTitle
            : mapId === 'gdansk'
              ? ui.driving.gdanskTitle
              : mapId === 'poznan'
                ? ui.cityPicker.poznan
                : mapId === 'lodz'
                  ? ui.cityPicker.lodz
                  : mapId === 'zakopane'
                    ? ui.cityPicker.zakopane
                    : mapId === 'wies'
                      ? ui.driving.wiesTitle
                      : ui.driving.title;
    this.graphics.lite = this.lowQuality();
    this.controls = new DrivingControls(
      tutorial ? ui.tutorial.title : examRide ? ui.exam.ride : areaTitle,
      this.graphics,
      () => this.toggleMode(),
      examRide || tutorial ? undefined : () => this.reset(),
      () => this.scene.start('MainMenu'),
      this.flushProgress,
      (height) => {
        this.blocks.cameraHeight = height;
        this.blocks.update(
          this.cameras.main,
          this.controls.lite,
          this.rider.x,
          this.rider.y,
        );
      },
      (visible) => {
        this.debug.setVisible(visible);
        this.feedback.setDebugVisible(visible);
        this.debug.update(
          this.rules,
          this.world,
          this.environment,
          this.traffic,
          this.rulesRider.pos,
        );
      },
      {
        keyboard: (event) => this.overlayKeyboard(event),
        gamepad: (pressed, justPressed) =>
          this.overlayGamepad(pressed, justPressed),
      },
      this.progress.store,
      examRide ? 'exam' : 'ride',
      pose?.scheme ?? scheme,
    );
    this.createHandlebar = () =>
      new HandlebarCamera(
        this.world,
        buildings,
        props,
        this.textures.get('street-events').getSourceImage() as HTMLImageElement,
        this.progress.store.profile.workshop.equipped,
        this.progress.store.profile.riderLook,
        this.textures
          .get('collections-close')
          .getSourceImage() as HTMLImageElement,
        this.collectibles,
        scenery.standing,
      );
    this.controls.onQualityChanged = () =>
      this.controls.setLowQuality(this.lowQuality());
    const radio = radioControls(this.progress.store);
    this.controls.quickActions.append(radio.widget);
    this.controls.onResume = () => {
      this.feedback.setHints(this.progress.store.profile.hints);
      radio.refresh();
      this.tutorial?.focusNext();
    };
    if (mapId === defaultMap && !this.mission && !tutorial) {
      const plac = document.createElement('button');
      plac.type = 'button';
      plac.className = 'ride-plac';
      plac.textContent = ui.plac.short;
      plac.title = ui.plac.title;
      plac.setAttribute('aria-label', ui.plac.title);
      plac.addEventListener('click', () =>
        startScene(this, 'Plac', { origin: 'City' }),
      );
      this.controls.root.append(plac);
    }
    this.collectibles = this.world.collectibles.size
      ? new CityCollectibles(
          this,
          this.world,
          this.progress.store,
          this.controls.details,
          this.world.collectibles.values().next().value!.kind,
          `${mapId}-collectibles`,
        )
      : undefined;
    if (!this.mission && !tutorial) {
      const camera = document.createElement('button');
      camera.type = 'button';
      camera.className = 'ride-camera';
      camera.setAttribute('aria-label', ui.m5c.camera);
      camera.title = ui.m5c.camera;
      camera.addEventListener('click', () => this.takePhoto(true));
      this.controls.quickActions.append(camera);
    }
    this.hud = new DrivingHud(
      this.controls.root,
      this.controls.details,
      this.controls.progressDetails,
      this.content.balans.uwaga_drogowki.max,
      this.series.glowing,
    );
    this.phone = new MissionPhone(
      this.controls.root,
      this.controls.quickActions,
      () => this.togglePhone(),
      (id) => {
        if (
          !this.phone.open ||
          !canOpenPhone(this.rider.speed) ||
          (this.mission && !this.mission.result)
        )
          return;
        const story = this.phoneStory?.order;
        const order =
          story?.definition.id === id
            ? story
            : this.dailyOffers.find(({ definition }) => definition.id === id);
        if (
          order ||
          this.availableOrders().some((mission) => mission.id === id)
        )
          this.scene.restart({
            missionId: id,
            city: this.city,
            freeRide: this.freeRide,
            dailyOrder: order,
          });
      },
    );
    this.phone.button.hidden = !!examRide;
    this.dialogue = new DialogueWindow(
      this.controls.root,
      this.content.dialogi,
      this.progress.store,
    );
    this.feedback = new RuleFeedback(
      this.controls.root,
      this.hud.timerSlot,
      this.content,
    );
    this.feedback.setHints(this.progress.store.profile.hints);
    this.replays = new MissionReplays();
    this.replayDialog = new ReplayDialog(
      this.replays.moments,
      this.feedback,
      (moment) => {
        if (this.results?.open && !this.review) this.finishResultsAnimation();
        audio.stopReading('results');
        audio.stopReading('lesson');
        this.review = { moment, index: 0 };
      },
      () => this.playReplay(),
      () => this.closeReview(),
    );
    this.questionDialog = new ControlQuestionDialog(
      this.controls.root,
      (index) => {
        const answer = this.attention.answer(index);
        if (!answer) return;
        this.progress.recordControlAnswer(
          answer.ruleId,
          answer.correct,
          this.content.balans.mastery,
        );
        if (!this.mission) this.freeRidePoints += answer.points;
        else if (answer.correct) this.mission.answerQuestion(answer.points);
        else {
          this.mission.failControlQuestion(answer.ruleId);
          this.questionDialog.close();
          this.presentMissionResult();
          return;
        }
        this.updateProgressionHud();
        return answer;
      },
      () => {
        this.controls.clear({ preserveDirection: true });
        this.presentMissionResult();
        this.updateMissionHud();
        if (!this.mission?.result && !this.missionHud?.focusEquipment())
          this.controls.focusRide();
      },
    );
    if (tutorial)
      this.hud.updateProgression(0, 1, this.progress.longestSeries, false, 0);
    else this.updateProgressionHud();
    if (this.mission) {
      this.missionMarker = this.add.graphics().setDepth(8);
      this.missionHud = new MissionHud(
        this.controls.root,
        this.hud.timerSlot,
        () => {
          this.rulesRider.helmet.fastened = true;
          this.updateMissionHud();
        },
        () => {
          this.controls.setLights(true);
          this.updateMissionHud();
        },
        () => {
          this.progress.store.change((profile) => {
            profile.reflectiveVest = true;
          });
          this.updateMissionHud();
        },
        () => {
          audio.stopReading('lesson');
          this.missionInterrupted = false;
          this.checkpointHint = undefined;
          this.controls.clear({ preserveDirection: true });
          this.updateMissionHud();
          this.controls.focusRide();
        },
        () => this.takePhoto(),
        this.dailyOrder?.text,
      );
      if (!examRide) {
        this.failureDialog = new MissionFailureDialog(
          this.controls.root,
          () => this.reset(),
          () => this.scene.start('MainMenu'),
        );
        this.results = new MissionResults(
          this.controls.root,
          this.progress.store,
          () => this.finishResultsAnimation(),
          () => this.reset(),
          () => this.togglePhone(),
          () =>
            startScene(this, 'CityPicker', {
              mode:
                this.freeRide &&
                (this.city === 'krakow' ||
                  this.city === 'gdansk' ||
                  this.city === 'poznan' ||
                  this.city === 'lodz' ||
                  this.city === 'zakopane' ||
                  this.city === 'wies')
                  ? 'freeRide'
                  : 'campaign',
            }),
          !freeRide &&
            isCampaignCity(this.city) &&
            !dailyOrder &&
            !definition?.poboczna
            ? () => this.continueCampaign()
            : undefined,
          dailyOrder?.seasonWeek !== undefined
            ? () => this.scene.start('MainMenu', { seasonCity: this.city })
            : undefined,
        );
      }
      this.updateMissionHud();
    }
    this.resetRules();
    this.firstAid = undefined;
    this.school = undefined;
    if (mapId === defaultMap && !definition && !tutorial && !examRide) {
      this.resetFirstAid();
      this.resetSchool();
    }
    if (
      mapId === this.city &&
      (this.rankingCity || dailyOrder) &&
      !tutorial &&
      !examRide
    ) {
      this.dailyClientSprites = new DailyClientSprites(
        this,
        this.world.metersPerPixel,
      );
      if (dailyOrder) this.dailyClientSprites.show([dailyOrder]);
      else if (!definition) {
        this.refreshDailyOffers();
      }
    }
    if (tutorial) {
      this.tutorial = new CityTutorial(
        tutorial,
        this.world,
        this.controls,
        this.progress.store,
        this.content.balans.silnik,
        (origin) => this.resetTutorialRider(origin),
        (campaign) => {
          if (campaign) startScene(this, 'CityPicker', { mode: 'campaign' });
          else this.scene.start('MainMenu');
        },
      );
      this.tutorialMarker = this.add.graphics().setDepth(8);
      this.controls.onPauseOpened = () => {
        if (this.tutorial?.step === 'pause') this.tutorial.advance();
      };
    }
    this.recordFrame(-FIXED_STEP);
    this.debug = new RuleDebugOverlay(this, this.world, this.controls.root);
    this.controls.setWalking(this.rider.walking);
    if (pose) this.controls.setLights(pose.lights);
    if (guidedAfter && isCampaignCity(this.city)) {
      if (!pose)
        this.progress.saveCampaignRide(
          this.city,
          this.campaignPosition(guidedAfter),
        );
      this.guideCampaign(this.city, guidedAfter);
    }
    const lifecycle = new AbortController();
    const { signal } = lifecycle;
    const skip = (event: KeyboardEvent | PointerEvent) => {
      if (
        !this.water ||
        !swimming(this.water) ||
        this.controls.paused ||
        this.review ||
        this.mission?.result
      )
        return;
      if (event instanceof KeyboardEvent && event.repeat) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (this.water.tick >= skipAfter) this.skipWater = true;
    };
    window.addEventListener('keydown', skip, { capture: true, signal });
    window.addEventListener('pointerdown', skip, { capture: true, signal });
    this.questionStop.interrupt();
    document.addEventListener(
      'beforetoggle',
      (event) => {
        if (event.target instanceof HTMLDialogElement)
          this.questionStop.interrupt();
      },
      { capture: true, signal },
    );
    const refreshGlory = () => {
      if (
        !this.review &&
        this.results?.open &&
        this.resultsElapsed === undefined
      )
        this.drawGlory();
    };
    this.scale.on('resize', refreshGlory);
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.flushProgress();
      },
      { signal },
    );
    window.addEventListener('pagehide', this.flushProgress, { signal });
    const onShutdown = () => {
      this.finishFreeRide();
      this.recordMissionVerdicts(
        this.mission?.result?.status !== 'failed' && !this.attention.pending,
      );
      this.progress.store.rideTempo.reset();
      lifecycle.abort();
      this.scale.off('resize', refreshGlory);
      this.flushProgress();
      this.missionHud?.destroy();
      this.campaignArrow?.destroy();
      this.detourArrow?.destroy();
      this.detourArrow = undefined;
      this.tutorial?.destroy();
      this.tutorial = undefined;
      this.tutorialMarker = undefined;
      this.results?.close();
      this.failureDialog?.close();
      this.stopListeningForVerdicts?.();
      this.stopListeningForVerdicts = undefined;
      delete this.game.canvas.dataset.lighting;
      delete this.game.canvas.dataset.townHall;
      delete this.game.canvas.dataset.weather;
      this.renderEnvironment.time = 'day';
      audio.leave();
      this.debug.destroy();
      this.replayDialog.close();
      this.review = undefined;
      this.replays.moments.length = 0;
      this.questionDialog.close();
      this.garage?.remove();
      this.garage = undefined;
      this.schoolQuiz?.dialog.close();
      this.schoolQuiz?.dialog.remove();
      this.schoolQuiz = undefined;
      this.school = undefined;
      this.dialogue.destroy();
      this.dailyClientSprites?.destroy();
      this.dailyClientSprites = undefined;
      this.phone.close();
      this.approach.reset();
      this.createHandlebar = this.handlebar = undefined;
      this.minimap = undefined;
      this.phoneMap = undefined;
      this.controls.destroy();
      this.examRide = undefined;
      this.collectibles = undefined;
      this.ground = undefined;
      this.mapChunks = [];
      const c = this.game.canvas;
      delete c.dataset.map;
      delete c.dataset.reversingCoach;
      delete c.dataset.mission;
      delete c.dataset.x;
      delete c.dataset.y;
      delete c.dataset.speed;
      delete c.dataset.walking;
      delete c.dataset.stopReady;
      delete c.dataset.drivewayStopReady;
      delete c.dataset.signalReady;
      delete c.dataset.trafficEvent;
      delete c.dataset.officerCleared;
    };
    this.events.once('shutdown', onShutdown);
    this.game.canvas.dataset.scene = 'City';
    this.game.canvas.dataset.map = mapId;
    if (definition) this.game.canvas.dataset.mission = definition.id;
    this.game.canvas.setAttribute('aria-label', areaTitle);
    this.controls.speed.textContent = `0 ${ui.driving.unit}`;
    this.publishRiderPosition(this.rider);
    const frame = this.replay.frame(0)!;
    this.renderFrame(frame, 0);
    this.updateHudConditions(frame);
    this.openMissionDialogue(briefed);
    this.ready = true;
  }

  private lowQuality() {
    const quality = this.progress.store.profile.graphicsQuality ?? 'auto';
    return quality === 'lite' || (quality === 'auto' && this.autoLite);
  }

  private measureGraphicsQuality() {
    if (
      !this.mobile ||
      this.autoLite ||
      this.measuredFrames >= 70 ||
      (this.progress.store.profile.graphicsQuality ?? 'auto') !== 'auto'
    )
      return;
    if (++this.measuredFrames > 10 && this.game.loop.rawDelta >= 28)
      this.slowFrames++;
    if (this.measuredFrames === 70 && this.slowFrames >= 30) {
      this.autoLite = true;
      this.controls.setLowQuality(true);
    }
  }

  private availableOrders() {
    return this.content.misje.filter(
      (mission) =>
        mission.miasto === this.city &&
        isMap(mission.mapa ?? mission.miasto) &&
        this.progress.isAvailable(mission, this.content),
    );
  }

  private campaignPosition(after: string): CampaignRide {
    const { x, y, heading, walking } = this.rider;
    return {
      after,
      map: this.mapId,
      x,
      y,
      heading,
      walking,
      lights: this.controls.actions.lights,
      helmet: this.rulesRider.helmet.fastened,
      scheme: this.controls.scheme,
    };
  }

  private continueCampaign() {
    const after = this.mission?.definition.id;
    if (!after || !this.results?.open) return;
    audio.stopReading('results');
    this.results.close();
    this.scene.restart({
      city: this.city,
      map: this.mapId,
      guidedAfter: after,
      pose: this.campaignPosition(after),
    } satisfies Ride);
  }

  private guideCampaign(city: CampaignCity, after: string) {
    const panel = document.createElement('section');
    panel.className = 'mission-panel campaign-navigation-panel';
    panel.setAttribute('aria-label', ui.campaignRide.navigation);
    this.campaignPanel = panel;
    this.controls.root.append(panel);

    const next = this.progress.nextCampaignDestination(
      city,
      after,
      this.content,
    );
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    const addAction = (label: string, action: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        if (this.rider.speed === 0) action();
      });
      panel.append(button);
    };

    if (!next) {
      const complete = campaignCompleted(
        city,
        this.progress.store.profile,
        this.content,
      );
      message.textContent = complete
        ? ui.campaignRide.complete
        : ui.campaignRide.locked;
      panel.append(message);
      if (complete)
        addAction(ui.exam.menu, () =>
          this.scene.start('MainMenu', { openExam: true }),
        );
      addAction(ui.campaignRide.cities, () =>
        startScene(this, 'CityPicker', { mode: 'campaign' }),
      );
      return;
    }

    const title = document.createElement('strong');
    title.textContent = translate(
      next.akt === 0 ? 'campaignRide.training' : 'campaignRide.next',
      { title: next.tytul },
    );
    panel.append(title);
    const last = this.content.misje.find(({ id }) => id === after);
    if (last && last.miasto === this.city && last.akt < next.akt) {
      message.textContent = translate(
        last.akt === 0
          ? 'campaignRide.trainingComplete'
          : 'campaignRide.actComplete',
        { act: String(last.akt) },
      );
      panel.append(message);
      this.time.delayedCall(5500, () => message.remove());
    }

    const map = next.mapa ?? next.miasto;
    if (map !== this.mapId || next.miasto !== this.city) {
      addAction(
        translate('campaignRide.travel', {
          map:
            map === defaultMap ? ui.driving.title : ui.cityPicker[next.miasto],
        }),
        () => this.travelForCampaign(next, after),
      );
      return;
    }

    const point = this.world.pois.get(next.start.poi)!;
    const center = boxCenter(point);
    this.campaignTarget = { mission: next, point, center, offered: false };
    this.campaignArrow = new GoalArrow(this.controls.root, true);
    const x = center.x / this.world.metersPerPixel;
    const y = center.y / this.world.metersPerPixel;
    this.add
      .graphics()
      .setDepth(8)
      .fillStyle(0x1a1c2c, 0.65)
      .fillCircle(x, y, 13)
      .lineStyle(5, 0x1a1c2c)
      .strokeCircle(x, y, 15)
      .lineStyle(2, 0xffcd75)
      .strokeCircle(x, y, 15)
      .fillStyle(0xffcd75)
      .fillTriangle(x - 6, y - 3, x + 6, y - 3, x, y + 6);
  }

  private travelForCampaign(next: MissionDefinition, after: string) {
    const departure = this.campaignPanel;
    const ride = {
      city: next.miasto,
      map: next.mapa ?? next.miasto,
      guidedAfter: after,
      scheme: this.controls.scheme,
    } satisfies Ride;
    if (next.miasto !== this.city)
      void this.progress.selectCity(next.miasto).then(() => {
        if (this.campaignPanel === departure && departure?.isConnected)
          this.scene.restart(ride);
      });
    else this.scene.restart(ride);
  }

  private updateCampaignGuide() {
    const target = this.campaignTarget;
    const waypoint = this.trafficEvents.detour?.waypoint(target?.center);
    if (!target && !this.mission && waypoint) {
      this.detourArrow ??= new GoalArrow(this.controls.root);
      this.detourArrow.draw(
        waypoint.x - this.rulesRider.pos.x,
        waypoint.y - this.rulesRider.pos.y,
        this.controls.handlebarActive ? this.rider.heading : undefined,
      );
    } else if (this.detourArrow) {
      this.detourArrow.destroy();
      this.detourArrow = undefined;
    }
    if (!target) return;
    const { metersPerPixel } = this.world;
    const position = {
      x: this.rider.x * metersPerPixel,
      y: this.rider.y * metersPerPixel,
    };
    this.campaignArrow?.draw(
      (waypoint ?? target.center).x - position.x,
      (waypoint ?? target.center).y - position.y,
      this.controls.handlebarActive ? this.rider.heading : undefined,
    );
    if (!reachedMissionPoint(target.point, position)) {
      target.offered = false;
      return;
    }
    if (this.rider.speed !== 0 || activeDialog() || target.offered) return;
    target.offered = true;
    this.progress.store.rideTempo.clearFraction();
    this.controls.clear();
    const { mission } = target;
    const lines = this.progress.opening(mission, this.content.dialogi, 'offer');
    const briefing = lines.some(
      ({ postac }) => postac === mission.zleceniodawca,
    )
      ? lines
      : [
          {
            postac: mission.zleceniodawca,
            emocja: 'neutral' as const,
            tekst: mission.opis ?? mission.tytul,
          },
          ...lines,
        ];
    this.dialogue.show(
      briefing,
      () =>
        this.scene.restart({
          city: this.city,
          missionId: mission.id,
          pose: this.campaignPosition(mission.id),
          briefed: true,
        } satisfies Ride),
      { decline: () => this.controls.focus() },
    );
  }

  private refreshDailyOffers() {
    const selected = missionCity.safeParse(this.city);
    if (!selected.success) return;
    const city = selected.data;
    const profile = this.progress.store.profile;
    if (!this.freeRide && !campaignCompleted(city, profile, this.content))
      return;
    let generator = this.dailyGenerators.get(city);
    if (!generator) {
      generator = new DailyOrderGenerator(
        city,
        proceduralRoutes[city],
        this.content,
      );
      this.dailyGenerators.set(city, generator);
    }
    this.dailyOffers = generator.generate(
      orderSeed(`${city}/${localDay(new Date())}/${profile.nicknameSeed}`),
      profile.mastery,
    );
    const state = profile.stories[city];
    const story =
      state && generator.generateStory(state.seed, state.finished)[state.step];
    this.phoneStory = {
      order: story,
      finished: state?.finished === storyTemplates.length,
    };
    if (!this.mission) this.dailyClientSprites?.show(this.dailyOffers);
  }

  private togglePhone() {
    if (this.water || this.examRide) return;
    if (this.phone.open) {
      this.phone.close();
      return;
    }
    if (this.tutorial) {
      if (this.tutorial.step !== 'phone') return;
      this.controls.clear();
      this.phone.show(
        this.content.misje.filter(
          ({ id }) => id === 'WAW-T-01' || id === 'WRO-T-01',
        ),
        'tutorial',
      );
      this.tutorial.advance();
      return;
    }
    if (
      this.dialogue.open ||
      this.review ||
      this.questionDialog.open ||
      this.failureDialog?.open
    )
      return;
    if (!canOpenPhone(this.rider.speed)) {
      this.message(this.phoneFeedback);
      return;
    }
    this.controls.clear();
    if (this.results?.open) {
      this.finishResultsAnimation();
      audio.stopReading('results');
    }
    this.refreshDailyOffers();
    this.phone.show(
      this.availableOrders(),
      this.mission && !this.mission.result ? 'active' : 'available',
      this.dailyOffers,
      this.phoneStory,
      this.collectibles?.preview,
      this.mapId === defaultMap || this.examRide
        ? undefined
        : this.progress.weeklyChallenge(this.content, this.mapId),
      showPhoneMap(!!this.examRide) ? this.drawPhoneMap() : undefined,
    );
  }

  // #325: drawn once per opening. Independent of the HUD minimap setting.
  private drawPhoneMap() {
    this.phoneMap ??= new PhoneMap(this.world);
    const active = !!this.mission && !this.mission.result;
    const starts: Vec2[] = [];
    if (!active) {
      if (this.campaignTarget) starts.push(this.campaignTarget.center);
      // The same clients DailyClientSprites shows in the street.
      if (this.dailyClientSprites && !this.mission)
        starts.push(...this.dailyOffers.map((order) => order.clientPosition));
    }
    return this.phoneMap.render(
      {
        pos: this.rulesRider.pos,
        heading: this.rider.heading,
        target: active ? this.mission?.target?.position : undefined,
        detour: this.trafficEvents.detour,
        starts,
        found: this.collectibles?.found,
        school: this.school?.door,
      },
      this.progress.store.profile.completed,
    );
  }

  private overlayKeyboard(event: KeyboardEvent) {
    if (this.garage?.open || this.schoolQuiz?.dialog.open) return true;
    if (this.questionDialog.open) {
      // Feedback keeps the ride paused, but a direction held here carries into the ride.
      if (this.questionDialog.awaitingResume)
        this.controls.bufferDirection(event);
      return true;
    }
    if (
      this.phone.open ||
      this.dialogue.open ||
      this.review ||
      this.failureDialog?.open ||
      (this.results?.open && event.code !== 'KeyM')
    )
      return true;
    if (
      this.tutorial &&
      event.code === 'Enter' &&
      !event.repeat &&
      !(event.target instanceof HTMLButtonElement)
    ) {
      if (this.tutorial.continue()) {
        event.preventDefault();
        return true;
      }
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    if (event.code === 'KeyP' && !event.repeat && this.takePhoto()) {
      event.preventDefault();
      return true;
    }
    if (event.code !== 'KeyM') return false;
    event.preventDefault();
    if (!event.repeat) this.togglePhone();
    return true;
  }

  private overlayGamepad(
    pressed: (button: number) => boolean,
    justPressed: (button: number) => boolean,
  ) {
    const navigate = () => {
      const dialog = activeDialog();
      if (dialog) gamepadMenu(dialog, justPressed);
    };
    if (this.garage?.open) {
      navigate();
      return true;
    }
    const school = this.schoolQuiz?.dialog;
    if (school?.open) {
      if (justPressed(1)) cancelDialog(school);
      else navigate();
      return true;
    }
    if (this.review) {
      if (justPressed(1)) this.closeReview();
      else navigate();
      return true;
    }
    if (this.failureDialog?.open) {
      if (justPressed(1)) this.failureDialog.gamepad(justPressed);
      else navigate();
      return true;
    }
    if (this.questionDialog.open) {
      this.questionDialog.gamepad(justPressed);
      return true;
    }
    if (this.dialogue.open) {
      if (justPressed(1)) this.dialogue.skip();
      else this.dialogue.gamepad(pressed(0), justPressed);
      return true;
    }
    if (justPressed(8)) {
      this.togglePhone();
      return true;
    }
    if (!this.phone.open && this.results?.open) {
      if (justPressed(1) || justPressed(2)) this.results.gamepad(justPressed);
      else navigate();
      return true;
    }
    if (!this.phone.open && this.tutorial)
      return justPressed(0) && this.tutorial.continue();
    if (
      !this.phone.open &&
      !this.campaignTarget &&
      this.campaignPanel &&
      this.rider.speed === 0 &&
      ([13, 14, 15].some(justPressed) ||
        (justPressed(0) && this.campaignPanel.contains(document.activeElement)))
    ) {
      gamepadMenu(this.campaignPanel, justPressed);
      return true;
    }
    if (!this.phone.open)
      return this.mission
        ? justPressed(0) && this.takePhoto()
        : justPressed(15) && this.takePhoto(true);
    if (justPressed(1)) this.phone.close();
    else navigate();
    return true;
  }

  private openMissionDialogue(briefed = false) {
    if (this.examRide) {
      this.dialogue.show(
        [
          {
            postac: 'sierzant_ola',
            emocja: 'neutral',
            tekst: examRideIntro,
          },
        ],
        () => this.controls.focus(),
        { opening: true },
      );
      return;
    }
    if (!this.mission) return;
    const lines = this.progress.opening(
      this.mission.definition,
      this.content.dialogi,
      briefed ? 'accepted' : 'start',
    );
    const order = this.dailyOrder;
    this.dialogue.show(
      order
        ? [
            ...lines,
            {
              postac: order.client.id,
              emocja:
                order.kind === 'fragile'
                  ? 'worried'
                  : order.kind === 'photo'
                    ? 'surprised'
                    : 'neutral',
              tekst: order.story
                ? `${storyStepKey(order.story)}.intro`
                : `procedural.dialogue.start.${order.kind}`,
              values: order.text,
            },
          ]
        : lines,
      () => {
        const mission = this.mission;
        if (!mission?.inspection) return this.missionHud?.focusEquipment();
        this.controls.clear();
        this.garage = showGarage(
          this.controls.root,
          this.progress.store,
          this.content,
          mission.inspection,
          {
            tryDeparture: () => mission.finishInspection() || !!mission.result,
            finish: () => {
              if (mission.result) return this.presentMissionResult();
              this.updateMissionHud();
              if (!this.missionHud?.focusEquipment()) this.controls.focusRide();
            },
            exit: () => this.scene.start('MainMenu'),
          },
        );
      },
      { client: order?.client, opening: true },
    );
  }

  private recordMissionVerdicts(creditGoodVerdicts: boolean) {
    const longest = creditGoodVerdicts
      ? this.series.longest
      : this.progress.longestSeries;
    for (const batch of this.missionVerdictBatches) {
      const verdicts = creditGoodVerdicts
        ? batch
        : batch.filter(({ kind }) => kind !== 'good');
      this.progress.recordRide(
        verdicts,
        longest,
        this.content.balans.mastery,
        undefined,
        this.mapId === defaultMap ? undefined : this.mapId,
      );
    }
    this.missionVerdictBatches.length = 0;
  }

  private djLine(
    ride: Omit<DjRide, 'missionType' | 'exam'>,
  ): { line: VoiceLine; text: string } | undefined {
    const definition = this.mission?.definition;
    if (!definition) return undefined;
    const count = (djRides.get(definition.id) ?? 0) + 1;
    djRides.set(definition.id, count);
    const comment = djComment(definition.id, count, {
      ...ride,
      missionType: definition.typ,
      exam: Boolean(this.examRide),
    });
    if (!comment) return undefined;
    const line = localizedVoiceLine(comment.key);
    const rule =
      comment.ruleId &&
      translate('dj.after.habitRule', {
        rule: this.feedback.ruleTitle({ ruleId: comment.ruleId }),
      });
    return { line, text: rule ? `${line.text} ${rule}` : line.text };
  }

  private showMissionFailure(
    result: Extract<MissionResult, { status: 'failed' }>,
  ) {
    const { reason, verdict } = result;
    const reduced = Boolean(this.reducedEffects);
    this.drawFinalFrame(verdict);
    this.replayDialog.prepare(verdict);
    this.publishRiderPosition(this.rider);
    this.updateDrivingHud(this.rider, this.controls.actions);
    this.updateProgressionHud();
    this.updateMissionHud();
    audio.setActivity(false);
    audio.updateSiren(0);
    audio.play('missionFailed');
    const tip =
      (verdict && this.feedback.explanation(verdict)) ||
      localizedVoiceLine(`missionFailure.tips.${reason}`);
    const rule = verdict && this.feedback.ruleTitle(verdict);
    const dj = this.djLine({
      status: 'failed',
      verdicts: result.verdicts,
      illegalShortcut: result.illegalShortcut,
    });
    this.failureDialog?.show(
      rule
        ? `${ui.missionFailure.reasons[reason]} · ${rule}`
        : ui.missionFailure.reasons[reason],
      tip.text,
      this.progress.store.profile.gentleFailure === true,
      reduced,
      this.replayDialog.button,
      result.rivalPenalty,
      dj?.text,
    );
    this.feedback.lesson(this.rules.at, tip);
  }

  private drawFinalFrame(verdict?: Verdict) {
    const frame =
      this.replays.moments
        .find((moment) => verdict && moment.verdict === verdict)
        ?.frames.at(-1) ?? this.replay.frame(this.replay.size - 1)!;
    const focus = verdict ? this.highlight.focus(verdict) : frame.rider;
    this.cameras.main.setZoom(
      this.drivingZoom * (verdict && !this.reducedEffects ? 1.25 : 1),
    );
    this.centerRideCamera(focus.x, focus.y);
    this.renderFrame(frame, 0, true);
    if (verdict) this.highlight.draw(verdict, frame, 0, true);
  }

  private presentMissionResult() {
    const mission = this.mission;
    const result = mission?.result;
    if (!result || this.resultPresented) return;
    this.resultPresented = true;
    this.feedback.hide();
    this.rider.speed = 0;
    this.controls.clear();
    this.publishRiderPosition(this.rider);
    if (this.examRide) {
      const ride = {
        completed: result.status === 'completed',
        minor: 0,
        major: 0,
      };
      for (const { kind } of result.verdicts) if (kind !== 'good') ride[kind]++;
      const examResult: ExamResult = {
        ...this.examRide,
        ride,
        slowed: this.examRide.slowed || this.progress.store.rideTempo.slowed,
      };
      this.scene.start('MainMenu', { examResult });
      return;
    }
    this.recordMissionVerdicts(result.status === 'completed');
    if (result.status === 'failed') {
      this.flushProgress();
      this.showMissionFailure(result);
    } else {
      const { definition } = mission;
      const ride = this.rankingRide;
      const rankedCity = missionCity.safeParse(definition.miasto);
      if (ride?.valid && rankedCity.success) {
        const stats = RideEvidence.verdictStats(result.verdicts);
        void this.progress.rankings?.record(
          {
            kind: 'mission',
            ...ride.roadStats,
            ...stats,
            cleanMeters:
              stats.minor || stats.major ? 0 : ride.roadStats.cleanMeters,
            ticks: Math.round(result.elapsedSeconds / FIXED_STEP),
            points: stats.minor
              ? result.points - result.timeBonus
              : result.points,
            city: rankedCity.data,
            missionId: definition.id,
          },
          ride.seed,
          ride.consent,
          () => ride.digest(),
        );
      }
      const { progress, content } = this;
      const unlocks = progress.unlocks(content);
      const nextOrders = content.misje.filter(
        (order) =>
          order.miasto === this.city &&
          !progress.store.profile.completed.includes(order.id) &&
          !progress.isAvailable(order, content),
      );
      const order = this.dailyOrder;
      const daily:
        ReturnType<MissionProgress['completeDailyOrder']> | undefined =
        order?.seasonWeek !== undefined
          ? progress.completeSeasonOrder(content, order, result)
          : order && (this.city === 'warszawa' || this.city === 'wroclaw')
            ? progress.completeDailyOrder(
                this.city,
                result.points,
                legalOrderRide(result),
                order.story,
              )
            : undefined;
      const payout =
        daily ??
        progress.completeRide(
          definition,
          result,
          this.content.balans.gwiazdki,
          !this.freeRide && !order && !definition.poboczna
            ? this.campaignPosition(definition.id)
            : undefined,
        );
      const districtsOpened = this.districtGates?.update(
        progress.store.profile.completed,
      );
      this.updateMissionHud();
      const unlocked =
        districtsOpened ||
        daily?.unlocked ||
        Boolean(daily?.sticker) ||
        nextOrders.some((order) => progress.isAvailable(order, content)) ||
        [...progress.unlocks(content)].some((item) => !unlocks.has(item));
      const storyMessage = districtsOpened
        ? ui.driving.districtsOpened
        : daily?.sticker
          ? translate(
              order?.seasonWeek !== undefined
                ? 'weekly.reward'
                : 'procedural.stories.reward',
              {
                sticker: `m5c.stickerNames.${daily.sticker}`,
              },
            )
          : daily?.unlocked
            ? ui.procedural.stories.unlocked
            : undefined;
      this.dialogue.show(
        order
          ? [
              {
                postac: order.client.id,
                emocja: order.kind === 'race' ? 'proud' : 'happy',
                tekst: order.story
                  ? `${storyStepKey(order.story)}.finish`
                  : 'procedural.dialogue.finish',
              },
            ]
          : missionLines(this.content.dialogi, definition.dialog_koniec),
        () =>
          this.showResults(result, definition, payout, unlocked, storyMessage),
        { client: order?.client },
      );
    }
  }

  private rememberMastery() {
    this.masteryAtStart.clear();
    if (!this.glory) return;
    for (const { id } of this.content.przepisy.przepisy)
      this.masteryAtStart.set(id, this.progress.ruleMastery(id));
  }

  private showResults(
    result: Extract<MissionResult, { status: 'completed' }>,
    definition: MissionDefinition,
    payout: { tokens: number; tip?: number },
    unlocked: boolean,
    storyMessage?: string,
  ) {
    const results = this.results!;
    const good = new Set<string>();
    const practiced = new Set<string>();
    for (const { kind, ruleId } of result.verdicts) {
      if (kind === 'good') good.add(ruleId);
      practiced.add(ruleId);
    }
    const definitions = this.content.przepisy.przepisy;
    const habitFor = (rule: (typeof definitions)[number]) =>
      rule.id === 'PIER-04' ? ui.rules.turningHabit : rule.dobry_nawyk;
    const rules = definitions.flatMap((rule) => {
      const mastery = this.progress.ruleMastery(rule.id);
      const change = mastery - (this.masteryAtStart.get(rule.id) ?? 0);
      return practiced.has(rule.id) || change
        ? [
            {
              name: this.feedback.ruleTitle({ ruleId: rule.id }),
              habit: good.has(rule.id) ? habitFor(rule) : undefined,
              mastery,
              change,
            },
          ]
        : [];
    });
    this.gloryClip = this.glory?.finish();
    const verdict = this.gloryClip?.verdict;
    const gloryRule =
      verdict && definitions.find(({ id }) => id === verdict.ruleId);
    const habit = gloryRule && habitFor(gloryRule);
    if (!habit) this.gloryClip = undefined;
    const lesson =
      result.verdicts.find(({ kind }) => kind === 'major') ??
      result.verdicts.find(({ kind }) => kind === 'minor') ??
      verdict ??
      result.verdicts[0];
    const tip = lesson
      ? this.feedback.explanation(lesson).text
      : (definitions.find(({ id }) => id === definition.reguly_cwiczone[0])
          ?.feedback ?? '');
    audio.setActivity(false);
    this.replayDialog.prepare();
    const dj = this.djLine({
      status: 'completed',
      verdicts: result.verdicts,
      illegalShortcut: result.illegalShortcut,
      setback: Boolean(result.fellInWater || result.missedHabit),
      habitRuleId: gloryRule ? gloryRule.id : undefined,
    });
    results.show(
      result,
      translate(definition.tytul, this.dailyOrder?.text),
      payout,
      this.progress.tokens,
      rules,
      habit,
      tip,
      this.reducedEffects,
      this.replayDialog.button,
      {
        dj: dj?.text,
        storyMessage,
        repeated: this.escort.repeated,
        storyStep:
          Boolean(this.dailyOrder?.story) ||
          this.dailyOrder?.seasonWeek !== undefined,
        legend: showsLegend(
          this.content.balans.rangi,
          this.progress.store.profile,
        ),
      },
    );
    if (result.stars > 0) audio.play('stars');
    if (unlocked) audio.play('unlock', 1, result.stars > 0 ? 0.75 : 0);
    // DJ czyta komentarz, gdy jest nagrany; do tego czasu zostaje napis.
    audio.read(
      'results',
      dj && recordingUrls(dj.line).length
        ? dj.line
        : localizedVoiceLine(resultVoiceIds[habit ? 'glory' : 'completed']),
    );
    this.resultsElapsed = this.reducedEffects ? undefined : 0;
    this.drawGlory(this.resultsElapsed);
  }

  private finishResultsAnimation() {
    this.resultsElapsed = undefined;
    this.results?.stopAnimation();
    this.drawGlory();
  }

  private updateResults(delta: number) {
    if (this.resultsElapsed === undefined) return;
    this.resultsElapsed += Math.min(delta, 100);
    const frames = this.gloryClip?.frames.length;
    const duration = frames ? ((frames - 1) * 1000) / TICKS_PER_SECOND : 900;
    if (this.resultsElapsed >= duration || this.reducedEffects)
      this.finishResultsAnimation();
    else this.drawGlory(this.resultsElapsed);
  }

  private drawGlory(elapsed?: number) {
    const clip = this.gloryClip;
    if (!clip) return;
    const still = elapsed === undefined;
    const index = still
      ? clip.stillIndex
      : Math.floor((elapsed * TICKS_PER_SECOND) / 1000);
    const frame = clip.frames[index]!;
    const camera = this.cameras.main;
    const focus = still ? this.highlight.focus(clip.verdict) : frame.rider;
    const compact = this.compactResults.matches;
    camera.setZoom(1);
    this.centerRideCamera(
      focus.x - (compact ? 0 : camera.width * 0.21),
      focus.y + (compact ? camera.height * 0.23 : 0),
    );
    this.renderFrame(frame, 0, true);
    if (still) this.highlight.draw(clip.verdict, frame, 0, true);
  }

  private updateProgressionHud() {
    const { multiplier, longest, glowing } = this.series;
    const celebrate = this.hud.updateProgression(
      this.mission?.points ?? this.freeRidePoints,
      multiplier,
      longest,
      glowing,
      this.attention.level,
    );
    if (celebrate)
      this.feedback.notice(this.rules.at, { id: '', text: ui.progression.dj });
  }

  private showMissionChoice() {
    const mission = this.mission ?? this.firstAid?.exercise;
    const goal = mission?.pendingChoice;
    if (!mission || !goal) return false;
    this.rider.speed = 0;
    this.controls.clear();
    this.publishRiderPosition(this.rider);
    this.updateDrivingHud(this.rider, this.controls.actions);
    this.questionDialog.show(
      this.dailyOrder?.question ?? {
        pytanie: translate(goal.pytanie),
        odpowiedzi: goal.odpowiedzi.map((key) => translate(key)),
        wyjasnienie: translate(goal.wyjasnienie),
        voiceKeys: goal,
      },
      (index) => {
        const answer = mission.answerChoice(index);
        if (answer?.verdict) {
          this.replays.capture(this.replay, [answer.verdict]);
          this.updateEscort([answer.verdict]);
        }
        if (answer)
          this.progress.recordQuizAnswer(
            answer.ruleId,
            answer.correct,
            this.content.balans.mastery,
          );
        this.updateProgressionHud();
        return answer;
      },
    );
    return true;
  }

  private showCollectibleQuestion() {
    if (this.examRide) return false;
    const { x, y, walking } = this.rider;
    const collectibles = this.collectibles;
    const nearby = walking ? collectibles?.nearby(x, y) : undefined;
    if (!collectibles || !nearby) {
      this.askedCollectible = undefined;
      return false;
    }
    if (
      nearby.id === this.askedCollectible ||
      (this.mission && nearby.id !== this.mission.collectibleTarget)
    )
      return false;

    const question = this.content.pytania.pytania.find(
      ({ id }) => id === nearby.question,
    );
    if (!question) return false;
    this.askedCollectible = nearby.id;
    this.rider.speed = 0;
    this.controls.clear();
    this.publishRiderPosition(this.rider);
    this.updateDrivingHud(this.rider, this.controls.actions);
    this.questionDialog.show(
      question,
      (index) => {
        const correct = index === question.poprawna;
        if (correct) {
          this.progress.collect(
            this.content,
            collectibles.field,
            nearby.id,
            question.przepisy,
          );
          collectibles.markFound(nearby.id);
          this.updateProgressionHud();
        } else if (nearby.kind !== 'mermaid' && nearby.kind !== 'gnome') {
          for (const rule of question.przepisy)
            this.progress.recordQuizAnswer(
              rule,
              false,
              this.content.balans.mastery,
            );
        }
        return {
          correct,
          outcome: correct ? ui.quiz.correct : ui.driving.collectionMiss,
        };
      },
      collectibles.questionLabel,
      nearby.kind === 'mermaid'
        ? localizedVoiceLine(`driving.mermaidFacts.${nearby.id}`)
        : undefined,
    );
    return true;
  }

  private showControlQuestion() {
    if (this.examRide || this.mission?.result) return false;
    const question = this.attention.pending;
    const { pos } = this.rulesRider;
    const stopped = this.rider.speed === 0;
    const finished = this.mission?.waitingForQuestion;
    const ready = this.questionStop.step(
      this.rider.speed,
      !!question && stopped && !!this.mission?.atServicePoint(pos),
      !!question &&
        stopped &&
        (finished ||
          (!this.rules.unsafeForReplay &&
            !this.activeAgents.some((agent) => agent.protectiveBrake) &&
            safeQuestionStop(
              this.world,
              this.rules.zones,
              pos,
              !!this.mission?.atTrainingCheckpoint(pos),
            ))),
    );
    if (!question || !ready || activeDialog()) return false;
    this.controls.clear();
    this.publishRiderPosition(this.rider);
    this.updateDrivingHud(this.rider, this.controls.actions);
    this.updateProgressionHud();
    this.updateMissionHud();
    this.questionDialog.show(question);
    return true;
  }

  private message(line: (typeof voiceNoticeIds)[number] | VoiceLine) {
    const voice = typeof line === 'string' ? localizedVoiceLine(line) : line;
    this.feedback.notice(this.rules.at, voice);
  }

  private toggleMode() {
    if (
      (this.tutorial && this.tutorial.step !== 'walk') ||
      this.controls.paused ||
      this.review ||
      this.questionDialog.open ||
      this.mission?.result ||
      this.missionInterrupted
    )
      return;
    if (this.water) {
      if (!swimming(this.water))
        this.message({ id: '', text: ui.driving.findBike });
      return;
    }
    if (this.rider.speed > 5) {
      this.message('driving.slowDown');
      return;
    }
    if (this.rider.walking && !canRide(this.rider, this.obstacles)) {
      this.message('driving.blocked');
      return;
    }
    this.rider.walking = !this.rider.walking;
    this.rider.speed = 0;
    this.controls.setWalking(this.rider.walking);
    if (this.rider.walking && !this.tutorial)
      this.message('driving.walkingHint');
  }
  private startRankingRide(mission: boolean) {
    const consent = this.progress.rankings?.consent;
    this.rankingRide =
      consent === undefined ||
      this.examRide ||
      this.dailyOrder ||
      (!mission && !this.rankingCity)
        ? undefined
        : new RideEvidence(rankingSeed(), consent);
  }

  private finishFreeRide() {
    const { rankingRide: ride, rankingCity: city } = this;
    if (this.mission || !city || !ride?.valid) return;
    this.rankingRide = undefined;
    void this.progress.rankings?.record(
      {
        kind: 'ride',
        city,
        ...ride.roadStats,
      },
      ride.seed,
      ride.consent,
      () => ride.digest(),
    );
  }

  private reset() {
    if (this.mission) {
      this.scene.restart({
        missionId: this.mission.definition.id,
        city: this.city,
        freeRide: this.freeRide,
        dailyOrder: this.dailyOrder,
      });
      return;
    }
    this.finishFreeRide();
    this.progress.store.rideTempo.reset();
    this.startRankingRide(false);
    this.water = undefined;
    Object.assign(this.rider, this.spawn, {
      speed: 0,
      walking: false,
    });
    this.traffic.reset(this.rankingRide?.seed);
    this.trafficEvents.reset(this.rankingRide?.seed);
    if (this.firstAid) this.resetFirstAid();
    if (this.school) this.resetSchool();
    this.environment.officerOrders = undefined;
    this.citySound.reset();
    this.syncActorObstacles();
    this.resetRules();
    this.controls.clear();
    Object.assign(this.controls.actions, {
      signal: null,
      looking: false,
      bell: false,
    });
    this.controls.setLights(false);
    this.controls.setWalking(false);
    this.centerRideCamera(this.rider.x, this.rider.y);
    this.replay.clear();
    this.atmosphere.reset();
    this.recordFrame(-FIXED_STEP);
    const frame = this.replay.frame(0)!;
    this.renderFrame(frame, 0);
    this.updateHudConditions(frame);
    this.openMissionDialogue();
  }
  private resetTutorialRider(origin: Pick<Rider, 'x' | 'y' | 'heading'>) {
    Object.assign(this.rider, origin, { speed: 0, walking: false });
    this.controls.clear();
    this.controls.setWalking(false);
    Object.assign(this.controls.actions, {
      signal: null,
      looking: false,
      bell: false,
    });
    this.progress.store.rideTempo.clearFraction();
    this.centerRideCamera(this.rider.x, this.rider.y);
    this.resetRules();
    this.replay.clear();
    this.recordFrame(-FIXED_STEP);
  }

  private resetHandlebar(reviewing = false) {
    this.approach.reset();
    this.controls.handlebarActive =
      !reviewing &&
      !this.water &&
      this.progress.store.profile.cameraMode === 'always';
    if (this.controls.handlebarActive) return;
    this.handlebar?.hide();
    this.cameras.main.setVisible(true);
  }

  private resetFirstAid() {
    const exercise = trainingFirstAid(this.world, this.content.misje);
    if (!exercise) return;
    const mission = new MissionSystem(
      exercise,
      this.world,
      this.content.balans,
    );
    this.firstAid = {
      exercise: mission,
      area: this.world.triggers.get(aidApproach)!,
    };
    this.markStop(mission.start);
  }

  // #329: the school forecourt in Miasteczko opens the same quiz as the menu.
  private resetSchool() {
    this.school = SchoolQuizEntrance.find(this.world);
    if (!this.school) return;
    const scale = 1 / this.world.metersPerPixel;
    const { area } = this.school;
    const x = area.x * scale,
      y = area.y * scale,
      width = area.width * scale,
      height = area.height * scale;
    this.schoolMarker ??= this.add.graphics().setDepth(8);
    const board = { x: x + width + 6, y: y + 6 };
    this.schoolMarker
      .clear()
      // Forecourt outline, like the first aid stop marker.
      .lineStyle(5, 0x1a1c2c)
      .strokeRect(x + 4, y + 4, width - 8, height - 8)
      .lineStyle(2, 0xffcd75)
      .strokeRect(x + 4, y + 4, width - 8, height - 8)
      // Notice board on two posts: a green panel with a question mark.
      .fillStyle(0x1a1c2c)
      .fillRect(board.x + 2, board.y + 16, 3, 12)
      .fillRect(board.x + 17, board.y + 16, 3, 12)
      .fillRect(board.x - 1, board.y - 1, 24, 19)
      .fillStyle(0x38b764)
      .fillRect(board.x + 1, board.y + 1, 20, 15)
      .fillStyle(0xf4f4f4)
      .fillRect(board.x + 8, board.y + 3, 6, 2)
      .fillRect(board.x + 13, board.y + 4, 2, 3)
      .fillRect(board.x + 10, board.y + 7, 3, 2)
      .fillRect(board.x + 10, board.y + 9, 2, 2)
      .fillRect(board.x + 10, board.y + 12, 2, 2);
  }

  private showSchoolQuiz() {
    const school = this.school;
    if (!school || this.mission || this.examRide || this.tutorial) return false;
    const step = school.step(
      this.rulesRider.pos,
      this.rider.speed,
      this.rider.walking,
    );
    if (step === 'hint') {
      if (this.progress.store.profile.hints !== 'finish')
        this.message('driving.schoolQuizHint');
      return false;
    }
    if (step !== 'open') return false;
    if (activeDialog() || this.phone.open || this.dialogue.open) {
      school.retry();
      return false;
    }
    this.rider.speed = 0;
    this.controls.clear();
    this.publishRiderPosition(this.rider);
    this.updateDrivingHud(this.rider, this.controls.actions);
    this.schoolQuiz ??= this.createSchoolQuiz();
    this.schoolQuiz.openModule();
    return true;
  }

  private createSchoolQuiz() {
    const panel = quizPanel(this.progress, this.content, {
      closeLabel: ui.quiz.backToRide,
      exam: {
        available: () =>
          this.progress.unlocks(this.content).has('egzamin_licencji'),
        // The same path as the campaign panel and the menu exam button.
        open: () => this.scene.start('MainMenu', { openExam: true }),
      },
    });
    panel.dialog.addEventListener('close', () => {
      this.controls.clear();
      this.controls.focusRide();
    });
    document.body.append(panel.dialog);
    return panel;
  }

  private markStop(position: Vec2) {
    const x = position.x / this.world.metersPerPixel;
    const y = position.y / this.world.metersPerPixel;
    this.missionMarker ??= this.add.graphics().setDepth(8);
    this.missionMarker
      .clear()
      .lineStyle(5, 0x1a1c2c)
      .strokeRect(x - 16, y - 16, 32, 32)
      .lineStyle(2, 0xffcd75)
      .strokeRect(x - 16, y - 16, 32, 32);
  }

  private resetRules() {
    const shortcut = this.mission?.definition.skrot?.odcinek;
    const zone = shortcut
      ? this.world.zones.find(({ id }) => id === shortcut)
      : undefined;
    this.shortcutApproach =
      zone && this.world.accessByZone.get(zone)?.code === 'B-1'
        ? zone
        : undefined;
    this.rider.blockedSeconds = 0;
    this.rider.lastBounce = undefined;
    this.rider.rebound = undefined;
    this.resetHandlebar();
    this.environment.time = missionTime(
      this.world,
      this.mission?.definition,
      0,
    );
    this.rulesRider.shoulderCheck!.lastLeftAt = -Infinity;
    this.stopListeningForVerdicts?.();
    this.rules = new RuleEngine(
      this.world,
      this.content,
      this.intersectionManager,
    );
    this.contextHints = new ContextHints(
      this.world,
      this.content.balans,
      !!this.examRide,
      () => this.rules.lightsGraceUntil,
    );
    this.trainingSigns =
      this.mapId === defaultMap &&
      !this.examRide &&
      !this.mission &&
      !this.tutorial
        ? this.world.signs.filter(
            (sign) =>
              Object.hasOwn(trainingSignHints, sign.code) &&
              (sign.code !== 'B-2' || sign.exceptBicycles),
          )
        : [];
    this.contextHint = undefined;
    this.controlCues.lights = this.controlCues.dismount = false;
    this.feedback.reset(this.rules.counts);
    this.listenForVerdicts();
  }

  private listenForVerdicts() {
    const engine = this.rules;
    this.stopListeningForVerdicts = engine.onVerdict((verdict) => {
      this.tickVerdicts.push(verdict);
      this.contextHints.record(verdict.ruleId);
    });
  }

  private placeRider(spawn: MissionSpawn) {
    this.water = undefined;
    const scale = this.world.metersPerPixel;
    Object.assign(this.rider, {
      blockedSeconds: 0,
      lastBounce: undefined,
      rebound: undefined,
      x: spawn.x / scale,
      y: spawn.y / scale,
      heading: spawn.heading,
      speed: 0,
      walking: false,
    });
  }

  private createMission(definition: MissionDefinition) {
    const balance = this.content.balans;
    const world = this.dailyOrder
      ? {
          ...this.world,
          pois: new Map([
            ...this.world.pois,
            ...this.dailyOrder.route.steps.map(
              ({ poi }) => [poi.id, poi] as const,
            ),
          ]),
        }
      : this.world;
    return new MissionSystem(
      definition,
      world,
      this.examRide
        ? {
            ...balance,
            misja: {
              ...balance.misja,
              major_do_porazki: balance.licencja.przejazd_max_major + 1,
            },
          }
        : balance,
      definition.wyscig &&
        new MissionRace(
          definition.wyscig.trasa_rywala,
          definition,
          this.world,
          this.content,
          this.dailyOrder && dailyRivalScoreLimit(balance.misja),
          this.dailyOrder && 'turbo',
        ),
      this.examRide ? 0 : this.series.consecutive,
      { cleanTimeBonus: Boolean(this.dailyOrder) },
    );
  }

  private takePhoto(showHint = false) {
    if (
      this.tutorial ||
      this.water ||
      this.photoPending ||
      this.dialogue.open ||
      this.review ||
      this.phone.open ||
      this.questionDialog.open ||
      this.controls.paused ||
      this.missionInterrupted ||
      this.mission?.result
    )
      return false;
    const scale = this.world.metersPerPixel;
    const position = { x: this.rider.x * scale, y: this.rider.y * scale };
    const { speed, walking } = this.rider;
    const milestones = this.progress.milestones(this.content);
    const { signPhotos } = this.progress.store.profile;
    const photo =
      this.mission?.target?.goal.typ === 'sfotografuj'
        ? this.mission.photograph(position, speed)
        : undefined;
    if (photo) {
      // A decoy explains why it fits here; the odd one out explains itself.
      if (photo.explanation)
        this.message(localizedVoiceLine(photo.explanation));
      if (!photo.correct && photo.hint)
        this.message(localizedVoiceLine(photo.hint));
      const sign = this.world.signs.find(({ id }) => id === photo.sign);
      if (
        sign &&
        milestones.signs.has(sign.code) &&
        !Object.hasOwn(signPhotos, sign.code)
      )
        this.captureSign(sign);
      this.updateMissionHud();
      return true;
    }
    if (this.mission) return false;

    const sign = nearbyPhotoSubject(
      this.world,
      position,
      speed,
      walking,
      milestones.signs,
      signPhotos,
      this.content.balans.album.zasieg_zdjecia_m,
    );
    if (sign)
      this.captureSign({
        code: sign.code,
        ...photoCenter(sign, this.world.metersPerPixel),
      });
    else if (showHint || walking) this.message('m5c.noPhoto');
    return Boolean(sign);
  }

  private captureSign(sign: Vec2 & { code: string }) {
    const camera = this.cameras.main;
    camera.setVisible(true);
    const scale = this.world.metersPerPixel;
    const centerX =
      camera.x + (sign.x / scale - camera.worldView.x) * camera.zoomX;
    const centerY =
      camera.y + (sign.y / scale - camera.worldView.y) * camera.zoomY;
    const size = 64;
    const { width, height } = this.game.canvas;
    const x = Math.max(
      0,
      Math.min(width - size, Math.round(centerX - size / 2)),
    );
    const y = Math.max(
      0,
      Math.min(height - size, Math.round(centerY - size / 2)),
    );

    this.photoPending = true;
    const { progress, content, controls } = this;
    this.game.renderer.snapshotArea(x, y, size, size, (image) => {
      if (this.controls === controls) this.photoPending = false;
      if (image instanceof HTMLImageElement) {
        if (
          progress.photograph(content, sign.code, image.src) &&
          controls.root.isConnected
        ) {
          audio.play('unlock');
          this.message('m5c.photoSaved');
        }
      } else if (controls.root.isConnected) {
        this.message('m5c.photoFailed');
      }
    });
  }

  private updateMissionHud() {
    if (!this.mission) return;
    const scale = this.world.metersPerPixel;
    const target = this.mission.target;
    if (target !== this.displayedTarget) {
      this.displayedTarget = target;
      // The fans have no separate traffic event to announce the walking zone.
      if (
        target?.goal.opis &&
        this.mission.walkingZone?.group === 'kibice' &&
        target.area === this.mission.walkingZone.area
      )
        audio.read('feedback', localizedVoiceLine(target.goal.opis));
      if (target && (target.goal.typ !== 'dogon' || target.eventWaypoint))
        this.markStop(boxCenter(target.area));
      else this.missionMarker!.clear();
    }
    this.missionHud?.update(
      this.mission,
      { x: this.rider.x * scale, y: this.rider.y * scale },
      this.rulesRider.helmet.fastened,
      this.controls.actions.lights,
      this.progress.store.profile.reflectiveVest,
      this.missionInterrupted,
      this.checkpointHint,
      this.rider.speed,
      this.controls.handlebarActive ? this.rider.heading : undefined,
      this.trafficEvents.detour?.waypoint(target?.position),
    );
  }

  private syncActorObstacles() {
    const scale = 1 / this.world.metersPerPixel;
    for (let i = 0; i < this.agents.length; i++) {
      placeTrafficObstacles(
        this.actorObstacles[i]!,
        this.agents[i]!,
        this.world.metersPerPixel,
      );
    }
    for (let i = 0; i < this.eventObstacles.length; i++) {
      const obstacle = this.eventObstacles[i]!;
      const prop = this.trafficEvents.props[i]!;
      if (obstacle.rotation && prop.active) {
        obstacle.rotation.cos = Math.cos(prop.heading);
        obstacle.rotation.sin = Math.sin(prop.heading);
      }
      const doorReach = i === 1 ? 19 : 0;
      obstacle.x = prop.active
        ? prop.x * scale +
          doorReach * Math.cos(prop.heading) -
          obstacle.width / 2
        : -1000;
      obstacle.y = prop.active
        ? prop.y * scale +
          doorReach * Math.sin(prop.heading) -
          obstacle.height / 2
        : -1000;
    }
  }

  private updateEscort(verdicts: readonly Verdict[]) {
    if (!this.companions.length) return;
    const last = this.replay.size - 1;
    this.escort = stepEscort(
      this.escort,
      this.replay.frame(last)!.at,
      this.replay.frame(last - companionDelay)?.at,
      verdicts,
    );
    for (const mistake of this.escort.notices)
      this.feedback.escort(mistake.ruleId);
  }

  private recordFrame(at = this.rules.at) {
    const actions = this.controls.actions;
    this.replay.record(
      at,
      this.environment,
      this.rider,
      actions,
      this.agents,
      this.trafficEvents.props,
      this.rules.signal === 'none' ? null : this.rules.signal,
      this.progress.store.profile.reflectiveVest,
      this.water,
      this.mission?.race,
    );
  }

  private enterWater(entry: WaterEntry) {
    const scale = this.world.metersPerPixel;
    const roads: Obstacle[] = this.world.zones
      .filter((z) => z.kind === 'roadway')
      .map(({ x, y, width, height }) => ({
        x: x / scale,
        y: y / scale,
        width: width / scale,
        height: height / scale,
        kind: 'wall',
      }));
    const plan = planWaterFall(
      entry,
      this.rider,
      this.obstacles,
      this.worldWidth,
      this.worldHeight,
      roads,
      Boolean(this.reducedEffects),
    );
    if (!plan) return;
    this.water = { plan, tick: 0 };
    this.waterAt = this.rules.at + FIXED_STEP;
    this.skipWater = false;
    this.resetHandlebar();
    this.controls.clear();
    this.rider.walking = true;
    this.controls.setWalking(true);
    this.controls.mode.textContent = ui.driving.waterTitle;
    this.questionStop.interrupt();
  }

  private recoverBike() {
    const water = this.water!;
    const { plan } = water;
    if (!swimming(water)) {
      if (
        Math.hypot(this.rider.x - plan.bike.x, this.rider.y - plan.bike.y) <=
        pickupRadius
      ) {
        this.water = undefined;
        this.rider.blockedSeconds = 0;
        this.rider.lastBounce = undefined;
        this.rider.rebound = undefined;
        this.rider.speed = 0;
        this.controls.clear();
        this.controls.setWalking(true);
      }
      return;
    }
    this.water = advanceWater(water, this.skipWater);
    const duration = fallTicks(plan.reduced);
    if (this.water.tick === Math.ceil(duration * 0.16)) audio.play('splash');
    if (this.water.tick === Math.ceil(duration * 0.28)) audio.play('sputter');
    if (swimming(this.water)) return;
    Object.assign(this.rider, plan.shore, {
      heading: Math.atan2(
        plan.bike.y - plan.shore.y,
        plan.bike.x - plan.shore.x,
      ),
    });
    this.controls.clear();
    this.controls.mode.textContent = ui.driving.findBike;
    this.message({ id: '', text: ui.driving.waterHint });
  }

  private announceTrainingSign() {
    const { pos, heading, mode } = this.rulesRider;
    if (mode !== 'riding' || this.progress.store.profile.hints === 'finish')
      return;
    const dx = Math.cos(heading),
      dy = Math.sin(heading);
    for (const sign of this.trainingSigns) {
      const facing = sideVector[sign.facing];
      if (dx * facing.x + dy * facing.y > -Math.SQRT1_2) continue;
      const x = sign.x - pos.x,
        y = sign.y - pos.y;
      const ahead = x * dx + y * dy;
      if (ahead < 0 || ahead > 8 || Math.abs(x * dy - y * dx) > 5.5) continue;
      this.message(
        trainingSignHints[sign.code as keyof typeof trainingSignHints],
      );
      // One tip per sign type during a free ride, even at a four-arm junction.
      this.trainingSigns = this.trainingSigns.filter(
        (other) => other.code !== sign.code,
      );
      break;
    }
  }

  private stepWorld(collided: boolean, meters: number) {
    const source = this.rider;
    const rider = this.rulesRider;
    const scale = this.world.metersPerPixel;
    rider.pos.x = source.x * scale;
    rider.pos.y = source.y * scale;
    rider.speed = source.speed * scale;
    rider.heading = source.heading;
    rider.mode = source.walking ? 'walking_bike' : 'riding';
    rider.signal = this.controls.actions.signal ?? 'none';
    // A glance to the right is not a left shoulder check (MAN-03/MAN-07).
    if (this.controls.actions.looking && this.controls.gaze <= 0)
      rider.shoulderCheck!.lastLeftAt = this.rules.at;
    rider.lights!.front = rider.lights!.rear = this.controls.actions.lights;
    rider.handsOnBar = rider.signal === 'none' ? 2 : 1;
    rider.reflectiveVest = this.progress.store.profile.reflectiveVest;
    this.environment.time = missionTime(
      this.world,
      this.mission?.definition,
      this.rules.at + FIXED_STEP,
    );
    if (this.trainingSigns.length && !this.tutorial)
      this.announceTrainingSign();
    this.trafficEvents.step(rider);
    this.environment.officerOrders = this.trafficEvents.officerOrders;
    const cyclist = this.trafficEvents.wrongWayCyclist;
    this.traffic.step(
      this.environment,
      rider,
      this.trafficEvents.trafficObstacle,
    );
    this.activeAgents.length = 0;
    for (const agent of this.agents)
      if (agent !== this.traffic.coach && agent.active !== false)
        this.activeAgents.push(agent);
    if (
      this.traffic.showCoachHint &&
      this.progress.store.profile.hints !== 'finish'
    )
      this.message('driving.coachHint');
    if (
      this.shortcutApproach &&
      contains(this.shortcutApproach, rider.pos, 12)
    ) {
      if (
        this.progress.store.profile.hints !== 'finish' &&
        !contains(this.shortcutApproach, rider.pos)
      )
        this.message('driving.shortcutHint');
      this.shortcutApproach = undefined;
    }
    if (cyclist) this.activeAgents.push(cyclist);
    this.mission?.chase?.step(
      rider.pos,
      this.activeAgents,
      this.mission.elapsedSeconds,
      this.environment,
    );
    this.tickVerdicts.length = 0;
    if (source.impact) this.rules.relocate(rider);
    else
      this.rules.step(
        rider,
        this.activeAgents,
        this.environment,
        this.trafficEvents.hazards,
      );
    // A forced dismount and the return to the bike earn no habits or rewards.
    if (this.water) {
      for (let i = this.tickVerdicts.length - 1; i >= 0; i--)
        if (this.tickVerdicts[i]!.kind === 'good')
          this.tickVerdicts.splice(i, 1);
    }
    if (this.tutorial) {
      this.recordFrame();
      return;
    }
    if (!this.examRide) {
      for (const verdict of this.tickVerdicts)
        this.series.receive(verdict.kind);
      if (this.mission) {
        if (this.tickVerdicts.length)
          this.missionVerdictBatches.push(this.tickVerdicts.slice());
      } else {
        this.progress.recordRide(
          this.tickVerdicts,
          this.series.longest,
          this.content.balans.mastery,
          undefined,
          this.mapId === defaultMap ? undefined : this.mapId,
        );
      }
      this.attention.step(this.tickVerdicts, !this.water && rider.speed > 0);
    }
    const aid = this.firstAid;
    if (aid && !aid.exercise.result && contains(aid.area, rider.pos)) {
      aid.exercise.step(
        rider.pos,
        [],
        this.startForced,
        this.forcedPending,
        undefined,
        rider.speed,
      );
      if (aid.exercise.result) this.missionMarker?.clear();
    }
    const collectible = this.mission?.collectibleTarget;
    const effects = this.mission?.step(
      rider.pos,
      this.tickVerdicts,
      this.startForced,
      this.forcedPending,
      this.mission.preparingBike
        ? {
            helmet: rider.helmet.worn && rider.helmet.fastened,
            lights: rider.lights!.front && rider.lights!.rear,
            vest: rider.reflectiveVest,
          }
        : undefined,
      rider.speed,
      !this.examRide && Boolean(this.attention.pending),
      source.walking &&
        collectible !== undefined &&
        this.collectibles?.has(collectible),
      Boolean(this.water),
      source.walking,
    );
    this.rankingRide?.road(
      this.tickVerdicts,
      meters,
      collided ||
        Boolean(effects?.respawn) ||
        this.rules.unsafeForReplay ||
        this.activeAgents.some(
          ({ protectiveBrake }) => protectiveBrake === true,
        ),
    );
    this.syncActorObstacles();
    this.recordFrame();
    this.updateEscort(this.tickVerdicts);
    this.glory?.record(
      this.rules.at,
      this.tickVerdicts,
      collided ||
        Boolean(effects?.respawn) ||
        this.rules.unsafeForReplay ||
        this.activeAgents.some(
          ({ protectiveBrake }) => protectiveBrake === true,
        ),
    );

    if (effects?.events)
      for (const event of effects.events)
        this.events.emit('mission:forced-event', event);

    if (this.tickVerdicts.length) {
      const kind =
        this.tickVerdicts.find(({ kind }) => kind === 'major')?.kind ??
        this.tickVerdicts.find(({ kind }) => kind === 'minor')?.kind ??
        'good';
      verdictHaptics(kind, this.progress.store.profile.haptics !== false);
      if (this.mission && !this.examRide)
        this.replays.capture(this.replay, this.tickVerdicts);
      this.feedback.showCounts(this.rules.counts);
      if (!this.mission?.result) {
        for (const verdict of this.tickVerdicts)
          this.feedback.receive(verdict, this.rules.at, this.reducedEffects);
      }
    }
    if (effects?.respawn) {
      this.returnToCheckpoint(effects.respawn);
      if (!effects.missingHabit) return;
      const hint = localizedVoiceLine(
        effects.missingHabit.hintKey ?? 'missionUi.checkpointHint',
      );
      this.checkpointHint = hint.text;
      this.questionStop.interrupt();
      this.missionInterrupted = true;
      if (
        !this.attention.pending &&
        this.progress.store.profile.hints !== 'finish'
      )
        this.feedback.lesson(this.rules.at, hint);
    }
  }

  private returnToCheckpoint(spawn: MissionSpawn) {
    this.resetHandlebar();
    this.glory?.interrupt(this.rules.at);
    this.placeRider(spawn);
    this.controls.clear();
    this.controls.setWalking(false);
    this.rulesRider.shoulderCheck!.lastLeftAt = -Infinity;
    this.stopListeningForVerdicts?.();
    this.rules = this.rules.afterCheckpoint();
    this.listenForVerdicts();
    this.centerRideCamera(this.rider.x, this.rider.y);
    this.replay.clear();
    this.escort = { ...emptyEscort, repeated: this.escort.repeated };
    this.recordFrame();
  }

  private playReplay() {
    const review = this.review;
    if (!review) return;
    review.index = 0;
    review.playback = review.playback === undefined ? 0 : undefined;
    this.replayDialog.setPlaying(review.playback !== undefined);
  }

  private closeReview() {
    if (!this.review) return;
    this.review = undefined;
    this.replayDialog.close();
    this.highlight.clear();
    const result = this.mission?.result;
    if (result?.status === 'failed') this.drawFinalFrame(result.verdict);
    else if (this.gloryClip) this.drawGlory();
    else this.drawFinalFrame();
  }

  private updateReview(delta: number) {
    const review = this.review!;
    const { verdict, frames } = review.moment;
    const last = frames.at(-1)!;
    if (review.playback !== undefined) {
      const at = frames[0]!.at + review.playback / 1000;
      while (
        review.index < frames.length - 1 &&
        frames[review.index + 1]!.at <= at
      )
        review.index++;
      if (at >= last.at) {
        review.playback = undefined;
        this.replayDialog.setPlaying(false);
      } else review.playback += Math.min(delta, 100);
    }
    const playing = review.playback !== undefined;
    const frame = playing ? frames[review.index]! : last;
    const focus =
      playing || !verdict ? frame.rider : this.highlight.focus(verdict);
    this.cameras.main.setZoom(
      this.drivingZoom * (playing || this.reducedEffects ? 1 : 1.5),
    );
    this.centerRideCamera(focus.x, focus.y);
    this.renderFrame(frame, 0, true);
    if (!verdict) this.highlight.clear();
    else
      this.highlight.draw(
        verdict,
        frame,
        review.playback ?? 0,
        this.reducedEffects,
      );
  }

  update(time: number, delta: number) {
    if (!this.ready) return;
    const input = this.controls.read();
    const cameraMode = this.progress.store.profile.cameraMode ?? 'overhead';
    if (
      cameraMode === 'always' &&
      !this.water &&
      !this.review &&
      !this.results?.open &&
      !this.mission?.result
    )
      this.resetHandlebar();
    if (this.handlebar && cameraMode === 'overhead') {
      this.resetHandlebar();
      this.handlebar = undefined;
    }
    this.tutorial?.refresh();
    const quiet = this.controls.paused || this.phone.open || document.hidden;
    audio.setActivity(
      !quiet && (!this.mission?.result || this.dialogue.open),
      this.dialogue.open ||
        this.questionDialog.open ||
        !!this.garage?.open ||
        !!this.schoolQuiz?.dialog.open ||
        this.missionInterrupted,
    );
    if (this.review) {
      if (!document.hidden) this.updateReview(delta);
      return;
    }
    if (this.results?.open) {
      if (!document.hidden) this.updateResults(delta);
      return;
    }
    if (
      quiet ||
      this.garage?.open ||
      this.schoolQuiz?.dialog.open ||
      this.dialogue.open ||
      this.questionDialog.open ||
      this.missionInterrupted ||
      this.mission?.result
    ) {
      this.hud.hideHint();
      this.progress.store.rideTempo.clearFraction();
      this.questionStop.interrupt();
      audio.updateSiren(0);
      if (this.controls.paused) audio.stopReading('feedback');
      return;
    }
    this.measureGraphicsQuality();
    if (!swimming(this.water))
      this.citySound.input(this.rider, input, this.controls.actions.bell);
    const seconds = Math.min(delta / 1000, 0.1);
    if (this.progress.playFor(seconds, this.breakMinutes))
      showBreakReminder(this.controls.root);
    const { rideTempo, profile } = this.progress.store;
    const steps = rideTempo.steps(seconds, profile.gameSpeed);
    if (rideTempo.slowed) this.rankingRide = undefined;
    for (let tick = 0; tick < steps; tick++) {
      // The finish freezes scoring and the world. Only the quiet interval
      // before a pending question continues to advance in fixed steps.
      if (this.mission?.waitingForQuestion) {
        if (this.showControlQuestion()) {
          this.progress.store.rideTempo.clearFraction();
          break;
        }
        continue;
      }
      const { x, y, walking } = this.rider;
      this.rankingRide?.step(
        input,
        this.controls.gaze > 0
          ? { ...this.controls.actions, looking: false }
          : this.controls.actions,
        walking,
        this.rulesRider.helmet.fastened,
        this.rulesRider.phoneInHand,
      );
      const wasSwimming = swimming(this.water);
      const hit =
        !wasSwimming &&
        (!this.tutorial || this.tutorial.canRide) &&
        !this.mission?.preparingBike &&
        stepRider(
          this.rider,
          input,
          this.obstacles,
          this.worldWidth,
          this.worldHeight,
          FIXED_STEP,
          this.ridingTuning,
        );
      if (this.water) this.recoverBike();
      else if (typeof hit === 'object') this.enterWater(hit);
      const collided = Boolean(hit) || !!this.water;
      if (collided && this.rider.impact === 'bounce') audio.play('bump');
      if (collided && this.rider.impact === 'rescue' && !this.reducedEffects)
        for (const view of [this.game.canvas, this.controls.root])
          view.animate(
            [{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }],
            180,
          );
      if (hit && !this.water && !this.tutorial) {
        // Check the contact side before a bounce or rescue moves the rider away.
        const locked = this.districtGates?.near(x, y);
        if (locked)
          this.feedback.notice(this.rules.at, {
            id: '',
            text: ui.driving.districtLocked,
          });
        else this.message('driving.collision');
      }
      const meters =
        this.water || wasSwimming
          ? 0
          : riddenMeters(this.rider, x, y, walking, this.world.metersPerPixel);
      if (!this.tutorial && !this.examRide)
        this.progress.store.recordDistance(meters);
      this.stepWorld(collided, meters);
      const target =
        this.mission?.target?.position ?? this.campaignTarget?.center;
      const hintsPaused = Boolean(
        this.tutorial ||
        this.water ||
        this.mission?.preparingBike ||
        this.missionInterrupted,
      );
      this.contextHint = hintsPaused
        ? undefined
        : this.contextHints.update(
            this.rulesRider,
            this.rules.zones.driveway ? undefined : this.rules.zones.lane,
            this.rules.at,
            this.environment,
            this.progress.store.profile,
            this.trafficEvents.detour?.waypoint(target) ?? target,
          );
      this.controlCues.lights = !hintsPaused && this.contextHints.cues.lights;
      this.controlCues.dismount =
        !hintsPaused && this.contextHints.cues.dismount;
      if (this.water) {
        this.controls.handlebarActive = false;
        if (
          this.mission &&
          !this.examRide &&
          ((wasSwimming && !swimming(this.water)) ||
            (swimming(this.water) && this.mission.result))
        )
          this.replays.captureWater(this.replay, this.waterAt);
      } else if (cameraMode === 'intersections') {
        this.controls.handlebarActive = this.approach.update(
          this.rules.zones,
          this.rulesRider,
          this.world,
        );
      } else {
        this.controls.handlebarActive = cameraMode === 'always';
      }
      if (this.controls.handlebarActive && !this.handlebarIntroduced) {
        this.handlebarIntroduced = true;
        this.message({ id: '', text: ui.driving.handlebarIntro });
      }
      if (this.tutorial) {
        this.tutorial.ride(
          this.rider,
          input,
          FIXED_STEP,
          collided,
          this.rulesRider.pos,
          this.rules.stopReady,
        );
        continue;
      }
      if (this.mission?.result || this.missionInterrupted) {
        this.progress.store.rideTempo.clearFraction();
        this.presentMissionResult();
        break;
      }
      if (this.water) continue;
      if (this.mission?.waitingForQuestion) {
        // A rolling finish is not a stationary pickup or delivery.
        if (this.rider.speed !== 0) this.questionStop.interrupt();
        this.rider.speed = 0;
        this.controls.clear();
        this.updateMissionHud();
        this.progress.store.rideTempo.clearFraction();
        break;
      }
      if (
        this.showMissionChoice() ||
        this.showCollectibleQuestion() ||
        this.showControlQuestion() ||
        this.showSchoolQuiz()
      ) {
        this.progress.store.rideTempo.clearFraction();
        break;
      }
    }
    if (this.results?.open || this.failureDialog?.open) return;
    if (!this.controls.paused) this.updateCampaignGuide();
    const sirenVolume = this.renderFrame(
      this.replay.frame(this.replay.size - 1)!,
      delta,
    );
    if (this.tutorial) {
      const target = this.tutorial.target;
      this.tutorialMarker?.clear();
      if (this.tutorial.showTarget)
        this.tutorialMarker
          ?.lineStyle(2, 0xffcd75)
          .strokeCircle(target.x, target.y, 13);
      this.tutorial.drawArrow(this.rider, this.world.metersPerPixel);
    } else this.updateProgressionHud();
    if (!this.mission?.result && !this.questionDialog.open)
      this.feedback.update(
        this.rules.at,
        this.trafficEvents.notice,
        sirenVolume > 0,
      );
    if (
      this.missionHud &&
      (time - this.missionHudAt >= 50 ||
        this.missionInterrupted ||
        this.mission?.result)
    ) {
      this.missionHudAt = time;
      this.updateMissionHud();
    }
    this.publishRiderPosition(this.rider);
    if (
      time - this.hudAt > 100 ||
      this.missionInterrupted ||
      this.mission?.result
    ) {
      this.hudAt = time;
      this.debug.update(
        this.rules,
        this.world,
        this.environment,
        this.traffic,
        this.rulesRider.pos,
      );
      this.updateDrivingHud(this.rider, this.controls.actions);
      this.updateHudConditions(this.replay.frame(this.replay.size - 1)!);
    }
  }

  private publishRiderPosition(r: Rider) {
    const canvas = this.game.canvas;
    const x = String(Math.round(r.x));
    const y = String(Math.round(r.y));
    const pxPerSecond = String(r.speed);
    const coach = this.traffic.coach;
    if (coach) {
      const center = coach.signalActive
        ? String(Math.round(coach.pos.x / this.world.metersPerPixel))
        : '';
      if (canvas.dataset.reversingCoach !== center)
        canvas.dataset.reversingCoach = center;
    }
    if (canvas.dataset.x !== x) canvas.dataset.x = x;
    if (canvas.dataset.y !== y) canvas.dataset.y = y;
    if (canvas.dataset.speed !== pxPerSecond)
      canvas.dataset.speed = pxPerSecond;
    const walking = String(r.walking);
    if (canvas.dataset.walking !== walking) canvas.dataset.walking = walking;
  }

  private updateSpeed(r: Rider) {
    const speed = `${Math.round(r.speed * METERS_PER_PIXEL * 3.6)} ${ui.driving.unit}`;
    if (this.controls.speed.textContent !== speed)
      this.controls.speed.textContent = speed;
  }

  private updateDrivingHud(r: Rider, actions: typeof this.controls.actions) {
    this.updateSpeed(r);
    const canvas = this.game.canvas;
    const signalReady = String(this.rules.signalReady);
    if (canvas.dataset.signalReady !== signalReady)
      canvas.dataset.signalReady = signalReady;
    const drivewayStopReady = String(this.rules.drivewayStopReady);
    if (canvas.dataset.drivewayStopReady !== drivewayStopReady)
      canvas.dataset.drivewayStopReady = drivewayStopReady;
    const stopReady = String(this.rules.stopReady);
    if (canvas.dataset.stopReady !== stopReady)
      canvas.dataset.stopReady = stopReady;
    const notice = this.trafficEvents.notice;
    const trafficEvent = notice?.id ?? '';
    if (canvas.dataset.trafficEvent !== trafficEvent)
      canvas.dataset.trafficEvent = trafficEvent;
    const officerCleared = String(Boolean(notice?.officerCleared));
    if (canvas.dataset.officerCleared !== officerCleared)
      canvas.dataset.officerCleared = officerCleared;
    const signal = this.rules.signal;
    const inputs = JSON.stringify({
      ...actions,
      signal: signal === 'none' ? null : signal,
    });
    if (canvas.dataset.actions !== inputs) canvas.dataset.actions = inputs;
  }

  private get reducedEffects() {
    return (
      this.reducedMotion.matches || this.progress.store.profile.reducedEffects
    );
  }

  private renderedWeather(frame: ReplayFrame) {
    const { weather } = frame.environment;
    return weather === 'clear' && this.controls.rain ? 'rain_light' : weather;
  }

  // Time since dusk follows the ride clock, so replays light the same lamps.
  private updateLamplighter(
    frame: ReplayFrame,
    night: boolean,
    reduced: boolean,
  ) {
    const lamplighter = this.lamplighter;
    if (!lamplighter) return;
    const { at } = frame;
    if (!this.controls.previewNight || at < (this.previewNightSince ?? at))
      this.previewNightSince = undefined;
    if (this.controls.previewNight) this.previewNightSince ??= at;
    const since =
      frame.environment.time !== 'day'
        ? Math.min(at, duskStartsAt(this.world, this.mission?.definition))
        : this.previewNightSince;
    const elapsed = since === undefined ? undefined : at - since;
    const { plan, art, state, dark } = lamplighter;
    lamplighterAt(plan, elapsed, undefined, state);
    this.lighting.unlit = unlitLamps(plan, state.lit, dark);
    const step = reduced ? 0 : Math.floor((elapsed ?? 0) * 4);
    art.update(this.cameras.main, state, step, night);
    const m = this.world.metersPerPixel;
    if (this.handlebar)
      this.handlebar.lamplighter = {
        x: state.x * m,
        y: state.y * m,
        pose: state.pose,
        step,
      };
  }

  private night(frame: ReplayFrame) {
    return this.controls.previewNight || frame.environment.time !== 'day';
  }

  private updateHudConditions(frame: ReplayFrame) {
    this.hud.updateConditions(
      this.rulesRider.helmet.fastened,
      this.controls.actions.lights,
      this.night(frame),
      this.renderedWeather(frame),
    );
  }

  private get drivingZoom() {
    const { width, height } = this.scale;
    // A larger logical Canvas viewport would draw substantially more world
    // images at 0.75×. At 1× it also avoids resampling the static map tiles.
    return this.game.renderer.type === CANVAS &&
      width * height >= nativeCanvasZoomArea
      ? 1
      : standardDrivingZoom;
  }

  private centerRideCamera(x: number, y: number) {
    this.cameraFocus.x = x;
    this.cameraFocus.y = y;
    this.positionRideCamera();
  }

  private positionRideCamera() {
    const camera = this.cameras.main;
    const { width, height, zoom } = camera;
    const x = camera.clampX(this.cameraFocus.x - width / 2);
    const y = camera.clampY(this.cameraFocus.y - height / 2);
    // Keep the unrounded focus for the next interpolation, even on a slow ride.
    this.cameraFocus.x = x + width / 2;
    this.cameraFocus.y = y + height / 2;
    camera.setScroll(
      pixelScroll(x, width, zoom, this.worldWidth),
      pixelScroll(y, height, zoom, this.worldHeight),
    );
  }

  private renderFrame(frame: ReplayFrame, delta: number, reviewing = false) {
    const { rider: r, at } = frame;
    if (frame.rival) this.rivalArt?.draw(frame.rival);
    if (this.review) this.replayDialog.rival.show(frame.rival?.consequence);
    else if (!reviewing) this.missionHud?.rival.show(frame.rival?.consequence);
    const night = this.night(frame);
    const lowLight = night || lightsRequired(frame.environment);
    const weather = this.renderedWeather(frame);
    const reduced = this.reducedEffects;
    const camera = this.cameras.main,
      look = r.speed * 0.5;
    const water = frame.water;
    if (water && !water.plan.reduced && swimming(water)) {
      const t = water.tick / fallTicks(false);
      const zoom = this.drivingZoom * (1 + Math.min(1, t * 6, (1 - t) * 7));
      camera.setZoom(zoom);
    } else if (!reviewing) {
      const zoom = this.drivingZoom;
      if (camera.zoom !== zoom) camera.setZoom(zoom);
    }
    const targetX = r.x + Math.cos(r.heading) * look,
      targetY = r.y + Math.sin(r.heading) * look;
    const blend = 1 - Math.exp(-delta / 160);
    this.cameraFocus.x += (targetX - this.cameraFocus.x) * blend;
    this.cameraFocus.y += (targetY - this.cameraFocus.y) * blend;
    this.positionRideCamera();
    if (reviewing) this.resetHandlebar(true);
    const profile = this.progress.store.profile;
    if (
      !reviewing &&
      showMinimap(
        profile.minimap,
        !!this.examRide,
        this.controls.handlebarActive,
      )
    ) {
      this.minimap ??= new Minimap(
        this.controls.root,
        this.world,
        profile.completed,
        this.collectibles?.found,
        this.school?.door,
      );
      this.minimap.draw(
        this.time.now,
        this.rulesRider.pos,
        r.heading,
        this.mission?.target?.position ?? this.campaignTarget?.center,
        this.trafficEvents.detour,
      );
    } else this.minimap?.hide();
    if (this.controls.handlebarActive)
      this.handlebar ??= this.createHandlebar?.();
    this.updateLamplighter(frame, night, reduced);
    const covered = this.handlebar?.draw(
      this.controls.root,
      frame,
      this.environment,
      this.controls.handlebarActive,
      this.controls.gaze,
      delta,
      this.controls.lite,
      reduced,
      night,
      this.progress.store.profile.cameraMode === 'always',
      this.progress.store.profile.colorblind,
    );
    const hintsHidden = Boolean(
      reviewing ||
      this.mission?.result ||
      this.mission?.waitingForQuestion ||
      this.dialogue.open ||
      this.questionDialog.open,
    );
    this.controls.setCues(hintsHidden ? noControlCues : this.controlCues);
    this.hud.cueLights(!hintsHidden && this.controlCues.lights);
    const key =
      this.contextHint && hintKey(this.controls.device, this.contextHint);
    if (!this.contextHint || hintsHidden) this.hud.hideHint();
    else if (this.controls.handlebarActive && this.handlebar) {
      const { x, y } = this.handlebar.hintAnchor;
      this.hud.showHint(this.contextHint, at, x, y, key);
    } else {
      const zoom = this.scale.zoom;
      const dx = (r.x - camera.scrollX - camera.width / 2) * camera.zoom;
      const dy = (r.y - camera.scrollY - camera.height / 2 - 18) * camera.zoom;
      const y =
        parseFloat(this.game.canvas.style.top) +
        (camera.height / 2 + dy) * zoom;
      this.hud.showHint(this.contextHint, at, dx * zoom, Math.max(40, y), key);
    }
    if (covered) this.updateSpeed(r);
    camera.setVisible(!covered || this.photoPending);
    if (camera.visible) {
      this.ground?.update(camera);
      cullMapChunks(this.mapChunks, camera);
      this.palaceReflection?.update(camera, at, reduced);
      this.collectibles?.update(camera);
      if (this.townHallGoats) {
        const phase = this.townHallGoats.draw(at, reduced);
        if (this.game.canvas.dataset.townHall !== phase)
          this.game.canvas.dataset.townHall = phase;
      }
      this.blocks.update(
        camera,
        this.controls.lite,
        r.x,
        r.y,
        night && !this.controls.lite,
      );
      this.props.update(camera, this.controls.lite, this.blocks.cameraHeight);
    }
    const scale = 1 / this.world.metersPerPixel;
    const centerX = camera.scrollX + camera.width / 2;
    const centerY = camera.scrollY + camera.height / 2;
    const halfWidth = camera.width / (2 * camera.zoom);
    const halfHeight = camera.height / (2 * camera.zoom);
    this.dailyClientSprites?.cull(centerX, centerY, halfWidth, halfHeight);
    const sirenArt = this.sirenArt.clear();
    let reflected = false;
    let sirenVolume = 0;
    let reversingNearby = false;
    let tramNearby = false;
    let escooterDistance = Infinity;
    let bearing = 0;
    for (let index = 0; index < this.agents.length; index++) {
      const agent = this.agents[index]!;
      const pose = frame.actors[index]!;
      const art = this.actors[index]!;
      const x = Math.round(pose.x * scale);
      const y = Math.round(pose.y * scale);
      const visible =
        pose.active &&
        Math.abs(x - centerX) <= halfWidth + art.reach &&
        Math.abs(y - centerY) <= halfHeight + art.reach;
      if (this.chaseLabel && agent === this.mission?.chase?.rider)
        this.chaseLabel.setPosition(x, y - 18).setVisible(visible);
      if (camera.visible)
        art.draw(x, y, visible, pose, at, weather === 'snow', reduced);
      if (
        camera.visible &&
        lowLight &&
        visible &&
        (agent.kind === 'car' ||
          agent.kind === 'emergency' ||
          agent.kind === 'tram')
      ) {
        const heading = agent.kind === 'tram' ? pose.tramFront : pose.heading;
        reflected =
          this.lighting.drawVehicle(x, y, heading, art.nose, r) || reflected;
      }
      if (
        visible &&
        agent.kind === 'tram' &&
        (x - r.x) ** 2 + (y - r.y) ** 2 < 225 ** 2
      )
        tramNearby = true;
      if (visible && agent.kind === 'escooter')
        escooterDistance = Math.min(
          escooterDistance,
          Math.hypot(x - r.x, y - r.y),
        );
      if (
        agent === this.traffic.coach &&
        pose.signalActive &&
        (x - r.x) ** 2 + (y - r.y) ** 2 < 225 ** 2
      )
        reversingNearby = true;
      if (pose.active && agent.kind === 'emergency' && pose.signalActive) {
        const volume = Math.max(0, 1 - Math.hypot(x - r.x, y - r.y) / 560);
        if (volume > sirenVolume) {
          sirenVolume = volume;
          bearing = Math.atan2(y - r.y, x - r.x);
        }
      }
    }
    const active =
      !reviewing &&
      delta > 0 &&
      !this.dialogue.open &&
      !this.questionDialog.open &&
      !this.mission?.result;
    this.hud.warnReversing(active && reversingNearby);
    audio.updateSiren(active ? sirenVolume : 0);
    if (active)
      this.citySound.scan(
        at,
        r,
        this.rulesRider.pos,
        this.environment,
        tramNearby,
        reversingNearby,
        escooterDistance,
      );
    const time = night ? 'night' : 'day';
    const canvas = this.game.canvas;
    if (canvas.dataset.lighting !== time) canvas.dataset.lighting = time;
    if (canvas.dataset.weather !== weather) canvas.dataset.weather = weather;
    if (!camera.visible) return sirenVolume;
    if (sirenVolume > 0) {
      const dx = Math.cos(bearing);
      const dy = Math.sin(bearing);
      const x = r.x + dx * 38;
      const y = r.y + dy * 38;
      sirenArt
        .fillStyle(0x73eff7)
        .fillTriangle(
          x + dx * 9,
          y + dy * 9,
          x + dy * 5,
          y - dx * 5,
          x - dy * 5,
          y + dx * 5,
        );
    }
    const illuminatesReflector = this.lighting.finishFrame(
      camera,
      night,
      lowLight,
      !frame.water && frame.actions.lights,
      r,
      reflected,
      at,
      reduced,
    );
    for (const [index, sprite] of this.companions.entries()) {
      const tail = this.replay.frame(
        this.replay.size - 1 - (index + 1) * companionDelay,
      );
      sprite.setVisible(Boolean(tail) && !reviewing);
      if (tail) {
        sprite.setPosition(tail.rider.x, tail.rider.y);
        drawCyclist(sprite, tail.rider.heading, tail.riderStride, 2);
      }
    }
    this.riderArt.draw(
      frame,
      illuminatesReflector,
      reduced || this.controls.handlebarActive,
      this.controls.lite,
    );
    this.eventArt.draw(frame.props, scale, at);
    this.atmosphere.draw(
      camera,
      r,
      Math.max(0, at),
      night,
      weather,
      this.controls.lite,
      reduced,
      this.series.glowing,
      reviewing,
      Boolean(this.world.roadGradeAt(r.x / scale, r.y / scale)),
    );
    this.renderEnvironment.time = frame.environment.time;
    this.renderEnvironment.weather = frame.environment.weather;
    this.road.updateLights(
      camera,
      Math.max(0, at),
      this.renderEnvironment,
      showSignalCountdowns(this.progress.store.profile, Boolean(this.examRide)),
      reduced,
      this.progress.store.profile.colorblind,
    );
    return sirenVolume;
  }
}
