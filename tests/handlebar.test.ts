import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Approach } from '../src/render/handlebar/Approach';
import { castRay, project } from '../src/render/handlebar/projection';
import { WorldModel } from '../src/rules/world/WorldModel';

const world = new WorldModel(
  JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
  1.5,
);
const lane = world.getLane('stop-W')!;
const rider = (distance: number, speed = 2) => ({
  pos: { x: lane.end.x - distance, y: lane.end.y },
  speed,
  mode: 'riding' as const,
});
describe('handlebar camera on a Warsaw approach', () => {
  it('only enters on a slow approach in the correct direction', () => {
    const a = new Approach();
    expect(world.approachAt(rider(10).pos, 0)).toBe(lane);
    expect(
      a.update({ lane: world.approachAt(rider(10).pos, Math.PI) }, rider(10)),
    ).toBe(false);
    expect(a.update({ lane }, rider(10.01))).toBe(false);
    expect(a.update({ lane }, rider(10, 3.51))).toBe(false);
    expect(a.update({ lane }, rider(10, 3.5))).toBe(true);
    expect(a.update({ lane }, rider(10.1, 4))).toBe(true);
    expect(a.update({ lane }, rider(3, 0))).toBe(true);
    expect(a.update({ lane }, { ...rider(3), mode: 'walking_bike' })).toBe(
      false,
    );
  });
  it('keeps the view through lost lane samples, acceleration and edge jitter', () => {
    const a = new Approach();
    expect(a.update({ lane }, rider(8))).toBe(true);
    for (let i = 0; i < 11; i++) expect(a.update({}, rider(0.1))).toBe(true);
    const { intersection } = lane;
    expect(a.update({ intersection }, rider(-2, 6))).toBe(true);
    const outside = rider(-intersection.width - 1);
    for (let i = 0; i < 11; i++) expect(a.update({}, outside)).toBe(true);
    expect(a.update({}, rider(-intersection.width - 0.1))).toBe(true);
    for (let i = 0; i < 11; i++) expect(a.update({}, outside)).toBe(true);
    expect(a.update({}, outside)).toBe(false);
    expect(a.update({ intersection }, rider(-2))).toBe(false);
  });
  it('releases an abandoned approach and requires a fresh entry', () => {
    const a = new Approach();
    a.update({ lane }, rider(8));
    for (let i = 0; i < 12; i++) a.update({ lane }, rider(12.1));
    expect(a.update({ lane }, rider(11))).toBe(false);
    expect(a.update({ lane }, rider(9))).toBe(true);
    a.reset();
    expect(a.update({}, rider(9))).toBe(false);
  });
});

describe('perpendicular ray and billboard projection', () => {
  const pos = { x: 0, y: 0 };
  const wall = { x: 4, y: -5, width: 1, height: 10, floors: 2 };
  it('chooses the nearest façade with no fisheye at screen edges', () => {
    for (const dy of [-1, 0, 1]) {
      const hit = castRay(pos, 1, dy, [{ ...wall, x: 8 }, wall], 50);
      expect(hit.hit).toBe(wall);
      expect(hit.depth).toBe(4);
      expect(hit.u).toBe(4 * dy);
      expect(hit.vertical).toBe(true);
    }
  });
  it('handles parallel rays, negative directions, misses and the far plane', () => {
    expect(castRay(pos, 0, 1, [wall], 30).hit).toBeUndefined();
    expect(castRay(pos, -1, 0, [wall], 30).hit).toBeUndefined();
    expect(castRay(pos, 1, 0, [wall], 3).depth).toBe(3);
    expect(castRay({ x: 4, y: 7 }, 0, -1, [wall], 30)).toMatchObject({
      depth: 2,
      vertical: false,
      u: 4,
    });
    expect(castRay({ x: 7, y: 0 }, -1, 0, [wall], 30).depth).toBe(2);
  });
  it('rotates the projection with the head, rejects points behind and scales by depth', () => {
    const f = { x: 0, y: 1 };
    expect(project(pos, f, { x: 1, y: 4 }, 100)).toEqual({
      depth: 4,
      offset: -25,
      scale: 25,
    });
    expect(project(pos, f, { x: -2, y: 8 }, 100)).toEqual({
      depth: 8,
      offset: 25,
      scale: 12.5,
    });
    expect(project(pos, f, { x: 1, y: 0 }, 100)).toBeUndefined();
    expect(project(pos, f, { x: 0, y: -1 }, 100)).toBeUndefined();
  });
});
