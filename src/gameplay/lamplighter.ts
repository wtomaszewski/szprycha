import type { Vec2 } from '../rules/types';

/**
 * The Ostrów Tumski lamplighter (docs/05 §2, #336). At dusk he walks his
 * route, stops at each gas lamp beside it and lights them one after another,
 * then returns to where he started. Everything follows from the time since
 * dusk, so replays and both cameras agree. Scenery only: no rules, no traffic.
 */
export const lamplighterPace = {
  /** Walking speed in map pixels per second (about 1.5 m/s). */
  speed: 32,
  /** Seconds spent raising the pole at each lamp before it lights. */
  light: 2,
  /** Seconds after dusk before he sets off. */
  delay: 1,
  /** How far a lamp may stand from the route to be his, in map pixels. */
  reach: 24,
} as const;

export type LamplighterStop = {
  /** Index of the lamp in the list passed to `planLamplighter`. */
  lamp: number;
  /** Distance along the route where he stands to light it. */
  along: number;
  arrive: number;
  lit: number;
};

export type LamplighterPlan = {
  points: readonly Vec2[];
  cumulative: readonly number[];
  stops: readonly LamplighterStop[];
  /** Seconds after dusk when he turns back, and when he is home again. */
  back: number;
  home: number;
};

export type LamplighterPose = 'idle' | 'walk' | 'light';

export function planLamplighter(
  route: readonly Vec2[],
  lamps: readonly Vec2[],
  pace = lamplighterPace,
): LamplighterPlan {
  if (route.length < 2) throw new Error('Lamplighter route needs two points');
  const cumulative = [0];
  for (let i = 1; i < route.length; i++)
    cumulative.push(
      cumulative[i - 1]! +
        Math.hypot(
          route[i]!.x - route[i - 1]!.x,
          route[i]!.y - route[i - 1]!.y,
        ),
    );
  const found: { lamp: number; along: number }[] = [];
  lamps.forEach((lamp, index) => {
    let best = Infinity;
    let along = 0;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1]!,
        b = route[i]!;
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const length = dx * dx + dy * dy;
      const t = Math.max(
        0,
        Math.min(1, ((lamp.x - a.x) * dx + (lamp.y - a.y) * dy) / length),
      );
      const distance = Math.hypot(a.x + t * dx - lamp.x, a.y + t * dy - lamp.y);
      if (distance < best) {
        best = distance;
        along = cumulative[i - 1]! + t * Math.sqrt(length);
      }
    }
    if (best <= pace.reach) found.push({ lamp: index, along });
  });
  // Route order; lamps at the same spot keep their map order.
  found.sort((a, b) => a.along - b.along || a.lamp - b.lamp);
  let time = pace.delay;
  let at = 0;
  const stops = found.map(({ lamp, along }) => {
    time += (along - at) / pace.speed;
    at = along;
    const arrive = time;
    time += pace.light;
    return { lamp, along, arrive, lit: time };
  });
  return {
    points: route,
    cumulative,
    stops,
    back: time,
    home: time + at / pace.speed,
  };
}

function pointAt(plan: LamplighterPlan, along: number, out: Vec2) {
  const { points, cumulative } = plan;
  let i = 1;
  while (i < points.length - 1 && cumulative[i]! < along) i++;
  const a = points[i - 1]!,
    b = points[i]!;
  const span = cumulative[i]! - cumulative[i - 1]!;
  const t = span
    ? Math.max(0, Math.min(1, (along - cumulative[i - 1]!) / span))
    : 0;
  out.x = a.x + t * (b.x - a.x);
  out.y = a.y + t * (b.y - a.y);
  return Math.atan2(b.y - a.y, b.x - a.x);
}

export type LamplighterState = Vec2 & {
  heading: number;
  pose: LamplighterPose;
  /** How many of `plan.stops` are already lit. */
  lit: number;
};

/**
 * Where he is `elapsed` seconds after dusk. Before dusk, pass `undefined`:
 * he waits at the start of his route and every lamp on it is dark.
 */
export function lamplighterAt(
  plan: LamplighterPlan,
  elapsed: number | undefined,
  pace = lamplighterPace,
  out: LamplighterState = { x: 0, y: 0, heading: 0, pose: 'idle', lit: 0 },
): LamplighterState {
  const forward = pointAt(plan, 0, out);
  out.heading = forward;
  out.pose = 'idle';
  out.lit = 0;
  if (elapsed === undefined || elapsed < pace.delay) return out;
  const { stops } = plan;
  while (out.lit < stops.length && stops[out.lit]!.lit <= elapsed) out.lit++;
  if (elapsed >= plan.home) return out;
  if (elapsed >= plan.back) {
    const last = stops.at(-1)?.along ?? 0;
    const along = Math.max(0, last - (elapsed - plan.back) * pace.speed);
    out.heading = pointAt(plan, along, out) + Math.PI;
    out.pose = 'walk';
    return out;
  }
  const next = stops[out.lit]!;
  if (elapsed >= next.arrive) {
    out.heading = pointAt(plan, next.along, out);
    out.pose = 'light';
    return out;
  }
  const from = out.lit ? stops[out.lit - 1]!.along : 0;
  const left = out.lit ? stops[out.lit - 1]!.lit : pace.delay;
  out.heading = pointAt(plan, from + (elapsed - left) * pace.speed, out);
  out.pose = 'walk';
  return out;
}

/** Fills `dark` with the lamps on his route that are not lit yet. */
export function unlitLamps(
  plan: LamplighterPlan,
  lit: number,
  dark: Set<number>,
) {
  dark.clear();
  for (let i = lit; i < plan.stops.length; i++) dark.add(plan.stops[i]!.lamp);
  return dark;
}

type RouteObject = {
  x?: number;
  y?: number;
  polyline?: readonly Vec2[];
  properties?: readonly { name: string; value: unknown }[];
};

/** The route from a `map_decorations` polyline with `kind: lamplighter`. */
export function lamplighterRoute(objects: readonly RouteObject[]) {
  const route = objects.find(
    ({ polyline, properties }) =>
      polyline &&
      properties?.some((p) => p.name === 'kind' && p.value === 'lamplighter'),
  );
  return route?.polyline?.map((p) => ({
    x: (route.x ?? 0) + p.x,
    y: (route.y ?? 0) + p.y,
  }));
}
