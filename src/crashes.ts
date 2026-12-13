import type { Enemy, Game } from "./game.ts";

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
};
export function crash(e: Enemy): Crash | undefined {
  const airborne = [
    "prop",
    "jet",
    "skiPlane",
    "airship",
    "balloon",
    "gunship",
    "tandem",
  ].includes(e.kind);
  if (
    !airborne && e.kind !== "harvester" && e.kind !== "cutter" &&
    e.route?.hull !== "catamaran"
  ) return;
  const gas = e.kind === "airship" || e.kind === "balloon";
  const size = e.kind === "tandem" || e.kind === "airship"
    ? 1.28
    : e.kind === "prop" || e.kind === "jet" || e.kind === "skiPlane"
    ? .85
    : 1;
  const side = Math.abs(Math.sin(e.heading)) > .25
    ? Math.sign(Math.sin(e.heading))
    : e.x > 300
    ? -1
    : 1;
  return {
    ...e,
    flash: 0,
    age: 0,
    duration: gas ? 1.65 : airborne ? 1.15 : .68,
    airborne,
    originX: e.x,
    originY: e.y,
    initialRoll: e.roll ?? 0,
    initialHeading: e.heading,
    side,
    drift: gas ? 50 : airborne ? 115 : 24,
    size,
  };
}
// Map-relative trajectory, also sampled at the instant a panel breaks loose.
export function displacement(c: Crash, t: number) {
  return {
    x: c.side * c.drift * (t + .08 * Math.sin(t * Math.PI)),
    y: c.airborne ? 96 * t * t - 34 * t : 23 * t,
  };
}
export function advanceCrashes(g: Game, dt: number, scroll: number) {
  for (const c of g.crashes) {
    const before = c.age;
    c.age += dt;
    const t = Math.min(1, c.age / c.duration);
    c.originY += scroll * dt;
    const delta = displacement(c, t);
    c.x = c.originX + delta.x;
    c.y = c.originY + delta.y;
    const balloon = c.kind === "balloon";
    c.roll = c.initialRoll +
      c.side * t * t * (balloon ? .58 : c.airborne ? 4.8 : .24);
    c.heading = c.initialHeading +
      c.side * (c.kind === "tandem" || c.kind === "gunship"
          ? 5.6
          : balloon
          ? .5
          : 1.2) *
        t * t;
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
    const rate = wreck ? 6 : 26;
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
      (wreck ? 29 : 21) * c.size,
    );
    if (!wreck || c.age - c.duration < 2.3) {
      g.effects.emit(
        "fire",
        x,
        y,
        -c.side * 34,
        -72,
        .34,
        (wreck ? 9 : 13) * c.size,
      );
      if (!wreck) {
        g.effects.emit("spark", x, y, Math.random() * 230 - 115, -165, .53, 4);
      }
    }
  }
  g.crashes = g.crashes.filter((c) => c.y < 1060);
}
