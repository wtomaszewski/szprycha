import { TireTrail } from './TireTrail';
import type { Outfit } from '../content/workshop';
import { PixelTile } from './PixelTile';
import { drawRider, drawWaterPose, helmets } from './riderGenerator';
import type { GameObjects, Scene } from 'phaser';
import { WaterArt } from './WaterArt';
import { sceneDepth } from './effectFrames';
import type { ReplayFrame } from '../gameplay/ReplayBuffer';
import {
  helmetColors,
  idleRiderPose,
  riderDirections,
  riderPoses,
  spriteSheets,
  riderPose,
  riderFrame,
  spriteDirection,
  type HelmetColor,
  type RiderLook,
} from './spriteFrames';

// Generate only the equipped combination, once per scene. Keep original
// frame numbers so replay, lighting and the unmodified atlas share the poses.
function customAtlas(
  scene: Scene,
  helmet: HelmetColor,
  outfit: Outfit,
  look: RiderLook,
) {
  const key = 'workshop-rider';
  const [size, , columns] = spriteSheets.rider;
  // The 15 water poses fit in the unused end of the last row.
  const ridingFrames = riderPoses * riderDirections;
  const count = ridingFrames + 15;
  const texture = scene.textures.createCanvas(
    key,
    columns * size,
    Math.ceil(count / columns) * size,
  )!;
  const sheet = texture.context.createImageData(texture.width, texture.height);
  const tile = new PixelTile(texture.context.createImageData(size, size));
  for (let pose = 0; pose < riderPoses; pose++) {
    tile.image.data.fill(0);
    drawRider(tile, pose, look, helmets[helmet], outfit);
    tile.writeDirections(sheet, pose, riderDirections);
  }
  texture.context.putImageData(sheet, 0, 0);
  for (let pose = 0; pose < 15; pose++) {
    tile.image.data.fill(0);
    drawWaterPose(tile, helmets[helmet], pose, look);
    const i = ridingFrames + pose;
    texture.context.putImageData(
      tile.image,
      (i % columns) * size,
      Math.floor(i / columns) * size,
    );
  }
  const start = riderFrame(helmetColors.indexOf(helmet), 0, 0);
  for (let i = 0; i < count; i++)
    texture.add(
      start + i,
      0,
      (i % columns) * size,
      Math.floor(i / columns) * size,
      size,
      size,
    );
  texture.refresh();
  scene.events.once('shutdown', () => scene.textures.remove(key));
  return key;
}

export class RiderArt {
  private readonly image: GameObjects.Image;
  private readonly lights: GameObjects.Image;
  private readonly effects: GameObjects.Graphics;
  private readonly helmet: number;
  private readonly waterStart: number;
  private readonly trail?: TireTrail;
  private water?: WaterArt;
  private hadEffects = false;

  constructor(
    scene: Scene,
    helmet: HelmetColor,
    look: RiderLook = 0,
    outfit: Outfit = {},
    private readonly goldenBell = false,
  ) {
    this.helmet = helmetColors.indexOf(helmet);
    const key =
      look !== 0 || outfit.rama || outfit.kask || outfit.naklejka
        ? customAtlas(scene, helmet, outfit, look)
        : 'rider';
    this.waterStart =
      key === 'rider'
        ? this.helmet * 16
        : riderFrame(this.helmet, 0, 0) + riderPoses * riderDirections;
    this.image = scene.add
      .image(0, 0, key, riderFrame(this.helmet, idleRiderPose, 0))
      .setDepth(20);
    this.lights = scene.add
      .image(0, 0, 'rider-lights', 0)
      .setDepth(sceneDepth.light + 1)
      .setVisible(false);
    if (outfit.slad)
      this.trail = new TireTrail(
        scene.add.graphics().setDepth(18),
        outfit.slad,
      );
    this.effects = scene.add.graphics().setDepth(19);
  }

  draw(
    frame: Pick<
      ReplayFrame,
      | 'at'
      | 'actions'
      | 'dismountAt'
      | 'rider'
      | 'water'
      | 'riderStride'
      | 'signalReach'
      | 'glance'
      | 'reflectiveVest'
    >,
    reflected: boolean,
    reduced: boolean,
    lite: boolean,
  ) {
    if (frame.water) {
      this.trail?.clear();
      this.water ??= new WaterArt(
        this.image.scene,
        this.image.texture.key === 'rider'
          ? 'rider-water'
          : this.image.texture.key,
        this.waterStart,
      );
      this.image.setVisible(false);
      this.lights.setVisible(false);
      this.effects.clear();
      this.water.draw(frame.water, frame);
      return;
    }
    if (!this.image.visible) {
      this.water?.hide();
      this.image.setVisible(true);
    }
    const { rider, actions, at } = frame;
    this.trail?.draw(rider, at, reduced, lite);
    const x = Math.round(rider.x);
    const y = Math.round(rider.y);
    const heading = spriteDirection(rider.heading, riderDirections);
    const sinceDismount = at - frame.dismountAt;
    const dismount =
      sinceDismount < 0.34 ? Math.floor(sinceDismount / 0.17) : -1;
    const stride = rider.speed > 0 ? frame.riderStride : 0;
    const pose = riderPose(
      stride,
      frame.signalReach,
      frame.glance,
      rider.walking,
      dismount,
    );
    const index = riderFrame(this.helmet, pose, heading);
    this.image.setPosition(x, y);
    if (Number(this.image.frame.name) !== index) this.image.setFrame(index);
    const show = actions.lights || reflected || frame.reflectiveVest;
    if (this.lights.visible !== show) this.lights.setVisible(show);
    if (show) {
      const row =
        (dismount >= 0 ? (2 + dismount) * 4 : rider.walking ? 4 : 0) +
        (actions.lights ? 1 : 0) +
        (reflected ? 2 : 0) +
        (frame.reflectiveVest ? 16 : 0);
      const index = row * riderDirections + heading;
      this.lights.setPosition(x, y);
      if (Number(this.lights.frame.name) !== index) this.lights.setFrame(index);
    }
    if (!actions.bell && !this.hadEffects) return;
    this.hadEffects = actions.bell;
    const art = this.effects.clear().setPosition(x, y);
    if (actions.bell) {
      const radius = 28 + (Math.floor(Math.max(at, 0) * 10) % 6);
      art.lineStyle(2, 0xffcd75).strokeCircle(0, 0, radius);
      if (this.goldenBell)
        art.lineStyle(1, 0xfff1c1, 0.8).strokeCircle(0, 0, radius + 4);
    }
  }
}
