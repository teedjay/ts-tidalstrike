import type { Part, Pose } from "./residents.ts";
import { cityStarts } from "./tour.ts";

const { PI, sin, cos } = Math;
const scarlet = 34,
  yellow = 35,
  black = 36,
  glass = 37,
  mint = 38,
  white = 32,
  blue = 30,
  cream = 20,
  ice = 31;
const fleets = [
  ["double", "cab", "mini", "cab", "double", "mini"],
  ["compact", "scooter", "metro", "compact", "van", "scooter"],
  ["taxi", "taxi", "express", "van", "taxi", "sedan"],
  ["scooter", "micro", "cargo", "scooter", "bus", "micro"],
] as const;
type Vehicle = typeof fleets[number][number];
function vehicle(p: Part, kind: Vehicle, n: number, z = 0) {
  const box: Part = (u, v, h, w, d, b, c, a) => p(u, v, h + z, w, d, b, c, a);
  const paint = [scarlet, mint, cream, blue][n % 4];
  if (kind === "scooter" || kind === "cargo") {
    const cargo = kind === "cargo";
    for (const v of [-7, 7]) box(0, v, 0, 3, 6, 6, black);
    box(0, 0, 3, 7, 16, 5, paint);
    box(0, -6, 6, 9, 3, 6, paint);
    box(0, -8, 9, 4, 2, 3, cream);
    box(0, 1, 7, 8, 8, 7, cargo ? blue : black);
    box(0, 0, 14, 8, 8, 6, white);
    box(0, -4, 15, 7, 2, 3, glass);
    for (const k of [-1, 1]) box(k * 4, -3, 10, 3, 7, 3, black);
    if (cargo) {
      box(0, 11, 3, 14, 13, 6, mint);
      for (const k of [-1, 1]) {
        box(k * 7, 11, 0, 2, 6, 5, black);
        box(k * 3, 11, 9, 5, 10, 4, k > 0 ? yellow : scarlet);
      }
    }
    return;
  }
  const bus = kind === "double" || kind === "metro" || kind === "express" ||
    kind === "bus";
  const small = kind === "mini" || kind === "compact" || kind === "micro";
  const w = bus ? 15 : small ? 12 : 14, d = bus ? 45 : small ? 21 : 29;
  const color = kind === "double" || kind === "bus"
    ? scarlet
    : kind === "taxi"
    ? yellow
    : kind === "cab"
    ? black
    : kind === "van" || bus
    ? white
    : paint;
  for (const k of [-1, 1]) {
    for (const f of [-1, 1]) box(k * w / 2, f * d * .31, 0, 2, 6, 6, black);
    box(k * (w / 2 - 2), -d / 2, 5, 3, 2, 2, cream);
    box(k * (w / 2 - 2), d / 2, 5, 3, 2, 2, scarlet);
  }
  box(0, 0, 2, w, d, 6, color);
  if (bus) {
    const stripe = kind === "metro" ? mint : kind === "express" ? blue : color;
    box(0, 0, 6, w + .4, d, 3, stripe);
    for (let floor = 0; floor < (kind === "double" ? 2 : 1); floor++) {
      const base = 9 + floor * 10;
      box(0, 0, base, w - .4, d - 1, 7, glass);
      for (let j = -2; j <= 2; j++) box(0, j * 8, base, w, 1, 7, color);
      box(0, 0, base + 7, w, d, 3, color);
    }
    const roof = kind === "double" ? 29 : 19;
    box(0, -d / 2, roof - 5, 10, 1, 3, black);
    box(0, -d / 2 - .6, roof - 4, 6, 1, 1, yellow);
    box(0, 4, roof, 9, 13, 2, kind === "double" ? scarlet : ice);
  } else {
    const h = kind === "cab" || kind === "van" ? 8 : 5;
    box(0, 1, 8, w - 1, d * .68, h, glass);
    box(0, 2, 8 + h, w - 2, d * .44, 2, kind === "mini" ? white : color);
    box(0, -d * .25, 8 + h, w - 3, 2, 1, ice);
    if (kind === "van") {
      box(0, 6, 6, w, 17, 14, white);
      box(0, 6, 20, 9, 12, 1, blue);
    } else if (kind === "cab" || kind === "taxi") {
      box(0, 0, 10 + h, 9, 4, 3, kind === "cab" ? yellow : white);
      box(0, 0, 13 + h, 5, 2, 1, black);
      if (kind === "taxi") {
        for (const k of [-1, 1]) box(k * 7, 0, 6, 1, 15, 2, black);
      }
    }
  }
}

// Straight through streets wrap beyond the widest camera view. Each lane
// shares a speed so the spacing survives a long game or a level shortcut.
const streets = [
  [100, 200, 500, 600, 1000, 1400, 1500],
  [100, 200, 1400, 1500],
  [800, 900, 1400, 1500],
  [100, 200, 1000, 1300, 1500],
];
export function traffic(distance: number, time: number, pose: Pose) {
  for (const [city, start] of cityStarts.entries()) {
    const d = distance - start;
    if (d < -200 || d > 2750) continue;
    const fleet = fleets[city], hand = city === 0 ? -1 : 1;
    for (const [row, y] of streets[city].entries()) {
      if (d - y < -180 || d - y > 1100) continue;
      for (const dir of [-1, 1]) {
        const speed = 62 + (row * 21 + dir * 12 + city * 17) % 43;
        for (let j = 0; j < 6; j++) {
          const x = 300 +
            dir *
              ((time * speed + row * 127 + dir * 51 + j * 180 + 1080) % 1080 -
                540);
          const index = (j + row + dir + 6) % 6;
          vehicle(
            pose(x, start + y - dir * hand * 6, dir * PI / 2, .8),
            fleet[index],
            row + j + city,
          );
        }
      }
    }
    // Two-way shuttle routes over the actual bridge decks, with semicircular turns.
    const ny = city === 2, mid = ny ? 450 : 800, cx = ny ? 450 : 300;
    const run = ny ? 538 : 293, r = city === 0 ? 8 : 9, turn = PI * r;
    const lap = 2 * (run + turn);
    if (d - mid > -550 && d - mid < 1500) {
      for (let j = 0; j < 6; j++) {
        const s = (time * 71 + j * lap / 6) % lap;
        const direction = s < run + turn ? 1 : -1;
        const u = s % (run + turn);
        const a = Math.max(0, u - run) / r;
        const x = cx + direction * hand * r * cos(a);
        const y = mid + direction * (Math.min(u, run) - run / 2 + r * sin(a));
        const yaw = (direction === 1 ? PI : 0) + hand * a;
        vehicle(
          pose(x, start + y, yaw, .84),
          fleet[j],
          j,
          (city === 0 ? 14 : 8) / .84,
        );
      }
    }
    // The Arc de Triomphe and Colosseum have dedicated circular boulevards.
    if (city === 1 || city === 3) {
      const paris = city === 1;
      const y = paris ? 1200 : 430;
      if (d - y < -390 || d - y > 1350) continue;
      for (let j = 0; j < 10; j++) {
        const a = time * (paris ? .62 : .49) + j * PI / 5;
        const r = paris ? 115 : 172;
        vehicle(
          pose(
            (paris ? 400 : 300) + r * cos(a),
            start + y + r * sin(a),
            PI + a,
            .85,
          ),
          fleet[j % 6],
          j,
        );
      }
    }
  }
}
