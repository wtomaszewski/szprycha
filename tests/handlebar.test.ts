import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Approach } from '../src/render/handlebar/Approach';
import {
  castRay,
  frameWall,
  project,
} from '../src/render/handlebar/projection';
import { ZoneTracker } from '../src/rules/world/ZoneTracker';
import { WorldModel } from '../src/rules/world/WorldModel';

const world = new WorldModel(
  JSON.parse(readFileSync('maps/warszawa.tmj', 'utf8')),
  1.5,
);
const lane = world.getLane('stop-W')!;
const rider = (distance: number, speed = 2) => ({
  pos: { x: lane.end.x - distance, y: lane.end.y },
  speed,
  heading: 0,
  mode: 'riding' as const,
});
describe('handlebar camera on a Warsaw approach', () => {
  it('enters at normal speed on an inbound lane', () => {
    const a = new Approach();
    expect(world.approachAt(rider(10).pos, 0)).toBe(lane);
    expect(
      a.update(
        { lane: world.approachAt(rider(10).pos, Math.PI) },
        rider(10),
        world,
      ),
    ).toBe(false);
    expect(a.update({ lane }, rider(18.01), world)).toBe(false);
    expect(a.update({ lane }, rider(18, 7), world)).toBe(true);
    expect(a.update({ lane }, rider(18.1, 7), world)).toBe(true);
    expect(a.update({ lane }, rider(3, 0), world)).toBe(true);
    expect(
      a.update({ lane }, { ...rider(3), mode: 'walking_bike' }, world),
    ).toBe(false);
  });
  it('follows the bridge path and the offset cycle crossing through Zamek', () => {
    const a = new Approach();
    const zone = world.zones.find((z) => z.id === 'ddr-most')!;
    const crossing = world.crossings.find(
      (c) => c.id === 'przejazd-przy-moscie',
    )!;
    const ride = (x: number) => ({ ...rider(0, 7), pos: { x, y: 16 } });
    expect(a.update({ zone }, ride(144), world)).toBe(true);
    for (let i = 0; i < 60; i++)
      expect(a.update({ crossing }, ride(159 + i / 10), world)).toBe(true);
    for (let i = 0; i < 12; i++) a.update({}, ride(166), world);
    expect(a.update({}, ride(167), world)).toBe(false);
  });
  it('activates on every Warsaw approach, including curved roundabout lanes and the southern cycle path', () => {
    const tracker = new ZoneTracker(world);
    for (const entry of world.lanes) {
      if (entry.type !== 'car') continue;
      const state = rider(0, 7);
      state.heading = entry.path.place(entry.length - 5, state.pos);
      tracker.update({
        ...state,
        id: 'player',
        signal: 'none',
        helmet: { worn: true, fastened: true },
        ageBand: '10to15',
      });
      if (entry.id === 'rondo-S-S') {
        expect(tracker.zone?.kind).toBe('bike_path');
        expect(tracker.lane).toBeUndefined();
      }
      expect(new Approach().update(tracker, state, world), entry.id).toBe(true);
    }
  });
  it('waits for the bend on the long eastern approach to the roundabout', () => {
    const east = world.getLane('rondo-E-E')!;
    const state = rider(0, 7);
    state.heading = east.path.place(5, state.pos);
    expect(new Approach().update({ lane: east }, state, world)).toBe(false);
  });
  it('keeps the view through lost lane samples, acceleration and edge jitter', () => {
    const a = new Approach();
    expect(a.update({ lane }, rider(8), world)).toBe(true);
    for (let i = 0; i < 11; i++)
      expect(a.update({}, rider(0.1), world)).toBe(true);
    const { intersection } = lane;
    expect(a.update({ intersection }, rider(-2, 6), world)).toBe(true);
    const outside = rider(-intersection.width - 1);
    for (let i = 0; i < 11; i++)
      expect(a.update({}, outside, world)).toBe(true);
    expect(a.update({}, rider(-intersection.width - 0.1), world)).toBe(true);
    for (let i = 0; i < 11; i++)
      expect(a.update({}, outside, world)).toBe(true);
    expect(a.update({}, outside, world)).toBe(false);
    expect(a.update({ intersection }, rider(-2), world)).toBe(false);
  });
  it('releases an abandoned approach and requires a fresh entry', () => {
    const a = new Approach();
    a.update({ lane }, rider(8), world);
    for (let i = 0; i < 12; i++) a.update({ lane }, rider(20.1), world);
    expect(a.update({ lane }, rider(19), world)).toBe(false);
    expect(a.update({ lane }, rider(9), world)).toBe(true);
    a.reset();
    expect(a.update({}, rider(9), world)).toBe(false);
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

it('frames a close facade without moving the camera into a building behind the rider', () => {
  const front = { x: 0.42, y: -2, width: 4, height: 4, floors: 2 };
  const behind = { ...front, x: -5 };
  const pos = { x: 0, y: 0 };
  frameWall(pos, { x: 1, y: 0 }, [front], 3.2);
  expect(front.x - pos.x).toBeCloseTo(3.2);
  pos.x = 0;
  frameWall(pos, { x: 1, y: 0 }, [front, behind], 3.2);
  expect(pos.x).toBeCloseTo(-0.7);
});
