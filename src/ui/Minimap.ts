import { translate, ui } from '../core/presentation';
import { compassDirection } from './GoalArrow';
import { navigation, projection, streetOutline } from '../gameplay/minimap';
import type { Detour } from '../gameplay/StreetSites';
import type { Vec2 } from '../rules/types';
import type { WorldModel } from '../rules/world/WorldModel';

const svg = 'http://www.w3.org/2000/svg';
/** A small house with a pitched roof (school marker), centred on the door. */
export const schoolShape = 'M-5 5V-1L0 -6L5 -1V5Z';

// Shared by the HUD minimap and the SzprychaApp map (#325).
export function mapDescription(
  pos: Vec2,
  heading: number,
  target?: Vec2,
  waypoint?: Vec2,
  routed = false,
) {
  const describe = (point: Vec2) => {
    const dx = point.x - pos.x;
    const dy = point.y - pos.y;
    return Math.hypot(dx, dy) < 0.5
      ? ui.missionUi.atGoal
      : compassDirection(Math.atan2(dy, dx));
  };
  return [
    translate('minimap.heading', { direction: compassDirection(heading) }),
    target
      ? translate('minimap.goal', { direction: describe(target) })
      : ui.minimap.free,
    waypoint && translate('minimap.detour', { direction: describe(waypoint) }),
    target && (routed ? ui.minimap.route : ui.minimap.markers),
  ]
    .filter(Boolean)
    .join(' ');
}

export class Minimap {
  private readonly root = document.createElementNS(svg, 'svg');
  private readonly streets = this.path('#57647c');
  private readonly collected = this.path('none', '#54f5d2', 1);
  private marked = 0;
  private readonly route = this.path('none', '#ffcd75', 5);
  private readonly goal = this.path('#ffcd75', '#191d32', 3);
  private readonly via = this.path('#fff', '#191d32', 2);
  private readonly school = this.path('#a7f070', '#191d32', 2);
  private readonly arrow = this.path('#54f5d2', '#191d32', 3);
  private readonly navigate;
  private next = 0;

  constructor(
    parent: HTMLElement,
    world: WorldModel,
    completed: readonly string[],
    private readonly found: readonly Vec2[] = [],
    /** #329: the school with the quiz, drawn when it is in view. */
    private readonly schoolDoor?: Vec2,
  ) {
    this.root.classList.add('minimap');
    this.collected.classList.add('collection-marks');
    this.root.setAttribute('viewBox', '0 0 160 160');
    this.root.setAttribute('role', 'img');
    this.root.setAttribute('aria-label', ui.settings.minimap);
    this.streets.setAttribute('d', streetOutline(world.zones));
    this.route.setAttribute('stroke-dasharray', '8 3');
    this.goal.setAttribute('d', 'M0 -12L12 0L0 12L-12 0Z');
    this.via.setAttribute('d', 'M-5 -5H5V5H-5Z');
    this.school.setAttribute('d', schoolShape);
    this.arrow.setAttribute('d', 'M12 0L-9 -9L-5 0L-9 9Z');
    this.navigate = navigation(world, completed);
    parent.append(this.root);
  }

  private path(fill: string, stroke = 'none', width = 0) {
    const path = document.createElementNS(svg, 'path');
    path.setAttribute('fill', fill);
    path.setAttribute('stroke', stroke);
    path.setAttribute('stroke-width', String(width));
    path.setAttribute('stroke-linejoin', 'round');
    this.root.append(path);
    return path;
  }

  hide() {
    this.root.classList.add('hidden');
    this.next = 0;
  }

  draw(
    time: number,
    pos: Vec2,
    heading: number,
    target?: Vec2,
    detour?: Detour,
  ) {
    if (time < this.next) return;
    this.next = time + 250;
    const { route, waypoint } = this.navigate(pos, target, detour);
    const description = mapDescription(
      pos,
      heading,
      target,
      waypoint,
      route.length > 0,
    );
    if (this.root.getAttribute('aria-description') !== description)
      this.root.setAttribute('aria-description', description);
    const points = [...route];
    if (target) points.push(target);
    if (waypoint) points.push(waypoint);
    const { scale, x, y, project } = projection(pos, points);
    this.root.classList.remove('hidden');
    this.streets.setAttribute(
      'transform',
      `translate(${x} ${y}) scale(${scale})`,
    );
    if (this.found.length !== this.marked) {
      this.marked = this.found.length;
      this.collected.setAttribute(
        'd',
        this.found.map((p) => `M${p.x - 1.5} ${p.y}l1 1 2 -2`).join(''),
      );
    }
    if (this.marked)
      this.collected.setAttribute(
        'transform',
        `translate(${x} ${y}) scale(${scale})`,
      );
    this.route.setAttribute(
      'd',
      route
        .map((p, i) => {
          const { x, y } = project(p);
          return `${i ? 'L' : 'M'}${x} ${y}`;
        })
        .join(''),
    );
    const place = (marker: SVGPathElement, p?: Vec2, angle = 0) => {
      marker.style.display = p ? '' : 'none';
      if (!p) return;
      const { x, y } = project(p);
      marker.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
    };
    place(this.goal, target);
    place(this.via, waypoint);
    place(this.school, this.schoolDoor);
    place(this.arrow, pos, (heading * 180) / Math.PI);
  }
}
