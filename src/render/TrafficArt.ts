import type { GameObjects, Scene } from 'phaser';
import type { ReplayActor } from '../gameplay/ReplayBuffer';
import type { AgentState, CycleBody } from '../rules/types';
import { trafficFootprints } from '../rules/world/Footprint';
import { emergencyLightPhase } from './emergencyLights';
import {
  cyclistVariants,
  scooterOutfits,
  emergencyTypes,
  largeVehicleTypes,
  pedalFrames,
  pedestrianDirections,
  pedestrianSeasonRows,
  pedestrianTypes,
  riderDirections,
  riderFrame,
  riderPose,
  smallVehicleTypes,
  spriteDirection,
  spriteSheets,
  walkFrames,
  tramCities,
  vehicleFrame,
  vehiclePaints,
  type SpriteSheet,
} from './spriteFrames';

const urls = import.meta.glob<string>('../../assets/generated/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function loadRiderArt(scene: Scene) {
  loadSpriteSheets(scene, ['rider', 'rider-lights']);
}

export function loadTrafficArt(scene: Scene) {
  loadSpriteSheets(scene, Object.keys(spriteSheets) as SpriteSheet[]);
}

function loadSpriteSheets(scene: Scene, sheets: readonly SpriteSheet[]) {
  for (const key of sheets) {
    const [frameWidth, frameHeight] = spriteSheets[key];
    if (!scene.textures.exists(key))
      scene.load.spritesheet(key, urls[`../../assets/generated/${key}.png`]!, {
        frameWidth,
        frameHeight,
      });
  }
}

function useFrame(image: GameObjects.Image, frame: number) {
  if (Number(image.frame.name) !== frame) image.setFrame(frame);
}

export function drawCyclist(
  image: GameObjects.Image,
  heading: number,
  stride: number,
  variant: number,
) {
  useFrame(
    image,
    (variant * pedalFrames + Math.floor(stride * pedalFrames)) *
      riderDirections +
      spriteDirection(heading, riderDirections),
  );
}

export class TrafficArt {
  readonly reach: number;
  readonly nose: number;
  private readonly image: GameObjects.Image;
  private readonly reverseLights?: GameObjects.Graphics;
  private readonly rear?: GameObjects.Image;
  private readonly row: number;

  constructor(
    scene: Scene,
    kind: AgentState['kind'],
    variant: number,
    mapId: string,
    cycleBody?: CycleBody,
    private readonly chase = false,
    coachScale?: number,
  ) {
    let key: SpriteSheet =
      kind === 'bus' || kind === 'tractor'
        ? 'traffic-large'
        : `traffic-${kind}`;
    switch (kind) {
      case 'car': {
        // Preserve the ordinary city traffic mix; tractors use dedicated routes.
        const types =
          smallVehicleTypes.length + largeVehicleTypes.indexOf('bus') + 1;
        const type = variant % types;
        const paint = Math.floor(variant / types) % vehiclePaints;
        const large = type >= smallVehicleTypes.length;
        key = large ? 'traffic-large' : 'traffic-car';
        this.row =
          (large ? type - smallVehicleTypes.length : type) * vehiclePaints +
          paint;
        break;
      }
      case 'bus':
      case 'tractor':
        this.row =
          largeVehicleTypes.indexOf(kind) * vehiclePaints +
          (kind === 'bus' ? 0 : 1);
        break;
      case 'emergency':
        this.row = variant % emergencyTypes.length;
        break;
      case 'tram':
        this.row = Math.max(
          0,
          tramCities.findIndex(
            (city) =>
              mapId.startsWith(city) ||
              (city === 'krakow' &&
                (mapId === 'gdansk' ||
                  mapId === 'wies' ||
                  mapId === 'poznan' ||
                  mapId === 'lodz' ||
                  mapId === 'zakopane')),
          ),
        );
        this.rear = scene.add
          .image(0, 0, key, this.row * 2 + 1)
          .setOrigin(0.5, 0)
          .setDepth(17);
        break;
      case 'pedestrian':
        this.row = variant % pedestrianTypes.length;
        break;
      case 'escooter':
      case 'cyclist':
        this.row = cycleBody
          ? cyclistVariants + (cycleBody === 'cargo' ? 1 : 0)
          : variant % cyclistVariants;
        break;
    }
    if (chase) key = 'rider';
    const [width, height] = spriteSheets[key];
    this.nose = coachScale
      ? trafficFootprints.bus.halfLength / coachScale
      : this.rear
        ? height
        : height / 2;
    this.reach = Math.hypot(width / 2, this.nose);
    this.image = scene.add
      .image(0, 0, key, kind === 'tram' ? this.row * 2 : 0)
      .setDepth(17);
    if (coachScale) {
      // Fit the generated bus body (26 × 54 px) to the solid footprint.
      const halfWidth = trafficFootprints.bus.halfWidth / coachScale;
      this.image.setScale(halfWidth / 13, this.nose / 27);
      this.reverseLights = scene.add.graphics().setDepth(18).setVisible(false);
      for (const side of [-1, 1]) {
        const y = side * (halfWidth - 8);
        this.reverseLights
          .fillStyle(0xffffff, 0.3)
          .fillCircle(-this.nose, y, 11)
          .fillStyle(0xffffff, 1)
          .fillRect(-this.nose - 2, y - 5, 8, 10);
      }
    }
    if (this.rear) this.image.setOrigin(0.5, 1);
  }

  draw(
    x: number,
    y: number,
    visible: boolean,
    pose: ReplayActor,
    at: number,
    winter: boolean,
    reducedEffects: boolean,
  ) {
    const { image, rear } = this;
    if (image.visible !== visible) {
      image.setVisible(visible);
      rear?.setVisible(visible);
    }
    this.reverseLights
      ?.setVisible(visible && pose.signalActive)
      .setPosition(x, y);
    if (!visible) return;
    image.setPosition(x, y);
    switch (pose.kind) {
      case 'tram':
        image.setRotation(pose.tramFront + Math.PI / 2);
        rear!.setPosition(x, y).setRotation(pose.tramRear + Math.PI / 2);
        break;
      case 'escooter':
        if (image.texture.key !== 'traffic-escooter')
          image.setTexture('traffic-escooter');
        useFrame(
          image,
          (pose.trips % scooterOutfits.length) * riderDirections +
            spriteDirection(pose.heading, riderDirections),
        );
        break;
      case 'cyclist':
        if (this.chase) {
          const signal =
            pose.maneuver === 'right' ? 1 : pose.maneuver === 'left' ? -1 : 0;
          useFrame(
            image,
            riderFrame(
              2,
              riderPose(pose.stride, signal, 0, false, -1),
              spriteDirection(pose.heading, riderDirections),
            ),
          );
          break;
        }
        if (image.texture.key !== 'traffic-cyclist')
          image.setTexture('traffic-cyclist');
        drawCyclist(image, pose.heading, pose.stride, this.row);
        break;
      case 'pedestrian':
        useFrame(
          image,
          ((winter ? pedestrianSeasonRows : 0) +
            ((this.row + pose.trips) % pedestrianTypes.length) * walkFrames +
            Math.floor(pose.stride * walkFrames)) *
            pedestrianDirections +
            spriteDirection(pose.heading, pedestrianDirections),
        );
        break;
      case 'emergency':
        image.setRotation(pose.heading + Math.PI / 2);
        useFrame(
          image,
          ((this.row + pose.trips) % emergencyTypes.length) * 3 +
            (!pose.signalActive
              ? 0
              : reducedEffects || emergencyLightPhase(at)
                ? 1
                : 2),
        );
        break;
      case 'bus':
      case 'tractor':
      case 'car':
        image.setRotation(pose.heading + Math.PI / 2);
        useFrame(
          image,
          vehicleFrame(
            this.row,
            pose.braking,
            pose.maneuver,
            reducedEffects || Math.floor(at * 3) % 2 === 0,
          ),
        );
        break;
    }
  }
}
