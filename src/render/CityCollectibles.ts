import { collectionFields } from '../progression/collections';
import type { Cameras, GameObjects, Scene } from 'phaser';
import { ui } from '../core/presentation';
import type { ProgressStore } from '../core/progressStore';
import type { CityCollectible, WorldModel } from '../rules/world/WorldModel';
import { collectionFrames, collectionSize as tile } from './collectionFrames';
const collections = {
  mermaid: {
    label: ui.driving.mermaids,
    hint: ui.driving.mermaidsHint,
    question: ui.driving.mermaidQuestion,
  },
  gnome: {
    label: ui.driving.gnomes,
    hint: ui.driving.gnomesHint,
    question: ui.driving.gnomeQuestion,
  },
  obwarzanek: {
    label: ui.driving.obwarzanki,
    hint: ui.driving.obwarzankiHint,
    question: ui.driving.obwarzanekQuestion,
    paint: paintObwarzanek,
  },
  bursztyn: {
    label: ui.driving.bursztyny,
    hint: ui.driving.bursztynyHint,
    question: ui.driving.bursztynQuestion,
    paint: paintBursztyn,
  },
  rogal: {
    label: ui.driving.rogale,
    hint: ui.driving.rogaleHint,
    question: ui.driving.rogalQuestion,
    paint: paintRogal,
  },
  szyszka: {
    label: ui.driving.szyszki,
    hint: ui.driving.szyszkiHint,
    question: ui.driving.szyszkaQuestion,
    paint: paintSzyszka,
  },
  szpulka: {
    label: ui.driving.szpulki,
    hint: ui.driving.szpulkiHint,
    question: ui.driving.szpulkaQuestion,
    paint: paintSzpulka,
  },
  swierk: {
    label: ui.driving.swierki,
    hint: ui.driving.swierkiHint,
    question: ui.driving.swierkQuestion,
    paint: paintSwierk,
  },
} as const;
type CollectionKind = keyof typeof collections;

function loadCollection(
  scene: Scene,
  kind: CollectionKind,
  textureKey: string,
) {
  if (kind === 'gnome' || kind === 'mermaid') return 'collections';
  if (!scene.textures.exists(textureKey)) {
    const texture = scene.textures.createCanvas(textureKey, tile, tile)!;
    texture.add(0, 0, 0, 0, tile, tile);
    collections[kind].paint(texture.context);
    texture.refresh();
  }
  return textureKey;
}

function paintObwarzanek(ctx: CanvasRenderingContext2D) {
  const rows = [
    '.....######.....',
    '...##aaaaaa##...',
    '..#aahoaaohha#..',
    '.#aahh####ohaa#.',
    '.#aho#....#aha#.',
    '#aho#......#oaa#',
    '#ah#........#oh#',
    '#oo#........#ha#',
    '#ha#........#oa#',
    '#oh#........#ao#',
    '#aoa#......#haa#',
    '.#ahh#....#oaa#.',
    '.#aaoh####oaa#..',
    '..#aaaaooaaa#...',
    '...###aaaa##....',
    '......####......',
  ];
  const colors = {
    a: '#d98a5a',
    o: '#ef9c53',
  } as const;
  paintPixels(ctx, rows, colors);
}

function paintBursztyn(ctx: CanvasRenderingContext2D) {
  paintPixels(
    ctx,
    [
      '................',
      '.......####.....',
      '.....##ohho#....',
      '....#ohhhooo#...',
      '...#ohhooooaa#..',
      '..#ohhhoooaaa#..',
      '.#ohoooohhaaaa#.',
      '.#ooooohhoaaaa#.',
      '.#oooooaaoaaaa#.',
      '..#oaaoaaoaab#..',
      '..#oaoaaababb#..',
      '...#aaaababbb#..',
      '....#bbabbbb#...',
      '.....#######....',
      '................',
      '................',
    ],
    { o: '#feae34', a: '#ef7d57', b: '#a65e46' },
  );
}

function paintSzyszka(ctx: CanvasRenderingContext2D) {
  paintPixels(
    ctx,
    [
      '................',
      '........##......',
      '.......#hh#.....',
      '......#aa#......',
      '.....#hhba#.....',
      '....#hhbha#.....',
      '....#abhab#.....',
      '...#hhbbbab#....',
      '...#abhhhba#....',
      '...#hhbaaab#....',
      '...#abbbhbb#....',
      '....#bhaab#.....',
      '....#abbab#.....',
      '.....#####......',
      '................',
      '................',
    ],
    { a: '#d98a5a', b: '#8b6d5c' },
  );
}

function paintRogal(ctx: CanvasRenderingContext2D) {
  paintPixels(
    ctx,
    [
      '................',
      '......####......',
      '....##hhhh##....',
      '...#hhhaabaa#...',
      '..#haaaahaaba#..',
      '.#haabaaabaaba#.',
      '.#aabahaaabaab#.',
      '#aabah####aabab#',
      '#abab#....#aabb#',
      '#abb#......#abb#',
      '#bb#........#bb#',
      '.###........###.',
      '................',
      '................',
      '................',
      '................',
    ],
    { a: '#d98a5a', b: '#a65e46' },
  );
}

function paintSzpulka(ctx: CanvasRenderingContext2D) {
  paintPixels(
    ctx,
    [
      '................',
      '....########....',
      '...#hhhhhhhw#...',
      '...#wwwwwwww#...',
      '....#aaaaaa#....',
      '....#ttttat#....',
      '....#aaaatb#....',
      '....#ttatbb#....',
      '....#aatbbb#....',
      '....#tttbbt#....',
      '....#abbbaa#.t..',
      '...#hhhhhhhw#t..',
      '...#wwwwwwww#t..',
      '....########t...',
      '................',
      '................',
    ],
    {
      w: '#b86f50',
      a: '#257179',
      t: '#73eff7',
      b: '#29366f',
    },
  );
}

function paintSwierk(ctx: CanvasRenderingContext2D) {
  paintPixels(
    ctx,
    [
      '................',
      '.......##.......',
      '......#hh#......',
      '.....#hhaa#.....',
      '....#hhaabb#....',
      '.....##aa##.....',
      '....#hahab#.....',
      '...#hhahaab#....',
      '..#haaabbbbb#...',
      '...##haaab##....',
      '..#haahaaaab#...',
      '.#haaabaaaaab#..',
      '.#####aab#####..',
      '......#ab#......',
      '......####......',
      '................',
    ],
    { a: '#d98a5a', b: '#a65e46' },
  );
}

function paintPixels(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  colors: Readonly<Record<string, string>>,
) {
  rows.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      const color =
        pixel === '#' ? '#1a1c2c' : pixel === 'h' ? '#f0dca8' : colors[pixel];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    });
  });
}

function markerFrame(item: CityCollectible, found: boolean) {
  if (found) return collectionFrames.found;
  if (item.kind === 'gnome') return item.variant;
  return item.kind === 'mermaid' ? collectionFrames.mermaid : 0;
}

export class CityCollectibles {
  private readonly markers: {
    item: CityCollectible;
    image: GameObjects.Image;
    found: boolean;
  }[] = [];
  readonly found: CityCollectible[] = [];
  private readonly counter = document.createElement('output');
  private readonly collection;
  readonly field;

  constructor(
    scene: Scene,
    world: Pick<WorldModel, 'collectibles' | 'metersPerPixel'>,
    private readonly store: ProgressStore,
    parent: HTMLElement,
    kind: CollectionKind,
    textureKey: string,
  ) {
    this.collection = collections[kind];
    this.field = collectionFields[kind];
    const texture = loadCollection(scene, kind, textureKey);
    const saved = new Set(store.profile[this.field]);
    const scale = world.metersPerPixel;
    for (const item of world.collectibles.values()) {
      if (item.kind !== kind) continue;
      const found = saved.has(item.id);
      if (found) this.found.push(item);
      const frame = markerFrame(item, found);
      const image = scene.add
        .image(
          item.x / scale,
          item.y / scale,
          found ? 'collections' : texture,
          frame,
        )
        .setDepth(8)
        .setVisible(false);
      this.markers.push({ item, image, found });
    }
    this.counter.title = this.collection.hint;
    this.counter.setAttribute('aria-label', this.collection.label);
    this.updateCounter();
    parent.append(this.counter);
  }

  get preview() {
    return `${this.counter.value} · ${this.collection.hint}`;
  }

  get questionLabel() {
    return this.collection.question;
  }

  has(id: string) {
    return this.store.profile[this.field]?.includes(id) ?? false;
  }

  update(camera: Cameras.Scene2D.Camera) {
    const x = camera.clampX(camera.scrollX) + camera.width / 2;
    const y = camera.clampY(camera.scrollY) + camera.height / 2;
    const halfWidth = camera.width / (2 * camera.zoom) + tile;
    const halfHeight = camera.height / (2 * camera.zoom) + tile;
    for (const { image } of this.markers) {
      const visible =
        Math.abs(image.x - x) < halfWidth && Math.abs(image.y - y) < halfHeight;
      if (image.visible !== visible) image.setVisible(visible);
    }
  }

  inRange(
    x: number,
    y: number,
    range: number,
    draw: (item: CityCollectible, frame: number) => void,
  ) {
    for (const { item, found } of this.markers) {
      if (
        (item.kind !== 'mermaid' && item.kind !== 'gnome') ||
        Math.abs(item.x - x) > range ||
        Math.abs(item.y - y) > range
      )
        continue;
      draw(item, markerFrame(item, found));
    }
  }

  nearby(x: number, y: number) {
    return this.markers.find(({ image, found }) => {
      const dx = x - image.x;
      const dy = y - image.y;
      return !found && dx * dx + dy * dy <= tile ** 2;
    })?.item;
  }

  markFound(id: string) {
    const marker = this.markers.find((m) => m.item.id === id);
    if (!marker || marker.found) return;
    marker.found = true;
    marker.image.setTexture('collections', collectionFrames.found);
    this.found.push(marker.item);
    this.updateCounter();
  }

  private updateCounter() {
    this.counter.value = `${this.collection.label} ${this.found.length}/${this.markers.length}`;
  }
}
