import { feel, type Game } from "./game.ts";
// Five-bit rows of the extruded arcade lettering.
const font: Record<string, number[]> = {
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [30, 1, 1, 14, 16, 16, 31],
  "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 16, 30, 1, 1, 30],
  "6": [14, 16, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 1, 14],
  G: [14, 17, 16, 23, 17, 17, 15],
  A: [14, 17, 17, 31, 17, 17, 17],
  M: [17, 27, 21, 21, 17, 17, 17],
  E: [31, 16, 16, 30, 16, 16, 31],
  O: [14, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  R: [30, 17, 17, 30, 20, 18, 17],
  C: [15, 16, 16, 16, 16, 16, 15],
  N: [17, 25, 25, 21, 19, 19, 17],
  T: [31, 4, 4, 4, 4, 4, 4],
  I: [31, 4, 4, 4, 4, 4, 31],
  U: [17, 17, 17, 17, 17, 17, 14],
  "?": [14, 17, 1, 2, 4, 0, 4],
};
export function arcadeText(g: Game) {
  const data: number[] = [];
  const t = g.deathTime;
  function line(
    text: string,
    y: number,
    size: number,
    warm: boolean,
    flip = 0,
  ) {
    for (let i = 0; i < text.length; i++) {
      const rows = font[text[i]];
      const x = 300 + (i - (text.length - 1) / 2) * size * 6.48;
      const phase = t * 3 - i * .57;
      const turn = .11 * Math.sin(phase) + flip;
      const bob = 5 * Math.sin(phase);
      for (let j = 0; j < 7; j++) {
        // Merge each uninterrupted run for a single flat-lit face.
        for (let k = 0; k < 5; k++) {
          if (!(rows[j] & (16 >> k))) continue;
          const start = k;
          while (k < 4 && rows[j] & (16 >> (k + 1))) k++;
          const w = k - start + 1;
          const color = warm
            ? [2, 7, 4, 4, 8, 8, 3][j]
            : [2, 2, 6, 6, 6, 6, 1][j];
          for (const layer of [0, 1]) {
            data.push(
              x,
              y + bob,
              0,
              turn,
              ((start + k) / 2 - 2 + (3 - j) * .12) * size,
              (3 - j) * size,
              layer ? size * .48 : -size * .35,
              32 + (layer ? color : 0),
              size * (w + (layer ? .23 : .52)),
              size * (layer ? 1.18 : 1.47),
              size * (layer ? .7 : 1.25),
              0,
            );
          }
        }
      }
    }
  }
  if (g.waiting) {
    line("CONTINUE?", 265, 8.6, false);
    const beat = t % 1;
    line(
      String(Math.max(1, Math.ceil(feel.countdown - t))),
      445,
      29 + 4 * Math.exp(-7 * beat),
      true,
      -1.12 * Math.exp(-14 * beat),
    );
  } else {
    line("GAME", 325, 19, true);
    line("OVER", 490, 19, false);
  }
  return new Float32Array(data);
}
