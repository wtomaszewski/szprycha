import type { GameObjects, Scene } from 'phaser';
import type { RaceConsequence } from '../content/missions';
import { readingFont } from '../core/fonts';
import { ui } from '../core/presentation';
import type { ReplayFrame } from '../gameplay/ReplayBuffer';
import type { WorldModel } from '../rules/world/WorldModel';
import {
  riderDirections,
  riderFrame,
  riderPose,
  spriteDirection,
  spriteSheets,
  vehicleFrame,
} from './spriteFrames';

export class RivalArt {
  private readonly sprite: GameObjects.Image;
  private readonly label: GameObjects.Text;
  private readonly queue: GameObjects.Image[] = [];

  constructor(
    scene: Scene,
    private readonly world: WorldModel,
    event: RaceConsequence,
  ) {
    this.sprite = scene.add
      .image(0, 0, 'rider', 0)
      .setDepth(17)
      .setTint(0xef7d57);
    this.label = scene.add
      .text(0, 0, ui.dialogi.postacie.turbo, {
        color: '#ffd4ae',
        fontFamily: readingFont,
        fontSize: '20px',
        backgroundColor: '#1a1c2c',
      })
      .setOrigin(0.5, 1)
      .setDepth(24);

    if (event.typ !== 'korek') return;
    // The bridge exit is one-way north. Keep the queue beside Turbo, clear
    // of the cycle path and crossing. These are scenery, never obstacles.
    const sign = world.signs.find((s) => s.id === event.przy);
    const street = world.zones.find((z) => z.id === sign?.affects);
    if (!street) return;
    const [width, height] = spriteSheets['traffic-car'];
    const x = (street.x + street.width) / world.metersPerPixel - width / 2;
    const y = street.y / world.metersPerPixel + height / 2 + 8;
    for (const row of [0, 4]) {
      this.queue.push(
        scene.add
          .image(
            x,
            y + this.queue.length * (height + 6),
            'traffic-car',
            vehicleFrame(row, true, undefined, false),
          )
          .setDepth(16)
          .setVisible(false),
      );
    }
  }

  draw(rival: NonNullable<ReplayFrame['rival']>) {
    const x = rival.x / this.world.metersPerPixel;
    const y = rival.y / this.world.metersPerPixel;
    const pose = riderPose(rival.stride, 0, 0, rival.walking, -1);
    const frame = riderFrame(
      2,
      pose,
      spriteDirection(rival.heading, riderDirections),
    );
    this.sprite.setPosition(x, y);
    if (Number(this.sprite.frame.name) !== frame) this.sprite.setFrame(frame);
    this.label.setPosition(x, y - 12);
    for (const vehicle of this.queue)
      vehicle.setVisible(rival.consequence === 'korek');
  }
}
