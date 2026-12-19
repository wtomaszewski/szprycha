import type { WorldModel } from '../../rules/world/WorldModel';
import type { Vec2 } from '../../rules/types';
import { facade, mipmaps, surface } from './art';
import { mipLevel } from './grid';
import { castRay, frameWall, near, type Wall } from './projection';

const density = 16;
// Packed ABGR for #333c57, the shaded concrete under a viaduct deck.
const soffit = 0xff573c33;

// Ray parameter where a ray leaves a deck's footprint (forward component 1).
function farSide(pos: Vec2, dx: number, dy: number, deck: Wall) {
  const tx = dx
    ? ((dx > 0 ? deck.x + deck.width : deck.x) - pos.x) / dx
    : Infinity;
  const ty = dy
    ? ((dy > 0 ? deck.y + deck.height : deck.y) - pos.y) / dy
    : Infinity;
  return Math.min(tx, ty);
}

const inside = (pos: Vec2, deck: Wall) =>
  pos.x >= deck.x &&
  pos.x <= deck.x + deck.width &&
  pos.y >= deck.y &&
  pos.y <= deck.y + deck.height;

// Bake semantic layers once in metres. Only the visible scanlines are sampled.
function pavement(world: WorldModel) {
  const c = surface(
    Math.ceil((world.width * density) / 8) * 8,
    Math.ceil((world.height * density) / 8) * 8,
  );
  c.scale(density, density);
  c.fillStyle = '#73ba68';
  c.fillRect(0, 0, c.canvas.width / density, c.canvas.height / density);
  for (const z of [...world.zones].reverse()) {
    const { x, y, width: w, height: h } = z;
    const road = z.kind === 'roadway';
    const cycle = z.kind === 'bike_lane' || z.kind === 'bike_path';
    c.fillStyle = road
      ? '#566c86'
      : cycle
        ? '#b65b57'
        : z.kind === 'shoulder'
          ? '#e4bf92'
          : '#b8c5cb';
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
  // The overhead view uses the Tiled island layer too. Cover centre
  // lines under the island so the two cameras show the same obstruction.
  for (const { x, y, width, height } of world.trafficIslands) {
    c.beginPath();
    c.ellipse(
      x + width / 2,
      y + height / 2,
      width / 2,
      height / 2,
      0,
      0,
      2 * Math.PI,
    );
    c.fillStyle = '#73ba68';
    c.fill();
    c.strokeStyle = '#c0cbdc';
    c.lineWidth = 0.2;
    c.stroke();
  }
  for (const drive of world.driveways) {
    c.fillStyle = '#566c86';
    c.fillRect(drive.x, drive.y, drive.width, drive.height);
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
  return mipmaps(c, density, 3);
}

export class Streets {
  private readonly ground;
  private readonly facades = new Map<
    Wall['wall'],
    ReturnType<typeof facade>[]
  >();
  private buffer?: ImageData;
  private sky?: Uint32Array;
  private skyAngle = NaN;
  private readonly skyContext = surface(1, 1);
  private readonly visible: Wall[] = [];
  private depths = new Float32Array(0);
  private readonly walls: Wall[];
  /** Viaduct decks: drawn over the scene, but never stop a ray or the camera. */
  private readonly decks: Wall[];
  constructor(world: WorldModel, walls: Wall[]) {
    this.ground = pavement(world);
    this.walls = walls.filter(({ elevation }) => !elevation);
    this.decks = walls.filter(({ elevation }) => elevation);
    for (const { wall } of walls)
      if (!this.facades.has(wall))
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

    let index = w * horizon;
    for (let row = 0; row < h - horizon; row++) {
      const depth = Math.min(far, (eye * focal) / (row + 0.5));
      // The footprint stretches along the road towards the horizon.
      // Two samples along that axis keep thin lateral details legible.
      const span = (depth * depth) / (eye * focal);
      const split = span * density > 1;
      const footprint = Math.max(depth / focal, span / 2);
      const level = mipLevel(footprint * density, this.ground.length - 1);
      const { width, height, pixels, density: rate } = this.ground[level]!;
      const step = (depth * rate) / focal;
      let u = (pos.x + f.x * depth) * rate + (f.y * step * (w - 1)) / 2;
      let v = (pos.y + f.y * depth) * rate - (f.x * step * (w - 1)) / 2;
      const du = (f.x * span * rate) / 4,
        dv = (f.y * span * rate) / 4;
      for (let x = 0; x < w; x++) {
        if (u < 0 || u >= width || v < 0 || v >= height)
          out[index++] = pixels[0]!;
        else if (
          split &&
          u >= Math.abs(du) &&
          u < width - Math.abs(du) &&
          v >= Math.abs(dv) &&
          v < height - Math.abs(dv)
        ) {
          const a = pixels[((v - dv) | 0) * width + ((u - du) | 0)]!;
          const b = pixels[((v + dv) | 0) * width + ((u + du) | 0)]!;
          // Average four packed bytes without carrying across channels.
          out[index++] = (a & b) + (((a ^ b) & 0xfefefefe) >>> 1);
        } else out[index++] = pixels[(v | 0) * width + (u | 0)]!;
        u -= f.y * step;
        v += f.x * step;
      }
    }
    // Reject whole blocks before the column loop using the bounding box of the view triangle.
    const farX = pos.x + far * f.x,
      farY = pos.y + far * f.y;
    const rx = (Math.abs(f.y) * far * w) / (2 * focal),
      ry = (Math.abs(f.x) * far * w) / (2 * focal);
    const cull = (walls: readonly Wall[]) => {
      this.visible.length = 0;
      for (const wall of walls) {
        if (
          wall.x <= Math.max(pos.x, farX + rx) &&
          wall.x + wall.width >= Math.min(pos.x, farX - rx) &&
          wall.y <= Math.max(pos.y, farY + ry) &&
          wall.y + wall.height >= Math.min(pos.y, farY - ry)
        )
          this.visible.push(wall);
      }
    };
    cull(this.walls);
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
      const bottom = horizon + eye * scale;
      const top = bottom - hit.floors * 3 * scale;
      const levels = this.facades.get(hit.wall)![Number(vertical)]!;
      // Grazing rays cover more of the wall along its horizontal axis.
      // Limit the bias to 1 / 0.36. Including nearest-level rounding
      // (at most sqrt(2)) keeps a texel below four vertical pixels.
      const normal = Math.abs(vertical ? f.x - p * f.y : f.y + p * f.x);
      const level = mipLevel(
        levels[0]!.density / (scale * Math.max(0.36, Math.min(1, normal))),
        levels.length - 1,
      );
      const texture = levels[level]!;
      const texX =
        Math.floor((u - (vertical ? hit.y : hit.x)) * texture.density) &
        (texture.width - 1);
      const step = texture.density / scale;
      const end = Math.min(h, Math.round(bottom));
      // Round the silhouette once, but sample from the continuous projection.
      // Independently rounding height and bottom makes sills jump by a pixel.
      for (let y = Math.max(0, Math.round(top)); y < end; y++) {
        const texY = Math.floor((y + 0.5 - top) * step) % texture.height;
        out[y * w + x] = texture.pixels[texY * texture.width + texX]!;
      }
    }
    if (this.decks.length) {
      cull(this.decks);
      if (this.visible.length)
        this.drawDecks(out, w, h, pos, f, focal, horizon, eye);
    }
    c.putImageData(this.buffer, 0, 0);
    return this.depths;
  }

  // Decks span the gap between their clearance and their top, in front of
  // the nearest building. Under a deck its soffit covers the top of the view.
  private drawDecks(
    out: Uint32Array,
    w: number,
    h: number,
    pos: Vec2,
    f: Vec2,
    focal: number,
    horizon: number,
    eye: number,
  ) {
    for (let x = 0; x < w; x++) {
      const p = (x + 0.5 - w / 2) / focal;
      const dx = f.x - p * f.y,
        dy = f.y + p * f.x;
      const limit = this.depths[x]!;
      for (const deck of this.visible) {
        const clearance = deck.elevation! * 3;
        // Screen rows of the soffit at depth d: horizon - above / d.
        const above = (clearance - eye) * focal;
        let from = near;
        if (!inside(pos, deck)) {
          const { hit, depth, vertical, u } = castRay(
            pos,
            dx,
            dy,
            [deck],
            limit,
          );
          if (!hit) continue;
          const scale = focal / depth;
          const bottom = horizon + eye * scale;
          const top = bottom - hit.floors * 3 * scale;
          const levels = this.facades.get(hit.wall)![Number(vertical)]!;
          const texture =
            levels[mipLevel(levels[0]!.density / scale, levels.length - 1)]!;
          const step = texture.density / scale;
          const texX =
            Math.floor((u - (vertical ? hit.y : hit.x)) * texture.density) &
            (texture.width - 1);
          const end = Math.min(h, Math.round(bottom - clearance * scale));
          for (let y = Math.max(0, Math.round(top)); y < end; y++) {
            const texY = Math.floor((y + 0.5 - top) * step) % texture.height;
            out[y * w + x] = texture.pixels[texY * texture.width + texX]!;
          }
          from = depth;
        }
        if (above <= 0) continue;
        const start = Math.max(0, Math.round(horizon - above / from));
        const exit = Math.min(limit, farSide(pos, dx, dy, deck));
        const end = Math.min(horizon, Math.round(horizon - above / exit));
        for (let y = start; y < end; y++) out[y * w + x] = soffit;
      }
    }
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
