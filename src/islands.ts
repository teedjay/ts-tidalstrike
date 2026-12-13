// These are scenery instances only. Residents never enter the combat simulation.
const wood = 17,
  straw = 18,
  honey = 19,
  cream = 20,
  lagoon = 21,
  coral = 22,
  leaf = 23,
  lime = 24,
  skin = 25,
  hair = 26,
  iron = 27,
  ember = 28,
  smoke = 29,
  blue = 30;
export function islandLife(distance: number, time: number) {
  const blocks: number[] = [];
  for (let i = 0; i < 4; i++) {
    const cx = i % 2 ? 450 : 150, cy = 700 + i * 400;
    if (distance - cy < -235 || distance - cy > 1120) continue;
    const mirror = i % 2 ? -1 : 1, t = time + i * 1.37;
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      a = 0,
    ) => {
      blocks.push(cx + mirror * x, cy + y, z, w, d, h, color, a * mirror);
    };
    const bungalow = (x: number, y: number, color: number) => {
      // Slatted veranda, shutters and overlapping courses of thatch.
      box(x, y - 4, 0, 36, 32, 2, wood);
      for (let j = -3; j <= 3; j++) {
        box(x + j * 5, y - 15, 2, 4.5, 10, 1, honey);
      }
      box(x, y, 2, 29, 20, 10, color);
      box(x, y - 10, 2, 6, 2, 9, wood);
      for (const s of [-1, 1]) {
        box(x + s * 10, y - 10, 5, 6, 2, 5, cream);
        box(x + s * 10, y - 11, 6, 4, 1, 3, blue);
        box(x + s * 14, y - 15, 2, 2, 2, 10, cream);
      }
      box(x, y - 2, 12, 38, 29, 2, wood);
      for (let j = 0; j < 5; j++) {
        box(
          x,
          y - 2,
          14 + j * 2,
          37 - j * 5,
          28 - j * 5,
          2,
          j % 2 ? straw : honey,
        );
      }
      box(x, y - 2, 24, 16, 4, 2, straw);
      box(x, y - 17, 11, 30, 4, 2, color);
    };
    bungalow(-34, i < 2 ? 53 : 63, i % 2 ? coral : lagoon);
    bungalow(30, i < 2 ? 61 : 48, i % 2 ? lagoon : coral);
    for (const [x, y] of [[-66, 8], [64, 26], [-7, 88]]) {
      box(x, y, 0, 4, 4, 19, wood);
      for (let j = 0; j < 7; j++) {
        const a = j * 2 * Math.PI / 7 + i + .07 * Math.sin(t * 2 + j);
        for (let k = 0; k < 3; k++) {
          const r = 4 + k * 6;
          box(
            x + Math.cos(a) * r,
            y + Math.sin(a) * r,
            21 - k * k,
            8,
            7 - k * 2,
            2,
            j % 2 ? leaf : lime,
            a,
          );
        }
      }
    }
    const resident = (
      x: number,
      y: number,
      shirt: number,
      step: number,
      arm: number,
    ) => {
      for (const s of [-1, 1]) {
        box(x + s * 2.5, y + s * step, 0, 3.5, 5, 5, wood);
        box(x + s * 7, y - s * step, 6, 4, 5, 4 + (s > 0 ? arm : 0), skin);
      }
      box(x, y - 2, 4, 12, 10, 7, shirt);
      box(x, y + 1, 11, 8, 8, 6, skin);
      box(x, y + 3, 16, 9, 6, 2, hair);
      for (const s of [-1, 1]) box(x + s * 2, y - 3, 16, 1.5, 1.5, 2, hair);
    };
    // Cook turns a skewer over the coals.
    const x = 46, y = -17;
    box(x, y, 0, 4, 4, 6, iron);
    box(x, y, 6, 16, 13, 4, iron);
    box(x, y, 10, 13, 10, 1, ember);
    for (let k = -1; k <= 1; k++) {
      box(x + k * 4, y, 11, 2, 10, 1, iron);
      box(x + k * 4, y + 2, 12, 3, 3, 2 + Math.sin(t * 9 + k * 2), straw);
    }
    const flip = Math.max(0, Math.sin(t * 3));
    resident(x + 15, y, coral, 0, 0);
    box(x + 15, y + 3, 18, 11, 8, 4, cream);
    box(x + 6, y, 13 + flip * 4, 15, 2, 1, wood, .2 * flip);
    box(x, y, 14 + flip * 4, 6, 4, 2, coral, t * 3);
    for (let j = 0; j < 4; j++) {
      const age = (t * .72 + j * .25) % 1;
      box(
        x - 12 * age + Math.sin(age * 8) * 3,
        y + 8 * age,
        16 + age * 26,
        3 + age * 6,
        3 + age * 6,
        4,
        smoke,
        age * 2,
      );
    }
    // A beach walk and a game of catch on the southern shore.
    const stroll = t * .67;
    resident(
      37 * Math.sin(stroll),
      -67 + 8 * Math.sin(stroll) ** 2,
      lagoon,
      2.6 * Math.sin(t * 9),
      0,
    );
    const toss = .5 - .5 * Math.cos(t * 2.8);
    const lift = 4 * toss * (1 - toss);
    resident(-53, -28, coral, 0, 7 * (1 - toss));
    resident(-12, -43, straw, 0, 7 * toss);
    const bx = -46 + 28 * toss,
      by = -30 - 13 * toss + 10 * lift,
      bz = 13 + 25 * lift;
    box(bx, by, bz, 9, 9, 8, cream, t * 5);
    box(bx, by, bz + 8, 9, 4, 1, blue, t * 5);
  }
  return new Float32Array(blocks);
}
