import { startCity } from './startScene';
import { isTutorialStep } from '../gameplay/Tutorial';
import versions from 'virtual:ranking-versions';
import { RankingClient } from '../rankings/RankingClient';
import { rankingUrl } from '../platform/parentZoneConfig';
import { Scene } from 'phaser';
import { audio } from '../audio/GameAudio';
import { loadContent } from '../content/load';
import type { GameContent } from '../content/schemas';
import {
  loadMissionProgress,
  MissionProgress,
} from '../gameplay/MissionProgress';
import { applyAccessibility } from '../ui/RidePreferences';
import { profilePicker } from '../ui/ProfilePicker';
import { menuGamepad } from '../ui/KeyboardGamepad';
import { ui, showError } from '../core/presentation';

export class Preload extends Scene {
  private readGamepad?: () => void;

  constructor() {
    super('Preload');
  }

  update() {
    this.readGamepad?.();
  }

  create({ choose = false } = {}) {
    void this.loadProfiles(choose).catch(showError);
  }

  private async loadProfiles(choose: boolean) {
    const status = document.getElementById('status')!;
    status.textContent = ui.loading;
    const [content, progress] = choose
      ? ([
          this.registry.get('content') as GameContent,
          this.registry.get('missionProgress') as MissionProgress,
        ] as const)
      : await Promise.all([loadContent(), loadMissionProgress()]);
    this.registry.set('content', content);
    const profiles = await progress.store.listProfiles(content.balans.rangi);
    document.getElementById('pwa-splash')?.remove();
    status.textContent = '';
    if (
      !choose &&
      profiles.length === 1 &&
      profiles[0]?.id === progress.store.localId
    ) {
      this.activate(progress, content);
      return;
    }
    const canvas = this.game.canvas;
    canvas.dataset.scene = 'ProfilePicker';
    canvas.removeAttribute('aria-label');
    canvas.removeAttribute('role');
    const picker = profilePicker(
      progress.store,
      profiles,
      content.balans.rangi,
      (store) => this.activate(new MissionProgress(store), content),
    );
    this.readGamepad = menuGamepad(picker);
    this.events.once('shutdown', () => {
      this.readGamepad = undefined;
      picker.remove();
    });
  }

  private activate(progress: MissionProgress, content: GameContent) {
    progress.restoreAchievements(content);
    const url = rankingUrl(import.meta.env.VITE_RANKING_URL);
    if (url && versions) {
      progress.rankings = new RankingClient(progress.store, url, versions);
      progress.rankings.start(content.przepisy.przepisy, content.balans.rangi);
    }
    audio.configure(progress.store.profile.audio);
    applyAccessibility(progress.store.profile);
    this.registry.set('missionProgress', progress);
    const tutorial = progress.store.profile.tutorial;
    if (isTutorialStep(tutorial)) startCity(this, { tutorial });
    else this.scene.start('MainMenu', {});
  }
}
