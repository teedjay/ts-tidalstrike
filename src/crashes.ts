import { campCenter } from "./expedition.ts";
import { lakes } from "./lakes.ts";
import { cityLength, tourStart } from "./tour.ts";
import type { Enemy, Game } from "./game.ts";

// Sample the map at impact in world coordinates. Use the mean shoreline,
// ignoring the small animated foam and noise along its edge.
export function waterAt(x: number, d: number, time: number) {
  if (d < 2275) {
    if (d > 2170 + 65 * Math.sin(x * .014)) return false;
    for (let i = 0; i < 4; i++) {
      if (Math.hypot(x - (i % 2 ? 450 : 150), (d - 700 - 400 * i) * .82) < 95) {
        return false;
      }
    }
    return true;
  }
  if (d < 6100) {
    return lakes.some((l) => Math.hypot(x - l.x, (d - l.d) * l.aspect) < l.r);
  }
  if (d < tourStart) {
    const row = Math.round((d - 6300) / 460);
    const center = campCenter(row, time);
    if (d < 7800) return Math.hypot(x - center.x, (d - center.y) * 1.35) < 53;
    if (d < 9700 - 62 * Math.sin(x * .019)) return false;
    const opposite = (x - center.x) * center.side + 440;
    return Math.hypot(x - center.x, (d - center.y) * .69) > 112 &&
      Math.hypot(opposite * 1.25, d - center.y) > 100 &&
      Math.hypot(opposite + 62, d - center.y - 74) > 57;
  }
  const city = Math.floor((d - tourStart) / cityLength),
    y = (d - tourStart) % cityLength;
  if (city > 3 || y < 22 || y > cityLength - 22) return true;
  if (city === 2) {
    if (Math.hypot(x - 133, (y - 1250) * .74) < 48) return true;
    if (
      Math.abs(x - 450) < 27 || Math.hypot(x - 208, y - 394) < 98 ||
      Math.abs(x - 450) < 100 && y < 216
    ) return false;
    return y < 640 + 50 * Math.sin(x * .019);
  }
  if (Math.abs(x - 300) < (city === 0 ? 35 : 27)) return false;
  return city === 3
    ? Math.abs(y - 800 + 60 * Math.sin((x - 300) * .012)) < 61
    : Math.abs(y - 800 - 48 * Math.sin((x - 300) * .009)) < 94;
}

// Once destroyed, a vehicle is scenery. Its trajectory is independent of its
// former flight plan and its final position follows the scrolling map.
export type Crash = Enemy & {
  age: number;
  duration: number;
  airborne: boolean;
  originX: number;
  originY: number;
  initialRoll: number;
  initialHeading: number;
  side: number;
  drift: number;
  size: number;
  floating: boolean;
  twist: number;
  heat: number;
  haze: number;
  smokeTone: number;
  phase: number;
};
export function crash(
  e: Enemy,
  distance: number,
  time: number,
  loop = false,
): Crash {
  const lightRotor = loop && (e.kind === "scout" || e.kind === "wasp");
  const airborne = lightRotor || [
    "prop",
    "jet",
    "skiPlane",
    "airship",
    "balloon",
    "gunship",
    "tandem",
  ].includes(e.kind);
  const large = airborne || e.kind === "harvester" || e.kind === "cutter" ||
    e.route?.hull === "catamaran";
  const gas = e.kind === "airship" || e.kind === "balloon";
  const size = !large || lightRotor
    ? .52 + Math.random() * .16
    : e.kind === "tandem" || e.kind === "airship"
    ? 1.28
    : e.kind === "prop" || e.kind === "jet" || e.kind === "skiPlane"
    ? .85
    : 1;
  const side = Math.abs(Math.sin(e.heading)) > .25
    ? Math.sign(Math.sin(e.heading))
    : e.x > 300
    ? -1
    : 1;
  const duration = !large
    ? 0
    : lightRotor
    ? .7
    : gas
    ? 1.65
    : airborne
    ? 1.15
    : .68;
  const drift = !large ? 0 : lightRotor ? 48 : gas ? 50 : airborne ? 115 : 24;
  const twist = (Math.random() - .5) * Math.PI;
  const heat = Math.random();
  return {
    ...e,
    heading: e.heading + (large ? 0 : twist),
    twist,
    heat: loop ? .55 + .45 * heat : heat < .27 ? 0 : heat,
    haze: Math.random(),
    phase: Math.random() * Math.PI * 2,
    smokeTone: Math.floor(Math.random() * 4),
    floating: waterAt(
      e.x + side * drift,
      distance - e.y - (airborne ? 62 : large ? 23 : 0),
      time + duration,
    ),
    flash: 0,
    age: 0,
    duration,
    airborne,
    originX: e.x,
    originY: e.y,
    initialRoll: e.roll ?? 0,
    initialHeading: e.heading,
    side,
    drift,
    size,
  };
}
// Map-relative trajectory, also sampled at the instant a panel breaks loose.
export function displacement(c: Crash, t: number) {
  return {
    x: c.side * c.drift * (t + .08 * Math.sin(t * Math.PI)),
    y: !c.duration ? 0 : c.airborne ? 96 * t * t - 34 * t : 23 * t,
  };
}
export function advanceCrashes(g: Game, dt: number, scroll: number) {
  for (const c of g.crashes) {
    const before = c.age;
    c.age += dt;
    const t = c.duration ? Math.min(1, c.age / c.duration) : 1;
    c.originY += scroll * dt;
    const delta = displacement(c, t);
    c.x = c.originX + delta.x;
    c.y = c.originY + delta.y;
    const balloon = c.kind === "balloon";
    c.roll = c.initialRoll +
      c.side * t * t * (balloon ? .58 : c.airborne ? 4.8 : .24);
    c.heading = !c.duration ? c.initialHeading : c.initialHeading +
      c.side * (c.kind === "tandem" || c.kind === "gunship"
          ? 5.6
          : balloon
          ? .5
          : 1.2) *
        t * t;
    const rest = Math.max(0, c.age - c.duration);
    c.heading += c.twist * t * t;
    if (c.floating && t === 1) {
      const wave = rest * (1.8 + c.haze) + c.phase;
      const swell = Math.min(1, rest * 2);
      c.x += swell * 5 * Math.sin(wave * .72);
      c.y += swell * 3.5 * Math.cos(wave);
      c.heading += swell * .135 * Math.sin(wave);
    }
    if (before < c.duration && t === 1) {
      g.effects.explode(c, 1.95 * c.size);
      g.sound(94, 18, .91);
      g.sound(232, 27, .4);
    }
    const wreck = t === 1;
    // Stagger the two ends of the largest hulls after the main flash.
    if (c.size > 1) {
      for (const k of [-1, 1]) {
        const when = c.duration + (k < 0 ? .24 : .43);
        if (before >= when || c.age < when) {
          continue;
        }
        const x = c.x + 36 * k * Math.sin(c.heading);
        const y = c.y + 36 * k * Math.cos(c.heading);
        g.effects.emit("flash", x, y, 0, 0, .23, 88);
        for (let i = 0; i < 12; i++) {
          const vx = 135 * Math.cos(i * 2.4), vy = 135 * Math.sin(i * 2.4);
          g.effects.emit("spark", x, y, vx * 2, vy * 2, .45, 4);
          if (i % 2 === 0) {
            g.effects.emit("fire", x, y, vx, vy, .32, 26);
          }
        }
        g.sound(135, 32, .28);
      }
    }
    const rate = wreck ? 2.5 + c.haze * 6 + c.heat * 4 : 26;
    if (Math.floor(before * rate) === Math.floor(c.age * rate)) {
      continue;
    }
    const x = c.x - (wreck ? 0 : c.side * 12) +
      (Math.random() - .5) * 23 * c.size;
    const y = c.y - (wreck ? 0 : 9) + (Math.random() - .5) * 17;
    g.effects.emit(
      "smoke",
      x,
      y,
      -23 - Math.random() * 17,
      -70 - Math.random() * 30,
      wreck ? 1.35 : .92,
      (wreck ? 15 + 22 * c.haze : 21) * c.size,
      c.smokeTone,
    );
    if (!wreck || (c.heat > 0 && rest < 1.2 + 8 * c.heat)) {
      g.effects.emit(
        "fire",
        x,
        y,
        -c.side * 34,
        -72,
        .34,
        (wreck
          ? (6 + 13 * c.heat) * (.85 + .25 * Math.sin(c.age * 14 + c.phase))
          : 13) * c.size,
      );
      if (!wreck) {
        g.effects.emit("spark", x, y, Math.random() * 230 - 115, -165, .53, 4);
      }
    }
  }
  g.crashes = g.crashes.filter((c) => c.y < 1060);
}
