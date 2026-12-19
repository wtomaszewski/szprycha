import type { Scene } from 'phaser';
import { ui } from '../core/presentation';
import { exhibitBoard } from '../gameplay/signPhoto';
import type { Exhibit, WorldModel } from '../rules/world/WorldModel';
import { signIllustrationUrl } from '../ui/SignIllustration';
import { drawExhibitBoard } from './exhibitBoardArt';

const sourceKey = (code: string) => `album-sign-${code}`;
const boardKey = (exhibit: Exhibit) =>
  exhibit.kind === 'board'
    ? `alley-board-${exhibit.code}`
    : `alley-header-${ui.m5c.alleyTitle}`;

function boardTexture(scene: Scene, exhibit: Exhibit) {
  const key = boardKey(exhibit);
  if (scene.textures.exists(key)) return key;
  const illustration =
    exhibit.kind === 'board' && scene.textures.exists(sourceKey(exhibit.code))
      ? (scene.textures
          .get(sourceKey(exhibit.code))
          .getSourceImage() as HTMLImageElement)
      : undefined;
  const canvas = drawExhibitBoard(exhibit, illustration);
  if (!canvas) return;
  scene.textures.addCanvas(key, canvas);
  return key;
}

/**
 * Boards of the Aleja znaków. Their wood frame, paper window and legs keep
 * them apart from road signs, which the game draws on a single grey post.
 */
export class ExhibitBoards {
  constructor(
    private readonly scene: Scene,
    private readonly world: Pick<WorldModel, 'exhibits' | 'metersPerPixel'>,
  ) {
    if (!world.exhibits.length) return;
    const { load, textures } = scene;
    for (const exhibit of world.exhibits) {
      if (exhibit.kind !== 'board') continue;
      const url = signIllustrationUrl(exhibit.code);
      if (url && !textures.exists(sourceKey(exhibit.code)))
        load.image(sourceKey(exhibit.code), url);
    }
    if (load.list.size === 0) this.place();
    else {
      const place = () => this.place();
      load.once('complete', place);
      scene.events.once('shutdown', () => load.off('complete', place));
      load.start();
    }
  }

  private place() {
    const scale = 1 / this.world.metersPerPixel;
    const { pixel } = exhibitBoard;
    for (const exhibit of this.world.exhibits) {
      const key = boardTexture(this.scene, exhibit);
      if (!key) continue;
      const { width, height } = exhibitBoard[exhibit.kind];
      this.scene.add
        .image(
          Math.round(exhibit.x * scale),
          Math.round(exhibit.y * scale),
          key,
        )
        .setOrigin(0.5, 1)
        .setDisplaySize(width * pixel, height * pixel)
        .setDepth(6);
    }
  }
}
