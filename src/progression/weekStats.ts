import { z } from 'zod';
import { rankingWeekStart } from '../rankings/state';

const count = z.number().int().nonnegative();
const totals = z.strictObject({
  xp: z.number().nonnegative(),
  missions: count,
  meters: z.number().nonnegative(),
  longestSeries: count,
});

export const weekStatsSchema = totals.extend({
  week: z.iso.date(),
  improved: z.array(z.string().regex(/^[A-Za-z0-9_-]+$/)),
  previous: totals.extend({ improved: count }).optional(),
});
export type WeekStats = z.infer<typeof weekStatsSchema>;

export function weekStatsFor(
  saved: WeekStats | undefined,
  week: string,
): WeekStats {
  if (saved && saved.week >= week) return saved;
  const current: WeekStats = {
    week,
    xp: 0,
    missions: 0,
    meters: 0,
    longestSeries: 0,
    improved: [],
  };
  // Monday keys are calendar dates. The actual elapsed week can have 167 or 169 hours.
  if (saved && Date.parse(week) - Date.parse(saved.week) === 7 * 86400000) {
    const { xp, missions, meters, longestSeries, improved } = saved;
    current.previous = {
      xp,
      missions,
      meters,
      longestSeries,
      improved: improved.length,
    };
  }
  return current;
}

// Warsaw midnight is always on a UTC hour boundary. Avoid Intl work per physics tick.
export class RideWeek {
  private hour = NaN;
  private week = '';
  at(time: number) {
    const hour = Math.floor(time / 3600000);
    if (hour !== this.hour) {
      this.hour = hour;
      this.week = rankingWeekStart(new Date(time));
    }
    return this.week;
  }
}
