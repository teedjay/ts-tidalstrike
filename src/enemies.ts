import type { Game } from "./game.ts";

// Palette indices 10+ use the stepped lighting ramp in the block shader.
export function enemyBlocks(game: Game) {
  const blocks: number[] = [];
  const ink = 10, steel = 11, light = 12, red = 13, gold = 14, olive = 15;
  for (
    const e of [
      ...game.enemies,
      ...game.crashes.filter((c) => c.age < c.duration),
    ]
  ) {
    if (e.lane || e.y < -60 || Math.abs(e.x - game.cameraX - 300) > 360) {
      continue;
    }
    const part = (
      dx: number,
      dy: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      rotation = e.heading,
    ) => {
      const c = Math.cos(rotation), s = Math.sin(rotation);
      blocks.push(
        e.x + dx * c - dy * s,
        game.distance - e.y + dx * s + dy * c,
        z,
        w,
        d,
        h,
        e.flash > 0 && color !== ink ? 16 : color,
        rotation,
      );
    };
    if (e.route?.hull === "skiff") {
      part(0, 1, 0, 24, 44, 6, ink);
      part(0, 1, 6, 18, 40, 3, gold);
      part(0, -24, 0, 14, 10, 6, ink);
      part(0, -24, 6, 9, 10, 3, red);
      part(0, 6, 9, 14, 21, 6, ink);
      part(0, 3, 15, 10, 11, 3, e.flash > 0 ? light : red);
      part(0, 13, 15, 10, 5, 3, light);
      continue;
    } else if (e.route?.hull === "catamaran") {
      for (const side of [-1, 1]) {
        part(side * 19, 0, 0, 16, 72, 8, ink);
        part(side * 19, 0, 8, 11, 65, 4, light);
        part(side * 19, -22, 12, 11, 18, 3, red);
        part(side * 19, 23, 12, 9, 12, 5, gold);
      }
      part(0, 6, 6, 38, 42, 6, steel);
      part(0, 22, 12, 24, 10, 7, ink);
      part(0, 22, 19, 19, 5, 3, red);
    } else if (e.kind === "boat") {
      part(0, 4, 0, 36, 62, 6, ink);
      part(0, 4, 6, 30, 56, 3, steel);
      for (let i = 0; i < 3; i++) {
        part(0, -28 - i * 5, 0, 26 - i * 8, 6, 7, ink);
        part(0, -28 - i * 5, 7, 20 - i * 8, 6, 2, red);
      }
      part(0, 19, 9, 24, 18, 6, ink);
      part(0, 20, 15, 20, 12, 3, light);
      part(0, 19, 18, 14, 5, 2, red);
      for (const side of [-1, 1]) part(side * 14, 1, 9, 4, 27, 2, light);
    } else if (e.kind === "tank") {
      part(0, 0, 0, 36, 44, 8, ink);
      part(0, 0, 8, 26, 38, 4, olive);
      for (const side of [-1, 1]) {
        part(side * 17, 0, 0, 10, 46, 10, ink);
        for (let i = -18; i <= 18; i += 6) {
          part(side * 17, i, 10, 7, 3, 2, steel);
        }
        part(side * 11, 0, 12, 4, 32, 2, gold);
      }
    } else {
      part(0, 0, 0, 46, 36, 7, ink);
      part(0, 0, 0, 36, 46, 7, ink);
      part(0, 0, 7, 38, 38, 5, steel);
      for (const side of [-1, 1]) {
        part(side * 16, 0, 12, 5, 30, 3, light);
        for (const y of [-13, 13]) part(side * 13, y, 15, 7, 6, 2, gold);
      }
    }
    const a = Math.atan2(game.x - e.x, game.y - e.y);
    part(0, -16, 13, 10, 26, 5, ink, a);
    part(0, -17, 18, 5, 19, 2, light, a);
    part(0, -28, 16, 11, 6, 5, ink, a);
    part(0, 0, 12, 26, 24, 7, ink, a);
    part(0, 0, 19, 20, 18, 4, red, a);
    part(-7, 0, 23, 4, 14, 1, gold, a);
    part(1, 0, 23, 9, 8, 2, ink, a);
    part(1, 0, 25, 5, 4, 1, gold, a);
  }
  return new Float32Array(blocks);
}
