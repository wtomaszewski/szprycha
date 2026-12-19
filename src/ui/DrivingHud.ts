import type { ContextHint } from '../gameplay/ContextHints';
import { ui } from '../core/presentation';
import type { Weather } from '../rules/types';

export class DrivingHud {
  readonly timerSlot = document.createElement('div');
  private readonly score = document.createElement('div');
  private readonly points = document.createElement('output');
  private readonly combo = document.createElement('output');
  private readonly attention = document.createElement('output');
  private readonly attentionValue = document.createElement('span');
  private readonly whistles: HTMLSpanElement[];
  private lastPoints?: number;
  private lastMultiplier?: number;
  private lastRecord?: number;
  private previousAttention = -1;

  private readonly hint = document.createElement('span');
  private readonly announcement = document.createElement('span');
  private readonly reversing = document.createElement('span');
  private announcedAt = -Infinity;
  private readonly equipment = document.createElement('span');
  private readonly lights = document.createElement('span');
  private readonly helmetState = document.createElement('span');
  private readonly lightsState = document.createElement('span');
  private readonly time = document.createElement('span');
  private readonly weather = document.createElement('span');
  constructor(
    parent: HTMLElement,
    details: HTMLElement,
    private readonly progressDetails: HTMLElement,
    private readonly maxAttention: number,
    private wasGlowing: boolean,
  ) {
    this.whistles = Array.from({ length: maxAttention }, () =>
      document.createElement('span'),
    );
    const left = document.createElement('div');
    left.className = 'ride-hud-left';
    const score = this.score;
    score.className = 'ride-hud-panel ride-score';
    score.classList.toggle('glowing', this.wasGlowing);
    const pointsLabel = document.createElement('span');
    pointsLabel.textContent = ui.progression.points;
    this.points.setAttribute('aria-label', ui.progression.points);
    this.combo.setAttribute('aria-label', ui.progression.series);
    this.combo.title = ui.progression.series;
    score.append(pointsLabel, this.points, this.combo);

    const conditions = document.createElement('div');
    conditions.className = 'ride-hud-panel ride-status';
    details.classList.add('ride-hud-panel');
    for (const [element, icon] of [
      [this.equipment, 'helmet'],
      [this.lights, 'lights'],
      [this.time, 'day'],
      [this.weather, 'rain'],
    ] as const) {
      element.className = 'ride-status-icon';
      element.dataset.icon = icon;
      element.setAttribute('role', 'img');
      const state =
        icon === 'helmet'
          ? this.helmetState
          : icon === 'lights'
            ? this.lightsState
            : undefined;
      if (state) {
        const group = document.createElement('span');
        group.className = 'ride-equipment-state';
        state.setAttribute('aria-hidden', 'true');
        group.append(element, state);
        conditions.append(group);
      } else conditions.append(element);
    }
    left.append(score, conditions, details);

    const right = document.createElement('div');
    right.className = 'ride-hud-right';
    const alert = document.createElement('div');
    alert.className = 'ride-hud-panel ride-attention';
    const attentionLabel = document.createElement('span');
    attentionLabel.textContent = ui.progression.attention;
    this.attention.setAttribute('aria-label', ui.progression.attention);
    this.attention.setAttribute('aria-live', 'polite');
    this.attention.setAttribute('aria-atomic', 'true');
    for (const whistle of this.whistles) {
      whistle.className = 'ride-whistle';
      whistle.setAttribute('aria-hidden', 'true');
      this.attention.append(whistle);
    }
    this.attention.append(this.attentionValue);
    alert.append(attentionLabel, this.attention);
    right.append(alert, this.timerSlot);
    this.points.setAttribute('aria-live', 'off');
    this.combo.setAttribute('aria-live', 'polite');
    this.combo.setAttribute('aria-atomic', 'true');
    this.hint.className = 'context-hint';
    this.hint.hidden = true;
    this.hint.setAttribute('aria-hidden', 'true');
    this.announcement.className = 'context-hint-status';
    this.announcement.setAttribute('aria-live', 'polite');
    this.announcement.setAttribute('aria-atomic', 'true');
    this.reversing.className = 'context-hint-status';
    this.reversing.setAttribute('role', 'status');
    parent.prepend(this.reversing, this.hint, this.announcement, left, right);
  }

  warnReversing(nearby: boolean) {
    const warning = nearby ? ui.driving.coachWarning : '';
    if (this.reversing.textContent !== warning)
      this.reversing.textContent = warning;
  }

  hideHint() {
    if (this.hint.hidden) return;
    this.hint.hidden = true;
    this.announcement.textContent = '';
  }

  showHint(rule: ContextHint, at: number, x: number, y: number, key?: string) {
    if (this.hint.dataset.key !== key) {
      if (key) this.hint.dataset.key = key;
      else delete this.hint.dataset.key;
    }
    if (this.hint.hidden || this.hint.dataset.rule !== rule) {
      this.hint.hidden = false;

      // A brief loss of the lane or a camera switch is not a new encounter.
      if (
        this.hint.dataset.rule !== rule ||
        at < this.announcedAt ||
        at - this.announcedAt >= 4
      ) {
        this.announcement.textContent = ui.contextHints[rule];
        this.announcedAt = at;
      }
      this.hint.dataset.rule = rule;
    }
    const position = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (this.hint.style.transform !== position)
      this.hint.style.transform = position;
  }

  updateProgression(
    points: number,
    multiplier: number,
    record: number,
    glowing: boolean,
    attention: number,
  ) {
    const displayedPoints = Math.max(0, points);
    if (displayedPoints !== this.lastPoints) {
      this.points.textContent = String(displayedPoints);
      this.lastPoints = displayedPoints;
    }
    if (multiplier !== this.lastMultiplier) {
      this.combo.textContent = `×${multiplier}`;
      this.lastMultiplier = multiplier;
    }
    if (record !== this.lastRecord) {
      this.progressDetails.textContent = `${ui.progression.record} ${record}`;
      this.lastRecord = record;
    }
    if (attention !== this.previousAttention) {
      this.previousAttention = attention;
      this.attentionValue.textContent = `${attention}/${this.maxAttention}`;
      this.whistles.forEach((whistle, index) => {
        whistle.classList.toggle('active', index < attention);
      });
    }
    if (glowing !== this.wasGlowing) {
      this.score.classList.toggle('glowing', glowing);
      this.wasGlowing = glowing;
      return glowing;
    }
    return false;
  }

  /** Highlights the lights indicator while conditions require lamps that are off. */
  cueLights(on: boolean) {
    // The icon is a mask, so highlight its group with the ✓/× state.
    const group = this.lights.parentElement!;
    if (group.classList.contains('control-cue') !== on)
      group.classList.toggle('control-cue', on);
  }

  updateConditions(
    helmet: boolean,
    lights: boolean,
    night: boolean,
    weather: Weather,
  ) {
    this.setIcon(
      this.equipment,
      ui.rideHud[helmet ? 'helmetOn' : 'helmetOff'],
      helmet,
    );
    this.setIcon(
      this.lights,
      ui.rideHud[lights ? 'lightsOn' : 'lightsOff'],
      lights,
    );
    for (const [state, active] of [
      [this.helmetState, helmet],
      [this.lightsState, lights],
    ] as const) {
      const mark = active ? '✓' : '×';
      if (state.textContent !== mark) state.textContent = mark;
    }
    this.setIcon(this.time, ui.rideHud[night ? 'night' : 'day'], true);
    const icon = night ? 'night' : 'day';
    if (this.time.dataset.icon !== icon) this.time.dataset.icon = icon;
    const clear = weather === 'clear';
    if (this.weather.hidden !== clear) this.weather.hidden = clear;
    if (!clear) {
      const icon =
        weather === 'rain_light' || weather === 'rain_heavy'
          ? 'rain'
          : weather === 'fog_dense'
            ? 'fog'
            : weather;
      if (this.weather.dataset.icon !== icon) this.weather.dataset.icon = icon;
      this.setIcon(this.weather, ui.rideHud.weather[weather], true);
    }
  }

  private setIcon(element: HTMLElement, label: string, active: boolean) {
    if (element.title === label) return;
    element.title = label;
    element.setAttribute('aria-label', label);
    element.classList.toggle('active', active);
  }
}
