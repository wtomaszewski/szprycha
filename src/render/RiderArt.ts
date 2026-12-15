import type { GameObjects, Scene } from 'phaser';
import { WaterArt } from './WaterArt';
import { sceneDepth } from './effectFrames';
import type { ReplayFrame } from '../gameplay/ReplayBuffer';
import {
  helmetColors,
  idleRiderPose,
  riderDirections,
  riderPose,
  riderFrame,
  spriteDirection,
  type HelmetColor,
} from './spriteFrames';

export class RiderArt {
  private readonly image: GameObjects.Image;
  private readonly lights: GameObjects.Image;
  private readonly effects: GameObjects.Graphics;
  private readonly helmet: number;
  private water?: WaterArt;
  private hadEffects = false;

  constructor(
    scene: Scene,
    helmet: HelmetColor,
    private readonly goldenBell = false,
  ) {
    this.helmet = helmetColors.indexOf(helmet);
    this.image = scene.add
      .image(0, 0, 'rider', riderFrame(this.helmet, idleRiderPose, 0))
      .setDepth(20);
    this.lights = scene.add
      .image(0, 0, 'rider-lights', 0)
      .setDepth(sceneDepth.light + 1)
      .setVisible(false);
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
  ) {
    if (frame.water) {
      this.water ??= new WaterArt(this.image.scene, this.helmet);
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
