import type { Part, Pose } from "./residents.ts";

const { PI, sin, cos, atan2, abs } = Math;
const period = 15;
const smooth = (v: number) => {
  const f = Math.min(1, Math.max(0, v));
  return f * f * (3 - 2 * f);
};
function track(t: number) {
  // Slow down on the southern shelf, clear of the tents and bear trail.
  const theta = t * 2 * PI / period;
  const a = theta - .65 * sin(theta);
  const radius = 77 + 67 * smooth((abs(t) - .55) / 1.25);
  return { x: radius * sin(a), y: -radius * cos(a) / .69 };
}
const dives = [1.94, 6.1, 10.7];
export function lionMotion(seconds: number) {
  const phase = (seconds + period / 2) % period - period / 2;
  const t = phase < 0 ? phase + period : phase;
  const here = track(phase),
    next = track(phase + .01),
    prev = track(phase - .01);
  const yaw = atan2(next.x - prev.x, prev.y - next.y);
  const leap = Math.max(0, 1 - ((t - 1.52) / .42) ** 2);
  let z = leap * 22, tilt = leap * (1.52 - t) * 1.5;
  for (const entry of dives) {
    const age = t - entry;
    // The head leads the flippers through the waterline in both directions.
    const depth = smooth((age + .12) / .85) - smooth((age - 1.3) / .94);
    z -= depth * 28;
    tilt += .33 *
      (sin(PI * smooth((age - 1.3) / .94)) -
        sin(PI * smooth((age + .12) / .85)));
  }
  return { ...here, yaw, z, tilt, t, swim: smooth((abs(phase) - 1.1) / .64) };
}

function splash(p: Part, age: number, power: number) {
  const f = age / 1.15;
  for (let j = 0; j < 14; j++) {
    const a = j * PI / 7;
    const r = 9 + 29 * f;
    p(
      r * cos(a),
      r * sin(a),
      .35,
      2.6 * (1 - f),
      r * .39 * (1 - f * f),
      .6,
      j % 3 ? 31 : 32,
      a,
    );
    const u = age / (.46 + .17 * sin(j * 7) ** 2);
    if (u < 1) {
      const d = 8 + u * (13 + 11 * sin(j * 3) ** 2);
      const size = 3.7 * (1 - u * u);
      p(
        d * cos(a),
        d * sin(a),
        1 + power * 4 * u * (1 - u) * (14 + 17 * cos(j * 5) ** 2),
        size,
        size,
        1.5 * size,
        32,
      );
    }
  }
}
export function seaLions(pose: Pose, x: number, y: number, time: number) {
  for (let j = 0; j < 3; j++) {
    const state = lionMotion(time + j * period / 3);
    const { z, tilt, t, swim } = state;
    const p = pose(x + state.x, y + state.y, state.yaw);
    // Water rings stay at the entry point as the animal swims away.
    for (const entry of dives) {
      for (const event of [entry, entry + 1.98]) {
        const age = t - event;
        if (age < 0 || age >= 1.15) continue;
        const hit = track(event);
        splash(
          pose(x + hit.x, y + hit.y, 0),
          age,
          event === dives[0] ? 1.35 : .52,
        );
      }
    }
    const bubbles = smooth(-z / 19);
    if (bubbles > 0) {
      for (let n = 0; n < 6; n++) {
        const f = (t * 1.6 + n / 6) % 1;
        const w = (1 - f) * bubbles * 3.8;
        p(6 * sin(n * 8 + f * 4), -12 + 42 * f, .4, w, w, .6, n % 2 ? 31 : 32);
      }
    }
    const foam = swim * smooth(1 + z / 16) * smooth(1 - z / 17);
    if (foam > 0) {
      for (const k of [-1, 1]) {
        for (let n = 0; n < 4; n++) {
          const f = (t * 1.8 + n / 4) % 1;
          p(
            k * (6 + 12 * f),
            8 + 34 * f,
            .5,
            4 * foam,
            10 * (1 - f),
            .6,
            n % 2 ? 32 : 31,
            -k * .4,
          );
        }
      }
    }
    const part: Part = (u, v, h, w, d, b, c, a) =>
      p(u, v, z + h - v * tilt, w, d, b, c, a);
    const bob = (1 - swim) * (2 + 2 * sin(t * 5));
    part(0, 0, 0, 15, 29, 9, 33);
    part(0, -13, 6 + bob, 14, 14, 9, 26);
    part(0, -20, 9 + bob, 10, 7, 5, 18);
    part(0, -23, 13 + bob, 5, 3, 3, 27);
    for (const k of [-1, 1]) {
      part(k * 10, -3, 3, 13, 6, 3, 27, k * (.65 + .46 * sin(4 * PI * t / 3)));
      part(k * 4, 16, 0, 6, 10, 4, 27, k * .45);
      part(k * 4, -16, 15 + bob, 2, 2, 2, 32);
    }
  }
}
