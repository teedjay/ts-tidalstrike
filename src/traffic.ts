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

// Street centerlines around groups of blocks, excluding rivers and landmark plazas.
type Block = [number, number, number, number];
const blocks: Block[][] = [
  [[0, 200, 400, 500], [500, 200, 600, 600], [0, 1000, 100, 1500], [
    200,
    1000,
    500,
    1400,
  ], [600, 1000, 700, 1500]],
  [[0, 200, 100, 600], [400, 200, 600, 600], [0, 1200, 200, 1500], [
    300,
    1400,
    600,
    1500,
  ], [600, 1000, 700, 1300]],
  [[0, 900, 300, 1500], [500, 900, 600, 1500]],
  [[0, 200, 100, 600], [500, 200, 600, 600], [0, 1000, 100, 1500], [
    400,
    1000,
    600,
    1300,
  ], [200, 1400, 600, 1500]],
];
const random = (key: number) => {
  const n = sin(key * 17.317) * 74117.319;
  return n - Math.floor(n);
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export type Impact = (x: number, y: number, age: number) => void;

// Start on the south side. The opposing lane traverses the same centerline
// backwards, with a smaller turning radius on the inside of each corner.
function lane([left, bottom, right, top]: Block, dir: number, hand: number) {
  const r = 18 + dir * hand * 6, arc = r * PI / 2;
  const starts = [[left + 18, bottom + 18], [right - 18, bottom + 18], [
    right - 18,
    top - 18,
  ], [left + 18, top - 18]];
  const spans = [right - left - 36, top - bottom - 36];
  const length = 2 * (spans[0] + spans[1]) + 4 * arc;
  const stops: number[] = [];
  let base = 0;
  for (let i = 0; i < 4; i++) {
    const span = spans[i % 2];
    for (let s = 32; s < span; s += 100) {
      const at = dir > 0 ? base + s : length - base - s;
      if (at > 60 && at < length - 70) stops.push(at);
    }
    base += span + arc;
  }
  function point(travel: number) {
    let s = ((travel * dir) % length + length) % length;
    for (let i = 0; i < 4; i++) {
      const span = spans[i % 2];
      if (s <= span + arc || i === 3) {
        const a = i * PI / 2, b = a + Math.max(0, s - span) / r;
        const [x, y] = starts[i];
        return {
          x: x + cos(a) * Math.min(span, s) + r * sin(b),
          y: y + sin(a) * Math.min(span, s) - r * cos(b),
          yaw: b + dir * PI / 2,
        };
      }
      s -= span + arc;
    }
    throw Error("Invalid street");
  }
  return { length, point, stops };
}
const circuits = blocks.map((list, city) =>
  list.flatMap((block) =>
    [-1, 1].map((dir) => lane(block, dir, city === 0 ? -1 : 1))
  )
);

// Integrate a linear braking ramp, a stationary interval and a matching pull-away.
function brake(s: number) {
  const v = Math.max(0, Math.min(28, s + 14));
  return v * v / 56 + Math.max(0, s - 14);
}
function drive(clock: number, stop: number, delay: number) {
  return clock - brake(clock - stop) + brake(clock - stop - delay);
}
const cars: Vehicle[][] = [["cab", "mini"], ["compact", "van"], [
  "taxi",
  "sedan",
], ["micro", "compact"]];
export function* cityDrivers(city: number, time: number, seed: number) {
  const hand = city === 0 ? -1 : 1;
  for (const [i, path] of circuits[city].entries()) {
    const { length, point, stops } = path;
    const speed = 68 + (i * 13 + city * 17) % 26;
    const delay = 156, cycle = length + delay;
    const slots = Math.floor(cycle / 260);
    for (let j = 0; j < slots; j++) {
      const id = city * 1000 + i * 31 + j;
      const ticks = time * speed + cycle * (j / slots + random(seed + id - j));
      const lap = Math.floor(ticks / cycle), clock = ticks % cycle;
      const roll = random(seed + id * 13 + lap * 117);
      const stop =
        stops[Math.floor(random(seed + id + lap * 37) * stops.length)];
      const pair = j === 0;
      const crash = pair && roll < .56;
      const parks = !pair && random(id + seed + 81) < .68;
      const park = parks && roll < .8;
      const s = park || crash
        ? drive(clock, stop, delay)
        : clock * length / cycle;
      const p = point(s);
      const age = (clock - stop - 38) / speed;
      const hit = crash && age >= 0 && age < 1.35;
      const recoil = hit ? sin(age * 12) * Math.exp(-age * 3) : 0;
      const pull = park ? clamp(1 - Math.abs(s - stop) / 32) : 0;
      const shift = hand * 9 * pull * pull * (3 - 2 * pull);
      const steering = hand * Math.sign(stop - s) * .4 * sin(PI * pull);
      const kind = pair || parks ? cars[city][id % 2] : fleets[city][id % 6];
      yield {
        x: p.x + shift * cos(p.yaw),
        y: p.y + shift * sin(p.yaw),
        yaw: p.yaw + steering + .24 * recoil,
        kind,
        id,
        parked: park && pull > .999,
        impact: hit ? age : -1,
      };
      if (pair) {
        const gap = kind === "mini" || kind === "micro" || kind === "compact"
          ? 16
          : 22;
        const back = point(
          crash ? drive(clock - 38, stop, delay) - gap : s - gap - 38,
        );
        yield {
          ...back,
          yaw: back.yaw - .39 * recoil,
          kind,
          id: id + 30,
          parked: false,
          impact: -1,
        };
      }
    }
  }
}

export function traffic(
  distance: number,
  time: number,
  pose: Pose,
  seed = 0,
  impact?: Impact,
) {
  for (const [city, start] of cityStarts.entries()) {
    const d = distance - start;
    if (d < -200 || d > 2750) continue;
    const fleet = fleets[city], hand = city === 0 ? -1 : 1;
    for (const car of cityDrivers(city, time, seed)) {
      const { x, y, yaw, kind, id } = car;
      if (d - y < -180 || d - y > 1100 || x < -235 || x > 835) continue;
      const p = pose(x, start + y, yaw, .78);
      vehicle(p, kind, id);
      if (car.parked && sin(time * 9) > 0) {
        for (const k of [-1, 1]) {
          p(
            k * 5,
            10,
            9,
            3,
            3,
            2,
            yellow,
          );
        }
      }
      if (car.impact >= 0) {
        impact?.(x - 9 * sin(yaw), start + y + 9 * cos(yaw), car.impact);
      }
    }
    // The waterfront boulevard carries through traffic from beyond the map.
    const y = city === 2 ? 800 : 100;
    if (d - y >= -180 && d - y <= 1100) {
      for (const dir of [-1, 1]) {
        for (let j = 0; j < 6; j++) {
          const x = 300 +
            dir * ((time * (83 + dir * 9) + j * 180 + 1080) % 1080 - 540);
          vehicle(
            pose(x, start + y - dir * hand * 6, dir * PI / 2, .8),
            fleet[j],
            j + city,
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
