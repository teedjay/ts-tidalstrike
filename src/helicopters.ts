import { cityStarts } from "./tour.ts";

export const patterns = {
  carousel: { count: 12, duration: 7.6 },
  scissors: { count: 10, duration: 6.9 },
  sweep: { count: 12, duration: 7.2 },
  duel: { count: 1, duration: 9 },
  pincer: { count: 2, duration: 8 },
  relay: { count: 3, duration: 8.6 },
};
export type Pattern = keyof typeof patterns;
export type RotorKind = "scout" | "wasp" | "gunship" | "tandem";
export type Helicopter = {
  kind: RotorKind;
  pattern: Pattern;
  entry: number;
  slot: number;
};
export function helicopterWaves() {
  const groups: [number, Pattern][] = [
    [310, "carousel"],
    [1470, "duel"],
    [2690, "scissors"],
    [3690, "pincer"],
    [4680, "sweep"],
    [6500, "relay"],
    [7480, "scissors"],
    [8530, "duel"],
    [9530, "carousel"],
    [10440, "pincer"],
    [11440, "sweep"],
  ];
  const tours: Pattern[][] = [["scissors", "pincer"], ["carousel", "duel"], [
    "sweep",
    "relay",
  ], ["carousel", "relay"]];
  for (const [i, start] of cityStarts.entries()) {
    groups.push([start + 185, tours[i][0]], [start + 905, tours[i][1]]);
  }
  const result: Helicopter[] = [];
  for (const [entry, pattern] of groups) {
    for (let slot = 0; slot < patterns[pattern].count; slot++) {
      const kind = pattern === "duel"
        ? "tandem"
        : pattern === "pincer"
        ? "gunship"
        : pattern === "relay"
        ? (slot === 1 ? "tandem" : "gunship")
        : pattern === "scissors"
        ? "wasp"
        : pattern === "sweep"
        ? "scout"
        : slot % 3
        ? "scout"
        : "wasp";
      result.push({ entry, pattern, slot, kind });
    }
  }
  return result;
}
const tau = Math.PI * 2;
function ease(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}
// Each waypoint carries its arrival time. Repeated positions give a true hover
// while the terrain scrolls, with smooth acceleration between stations.
function path(t: number, points: [number, number, number][]) {
  let [time, x, y] = points[0];
  for (const [end, u, v] of points.slice(1)) {
    if (t <= end) {
      const k = ease((t - time) / (end - time));
      return { x: x + k * (u - x), y: y + k * (v - y) };
    }
    time = end;
    x = u;
    y = v;
  }
  return { x, y };
}
export function helicopterPosition(
  { slot: i, pattern }: Helicopter,
  t: number,
) {
  if (t < 0) return { x: 300, y: -180 };
  if (t >= patterns[pattern].duration) return { x: 300, y: 1100 };
  const side = i % 2 ? 1 : -1;
  switch (pattern) {
    case "carousel": {
      const a = tau * i / 12 + 2.5 * ease((t - 1.7) / 1.8) -
        2.1 * ease((t - 4.1) / 2.1);
      const r = 790 - 572 * ease(t / 1.15) - 70 * ease((t - 1.7) / 1.8) +
        84 * ease((t - 4.1) / 2.1) + 500 * ease((t - 6.2) / 1.4);
      return { x: 300 + Math.cos(a) * r, y: 300 + Math.sin(a) * r * .88 };
    }
    case "scissors": {
      const row = Math.floor(i / 2), y = 130 + row * 87;
      return path(t - row * .09, [
        [0, 300 + side * 565, y],
        [1.1, 300 + side * 169, y],
        [1.9, 300 + side * 169, y],
        [3.1, 300 - side * 144, y + side * 37],
        [3.7, 300 - side * 144, y + side * 37],
        [4.8, 300 - side * 82, y - 66],
        [5.25, 300 - side * 82, y - 66],
        [6.5, 300 - side * 560, y + 50],
      ]);
    }
    case "sweep": {
      const row = Math.floor(i / 6), x = 99 + i % 6 * 80, y = 145 + row * 92;
      return path(t, [
        [0, x, -240 + row * 92],
        [1.1, x, y],
        [1.8, x, y],
        [3, x + 66, y + 115],
        [4.25, x - 65, y + 235],
        [4.9, x - 65, y + 235],
        [5.9, x, y + 25],
        [7.2, x + (i % 6 - 2.5) * 46, -200 - row * 92],
      ]);
    }
    case "duel":
      return path(t, [
        [0, 300, -160],
        [1.2, 300, 180],
        [2.2, 300, 180],
        [3.4, 110, 390],
        [4.45, 490, 390],
        [5.1, 490, 390],
        [6.4, 240, 130],
        [7.25, 240, 130],
        [9, 880, 560],
      ]);
    case "pincer":
      return path(t, [
        [0, 300 + side * 580, 480],
        [1.25, 300 + side * 190, 330],
        [2, 300 + side * 190, 330],
        [3, 300 + side * 109, 180],
        [4, 300 + side * 109, 180],
        [5.5, 300 - side * 204, 320 + side * 120],
        [6.25, 300 - side * 204, 320 + side * 120],
        [8, 300 - side * 250, -205],
      ]);
    case "relay": {
      const x = 132 + i * 168;
      const dive = t - 1.4 - i * 1.52;
      const advance = ease(dive / .72) - ease((dive - 1.04) / .95);
      return {
        x: x + 52 * Math.sin(Math.PI * 2 * ease((t - 1.95) / 4.6)),
        y: -174 + 354 * ease(t / 1.15) + advance * 319 -
          405 * ease((t - 7) / 1.6),
      };
    }
  }
}

// Stagger small helicopters so a whole formation never fires at once.
export function volley(h: Helicopter, previous: number, t: number) {
  const i = h.slot;
  const times = h.pattern === "duel"
    ? [1.65, 3.38, 4.82, 6.8]
    : h.pattern === "pincer"
    ? [1.52 + i * .28, 3.3 + i * .35, 5.74 + i * .32]
    : h.pattern === "relay"
    ? [2.22 + i * 1.52, 6.37 + i * .27]
    : h.pattern === "scissors"
    ? [1.24 + i * .093, 4.55 + i * .11]
    : h.pattern === "sweep"
    ? [1.25 + i * .13]
    : [1.35 + (i * 5 % 12) * .15];
  const shot = times.findIndex((a) => t >= a && previous < a);
  if (shot < 0) return [];
  if (h.pattern === "duel") {
    return shot % 2 ? [-.37, -.12, .12, .37] : [-.28, 0, .28];
  }
  if (h.pattern === "pincer") return [-.13, .13];
  if (h.pattern === "relay") return shot === 0 ? [-.23, 0, .23] : [0];
  return [0];
}
