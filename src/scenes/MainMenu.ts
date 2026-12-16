import { workshopPanel } from '../ui/Workshop';
import { startCity, startScene } from './startScene';
import { isTutorialStep } from '../gameplay/Tutorial';
import { tutorialHelp } from '../ui/TutorialPanel';
import { audio } from '../audio/GameAudio';
import { Scene } from 'phaser';
import type { GameContent } from '../content/schemas';
import type { MissionProgress } from '../gameplay/MissionProgress';
import { progressPanels } from '../ui/ProgressPanels';
import { examPanel } from '../ui/ExamPanel';
import type { ExamResult } from '../gameplay/exam/exam';
import { quizPanel } from '../ui/QuizPanel';
import { progressNotice, skillMapButton } from '../ui/SkillMap';
import { showsLegend } from '../progression/reputation';
import { displayNickname, showError, ui } from '../core/presentation';
import { rankingsPanel } from '../ui/Rankings';
import { parentZone } from '../ui/ParentZone';
import { aboutGame } from '../ui/AboutGame';
import { menuGamepad } from '../ui/KeyboardGamepad';
import { helmetColors } from '../render/spriteFrames';
import type { seasonPanel } from '../ui/SeasonPanel';
import { missionCity, type CampaignCity } from '../content/missions';
export class MainMenu extends Scene {
  private readGamepad?: () => void;

  update() {
    this.readGamepad?.();
  }

  constructor() {
    super('MainMenu');
  }
  create(
    data?:
      | GameContent
      | {
          cityPickerMode?: 'campaign' | 'freeRide';
          examResult?: ExamResult;
          mapUnavailable?: string;
          openExam?: boolean;
          seasonCity?: CampaignCity;
        },
  ) {
    // Data has passed the same schema at build time and at the loading boundary.
    if (data && 'przepisy' in data) this.registry.set('content', data);
    const gameContent = this.registry.get('content') as GameContent;
    const progress = this.registry.get('missionProgress') as MissionProgress;
    const about = aboutGame(gameContent);
    const savedTutorial = progress.store.profile.tutorial;
    const tutorial = isTutorialStep(savedTutorial) ? savedTutorial : undefined;
    const help = tutorialHelp(
      tutorial !== undefined,
      () => startCity(this, { tutorial }),
      () => {
        progress.store.change((profile) => {
          profile.tutorial = 'move';
        });
        startCity(this, { tutorial: 'move' });
      },
    );
    const rankings = rankingsPanel(
      progress.rankings,
      gameContent.misje,
      missionCity.safeParse(progress.selectedCity).data ?? 'warszawa',
    );
    const chooseProfile = () => {
      progress.rankings?.stop();
      this.scene.start('Preload', { choose: true });
    };
    const switchProfile = document.createElement('button');
    switchProfile.type = 'button';
    switchProfile.textContent = ui.profiles.change;
    switchProfile.disabled = progress.store.sessionOnly;
    switchProfile.addEventListener('click', chooseProfile);
    const parents = parentZone(
      progress,
      gameContent.balans.zdrowe_granie,
      rankings.refresh,
      about.trigger,
      chooseProfile,
    );
    const workshop = workshopPanel(progress.store, gameContent);
    const skills = skillMapButton(progress, gameContent);
    const quiz = quizPanel(progress, gameContent);
    const panels = progressPanels(
      progress,
      gameContent,
      about.trigger(),
      quiz.openModule,
    );
    const exam = examPanel(progress, gameContent, (attempt) =>
      startScene(this, 'Plac', { attempt, rehearsal: !attempt }),
    );
    let season: ReturnType<typeof seasonPanel> | undefined;
    const seasonButton = document.createElement('button');
    seasonButton.type = 'button';
    seasonButton.textContent = ui.season.title;
    seasonButton.setAttribute('aria-haspopup', 'dialog');
    const openSeason = async (city = progress.challengeCity) => {
      if (!progress.unlocks(gameContent).has('sezon')) return;
      if (!season) {
        const { seasonPanel } = await import('../ui/SeasonPanel');
        if (!seasonButton.isConnected || season) return;
        season = seasonPanel(progress, gameContent, rankings, (order) => {
          const city = order.definition.miasto;
          startCity(this, { city, freeRide: true, dailyOrder: order }, city);
        });
        document.body.append(season.panel);
      }
      season.open(city);
    };
    seasonButton.addEventListener(
      'click',
      () => void openSeason().catch(showError),
    );
    const menuDialogOpen = () =>
      season?.panel.open ||
      workshop.dialog.open ||
      skills.dialog.open ||
      panels.dialog.open ||
      quiz.dialog.open ||
      exam.dialog.open ||
      rankings.dialog.open ||
      parents.dialog.open ||
      about.dialog.open ||
      help.dialog.open;
    const notice = document.createElement('p');
    notice.className = 'menu-save-notice';
    notice.setAttribute('role', 'status');
    notice.textContent =
      data && 'mapUnavailable' in data
        ? ui.cityPicker.mapUnavailable
        : progressNotice(progress);
    if (data && 'mapUnavailable' in data) this.sys.settings.data = {};
    const campaign = document.createElement('button');
    campaign.type = 'button';
    campaign.className = 'menu-mission';
    campaign.textContent = ui.cityPicker.campaign;
    campaign.addEventListener('click', () =>
      startScene(this, 'CityPicker', { mode: 'campaign' }),
    );
    const freeRide = document.createElement('button');
    freeRide.type = 'button';
    freeRide.className = 'menu-mission';
    freeRide.textContent = ui.cityPicker.freeRide;
    freeRide.addEventListener('click', () =>
      startScene(this, 'CityPicker', { mode: 'freeRide' }),
    );
    const plac = document.createElement('button');
    plac.type = 'button';
    plac.textContent = ui.plac.title;
    plac.addEventListener('click', () => startScene(this, 'Plac', {}));
    const training = document.createElement('div');
    training.className = 'menu-training';
    training.append(plac, quiz.button, exam.button);
    const helmetLabel = document.createElement('label');
    helmetLabel.className = 'menu-helmet';
    helmetLabel.textContent = ui.helmet.label;
    const helmet = document.createElement('select');
    for (const color of helmetColors)
      helmet.add(new Option(ui.helmet[color], color));
    helmet.value = progress.store.profile.avatarId;
    helmet.addEventListener('change', () => {
      const selected = helmetColors.find((color) => color === helmet.value);
      if (selected)
        progress.store.change((profile) => {
          profile.avatarId = selected;
        });
    });
    helmetLabel.append(helmet);
    const menu = document.createElement('main');
    menu.className = 'main-menu';
    menu.setAttribute('aria-labelledby', 'main-menu-title');
    const intro = document.createElement('header');
    const title = document.createElement('h1');
    title.id = 'main-menu-title';
    title.tabIndex = -1;
    title.textContent = ui.title;
    const subtitle = document.createElement('p');
    const showNickname = () => {
      const profile = progress.store.profile;
      const name = document.createElement('span');
      const legend = showsLegend(gameContent.balans.rangi, profile);
      name.textContent = displayNickname(profile.nickname, legend);
      name.classList.toggle('legend-name', legend);
      subtitle.replaceChildren(ui.subtitle, legend ? ' ' : ' · ', name);
      seasonButton.hidden = !progress.unlocks(gameContent).has('sezon');
    };
    showNickname();
    parents.dialog.addEventListener('close', showNickname);
    panels.dialog.addEventListener('close', () => {
      showNickname();
      void progress.rankings?.flush();
    });
    intro.append(title, subtitle);

    const ride = document.createElement('div');
    ride.className = 'menu-ride';
    const practice = document.createElement('button');
    practice.type = 'button';
    practice.textContent = ui.driving.title;
    practice.addEventListener('click', () => startCity(this));
    ride.append(campaign, freeRide, practice, seasonButton);
    const options = document.createElement('div');
    options.className = 'menu-options';
    options.append(
      helmetLabel,
      skills.button,
      rankings.button,
      parents.button,
      switchProfile,
      help.button,
      about.trigger(),
    );
    panels.navigation.prepend(workshop.button);
    menu.append(intro, ride, training, panels.navigation, options, notice);
    document.body.append(
      menu,
      quiz.dialog,
      exam.dialog,
      skills.dialog,
      workshop.dialog,
      panels.dialog,
      rankings.dialog,
      parents.dialog,
      about.dialog,
      help.dialog,
    );
    const pickerMode =
      data && 'cityPickerMode' in data ? data.cityPickerMode : undefined;
    (pickerMode === 'campaign'
      ? campaign
      : pickerMode === 'freeRide'
        ? freeRide
        : title
    ).focus();
    this.readGamepad = menuGamepad(menu);
    const startDrive = (event: KeyboardEvent) => {
      if (
        !menuDialogOpen() &&
        !(
          event.target instanceof Element &&
          event.target.closest('button, select, input, summary, a[href]')
        )
      )
        startCity(this);
    };
    this.input.keyboard?.on('keydown-ENTER', startDrive);
    this.events.once('shutdown', () => {
      this.readGamepad = undefined;
      audio.stopReading('lesson');
      this.input.keyboard?.off('keydown-ENTER', startDrive);
      menu.remove();
      quiz.dialog.remove();
      exam.dialog.remove();
      workshop.dialog.remove();
      skills.dialog.remove();
      panels.dialog.remove();
      season?.panel.remove();
      if (rankings.dialog.open) rankings.dialog.close();
      rankings.dialog.remove();
      parents.dialog.remove();
      about.dialog.remove();
      help.dialog.remove();
    });
    const canvas = this.game.canvas;
    canvas.setAttribute(
      'aria-label',
      `${ui.canvasLabel}. ${ui.pangram}. ${ui.status}`,
    );
    canvas.setAttribute('role', 'img');
    canvas.dataset.scene = this.scene.key;
    canvas.dataset.pangram = ui.pangram;
    if (data && 'examResult' in data && data.examResult) {
      // Phaser otherwise reuses the previous payload on a normal menu visit.
      this.sys.settings.data = {};
      exam.showResult(data.examResult);
      showNickname();
      void progress.rankings?.flush();
    } else if (data && 'seasonCity' in data && data.seasonCity) {
      this.sys.settings.data = {};
      seasonButton.focus();
      void openSeason(data.seasonCity).catch(showError);
    } else if (data && 'openExam' in data && data.openExam) {
      this.sys.settings.data = {};
      exam.button.click();
    }
  }
}
