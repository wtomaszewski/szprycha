import { translate, ui } from '../core/presentation';
import { compassDirection } from './GoalArrow';
import { mapDescription, schoolShape } from './Minimap';
import { fullProjection, navigation, streetOutline } from '../gameplay/minimap';
import type { Detour } from '../gameplay/StreetSites';
import type { Vec2 } from '../rules/types';
import type { WorldModel } from '../rules/world/WorldModel';

export type PhoneMapState = {
  pos: Vec2;
  heading: number;
  /** Goal of the active mission. Without it the map shows order starts. */
  target?: Vec2;
  detour?: Detour;
  starts?: readonly Vec2[];
  found?: readonly Vec2[];
  /** #329: the school with the quiz in Miasteczko. */
  school?: Vec2;
};

const legendKeys = [
  'player',
  'goal',
  'detour',
  'route',
  'start',
  'found',
  'school',
] as const;
export type PhoneMapLegend = (typeof legendKeys)[number];

// Marker outlines in viewBox units (the longer side of the map is 160).
const shapes = {
  player: 'M6 0L-4.5 -4.5L-2.5 0L-4.5 4.5Z',
  goal: 'M0 -6L6 0L0 6L-6 0Z',
  detour: 'M-3.5 -3.5H3.5V3.5H-3.5Z',
  start: 'M-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z',
  found: 'M-3 0l2 2 4 -4',
  route: 'M-7 0H7',
  school: schoolShape,
} satisfies Record<PhoneMapLegend, string>;

type View = ReturnType<typeof fullProjection>;
type Navigate = ReturnType<typeof navigation>;

// Pure part of the SzprychaApp map: what to draw and how to describe it.
export function phoneMapModel(
  view: View,
  navigate: Navigate,
  state: PhoneMapState,
) {
  const { pos, heading, target } = state;
  const fit = (p: Vec2) => {
    const q = view.project(p);
    return {
      x: Math.min(view.width, Math.max(0, q.x)),
      y: Math.min(view.height, Math.max(0, q.y)),
    };
  };
  const { route, waypoint } = navigate(pos, target, state.detour);
  const starts = target ? [] : [...(state.starts ?? [])];
  const found = state.found ?? [];
  let closest: Vec2 | undefined;
  for (const start of starts)
    if (
      !closest ||
      Math.hypot(start.x - pos.x, start.y - pos.y) <
        Math.hypot(closest.x - pos.x, closest.y - pos.y)
    )
      closest = start;
  const description = [
    mapDescription(pos, heading, target, waypoint, route.length > 0),
    closest &&
      translate('phone.map.nearest', {
        direction:
          Math.hypot(closest.x - pos.x, closest.y - pos.y) < 0.5
            ? ui.missionUi.atGoal
            : compassDirection(
                Math.atan2(closest.y - pos.y, closest.x - pos.x),
              ),
      }),
    found.length > 0 &&
      translate('phone.map.foundCount', { count: String(found.length) }),
    state.school &&
      translate('phone.map.school', {
        direction:
          Math.hypot(state.school.x - pos.x, state.school.y - pos.y) < 0.5
            ? ui.missionUi.atGoal
            : compassDirection(
                Math.atan2(state.school.y - pos.y, state.school.x - pos.x),
              ),
      }),
  ]
    .filter(Boolean)
    .join(' ');
  const legend = legendKeys.filter(
    (key) =>
      ({
        player: true,
        goal: !!target,
        detour: !!waypoint,
        route: route.length > 1,
        start: starts.length > 0,
        found: found.length > 0,
        school: !!state.school,
      })[key],
  );
  return {
    width: view.width,
    height: view.height,
    streets: `translate(${view.x} ${view.y}) scale(${view.scale})`,
    route: route
      .map((p, i) => {
        const { x, y } = fit(p);
        return `${i ? 'L' : 'M'}${x} ${y}`;
      })
      .join(''),
    player: { ...fit(pos), angle: (heading * 180) / Math.PI },
    goal: target && fit(target),
    detour: waypoint && fit(waypoint),
    starts: starts.map(fit),
    found: found.map(fit),
    school: state.school && fit(state.school),
    description,
    legend,
  };
}

const svg = 'http://www.w3.org/2000/svg';
function shape(parent: Element, className: string, d = '') {
  const path = document.createElementNS(svg, 'path');
  path.setAttribute('class', className);
  path.setAttribute('d', d);
  parent.append(path);
  return path;
}

export class PhoneMap {
  readonly root = document.createElement('section');
  private readonly map = document.createElementNS(svg, 'svg');
  private readonly view: View;
  private readonly route;
  private readonly starts;
  private readonly found;
  private readonly detour;
  private readonly goal;
  private readonly school;
  private readonly player;
  private readonly legend = document.createElement('ul');

  constructor(private readonly world: WorldModel) {
    this.view = fullProjection(world.zones);
    const heading = document.createElement('h3');
    heading.id = 'phone-map-title';
    heading.textContent = ui.phone.map.heading;
    this.root.className = 'phone-map';
    this.root.setAttribute('aria-labelledby', heading.id);
    this.map.setAttribute('class', 'phone-map-view');
    this.map.setAttribute(
      'viewBox',
      `0 0 ${this.view.width} ${this.view.height}`,
    );
    this.map.setAttribute('role', 'img');
    this.map.setAttribute('aria-label', ui.phone.map.label);
    const streets = shape(
      this.map,
      'phone-map-streets',
      streetOutline(world.zones),
    );
    streets.setAttribute(
      'transform',
      `translate(${this.view.x} ${this.view.y}) scale(${this.view.scale})`,
    );
    this.route = shape(this.map, 'phone-map-route');
    this.found = shape(this.map, 'phone-map-found');
    this.starts = shape(this.map, 'phone-map-start');
    this.detour = shape(this.map, 'phone-map-detour', shapes.detour);
    this.school = shape(this.map, 'phone-map-school', shapes.school);
    this.goal = shape(this.map, 'phone-map-goal', shapes.goal);
    this.player = shape(this.map, 'phone-map-player', shapes.player);
    this.legend.className = 'phone-map-legend';
    this.root.append(heading, this.map, this.legend);
  }

  // Called only when SzprychaApp opens, never per frame.
  render(state: PhoneMapState, completed: readonly string[]) {
    const model = phoneMapModel(
      this.view,
      navigation(this.world, completed),
      state,
    );
    this.map.setAttribute('aria-description', model.description);
    this.route.setAttribute('d', model.route);
    this.found.setAttribute(
      'd',
      model.found.map(({ x, y }) => `M${x - 3} ${y}l2 2 4 -4`).join(''),
    );
    this.starts.setAttribute(
      'd',
      model.starts
        .map(({ x, y }) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`)
        .join(''),
    );
    const place = (marker: SVGPathElement, p?: Vec2, angle = 0) => {
      marker.style.display = p ? '' : 'none';
      if (p)
        marker.setAttribute(
          'transform',
          `translate(${p.x} ${p.y}) rotate(${angle})`,
        );
    };
    place(this.detour, model.detour);
    place(this.school, model.school);
    place(this.goal, model.goal);
    place(this.player, model.player, model.player.angle);
    this.legend.replaceChildren(
      ...model.legend.map((key) => {
        const item = document.createElement('li');
        const icon = document.createElementNS(svg, 'svg');
        icon.setAttribute('viewBox', '-8 -8 16 16');
        icon.setAttribute('aria-hidden', 'true');
        shape(icon, `phone-map-${key}`, shapes[key]);
        item.append(icon, ui.phone.map.legend[key]);
        return item;
      }),
    );
    return this.root;
  }
}
