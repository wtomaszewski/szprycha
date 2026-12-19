import { BlendModes, type Cameras, type GameObjects, type Scene } from 'phaser';
import type { LamplighterState } from '../gameplay/lamplighter';
import { effectFrame, sceneDepth } from './effectFrames';

/** Where the flame sits while lighting, in his own frame (facing +x). */
const flame = { x: 1, y: 14 };

/**
 * Top view of the Ostrów lamplighter (#336). The figure is drawn facing +x
 * and turned with his heading; the pole reaches to his right, towards the
 * lamps. After dusk the small flame on the pole glows like a lamp.
 */
export class Lamplighter {
  private readonly art: GameObjects.Graphics;
  private readonly glow: GameObjects.Image;
  private drawn = '';

  constructor(scene: Scene) {
    this.art = scene.add.graphics().setDepth(16);
    this.glow = scene.add
      .image(0, 0, 'city-effects', effectFrame.lamp)
      .setScale(0.3)
      .setDepth(sceneDepth.light)
      .setBlendMode(BlendModes.ADD)
      .setVisible(false);
  }

  update(
    camera: Cameras.Scene2D.Camera,
    state: LamplighterState,
    step: number,
    night: boolean,
  ) {
    const halfWidth = camera.width / (2 * camera.zoom) + 32;
    const halfHeight = camera.height / (2 * camera.zoom) + 32;
    const visible =
      Math.abs(state.x - (camera.scrollX + camera.width / 2)) < halfWidth &&
      Math.abs(state.y - (camera.scrollY + camera.height / 2)) < halfHeight;
    if (this.art.visible !== visible) this.art.setVisible(visible);
    const glowing = visible && night && state.pose === 'light';
    if (this.glow.visible !== glowing) this.glow.setVisible(glowing);
    if (!visible) return;
    const x = Math.round(state.x),
      y = Math.round(state.y);
    if (this.art.x !== x || this.art.y !== y) this.art.setPosition(x, y);
    if (this.art.rotation !== state.heading)
      this.art.setRotation(state.heading);
    if (glowing) {
      const cos = Math.cos(state.heading),
        sin = Math.sin(state.heading);
      this.glow.setPosition(
        Math.round(x + flame.x * cos - flame.y * sin),
        Math.round(y + flame.x * sin + flame.y * cos),
      );
    }
    const key = state.pose + (state.pose === 'walk' ? step % 2 : '');
    if (key === this.drawn) return;
    this.drawn = key;
    this.paint(state.pose, step % 2 ? 1 : -1);
  }

  private paint(pose: LamplighterState['pose'], stride: number) {
    const art = this.art.clear();
    art.fillStyle(0x1a1c2c, 0.25).fillEllipse(2, 2, 20, 16, 16);
    // Boots: side by side when standing, one ahead of the other in a stride.
    const front = pose === 'walk' ? 4 * stride : 1;
    art
      .fillStyle(0x1a1c2c)
      .fillRect(front + 1, -5, 5, 4)
      .fillRect(-front + 1, 1, 5, 4);
    // Long navy coat with brass buttons, seen from above.
    art
      .fillStyle(0x1a1c2c)
      .fillEllipse(0, 0, 14, 18, 16)
      .fillStyle(0x29366f)
      .fillEllipse(0, 0, 12, 16, 16)
      .fillStyle(0x3b5dc9)
      .fillRect(-4, -6, 6, 2)
      .fillStyle(0xffcd75)
      .fillRect(5, -2, 1, 1)
      .fillRect(5, 2, 1, 1);
    // Peaked cap with a small badge.
    art
      .fillStyle(0x1a1c2c)
      .fillCircle(0, 0, 5)
      .fillRect(3, -3, 4, 6)
      .fillStyle(0x333c57)
      .fillCircle(0, 0, 4)
      .fillStyle(0xffcd75)
      .fillRect(3, -1, 1, 2);
    if (pose === 'light') {
      // Pole held out to the lamp on his right, with the flame at its hook.
      art
        .fillStyle(0xe8c39e)
        .fillRect(0, 6, 3, 3)
        .fillStyle(0x5a3a2e)
        .fillRect(0, 5, 2, flame.y - 6)
        .fillStyle(0x94b0c2)
        .fillRect(-1, flame.y - 2, 4, 1)
        .fillStyle(0xef7d57)
        .fillCircle(flame.x, flame.y, 2.5)
        .fillStyle(0xffcd75)
        .fillCircle(flame.x, flame.y, 1.2);
      return;
    }
    // Pole carried on the shoulder, hook forward.
    art
      .lineStyle(2, 0x5a3a2e)
      .lineBetween(-11, 7, 12, 1)
      .fillStyle(0x94b0c2)
      .fillRect(12, -1, 2, 3)
      .fillStyle(0xe8c39e)
      .fillRect(3, 3, 3, 3);
  }
}
