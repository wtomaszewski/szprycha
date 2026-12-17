import type { Rider } from '../gameplay/bicycle';
import type { Outfit } from '../content/workshop';
import type { GameObjects } from 'phaser';
import { cyan, orange } from './spritePalette';

export const trailColors = { ice: cyan, ember: orange };
const lifetime = 0.45;
const limit = 12;

// One graphics object per equipped trail. Reuse stamps and expire them by
// simulation time, including after a stop or a jump backwards in a replay.
export class TireTrail {
  private readonly stamps = Array.from({ length: limit }, () => ({
    x: 0,
    y: 0,
    at: -Infinity,
  }));
  private next = 0;
  private last = -Infinity;

  constructor(
    private readonly art: GameObjects.Graphics,
    private readonly style: NonNullable<Outfit['slad']>,
  ) {}

  draw(
    rider: Pick<Rider, 'x' | 'y' | 'heading' | 'walking' | 'speed'>,
    at: number,
    reduced: boolean,
    lite: boolean,
  ) {
    if (reduced || lite || rider.walking || at < this.last) {
      this.clear();
      return;
    }
    if (rider.speed > 0) {
      const x = Math.round(rider.x - 11 * Math.cos(rider.heading));
      const y = Math.round(rider.y - 11 * Math.sin(rider.heading));
      const prev = this.stamps[(this.next + limit - 1) % limit]!;
      const distance = (x - prev.x) ** 2 + (y - prev.y) ** 2;
      if (distance > 48 ** 2) this.clear();
      if (distance >= 5 ** 2 || at - this.last >= lifetime) {
        const stamp = this.stamps[this.next]!;
        stamp.x = x;
        stamp.y = y;
        stamp.at = this.last = at;
        this.next = (this.next + 1) % limit;
      }
    }
    if (at - this.last >= lifetime) {
      this.clear();
      return;
    }
    this.art.clear();
    for (const stamp of this.stamps) {
      const age = at - stamp.at;
      if (age >= lifetime) continue;
      this.art
        .fillStyle(trailColors[this.style], 0.85 * (1 - age / lifetime))
        .fillRect(stamp.x - 1, stamp.y - 1, 3, 3);
    }
  }

  clear() {
    if (this.last === -Infinity) return;
    this.art.clear();
    for (const stamp of this.stamps) stamp.at = -Infinity;
    this.last = -Infinity;
  }
}
