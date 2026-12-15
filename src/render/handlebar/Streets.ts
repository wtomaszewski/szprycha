import type { WorldModel } from '../../rules/world/WorldModel';
import type { Vec2 } from '../../rules/types';
import { surface } from './art';
import { castRay, frameWall, type Wall } from './projection';

const density = 8;

// Bake semantic layers once in metres. Only the visible scanlines are sampled.
function pavement(world: WorldModel) {
  const c = surface(
    Math.ceil(world.width * density),
    Math.ceil(world.height * density),
  );
  c.scale(density, density);
  c.fillStyle = '#73ba68';
  c.fillRect(0, 0, world.width, world.height);
  for (const z of [...world.zones].reverse()) {
    const { x, y, width: w, height: h } = z;
    const road = z.kind === 'roadway';
    const cycle = z.kind === 'bike_lane' || z.kind === 'bike_path';
    c.fillStyle = road ? '#566c86' : cycle ? '#b65b57' : '#b8c5cb';
    c.fillRect(x, y, w, h);
    if (!road || Math.max(w, h) < 10) continue;
    const along = w > h;
    c.fillStyle = '#e2e8de';
    for (let i = 0; i < (along ? w : h); i += 3)
      if (along) c.fillRect(x + i, y + h / 2 - 0.08, 1.35, 0.16);
      else c.fillRect(x + w / 2 - 0.08, y + i, 0.16, 1.35);
    for (const edge of [0.12, (along ? h : w) - 0.25]) {
      if (along) c.fillRect(x, y + edge, w, 0.12);
      else c.fillRect(x + edge, y, 0.12, h);
    }
  }
  for (const j of world.intersections) {
    c.fillStyle = '#566c86';
    c.fillRect(j.x, j.y, j.width, j.height);
  }
  for (const lane of world.lanes) {
    if (lane.type === 'tram') {
      c.strokeStyle = '#333c57';
      c.lineWidth = 0.11;
      for (const d of [-0.6, 0.6]) {
        c.beginPath();
        for (const p of lane.points)
          c.lineTo(p.x - d * lane.forward.y, p.y + d * lane.forward.x);
        c.stroke();
      }
    }
    if (!lane.mainSignal && lane.stopSign?.code !== 'B-20') continue;
    c.save();
    c.translate(lane.end.x, lane.end.y);
    c.rotate(Math.atan2(lane.forward.y, lane.forward.x));
    c.fillStyle = '#f4f4f4';
    c.fillRect(-(lane.stopOffset ?? 0) - 0.2, -lane.width / 2, 0.2, lane.width);
    c.restore();
  }
  for (const { x, y, width: w, height: h, axis, kind } of world.crossings) {
    if (kind === 'rail') continue;
    if (kind === 'bike') {
      c.fillStyle = '#b65b57';
      c.fillRect(x, y, w, h);
    }
    c.fillStyle = '#f4f4f4';
    const horizontal = axis === 'x';
    for (let i = 0.15; i < (horizontal ? w : h) - 0.3; i += 0.7) {
      const size = kind === 'bike' ? 0.18 : horizontal ? h : w;
      if (horizontal) c.fillRect(x + i, y, 0.34, size);
      else c.fillRect(x, y + i, size, 0.34);
      if (kind === 'bike') {
        if (horizontal) c.fillRect(x + i, y + h - size, 0.34, size);
        else c.fillRect(x + w - size, y + i, size, 0.34);
      }
    }
  }
  const { width, height } = c.canvas;
  const pixels = new Uint32Array(
    c.getImageData(0, 0, width, height).data.buffer,
  );
  return { pixels, width, height };
}

function facade(wall: Wall, shade: boolean) {
  const c = surface(32, 32 * wall.floors);
  const base =
    wall.wall === 'brick'
      ? '#bd664f'
      : wall.wall === 'glass'
        ? '#53a5bc'
        : wall.wall === 'sand'
          ? '#e8c39e'
          : '#f0dca8';
  const box = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  for (let i = 0; i < wall.floors; i++) {
    const y = i * 32;
    box(base, 0, y, 32, 32);
    box('#ffffff55', 0, y, 32, 2);
    box('#1a1c2c44', 0, y + 2, 32, 2);
    for (const x of [3, 19]) {
      box('#333c57', x, y + 8, 11, 17);
      box('#566c86', x + 1, y + 10, 9, 14);
      box('#94bfcf', x + 1, y + 10, 9, 6);
      box('#c0cbdc', x + 1, y + 10, 3, 4);
      box('#333c57', x + 5, y + 9, 1, 16);
      box('#333c57', x, y + 14, 11, 1);
      box('#f4f4f4', x - 1, y + 25, 13, 2);
      box('#1a1c2c55', x, y + 27, 12, 2);
    }
  }
  box('#833d47', 0, 0, 32, 3);
  box('#333c57', 0, 3, 32, 2);
  box('#566c86', 0, c.canvas.height - 4, 32, 4);
  if (shade) box('#29366f44', 0, 0, 32, c.canvas.height);
  return new Uint32Array(c.getImageData(0, 0, 32, c.canvas.height).data.buffer);
}

export class Streets {
  private readonly ground;
  private readonly facades = new Map<Wall, Uint32Array[]>();
  private buffer?: ImageData;
  private sky?: Uint32Array;
  private skyAngle = NaN;
  private readonly skyContext = surface(1, 1);
  private readonly visible: Wall[] = [];
  private depths = new Float32Array(0);
  constructor(
    world: WorldModel,
    private walls: Wall[],
  ) {
    this.ground = pavement(world);
    for (const wall of walls)
      this.facades.set(wall, [facade(wall, false), facade(wall, true)]);
  }

  draw(
    c: CanvasRenderingContext2D,
    pos: Vec2,
    f: Vec2,
    focal: number,
    horizon: number,
    far: number,
    eye: number,
  ) {
    const { width: w, height: h } = c.canvas;
    if (!this.buffer || this.buffer.width !== w || this.buffer.height !== h) {
      this.buffer = c.createImageData(w, h);
      this.depths = new Float32Array(w);
      this.sky = undefined;
    }
    frameWall(
      pos,
      f,
      this.walls,
      Math.min(4, (eye * focal) / Math.max(1, h * 0.42)),
    );
    const pan = Math.atan2(f.y, f.x);
    if (!this.sky || Math.abs(pan - this.skyAngle) > 1 / focal) {
      this.skyAngle = pan;
      this.sky = this.skyline(w, horizon, focal, pan);
    }
    // One upload for the entire opaque scene, including the wall columns.
    const out = new Uint32Array(this.buffer.data.buffer);
    out.set(this.sky);
    const { width, height, pixels } = this.ground;
    let index = w * horizon;
    for (let row = 0; row < h - horizon; row++) {
      const depth = Math.min(far, (eye * focal) / (row + 0.5));
      const step = (depth * density) / focal;
      let u = (pos.x + f.x * depth) * density + (f.y * step * w) / 2;
      let v = (pos.y + f.y * depth) * density - (f.x * step * w) / 2;
      for (let x = 0; x < w; x++) {
        out[index++] =
          u >= 0 && u < width && v >= 0 && v < height
            ? pixels[(v | 0) * width + (u | 0)]!
            : pixels[0]!;
        u -= f.y * step;
        v += f.x * step;
      }
    }
    // Reject whole blocks before the column loop using the bounding box of the view triangle.
    const farX = pos.x + far * f.x,
      farY = pos.y + far * f.y;
    const rx = (Math.abs(f.y) * far * w) / (2 * focal),
      ry = (Math.abs(f.x) * far * w) / (2 * focal);
    this.visible.length = 0;
    for (const wall of this.walls) {
      if (
        wall.x <= Math.max(pos.x, farX + rx) &&
        wall.x + wall.width >= Math.min(pos.x, farX - rx) &&
        wall.y <= Math.max(pos.y, farY + ry) &&
        wall.y + wall.height >= Math.min(pos.y, farY - ry)
      )
        this.visible.push(wall);
    }
    for (let x = 0; x < w; x++) {
      const p = (x + 0.5 - w / 2) / focal;
      const { hit, depth, vertical, u } = castRay(
        pos,
        f.x - p * f.y,
        f.y + p * f.x,
        this.visible,
        far,
      );
      this.depths[x] = depth;
      if (!hit) continue;
      const scale = focal / depth;
      const bottom = Math.ceil(horizon + eye * scale);
      const height = Math.ceil(hit.floors * 3 * scale);
      const texture = this.facades.get(hit)![Number(vertical)]!;
      const texX = Math.floor(u * 10) & 31;
      const top = bottom - height;
      const step = texture.length / (32 * height);
      for (let y = Math.max(0, top); y < bottom && y < h; y++) {
        const texY = Math.floor((y - top + 0.5) * step);
        out[y * w + x] = texture[texY * 32 + texX]!;
      }
    }
    c.putImageData(this.buffer, 0, 0);
    return this.depths;
  }

  private skyline(w: number, horizon: number, focal: number, pan: number) {
    const c = this.skyContext;
    if (c.canvas.width !== w || c.canvas.height !== horizon) {
      c.canvas.width = w;
      c.canvas.height = Math.max(horizon, 1);
    }
    const sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#419fea');
    sky.addColorStop(1, '#c8f5ed');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, horizon);

    for (let i = 0; i < 48; i++) {
      const angle = (i * Math.PI) / 24 - pan;
      if (Math.cos(angle) < 0.55) continue;
      const x = Math.floor(w / 2 + focal * Math.tan(angle));
      const height = Math.round(focal * (0.05 + 0.009 * ((i * 7) % 11)));
      c.fillStyle = i % 2 ? '#92bfd1' : '#a0cede';
      c.fillRect(x, horizon - height, Math.ceil(focal * 0.22), height);
      if (i % 3 === 0) {
        c.fillStyle = '#ffffffbe';
        const y = Math.round(horizon * (0.33 + (i % 5) * 0.09));
        c.fillRect(x, y, Math.round(w / 8), 4);
        c.fillRect(x + 7, y - 4, Math.round(w / 16), 5);
      }
    }
    return new Uint32Array(
      c.getImageData(0, 0, w, Math.max(1, horizon)).data.buffer,
    );
  }
}
