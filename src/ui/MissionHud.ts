import { RivalNotice } from './RivalNotice';
import { GoalArrow } from './GoalArrow';
import { missionClock, translate, ui } from '../core/presentation';
import type { MissionSystem } from '../gameplay/MissionSystem';
import type { OrderText } from '../gameplay/procedural/orders';
import type { Vec2 } from '../rules/types';

function setText(element: HTMLElement, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

function setHidden(element: HTMLElement, hidden: boolean) {
  if (element.hidden !== hidden) element.hidden = hidden;
}

export class MissionHud {
  readonly rival = new RivalNotice(true);
  private readonly title = document.createElement('strong');
  private readonly instruction = document.createElement('p');
  private readonly signal = document.createElement('span');
  private readonly timer = document.createElement('output');
  private readonly arrow: GoalArrow;
  private readonly equip = document.createElement('button');
  private readonly parcel = document.createElement('label');
  private readonly shocks = document.createElement('progress');
  private readonly photo = document.createElement('button');
  private readonly lights = document.createElement('button');
  private readonly vest = document.createElement('button');
  private readonly resume = document.createElement('button');
  private displayedTitle?: string;
  private displayedSeconds?: number;

  constructor(
    parent: HTMLElement,
    timerSlot: HTMLElement,
    equipHelmet: () => void,
    turnOnLights: () => void,
    equipVest: () => void,
    resumeFromCheckpoint: () => void,
    photograph: () => void,
    private readonly orderText?: OrderText,
  ) {
    const panel = document.createElement('section');
    panel.className = 'mission-panel';
    this.title.id = 'mission-title';
    this.instruction.setAttribute('role', 'status');
    this.instruction.setAttribute('aria-labelledby', this.title.id);
    this.signal.hidden = true;
    this.signal.className = 'context-hint-status';
    this.signal.setAttribute('role', 'status');
    this.signal.setAttribute('aria-label', ui.dialogi.postacie.kuba);
    this.parcel.className = 'mission-parcel';
    this.shocks.max = 1;
    this.shocks.value = 0;
    this.parcel.append(ui.missionUi.shocks, this.shocks);
    this.photo.type = 'button';
    this.photo.textContent = ui.missionUi.photograph;
    this.photo.addEventListener('click', photograph);
    panel.append(
      this.title,
      this.instruction,
      this.signal,
      this.rival.root,
      this.equip,
      this.lights,
      this.vest,
      this.resume,
      this.parcel,
      this.photo,
    );

    this.timer.className = 'mission-timer';
    this.timer.setAttribute('aria-label', ui.missionUi.timer);
    this.timer.setAttribute('aria-live', 'off');

    this.vest.type =
      this.equip.type =
      this.lights.type =
      this.resume.type =
        'button';
    this.vest.textContent = ui.missionUi.equipVest;
    this.vest.addEventListener('click', equipVest);
    this.lights.textContent = ui.missionUi.turnOnLights;
    this.lights.addEventListener('click', turnOnLights);
    this.equip.textContent = ui.missionUi.equip;
    this.resume.textContent = ui.missionUi.continue;
    this.equip.addEventListener('click', equipHelmet);
    this.resume.addEventListener('click', resumeFromCheckpoint);

    timerSlot.prepend(this.timer);
    parent.append(panel);
    this.arrow = new GoalArrow(parent);
  }

  destroy() {
    this.arrow.destroy();
  }

  focusEquipment() {
    const equipment = [this.equip, this.lights, this.vest].find(
      (button) => !button.hidden,
    );
    equipment?.focus();
    return Boolean(equipment);
  }

  update(
    mission: MissionSystem,
    position: Vec2,
    helmetFastened: boolean,
    lightsOn: boolean,
    vestWorn: boolean,
    interrupted: boolean,
    checkpointHint: string | undefined,
    speed: number,
    heading?: number,
    waypoint?: Vec2,
  ) {
    const { target, result, remainingSeconds, elapsedSeconds, shakeLevel } =
      mission;
    const title = mission.definition.tytul;
    if (this.displayedTitle !== title) {
      this.title.textContent = translate(title, this.orderText);
      this.displayedTitle = title;
    }
    const inspecting = target?.goal.typ === 'przeglad_garaz';
    const preparing = mission.preparingBike;
    setHidden(this.instruction, !target && !mission.waitingForQuestion);
    if (mission.waitingForQuestion)
      setText(this.instruction, ui.missionUi.finishQuestion);
    setHidden(this.equip, inspecting || !!result || helmetFastened);
    setHidden(this.lights, !preparing || lightsOn);
    setHidden(this.vest, !mission.preparingVest || vestWorn);
    setHidden(this.resume, !!result || !interrupted);
    setHidden(
      this.timer,
      inspecting || !!result || mission.definition.premia_czasowa === false,
    );
    setHidden(this.arrow.root, !target || preparing || inspecting);
    setHidden(this.parcel, !!result || shakeLevel === undefined);
    if (shakeLevel !== undefined && this.shocks.value !== shakeLevel)
      this.shocks.value = shakeLevel;
    const photoGoal = target?.goal.typ === 'sfotografuj';
    setHidden(this.photo, !photoGoal);
    const photoDisabled =
      interrupted || !photoGoal || !mission.canPhotograph(position, speed);
    if (this.photo.disabled !== photoDisabled)
      this.photo.disabled = photoDisabled;

    const rider = mission.chase?.rider;
    if (rider) {
      const cues = ui.misje['WRO-A2-06'];
      setHidden(this.signal, !target);
      let cue = '';
      if (target && elapsedSeconds > 0) {
        if (rider.signalActive)
          cue = rider.maneuver === 'right' ? cues.prawo : cues.lewo;
        else if (rider.speed === 0) cue = cues.czeka;
      }
      setText(this.signal, cue);
    }
    if (!target) return;

    let instruction = checkpointHint;
    if (!instruction) {
      if (!helmetFastened && !preparing && !inspecting)
        instruction = ui.missionUi.helmetHint;
      else if (target.eventWaypoint)
        instruction =
          target.goal.typ === 'dogon'
            ? translate(target.goal.prowadz)
            : ui.missionUi.eventWaypoint;
      else if (mission.photoHint) instruction = translate(mission.photoHint);
      else
        instruction = target.goal.opis
          ? translate(target.goal.opis, this.orderText)
          : ui.missionUi.goals[target.goal.typ];
    }
    setText(this.instruction, instruction);
    const seconds =
      remainingSeconds === undefined
        ? Math.floor(elapsedSeconds)
        : Math.ceil(remainingSeconds);
    if (this.displayedSeconds !== seconds) {
      this.timer.textContent = missionClock(seconds);
      this.displayedSeconds = seconds;
    }
    const next = waypoint ?? target.position;
    this.arrow.draw(next.x - position.x, next.y - position.y, heading);
  }
}
