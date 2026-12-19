import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SchoolQuizEntrance,
  schoolApproach,
  schoolEntrance,
} from '../../src/gameplay/schoolQuiz';
import { WorldModel } from '../../src/rules/world/WorldModel';
import { readContent } from '../../tools/content';

const content = await readContent();
const tile = content.balans.silnik.kafel_m;
const load = (file: string) =>
  new WorldModel(JSON.parse(readFileSync(`maps/${file}`, 'utf8')), tile);
const world = load('miasteczko.tmj');
const entrance = () => SchoolQuizEntrance.find(world)!;
const area = world.triggers.get(schoolEntrance)!;
const approach = world.triggers.get(schoolApproach)!;
const door = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
const street = {
  x: approach.x + approach.width / 2,
  y: approach.y + tile,
};
const away = { x: door.x, y: door.y + 20 * tile };

describe('school quiz entrance (#329)', () => {
  it('exists only in Miasteczko', () => {
    expect(entrance().door).toBeDefined();
    const others = readdirSync('maps').filter(
      (file) => file.endsWith('.tmj') && file !== 'miasteczko.tmj',
    );
    expect(others.length).toBeGreaterThan(5);
    for (const file of others)
      expect(SchoolQuizEntrance.find(load(file)), file).toBeUndefined();
  });

  it('lies in the forecourt off the roadway, next to the school', () => {
    const roadways = world.zones.filter(({ kind }) => kind === 'roadway');
    const corners = [
      { x: area.x, y: area.y },
      { x: area.x + area.width - 0.01, y: area.y },
      { x: area.x, y: area.y + area.height - 0.01 },
      { x: area.x + area.width - 0.01, y: area.y + area.height - 0.01 },
    ];
    for (const corner of corners)
      for (const zone of roadways)
        expect(
          corner.x >= zone.x &&
            corner.x < zone.x + zone.width &&
            corner.y >= zone.y &&
            corner.y < zone.y + zone.height,
          zone.id,
        ).toBe(false);
    expect(
      world.zones.find(
        (zone) =>
          zone.id === 'school-yard' &&
          zone.kind === 'sidewalk' &&
          zone.x === area.x &&
          zone.width === area.width,
      ),
    ).toBeDefined();
    const map = JSON.parse(readFileSync('maps/miasteczko.tmj', 'utf8'));
    const school = map.layers
      .find(({ name }: { name: string }) => name === 'blocks')
      .objects.find(({ name }: { name: string }) => name === 'south-school');
    // The forecourt ends at the school wall, between its corners.
    expect(area.y + area.height).toBeCloseTo(school.y * world.metersPerPixel);
    expect(area.x).toBeGreaterThan(school.x * world.metersPerPixel);
    expect(area.x + area.width).toBeLessThan(
      (school.x + school.width) * world.metersPerPixel,
    );
    expect(world.triggers.get('training-aid-approach')).toBeDefined();
  });

  it('never opens while riding through the forecourt', () => {
    const school = entrance();
    expect(school.step(street, 4, false)).toBe('hint');
    expect(school.step(street, 4, false)).toBeUndefined();
    for (let i = 0; i < 50; i++)
      expect(school.step(door, 3 + (i % 3), false)).toBeUndefined();
  });

  it('opens once after a stop and again only after leaving', () => {
    const school = entrance();
    expect(school.step(door, 0, false)).toBe('open');
    // Closing the panel resumes the ride in the same place.
    for (let i = 0; i < 20; i++)
      expect(school.step(door, 0, false)).toBeUndefined();
    expect(school.step(door, 2, false)).toBeUndefined();
    expect(school.step(street, 0, false)).toBeUndefined();
    expect(school.step(door, 0, false)).toBe('open');
    expect(school.step(away, 4, false)).toBeUndefined();
    // One hint per ride, like the sign hints.
    expect(school.step(street, 4, false)).toBeUndefined();
  });

  it('opens while walking the bike, even before a full stop', () => {
    const school = entrance();
    expect(school.step(street, 1.2, true)).toBeUndefined();
    expect(school.step(door, 1.2, true)).toBe('open');
    expect(school.step(door, 1.2, true)).toBeUndefined();
  });

  it('retries when another dialog blocked the opening', () => {
    const school = entrance();
    expect(school.step(door, 0, false)).toBe('open');
    school.retry();
    expect(school.step(door, 0, false)).toBe('open');
  });
});
