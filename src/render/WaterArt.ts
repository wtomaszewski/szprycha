import type { Scene } from 'phaser';
import type { ReplayFrame } from '../gameplay/ReplayBuffer';
import { fallTicks, type WaterFrame } from '../gameplay/water';

const white = 0xf4f4f4,
  foam = 0x73eff7;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Draw directly from the recorded tick, including when seeking in a replay. */
export class WaterArt {
  private readonly child;
  private readonly bike;
  private readonly spray;

  constructor(
    scene: Scene,
    key: string,
    private readonly start: number,
  ) {
    this.bike = scene.add.image(0, 0, 'rider-water', 15).setDepth(18);
    this.child = scene.add.image(0, 0, key, start).setDepth(20);
    this.spray = scene.add.graphics().setDepth(21);
  }

  hide() {
    this.child.setVisible(false);
    this.bike.setVisible(false);
    this.spray.clear();
  }

  draw(
    { plan, tick }: WaterFrame,
    { rider, riderStride }: Pick<ReplayFrame, 'rider' | 'riderStride'>,
  ) {
    const { entry, splash, shore, bike, reduced } = plan;
    const t = tick / fallTicks(reduced);
    const g = this.spray.clear();
    const flight = Math.min(1, t / 0.16);
    const hop = Math.sin(Math.PI * flight);
    this.bike
      .setVisible(true)
      .setPosition(
        Math.round(mix(rider.x, bike.x, flight)),
        Math.round(mix(rider.y, bike.y, flight)),
      )
      .setRotation(entry.heading + 0.22);
    const back = Math.atan2(shore.y - splash.y, shore.x - splash.x);
    let x = splash.x,
      y = splash.y,
      angle = 0,
      pose = 13;
    if (t < 0.16) {
      x = mix(rider.x, splash.x, flight);
      y = mix(rider.y, splash.y, flight) - (reduced ? 0 : hop * 17);
      angle = entry.heading + Math.PI / 2;
      pose = 12;
    } else if (t >= 0.35 && t < 0.84) {
      const along = (t - 0.35) / 0.49;
      x = mix(splash.x, shore.x, along);
      y = mix(splash.y, shore.y, along);
      angle = back + Math.PI / 2;
      pose = Math.floor(along * (reduced ? 8 : 24)) % 8;
      // Two broken trails of bubbles behind the kicking feet.
      for (let i = 0; i < 16; i++) {
        const d = 9 + ((i * 3 + tick) % 27);
        const w = (i % 2 ? 1 : -1) * (2 + d / 5);
        if (d > Math.hypot(x - splash.x, y - splash.y) + 12) continue;
        g.fillStyle(i % 3 ? foam : white, 1 - d / 45).fillRect(
          Math.round(x - d * Math.cos(back) + w * Math.sin(back)),
          Math.round(y - d * Math.sin(back) - w * Math.cos(back)),
          3,
          2,
        );
      }
    } else if (t >= 0.84 && t < 1) {
      x = shore.x;
      y = shore.y;
      angle = reduced ? 0 : Math.sin(tick * 0.9) * 0.45;
      pose = 14;
      this.drops(x, y, (t - 0.84) / 0.16, 18);
    } else if (t >= 1) {
      x = rider.x;
      y = rider.y;
      angle = rider.heading + Math.PI / 2;
      pose = 8 + (rider.speed > 0 ? Math.floor(riderStride * 4) : 0);
    }
    this.child
      .setVisible(t < 0.16 || t >= 0.23)
      .setFrame(this.start + pose)
      .setPosition(Math.round(x), Math.round(y))
      .setRotation(angle)
      .setScale(1 + (reduced ? 0 : hop * 0.23));
    if (t >= 0.16 && t < 0.55) {
      for (let i = 0; i < 3; i++) {
        const age = (t - 0.16 - i * 0.05) / 0.29;
        if (age < 0 || age > 1) continue;
        const radius = 7 + age * 29;
        g.lineStyle(2, i === 1 ? foam : white, 1 - age).strokeEllipse(
          splash.x,
          splash.y,
          radius * 2,
          radius * 1.35,
        );
      }
      if (t < 0.31) this.drops(x, y, (t - 0.16) / 0.15, 32);
      if (t >= 0.28 && t < 0.35) {
        const d = (t - 0.28) / 0.07;
        for (let i = -1; i <= 1; i++)
          g.fillStyle(white).fillRect(
            x + Math.round(i * 7 * d),
            y + Math.round(7 + 10 * d),
            2,
            3,
          );
      }
    }
  }

  private drops(x: number, y: number, t: number, reach: number) {
    for (let i = 0; i < 20; i++) {
      const angle = (i * Math.PI) / 10;
      const r = 5 + reach * t * (i % 3 ? 0.65 : 1);
      const height = ((i % 4) + 2) * reach * 0.14 * Math.sin(Math.PI * t);
      const dx = Math.round(x + Math.cos(angle) * r);
      const dy = Math.round(y + Math.sin(angle) * r * 0.72 - height);
      this.spray
        .fillStyle(foam, 1 - t * t)
        .fillRect(dx, dy, 3, 5)
        .fillStyle(white, 1 - t * t)
        .fillRect(dx, dy, 2, 2);
    }
  }
}
