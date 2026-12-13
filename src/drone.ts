import type { Enemy, Game } from "./game.ts";
import { projectile } from "./projectiles.ts";

const cycle = 3.1, transit = 1.2;
const stops = [[0, -120], [-108, 148], [108, 208], [-40, 102], [130, -125]];
export const droneDuration = cycle * 3 + transit;

export function dronePose(t: number, slot: number) {
  const leg = Math.min(3, Math.floor(Math.max(0, t) / cycle));
  const u = Math.max(0, Math.min(1, (t - leg * cycle) / transit));
  const s = u * u * (3 - 2 * u), arc = Math.sin(Math.PI * s);
  const [x, y] = stops[leg], [nextX, nextY] = stops[leg + 1];
  const mirror = slot % 2 ? -1 : 1;
  return {
    x: 300 + mirror * (x + (nextX - x) * s),
    y: t >= droneDuration
      ? 1000
      : y + (nextY - y) * s + (leg === 1 ? -77 : 56) * arc,
    roll: mirror * (nextX - x) * .002 * arc,
    heading: 0,
  };
}

// Fire on crossed beats so a slow frame cannot duplicate a burst.
export function droneVolley(
  before: number,
  t: number,
  slot: number,
  aim: number,
) {
  const angles: number[] = [];
  for (let leg = 0; leg < 3; leg++) {
    const start = leg * cycle + transit + .25;
    if (t < start || before > start + 1.5) continue;
    for (let beat = 0; beat < 8; beat++) {
      const at = start + beat * .2;
      if (before >= at || t < at) continue;
      switch ((slot + leg) % 3) {
        case 0: // Alternating gaps in an aimed fan.
          if (beat % 2 === 0) {
            for (let i = -2; i <= 2; i++) {
              angles.push(aim + i * .24 + (beat % 4 ? .12 : 0));
            }
          }
          break;
        case 1: // A pair of crossing streams.
          angles.push(-.96 + beat * .24, .84 - beat * .24);
          break;
        case 2: // Pinwheel with three rotating arms.
          for (let i = 0; i < 3; i++) {
            angles.push(beat * .27 + i * Math.PI * 2 / 3);
          }
          break;
      }
    }
  }
  return angles;
}

export function updateDrone(
  g: Game,
  e: Enemy,
  before: number,
  t: number,
  slot: number,
) {
  if (t < 0 || t >= droneDuration) return;
  const dx = g.x - e.x, dy = g.y - e.y;
  e.heading = Math.atan2(dx, dy);
  if (Math.hypot(dx, dy) < 96) return;
  for (const a of droneVolley(before, t, slot, e.heading)) {
    g.shots.push({
      kind: projectile(e, 0),
      x: e.x,
      y: e.y,
      vx: 182 * Math.sin(a),
      vy: 182 * Math.cos(a),
      life: 5.4,
    });
  }
}
