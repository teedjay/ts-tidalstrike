import type { Enemy } from "./game.ts";

// Radius is the colored disk. The halo, trailing sparks and pulse are cosmetic.
export const rounds = {
  red: { radius: 4.5, rim: 0xff1739, core: 0xffb243, tail: 0 },
  hornet: { radius: 4, rim: 0xff7200, core: 0xffea29, tail: 2 },
  comet: { radius: 5, rim: 0xff167c, core: 0xff82db, tail: 5 },
  tide: { radius: 5.5, rim: 0x623cff, core: 0x72eaff, tail: 2 },
  frost: { radius: 5, rim: 0x184aff, core: 0x46ffff, tail: 0 },
  shell: { radius: 6.5, rim: 0xff3800, core: 0xffde42, tail: 1 },
  ember: { radius: 6, rim: 0xe91522, core: 0xff7e22, tail: 3 },
  plasma: { radius: 9, rim: 0xcb10ff, core: 0xff86de, tail: 0 },
  sun: { radius: 9, rim: 0xff1b00, core: 0xffc51b, tail: 2 },
};
export type Round = keyof typeof rounds;
export function projectile(e: Enemy, offset: number): Round {
  switch (e.kind) {
    case "tandem":
    case "gunship":
      return offset === 0 ? "sun" : "hornet";
    case "airship":
      return offset === 0 ? "plasma" : "comet";
    case "boat":
      return e.route?.hull === "catamaran"
        ? "plasma"
        : e.route?.hull === "skiff"
        ? "red"
        : "tide";
    case "cutter":
      return "tide";
    case "skiPlane":
    case "kayak":
    case "snowmobile":
      return "frost";
    case "tractor":
    case "harvester":
      return "shell";
    case "tank":
    case "balloon":
      return "ember";
    case "drone":
    case "jet":
    case "wasp":
      return "comet";
    case "bike":
    case "scout":
    case "prop":
      return "hornet";
    case "gun":
    case "jeep":
      return "red";
  }
}
