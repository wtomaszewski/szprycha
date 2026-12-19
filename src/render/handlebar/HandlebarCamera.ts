import type { CityCollectibles } from '../CityCollectibles';
import { collectionCloseSize } from '../collectionFrames';
import type { Outfit } from '../../content/workshop';
import { type RiderLook, scooterOutfits } from '../spriteFrames';
import { streetSprites, streetFrameSize } from '../streetFrames';
import type { ReplayFrame } from '../../gameplay/ReplayBuffer';
import type { AgentState, EnvState, Vec2 } from '../../rules/types';
import {
  lateralOffset,
  sideVector,
  type Exhibit,
  type WorldModel,
} from '../../rules/world/WorldModel';
import { signIllustration } from '../../ui/SignIllustration';
import { exhibitBoard } from '../../gameplay/signPhoto';
import { drawExhibitBoard } from '../exhibitBoardArt';
import { nightShade } from '../effectFrames';
import { lamplighterSprite } from './lamplighterArt';
import type { LamplighterPose } from '../../gameplay/lamplighter';
import type { Block } from '../projection';
import {
  bicyclePlate,
  cockpit,
  instruments,
  participant,
  playgroundSprite,
  signalFace,
  stageSprite,
  surface,
  tree,
  streetSign,
  crossingFace,
  youthSprite,
} from './art';
import type { StandingDecoration } from '../ParkArt';

/** Billboard size in metres for each upright map decoration. */
const standingArt: Record<
  string,
  {
    width: number;
    height: number;
    draw: (scale: number, variant: number) => HTMLCanvasElement;
  }
> = {
  playground: { width: 6.4, height: 2.8, draw: playgroundSprite },
  'open-air-stage': { width: 5, height: 3.5, draw: stageSprite },
  'youth-group': { width: 1.9, height: 0.9, draw: youthSprite },
};
import { artGrid, spriteScale } from './grid';
import { project } from './projection';
import { Streets } from './Streets';

type Image = HTMLCanvasElement | HTMLImageElement;
/** Meters per board dot in this view: a board is 1.05 m wide, like a sign. */
const boardDot = 1.05 / exhibitBoard.board.width;
/** Leg height in board dots, so a board's top stands about 1.7 m high. */
const boardLegs = 13;
type Variants = (width: number, height: number) => HTMLCanvasElement;
interface Sprite {
  depth: number;
  x: number;
  y: number;
  w: number;
  h: number;
  bottom: number;
  image: Image;
}

// Separate presentation layer. The only time input here is for easing the camera.
export class HandlebarCamera {
  private readonly frameElement = document.createElement('div');
  private readonly ctx = surface(1, 1);
  private readonly streets: Streets;
  private readonly bar;
  // CSS pixels relative to the top centre, above the right grip.
  readonly hintAnchor = { x: 0, y: 0 };
  private pixelSize = 1;
  private readonly sprites = new Map<string, Image>();
  private readonly variants = new Map<string, Variants>();
  private readonly trees: Vec2[];
  private readonly standing: (Vec2 & { kind: string; variant: number })[];
  /** Aleja znaków boards, drawn once their album illustration has loaded. */
  private readonly boards: {
    exhibit: Exhibit;
    illustration?: HTMLImageElement;
    art?: HTMLCanvasElement;
  }[];
  private readonly boardArt = new Set<Image>();
  private viewport?: {
    width: number;
    height: number;
    dpr: number;
    lite: boolean;
  };
  private readonly position = { x: 0, y: 0 };
  private fade = 0;
  private yaw = 0;
  /** The Ostrów lamplighter in metres, updated by the City scene each frame. */
  lamplighter?: Vec2 & { pose: LamplighterPose; step: number };

  constructor(
    private world: WorldModel,
    buildings: Block[],
    props: readonly (Vec2 & { kind: string })[],
    private streetSheet: HTMLImageElement,
    outfit: Outfit,
    look: RiderLook,
    private collectionSheet: HTMLImageElement,
    private collectibles?: CityCollectibles,
    standing: readonly StandingDecoration[] = [],
  ) {
    this.bar = cockpit(outfit, look);
    const m = world.metersPerPixel;
    this.streets = new Streets(
      world,
      buildings.map((b) => ({
        ...b,
        x: b.x * m,
        y: b.y * m,
        width: b.width * m,
        height: b.height * m,
      })),
    );
    this.trees = props
      .filter((p) => p.kind === 'tree')
      .map((p) => ({ x: p.x * m, y: p.y * m }));
    this.standing = standing
      .filter(({ kind }) => kind in standingArt)
      .map((d) => ({ ...d, x: d.x * m, y: d.y * m }));
    for (const { code } of world.signs) {
      if (this.sprites.has(code)) continue;
      const image = signIllustration(code, '');
      this.sprites.set(code, image ?? streetSign(code));
    }
    this.sprites.set('T-22', bicyclePlate());
    this.boards = world.exhibits.map((exhibit) => ({
      exhibit,
      illustration:
        exhibit.kind === 'board'
          ? signIllustration(exhibit.code, '')
          : undefined,
    }));
    const canvas = this.ctx.canvas;
    this.frameElement.className = 'handlebar-frame';
    this.frameElement.append(canvas);
    canvas.className = 'handlebar';
    canvas.setAttribute('aria-hidden', 'true');
  }

  hide() {
    this.fade = this.yaw = 0;
    this.frameElement.remove();
  }

  private image(key: string, create: () => Image) {
    let image = this.sprites.get(key);
    if (!image) this.sprites.set(key, (image = create()));
    return image;
  }

  // Only rasterise larger variants once they enter the field of view.
  private sizes(key: string, draw: (scale: number) => HTMLCanvasElement) {
    let pick = this.variants.get(key);
    if (!pick) {
      const base = draw(1);
      const cache: HTMLCanvasElement[] = [];
      cache[1] = base;
      pick = (w, h) => {
        const scale = spriteScale(Math.max(w / base.width, h / base.height));
        return (cache[scale] ??= draw(scale));
      };
      this.variants.set(key, pick);
    }
    return pick;
  }

  draw(
    root: HTMLElement,
    frame: ReplayFrame,
    env: EnvState,
    active: boolean,
    gaze: number,
    delta: number,
    lite: boolean,
    reduced: boolean,
    night: boolean,
    instant = false,
    colorblind = false,
  ) {
    const c = this.ctx,
      canvas = c.canvas;
    this.fade = Math.min(
      1,
      Math.max(
        0,
        this.fade + (active ? 1 : -1) * (instant || reduced ? 1 : delta / 300),
      ),
    );
    if (!this.fade) {
      this.hide();
      return false;
    }
    if (!canvas.isConnected) root.prepend(this.frameElement);
    const opacity = this.fade * this.fade * (3 - 2 * this.fade);
    if (canvas.style.opacity !== String(opacity))
      canvas.style.opacity = String(opacity);
    const width = this.frameElement.clientWidth,
      height = this.frameElement.clientHeight,
      dpr = window.devicePixelRatio;
    const previous = this.viewport;
    if (
      !previous ||
      previous.width !== width ||
      previous.height !== height ||
      previous.dpr !== dpr ||
      previous.lite !== lite
    ) {
      this.viewport = { width, height, dpr, lite };
      const { w, h, scale, left, top } = artGrid(width, height, dpr, lite);
      this.pixelSize = scale / dpr;
      canvas.width = w;
      canvas.height = h;
      c.imageSmoothingEnabled = false;
      canvas.style.width = `${(w * scale) / dpr}px`;
      canvas.style.height = `${(h * scale) / dpr}px`;
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;
      canvas.style.boxShadow = `0 0 0 ${scale / dpr}px #1a1c2c`;
    }
    const { width: w, height: h } = canvas;
    const { rider, at } = frame;
    this.yaw +=
      (gaze * 1.35 - this.yaw) * (reduced ? 1 : 1 - Math.exp(-delta / 85));
    const angle = rider.heading + this.yaw;
    const f = { x: Math.cos(angle), y: Math.sin(angle) };
    const m = this.world.metersPerPixel;
    const pos = this.position;
    pos.x = rider.x * m;
    pos.y = rider.y * m;
    const horizon = Math.round(h * 0.44),
      focal = w * 0.53,
      far = lite ? 32 : 52;
    const eye = rider.walking ? 1.25 : 1.45;
    const depths = this.streets.draw(c, pos, f, focal, horizon, far, eye);
    const queue: Sprite[] = [];
    const add = (
      point: Vec2,
      image: Image | Variants,
      width: number,
      height: number,
      lift = 0,
    ) => {
      const p = project(pos, f, point, focal);
      if (!p || p.depth >= far) return;
      // Snap each edge from the same continuous projection. Rounding the
      // baseline and then subtracting a rounded height makes the top jitter.
      const centre = w / 2 + p.offset;
      const half = (width * p.scale) / 2;
      const x = Math.round(centre - half);
      const size = Math.max(1, Math.round(centre + half) - x);
      if (x >= w || x + size <= 0) return;
      const bottom = Math.round(horizon + eye * p.scale);
      const y = Math.round(horizon + (eye - lift - height) * p.scale);
      const spriteHeight = Math.max(
        1,
        Math.round(horizon + (eye - lift) * p.scale) - y,
      );
      queue.push({
        depth: p.depth,
        x,
        y,
        w: size,
        h: spriteHeight,
        bottom,
        image: typeof image === 'function' ? image(size, spriteHeight) : image,
      });
    };
    this.collectibles?.inRange(pos.x, pos.y, far * 1.5, (item, index) => {
      const sprite = this.sizes('collection' + index, (scale) => {
        const size = Math.min(collectionCloseSize, 16 * scale);
        const ctx = surface(size, size);
        ctx.drawImage(
          this.collectionSheet,
          index * collectionCloseSize,
          0,
          collectionCloseSize,
          collectionCloseSize,
          0,
          0,
          size,
          size,
        );
        return ctx.canvas;
      });
      add(item, sprite, 0.85, 0.85);
    });
    const foliage = this.sizes('tree', tree);
    for (const point of this.trees) add(point, foliage, 3, 4.5);
    for (const decoration of this.standing) {
      const { kind, variant } = decoration;
      const { width, height, draw } = standingArt[kind]!;
      add(
        decoration,
        this.sizes(kind + variant, (scale) => draw(scale, variant)),
        width,
        height,
      );
    }
    const actor = (
      point: Vec2,
      kind: AgentState['kind'],
      heading: number,
      trips = 0,
      reversing = false,
    ) => {
      const cos = Math.cos(heading - angle);
      const side = Math.abs(cos) < 0.7;
      const back = cos > 0;
      const outfit = kind === 'escooter' ? trips % scooterOutfits.length : 0;
      const sprite = this.sizes(
        kind + side + back + outfit + reversing,
        (scale) => participant(kind, side, back, scale, outfit, reversing),
      );
      const long = kind === 'tram' || kind === 'bus';
      const width =
        kind === 'pedestrian'
          ? 0.7
          : kind === 'escooter'
            ? side
              ? 1.25
              : 0.8
            : kind === 'cyclist'
              ? side
                ? 1.8
                : 1
              : long
                ? side
                  ? 12
                  : 2.4
                : side
                  ? 4.5
                  : 1.9;
      add(point, sprite, width, long ? 3 : 1.7);
    };
    frame.actors.forEach((pose) => {
      if (pose.active)
        actor(
          pose,
          pose.kind,
          pose.heading,
          pose.trips,
          pose.kind === 'bus' && pose.signalActive,
        );
    });
    for (const car of this.world.parkedCars)
      actor(
        { x: car.x + car.width / 2, y: car.y + car.height / 2 },
        'car',
        car.width > car.height ? 0 : Math.PI / 2,
      );
    frame.props.forEach((p, i) => {
      if (!p.active) return;
      const street = streetSprites.find(({ index }) => index === i);
      if (street) {
        const { frame, width, height } = street;
        const sprite = this.sizes('street' + frame, (scale) => {
          const size = Math.min(streetFrameSize, 24 * scale);
          const ctx = surface(size, size);
          ctx.drawImage(
            this.streetSheet,
            frame * streetFrameSize,
            0,
            streetFrameSize,
            streetFrameSize,
            0,
            0,
            size,
            size,
          );
          return ctx.canvas;
        });
        add(p, sprite, width, height);
      } else if (i === 2) actor(p, 'cyclist', p.heading);
      else
        add(
          p,
          this.image('prop' + i, () => {
            const ctx = surface(12, 12);
            ctx.fillStyle = i === 0 ? '#ef7d57' : '#ffcd75';
            if (i === 0) {
              ctx.beginPath();
              ctx.arc(6, 6, 6, 0, Math.PI * 2);
              ctx.fill();
            } else ctx.fillRect(0, 0, 12, 12);
            return ctx.canvas;
          }),
          i === 0 ? 0.35 : 1,
          i === 0 ? 0.35 : 1,
        );
    });
    for (const sign of this.world.signs) {
      const normal = sideVector[sign.facing];
      if ((pos.x - sign.x) * normal.x + (pos.y - sign.y) * normal.y <= 0)
        continue;
      const face = this.sprites.get(sign.code);
      if (face && (!(face instanceof HTMLImageElement) || face.naturalWidth))
        add(sign, face, 1.05, 1.05, 1.65);
      if (sign.exceptBicycles) {
        const plate = this.sprites.get('T-22');
        if (plate) add(sign, plate, 1.05, 0.59, 1.06);
      }
    }
    for (const board of this.boards) {
      const { exhibit, illustration } = board;
      if (
        !board.art &&
        (exhibit.kind === 'header' || illustration?.naturalWidth)
      ) {
        board.art = drawExhibitBoard(exhibit, illustration, boardLegs);
        if (board.art) this.boardArt.add(board.art);
      }
      if (!board.art) continue;
      // A board is as wide as a sign face, so one right beside the sidewalk
      // does not cover the view ahead, and its long legs lift the code above
      // the handlebar.
      const { width, height } = exhibitBoard[exhibit.kind];
      add(
        exhibit,
        board.art,
        width * boardDot,
        (height - 1 + boardLegs) * boardDot,
      );
    }
    for (const crossing of this.world.crossings) {
      const light = crossing.signal;
      if (!light) continue;
      const phase = this.world.crossingPhase(crossing, at, env);
      const face = this.sizes(crossing.kind + phase + colorblind, (scale) =>
        crossingFace(phase, crossing.kind === 'pedestrian', scale, colorblind),
      );
      // Keep crossing symbols below adjacent lane lights.
      add(light, face, 0.6, 0.6, 0.95);
      if (light.twoWay || crossing.kind === 'pedestrian')
        add(
          {
            x:
              crossing.axis === 'x'
                ? 2 * crossing.x + crossing.width - light.x
                : light.x,
            y:
              crossing.axis === 'y'
                ? 2 * crossing.y + crossing.height - light.y
                : light.y,
          },
          face,
          0.6,
          0.6,
          0.95,
        );
    }
    for (const lane of this.world.lanes) {
      const light = lane.mainSignal;
      if (
        !light ||
        lane.type === 'tram' ||
        (light.x - pos.x) * lane.forward.x +
          (light.y - pos.y) * lane.forward.y <=
          0
      )
        continue;
      const phase = this.world.phase(lane, at, env);
      const image = this.sizes(
        phase + lane.arrow?.direction + colorblind,
        (scale) => signalFace(phase, lane.arrow?.direction, scale, colorblind),
      );
      // Tiled sometimes anchors the lamp at the lane centre. Put its post on the verge.
      const offset = Math.max(
        0,
        lane.width / 2 + 0.3 - lateralOffset(lane, light),
      );
      add(
        {
          x: light.x - lane.forward.y * offset,
          y: light.y + lane.forward.x * offset,
        },
        image,
        0.94,
        1.4,
        1.65,
      );
    }
    if (this.lamplighter) {
      const { pose, step } = this.lamplighter;
      // Walking alternates the stride frame with the standing one.
      const stance = pose === 'walk' && step % 2 === 0 ? 'idle' : pose;
      add(
        this.lamplighter,
        this.sizes('lamplighter-' + stance, (scale) =>
          lamplighterSprite(scale, stance),
        ),
        0.8,
        2,
      );
    }
    queue.sort((a, b) => b.depth - a.depth);
    let boards = 0;
    for (const sprite of queue) {
      const { x, y, w: width, h: height, bottom, image, depth } = sprite;
      let shown = false;
      // Clip individual spans, so a car can emerge gradually from behind a corner.
      const end = Math.min(w, x + width);
      let left = Math.max(x, 0);
      while (left < end) {
        while (left < end && depths[left]! < depth) left++;
        let right = left;
        while (right < end && depths[right]! >= depth) right++;
        if (right === left) break;
        c.save();
        c.beginPath();
        c.rect(left, 0, right - left, h);
        c.clip();
        if (y + height < bottom) {
          c.fillStyle = '#333c57';
          c.fillRect(
            x + Math.floor(width / 2),
            y + height - 1,
            Math.max(1, Math.round(width / 12)),
            bottom - y - height + 1,
          );
        } else {
          c.fillStyle = '#1a1c2c66';
          c.fillRect(x, bottom - 1, width, Math.ceil(height / 15));
        }
        c.drawImage(image, x, y, width, height);
        c.restore();
        shown = true;
        left = right;
      }
      if (shown && this.boardArt.has(image)) boards++;
    }
    // Aleja znaków boards in sight, for tests like the main canvas data.
    if (canvas.dataset.boards !== String(boards))
      canvas.dataset.boards = String(boards);
    if (night || env.visibilityLow) {
      c.fillStyle = night ? nightShade.handlebar : '#c0cbdc55';
      c.fillRect(0, 0, w, h);
    }
    const scale = Math.max(
      1,
      Math.min(Math.floor(w / 288), Math.round(Math.min(w / 320, h / 170))),
    );
    this.hintAnchor.x = Math.min(width / 2 - 24, 82 * scale * this.pixelSize);
    this.hintAnchor.y = height - 68 * scale * this.pixelSize;
    c.save();
    c.translate(
      Math.round(w / 2 - 160 * scale),
      Math.round(h - (rider.walking ? 46 : 66) * scale),
    );
    c.scale(scale, scale);
    c.drawImage(this.bar, 0, 0);
    instruments(c, Math.round(rider.speed * m * 3.6), frame.actions.signal);
    c.restore();
    return this.fade === 1;
  }
}
