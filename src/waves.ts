import { dronePose } from "./drone.ts";
import { cityLength, cityStarts, tourStart } from "./tour.ts";
import {
  type Helicopter,
  helicopterPosition,
  helicopterWaves,
} from "./helicopters.ts";
type FixedRoute =
  | "prop"
  | "jet"
  | "tractor"
  | "harvester"
  | "airship"
  | "balloon"
  | "jeep"
  | "bike"
  | "snowmobile"
  | "skiPlane"
  | "kayak"
  | "cutter";
export type Lane =
  | { kind: FixedRoute; x: number; entry: number; slot: number }
  | { kind: "drone"; entry: number; slot: number }
  | Helicopter;
export type WaveKind = Lane["kind"];
export const stats = {
  drone: { hp: 18, radius: 27 },
  scout: { hp: 2, radius: 17 },
  wasp: { hp: 3, radius: 19 },
  gunship: { hp: 13, radius: 31 },
  tandem: { hp: 21, radius: 38 },
  jeep: { hp: 5, speed: 154, radius: 25, reload: 3 },
  bike: { hp: 2, speed: 218, radius: 18, reload: 3.7 },
  snowmobile: { hp: 3, speed: 195, radius: 21, reload: 3.8 },
  skiPlane: { hp: 4, speed: 252, radius: 25, reload: 4 },
  kayak: { hp: 2, speed: 144, radius: 19, reload: 4.5 },
  cutter: { hp: 7, speed: 144, radius: 29, reload: 3.1 },
  prop: { hp: 3, speed: 222, radius: 24, reload: 4 },
  jet: { hp: 3, speed: 399, radius: 23, reload: 4 },
  tractor: { hp: 4, speed: 115, radius: 25, reload: 3.7 },
  harvester: { hp: 7, speed: 106, radius: 34, reload: 4.3 },
  airship: { hp: 12, speed: 106, radius: 43, reload: 3.8 },
  balloon: { hp: 3, speed: 123, radius: 28, reload: 4.5 },
};
export function waves() {
  const lanes: Lane[] = [];
  for (const entry of [2410, 2910]) {
    for (let i = -2; i <= 2; i++) {
      lanes.push({
        kind: "prop",
        x: 300 + i * 97,
        entry: entry + Math.abs(i) * 28,
        slot: i,
      });
    }
    for (let i = -1; i <= 1; i++) {
      lanes.push({
        kind: "jet",
        x: 300 + i * 128,
        entry: entry + 250 + Math.abs(i) * 20,
        slot: i,
      });
    }
  }
  for (
    const [entry, left, right] of [[3460, 170, 492], [3750, 232, 462], [
      4050,
      258,
      501,
    ], [4310, 202, 418]]
  ) {
    const swap = entry === 3750 || entry === 4310;
    lanes.push({
      kind: swap ? "harvester" : "tractor",
      x: left,
      entry,
      slot: -1,
    }, {
      kind: swap ? "tractor" : "harvester",
      x: right,
      entry: entry + 54,
      slot: 1,
    });
  }
  for (
    const [entry, x] of [[4590, 210], [4950, 365], [5330, 381], [5660, 230]]
  ) {
    lanes.push({ kind: "airship", x, entry, slot: x > 300 ? -1 : 1 });
    for (const side of [-1, 1]) {
      lanes.push({
        kind: "balloon",
        x: x + side * 139,
        entry: entry + 96,
        slot: side,
      });
    }
  }
  for (let i = 0; i < 5; i++) {
    const dune = 6200 + i * 360, polar = 8080 + i * 352, sea = 10100 + i * 350;
    for (const slot of [-1, 0, 1]) {
      const gap = i % 2 ? 36 * (slot + 1) : Math.abs(slot) * 36;
      lanes.push({ kind: "jeep", x: 300 + slot * 77, entry: dune + gap, slot });
      lanes.push({
        kind: "snowmobile",
        x: 300 + slot * 74,
        entry: polar + gap,
        slot,
      });
      lanes.push({
        kind: slot ? "kayak" : "cutter",
        x: 300 + slot * 75,
        entry: sea + gap,
        slot,
      });
      lanes.push({
        kind: "skiPlane",
        x: 300 + slot * 140,
        entry: polar + 188 + gap,
        slot,
      });
    }
    for (const slot of [-1.5, -.5, .5, 1.5]) {
      lanes.push({
        kind: "bike",
        x: 300 + slot * 60,
        entry: dune + 192 + slot * 18,
        slot,
      });
    }
  }
  for (const [i, start] of cityStarts.entries()) {
    for (const flight of [1, 2, 4]) {
      const jet = (flight + i) % 2 === 1;
      const width = jet ? 1 : 2;
      for (let slot = -width; slot <= width; slot++) {
        lanes.push({
          kind: jet ? "jet" : "prop",
          slot,
          x: 300 + slot * (jet ? 131 : 93),
          entry: start + 210 + flight * 305 + Math.abs(slot) * 27,
        });
      }
    }
  }
  const drones = [
    930,
    2220,
    3290,
    5450,
    7110,
    9110,
    10920,
    ...cityStarts.map((start) => start + 460),
  ];
  drones.forEach((entry, slot) => lanes.push({ kind: "drone", entry, slot }));
  return lanes.concat(helicopterWaves());
}
// Pose shared by the driver animation and the cartoon projectile.
export function farmerPose(
  e: { x: number; y: number },
  player: { x: number; y: number },
) {
  const angle = Math.atan2(player.x - e.x, player.y - e.y);
  const x = e.x + 13 * Math.cos(angle) + 32 * Math.sin(angle);
  const y = e.y - 13 * Math.sin(angle) + 32 * Math.cos(angle);
  return { x, y, angle };
}
// Timing relative to map distance keeps the stage shortcuts in sync.
export function maneuver(lane: Lane, distance: number, scroll: number) {
  const { entry, kind, slot } = lane;
  const t = (distance - entry) / scroll;
  if ("pattern" in lane) {
    return { ...helicopterPosition(lane, t), heading: 0, roll: 0 };
  }
  if (lane.kind === "drone") return dronePose(t, slot);
  const speed = stats[lane.kind].speed;
  let x = lane.x, y = t * speed, heading = 0, roll = 0;
  if (kind === "jet" && entry >= tourStart) {
    // Converge from the edges and peel back out on either side of the leader.
    const phase = Math.max(0, t - 1);
    const sign = Math.floor((entry - tourStart) / cityLength) % 2 ? 1 : -1;
    x = 300 + slot * (82 + 126 * (t - 1) ** 2) + sign * phase * phase * 42;
    heading = Math.atan((slot * 252 * (t - 1) + sign * phase * 84) / speed);
  } else if (kind === "prop" || kind === "skiPlane") {
    const phase = t + Math.abs(slot) * 28 / scroll;
    x += 52 * Math.sin(phase * 1.65);
    let lateral = 86 * Math.cos(phase * 1.65);
    if (entry >= tourStart) {
      x += slot * 28 * Math.cos(t * 1.9);
      lateral -= slot * 53.2 * Math.sin(t * 1.9);
    }
    heading = Math.atan(lateral / speed);
    if (
      slot !== 0 &&
      (kind === "skiPlane" || (entry < 2800 ? slot % 2 !== 0 : slot % 2 === 0))
    ) {
      const u = Math.max(0, Math.min(1, (t - .8) / 1.18));
      roll = slot / Math.abs(slot) * Math.PI * 2 * u * u * (3 - 2 * u);
      x += Math.sin(roll) * 32;
      y -= 24 * (1 - Math.cos(roll));
    }
  } else if (kind === "jet") {
    const sign = entry < 2800 ? 1 : -1;
    x += sign * 144 * (t - 1);
    heading = Math.atan(sign * 144 / speed);
  } else if (kind === "tractor" || kind === "harvester") {
    x += slot * 26 * Math.sin(t * 1.2);
    heading = slot * .22 * Math.cos(t * 1.2);
  } else {
    if (kind !== "airship" && kind !== "balloon") {
      const phase = t + Math.abs(slot) * .24;
      const rate = kind === "bike" ? 2.2 : 1.4;
      const amplitude = kind === "kayak" || kind === "cutter" ? 11 : 26;
      x += amplitude * Math.sin(phase * rate);
      heading = Math.atan(amplitude * rate * Math.cos(phase * rate) / speed);
      return { x, y, heading, roll };
    }
    const phase = t * .93 + entry * .013;
    x += slot * (kind === "airship" ? 63 : 42) * Math.sin(phase);
    y += 15 * Math.cos(phase * 1.7);
    heading = slot * .18 * Math.cos(phase);
  }
  return { x, y, heading, roll };
}
