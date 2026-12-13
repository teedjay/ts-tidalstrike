import { campCenter } from "./expedition.ts";
import { cityStarts } from "./tour.ts";

const { sin, cos, atan2, PI } = Math;
const wood = 17,
  straw = 18,
  honey = 19,
  cream = 20,
  aqua = 21,
  red = 22,
  green = 23,
  skin = 25,
  hair = 26,
  ink = 27,
  blue = 30,
  ice = 31,
  white = 32,
  gray = 33;

// Decorative actors use the building pass. Local forward is negative map Y.
export function residents(distance: number, time: number) {
  const data: number[] = [];
  const near = (y: number) => distance - y >= -250 && distance - y <= 1200;
  function pose(x: number, y: number, yaw: number, scale = 1) {
    const c = cos(yaw) * scale, s = sin(yaw) * scale;
    return (
      u: number,
      v: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      angle = 0,
    ) => {
      data.push(
        x + c * u - s * v,
        y + s * u + c * v,
        z * scale,
        w * scale,
        d * scale,
        h * scale,
        color,
        yaw + angle,
      );
    };
  }
  type Part = ReturnType<typeof pose>;
  function person(part: Part, coat: number, hat: number, stride = 0) {
    for (const k of [-1, 1]) {
      part(k * 3, k * stride, 0, 4, 6, 6, ink);
      part(k * 7, -k * stride, 7, 3, 5, 5, skin);
    }
    part(0, 0, 5, 12, 8, 9, coat);
    part(0, -1, 14, 9, 9, 7, skin);
    part(0, 2, 17, 10, 5, 5, hair);
    part(0, 0, 21, 12, 11, 4, hat);
  }
  // Households and their activities.
  // A short, intermittent gesture. Each household follows its own rhythm.
  function wave(p: Part, t: number, color: number) {
    const lift = Math.max(0, sin(t)) ** 2;
    p(9, -3, 10, 5, 5, 4 + 9 * lift, color);
    p(9 + 3 * lift * sin(t * 8), -3, 14 + 9 * lift, 5, 5, 4, skin);
  }
  function parka(p: Part, color: number, step = 0) {
    person(p, color, cream, step);
    p(0, 0, 5, 15, 11, 3, cream);
    p(0, 1, 15, 16, 14, 7, cream);
    p(0, -5, 15, 9, 5, 6, skin);
    p(0, 1, 22, 12, 10, 4, color);
    p(0, 1, 26, 5, 5, 3, cream);
  }
  function robe(p: Part, color: number, wrap: number, step = 0) {
    person(p, color, wrap, step);
    p(0, 0, 2, 14, 11, 6, color);
    p(0, 0, 9, 13, 10, 2, honey);
    p(0, 5, 13, 13, 5, 10, wrap);
    p(0, 0, 22, 15, 13, 2, ink);
    p(0, 0, 24, 13, 11, 3, wrap);
  }
  function desertLife(
    x: number,
    y: number,
    side: number,
    i: number,
    t: number,
  ) {
    // Bedouin tea gathering on a striped rug beside the south tent.
    const tx = x + side * (i % 2 ? 30 : -26);
    const rug = pose(tx, y - 130, 0);
    rug(0, 0, 0, 57, 27, 1, red);
    for (const k of [-1, 1]) {
      rug(k * 23, 0, 1, 4, 27, 1, cream);
      rug(k * 16, 0, 1, 3, 27, 1, blue);
      rug(k * 6, -4, 2, 5, 5, 5, cream);
    }
    const host = pose(tx - 19, y - 124, PI / 2);
    robe(host, i % 2 ? blue : ink, cream);
    const pour = Math.max(0, sin(t * 1.8));
    host(6, -11, 10 + pour * 5, 6, 11, 4, cream);
    host(6, -16, 11 + pour * 5, 9, 9, 8, honey);
    host(6, -21, 15 + pour * 4, 4, 6, 3, straw);
    const guest = pose(tx + 19, y - 124, -PI / 2);
    robe(guest, cream, red);
    wave(guest, t * 1.4, cream);
    // Egyptian guide, visitors and a map at the foot of the pyramid.
    const px = x - side * 320;
    const guide = pose(px, y, side * PI / 2);
    robe(guide, i % 2 ? cream : aqua, white);
    wave(guide, t * 2, blue);
    guide(-9, -7, 11, 4, 13, 2, cream);
    guide(-9, -7, 13, 3, 6, 1, blue);
    for (const k of [-1, 1]) {
      const a = t * (.63 + i * .04) + k;
      const visitor = pose(
        px + side * (31 + 5 * cos(a)),
        y + k * (22 + 11 * sin(a)),
        -side * PI / 2,
        .92,
      );
      person(visitor, k > 0 ? red : green, straw, 2 * sin(a * 6));
      visitor(0, 0, 21, 18, 16, 2, straw);
      const raise = 4 * Math.max(0, sin(a * 3));
      visitor(0, -7, 11 + raise, 12, 5, 6, ink);
      visitor(0, -11, 12 + raise, 6, 4, 4, ice);
    }
  }
  function village(x: number, y: number, side: number, i: number, t: number) {
    // Keep the front doors clear while children circle their snow sculpture.
    const sx = x - side * 89;
    const snow = pose(sx, y - 10, 0);
    snow(0, 0, 0, 19, 18, 13, white);
    snow(0, 0, 13, 14, 14, 12, white);
    snow(0, -9, 18, 4, 7, 3, 28);
    snow(0, 0, 25, 18, 16, 2, ink);
    snow(0, 0, 27, 12, 11, 6, ink);
    for (const k of [-1, 1]) {
      snow(k * 12, 0, 9, 11, 3, 3, wood, k * .4);
      snow(k * 3, -7, 21, 2, 2, 2, ink);
      const a = t * (.88 + i * .035) + k * PI / 2;
      const child = pose(
        sx + 24 * cos(a),
        y - 10 + 32 * sin(a),
        atan2(-24 * sin(a), -32 * cos(a)),
        .76,
      );
      parka(child, k > 0 ? red : blue, 3 * sin(a * 8));
      child(7, -6, 13, 7, 7, 7, white);
    }
    const parent = pose(x + side * 5, y - 71, -side * .6);
    parka(parent, i % 2 ? green : red);
    wave(parent, t * 1.6, cream);
    // Stacked blocks and a villager carrying another from the edge of camp.
    const a = t * .68;
    const builder = pose(x + side * 81, y + 44 * sin(a), cos(a) > 0 ? PI : 0);
    parka(builder, blue, 3 * sin(t * 6));
    builder(0, -8, 11, 20, 10, 8, ice);
    builder(0, -8, 19, 20, 10, 2, white);
    for (let j = 0; j < 3; j++) {
      snow(170 * side + (j - 1) * 11, 73, j === 1 ? 9 : 0, 20, 13, 9, ice);
    }
  }
  function animal(part: Part, fur: number, feet: number, gait: number) {
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        part(8 * k, j * (10 + k * gait), 0, 6, 8, 7, feet);
      }
    }
    part(0, 0, 6, 20, 31, 11, fur);
    part(0, -16, 10, 17, 16, 10, fur);
    part(0, -25, 11, 7, 5, 5, ink);
    for (const k of [-1, 1]) {
      part(k * 7, -11, 19, 5, 5, 4, fur);
      part(k * 4, -20, 20, 2, 2, 1, ink);
    }
  }
  for (let i = 0; i < 13; i++) {
    const { x, y, side } = campCenter(i, time);
    if (!near(y)) continue;
    const t = time + i;
    if (i < 4) {
      desertLife(x, y, side, i, t);
      // A guide leads two laden camels around the palm grove.
      for (let j = 0; j < 3; j++) {
        const a = t * .23 - j * 1.04;
        const p = pose(
          x - side * (102 + 24 * cos(a)),
          y + 85 * sin(a),
          atan2(side * 24 * sin(a), -85 * cos(a)),
        );
        const step = 3 * sin(t * 5 - j);
        if (!j) {
          person(p, blue, cream, step);
          continue;
        }
        for (const k of [-1, 1]) {
          for (const f of [-1, 1]) {
            p(
              k * 6,
              f * (9 + k * step),
              0,
              4,
              5,
              14,
              wood,
            );
          }
          p(k * 9, 2, 13, 6, 13, 9, red);
        }
        p(0, 0, 12, 16, 28, 10, honey);
        p(0, 1, 22, 12, 12, 6, straw);
        p(0, -14, 17, 8, 9, 14, honey);
        p(0, -20, 28, 9, 14, 7, straw);
      }
    } else if (i < 8) {
      village(x, y, side, i, t);
      // Sled dogs follow the winding glacier.
      for (let j = 0; j < 3; j++) {
        const phase = t * .68 + j * .52;
        const d = y + 68 * sin(phase);
        const px = 300 - 42 * sin(y * .013) + 60 * cos(phase);
        const a = atan2(-60 * sin(phase), -68 * cos(phase));
        if (j) {
          for (const k of [-1, 1]) {
            animal(
              pose(px + 12 * k * cos(a), d + 12 * k * sin(a), a, .53),
              k === 1 ? gray : cream,
              ink,
              3 * sin(t * 10 + j),
            );
          }
        } else {
          const p = pose(px, d, a);
          for (const k of [-1, 1]) p(k * 9, 0, 0, 3, 34, 3, wood);
          p(0, 0, 2, 20, 24, 4, red);
          person(p, red, cream);
        }
      }
    } else {
      // Parent and cub follow the same track, well inside the irregular rim.
      for (let j = 0; j < 2; j++) {
        const a = t * .31 - j * .98;
        const p = pose(
          x + 57 * cos(a),
          y - 24 + 49 * sin(a),
          atan2(-57 * sin(a), -49 * cos(a)),
          j ? .64 : 1,
        );
        animal(p, white, ice, 3 * sin(t * (j ? 6 : 4)));
      }
      const ranger = pose(x + side * 63, y + 52, .4);
      person(ranger, red, blue);
      ranger(0, -7, 17, 12, 7, 5, ink);
      // Sample crates and a field researcher logging the ice conditions.
      const scientist = pose(x - side * 62, y + 66, -side * .25);
      parka(scientist, aqua);
      scientist(0, -10, 10, 16, 12, 3, wood);
      scientist(0, -10, 13, 14, 10, 1, cream);
      scientist(4 * sin(t * 4), -9, 14, 2, 8, 2, ink, .5);
      scientist(0, 16, 0, 21, 13, 11, honey);
      scientist(0, 16, 11, 4, 13, 1, ink);
      // Stagger dives around the floe. Foam remains visible underwater.
      for (let j = 0; j < 3; j++) {
        const a = t * .42 + j * 2 * PI / 3;
        const p = pose(
          x + 143 * cos(a),
          y + 207 * sin(a),
          atan2(-143 * sin(a), -207 * cos(a)),
        );
        const phase = t * 1.65 + j * 2.1;
        const lift = sin(phase);
        const z = 22 * Math.max(0, lift) ** 3;
        for (const k of [-1, 1]) {
          for (let n = 0; n < 4; n++) {
            const f = (time * 1.8 + n / 4) % 1;
            p(
              k * (6 + 12 * f),
              8 + 34 * f,
              .5,
              4,
              9 - 7 * f,
              1,
              n % 2 ? white : ice,
              -k * .4,
            );
            if (Math.abs(lift) < .5) {
              p(
                k * (9 + n * 3),
                n * 6 - 10,
                14 * (1 - 4 * lift * lift) * sin(.8 * n),
                3,
                3,
                3,
                white,
              );
            }
          }
        }
        if (lift < -.55) continue;
        const h = Math.min(1, (lift + .55) * 3);
        p(0, 0, z, 15, 29, 9 * h, gray);
        p(0, -13, z + 6 * h, 14, 14, 9 * h, hair);
        p(0, -20, z + 9 * h, 10, 7, 5 * h, straw);
        p(0, -23, z + 13 * h, 5, 3, 3 * h, ink);
        for (const k of [-1, 1]) {
          p(
            k * 10,
            -3,
            z + 3 * h,
            13,
            6,
            3 * h,
            ink,
            k * (.65 + .46 * sin(phase * 4)),
          );
          p(k * 4, 16, z, 6, 10, 4 * h, ink, k * .45);
          p(k * 4, -16, z + 15 * h, 2, 2, 2 * h, white);
        }
      }
    }
  }
  // Paddleboarders off the island beaches.
  for (let i = 0; i < 4; i++) {
    const y = 700 + 400 * i;
    if (!near(y)) continue;
    const a = time * .31 + i;
    // A drummer and dancer between the bungalow verandas.
    const cx = i % 2 ? 450 : 150;
    const beat = time * (4 + i * .41) + i;
    const drummer = pose(cx - 23, y + 12, .5, .85);
    person(drummer, red, straw);
    drummer(0, -12, 0, 15, 13, 11, wood);
    drummer(0, -12, 11, 16, 14, 2, cream);
    for (const k of [-1, 1]) {
      drummer(5 * k, -10, 16 + 3 * k * sin(beat), 3, 13, 3, honey);
    }
    const dancer = pose(
      cx + 11 + 7 * sin(beat * .5),
      y + 6,
      .5 * cos(beat * .5),
      .85,
    );
    person(dancer, aqua, hair, 3 * sin(beat));
    dancer(0, 0, 4, 17, 13, 5, green);
    dancer(5, -3, 24, 6, 6, 3, red);
    wave(dancer, beat * .5, aqua);
    const p = pose(
      (i % 2 ? 450 : 150) + 148 * cos(a),
      y + 169 * sin(a),
      atan2(-148 * sin(a), -169 * cos(a)),
    );
    p(0, 0, 0, 15, 44, 3, aqua);
    p(0, -17, 3, 15, 6, 1, white);
    person(p, red, straw);
    p(10, 7 * sin(time * 4), 1, 3, 4, 19, wood);
    p(10, 7 * sin(time * 4), 0, 6, 8, 3, blue);
  }
  // Life along the route.
  // Neighbors tending flowers in the front gardens.
  for (
    const [x, y] of [[225, 2350], [375, 2350], [75, 2500], [525, 2650], [
      225,
      2950,
    ], [375, 3100]]
  ) {
    if (!near(y)) continue;
    const t = time * .85 + x;
    const p = pose(x + 22 * sin(t), y - 42, 0);
    person(p, green, straw, 2 * sin(7 * t));
    p(8, -6, 9, 8, 8, 7, blue);
    p(8, -12, 12, 3, 9, 3, blue);
    for (let j = 0; j < 3; j++) {
      const age = (time * 2 + j / 3) % 1;
      p(8, -16 - age * 4, 13 - 11 * age, 2, 2, 2, ice);
    }
    const bed = pose(x, y - 60, 0);
    for (let j = -2; j <= 2; j++) {
      bed(j * 12, 0, 0, 10, 8, 4, green);
      bed(j * 12, 0, 4, 6, 6, 4, j % 2 ? red : straw);
    }
  }
  // Farm families scatter grain and the hens peck at it.
  for (
    const [x, y] of [[85, 3360], [464, 3300], [125, 3520], [553, 3810], [
      515,
      4110,
    ], [164, 4340]]
  ) {
    if (!near(y)) continue;
    const t = time * 1.7 + x;
    const p = pose(x - 22, y - 34, 0);
    person(p, blue, straw);
    p(0, 0, 21, 19, 16, 2, straw);
    wave(p, t, red);
    for (let j = 0; j < 3; j++) {
      const f = (time + j * .31) % 1;
      p(8 + (j - 1) * 18 * f, -5 - 22 * f, 13 * (1 - f), 2, 2, 2, straw);
      const hen = pose(
        x - 38 + j * 17 + 4 * sin(t + j),
        y - 65 + 5 * cos(t + j),
        PI + .4 * sin(t + j),
      );
      const peck = 4 * Math.max(0, sin(t * 3 + j));
      hen(0, 0, 2, 9, 12, 7, cream);
      hen(0, -6, 6 - peck, 7, 7, 6, white);
      hen(0, -6, 12 - peck, 3, 6, 3, red);
      hen(0, -11, 7 - peck, 4, 4, 2, honey);
    }
  }
  // Lakeside anglers with creels and bobbing floats.
  for (const [x, y, k] of [[561, 4680, -1], [63, 5470, 1]]) {
    if (!near(y)) continue;
    const r = k === 1 ? 98 : 119;
    for (const j of [-1, 1]) {
      const p = pose(x + k * (r + 21), y + 35 * j, -k * PI / 2);
      person(p, j > 0 ? green : blue, straw);
      p(14, 0, 0, 10, 11, 9, honey);
      p(6, -24, 13, 3, 41, 3, wood);
      p(6, -44, 1, 1, 1, 13, cream);
      p(6, -44, 1 + sin(time * 4 + j), 6, 6, 4, red);
    }
  }
  // Dog walkers on the city sidewalks.
  for (let i = 0; i < 4; i++) {
    const a = time * .52 + i, y = 2380 + i * 215 + 72 * sin(a);
    if (!near(y)) continue;
    const x = i % 2 ? 134 : 316;
    person(pose(x, y, cos(a) > 0 ? PI : 0), green, red, 3 * sin(time * 7));
    animal(
      pose(x + 12, y + 18 * cos(a), cos(a) > 0 ? PI : 0, .44),
      honey,
      hair,
      3 * sin(time * 9),
    );
  }
  for (const [x, y] of [[147, 3400], [452, 3750], [212, 4300]]) {
    if (!near(y)) continue;
    const p = pose(x, y, 0);
    person(p, green, straw);
    p(9, 0, 0, 3, 3, 28, wood);
    for (let j = 0; j < 4; j++) {
      const a = time * .26 + j * PI / 2;
      const sheep = pose(
        x + 38 * cos(a),
        y + 27 * sin(a),
        atan2(-38 * sin(a), -27 * cos(a)),
        .61,
      );
      animal(sheep, cream, ink, 2 * sin(time * 5));
      sheep(0, -18, 18, 14, 13, 4, gray);
    }
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      const phase = time * .17 - j * .27;
      const y = 4600 + i * 417 + 145 * sin(phase);
      if (!near(y)) continue;
      const a = (y - 3175) * .007;
      const p = pose(
        300 + 24 * cos(phase) + 85 * sin(a),
        y,
        atan2(
          -24 * sin(phase) + .595 * cos(a) * 145 * cos(phase),
          -145 * cos(phase),
        ),
      );
      person(p, j % 2 ? red : aqua, straw, 3 * sin(time * 7 + j));
      p(0, 6, 7, 12, 7, 12, blue);
      p(9, 0, 0, 2, 2, 20, wood);
    }
  }
  const [london, paris, ny, rome] = cityStarts;
  // Umbrellas bob on the way past Westminster.
  if (near(london + 282)) {
    for (let j = 0; j < 3; j++) {
      const a = time * .55 + j * .33;
      const p = pose(
        210 + 112 * sin(a),
        london + 282 + j * 17,
        cos(a) > 0 ? PI / 2 : -PI / 2,
      );
      person(p, ink, gray, 3 * sin(a * 12));
      const h = 28 + sin(a * 12);
      p(8, 0, 10, 2, 2, h - 10, wood);
      for (let k = -2; k <= 2; k++) {
        p(
          8 + k * 5,
          0,
          h - 2 * Math.abs(k),
          5,
          26 - 4 * Math.abs(k),
          4,
          [red, blue, straw][j],
        );
      }
    }
  }
  // A Parisian baker sets baguettes out beside the arch.
  if (near(paris + 1128)) {
    const baker = pose(387, paris + 1128, 0);
    person(baker, white, cream);
    baker(0, 0, 24, 14, 13, 6, white);
    baker(0, -17, 0, 45, 15, 12, wood);
    baker(0, -17, 12, 47, 17, 2, cream);
    for (let i = -2; i <= 2; i++) baker(i * 8, -17, 14, 5, 17, 4, straw, .32);
    const customer = pose(396 + 17 * sin(time), paris + 1091, PI);
    person(customer, blue, red, 2 * sin(6 * time));
    customer(8, -6, 11, 5, 23, 5, straw, .5);
  }
  // A pickup game in Central Park.
  if (near(ny + 1036)) {
    const a = time * 2.4;
    for (const k of [-1, 1]) {
      const player = pose(150 + 48 * k, ny + 1036 + 8 * cos(a), -k * PI / 2);
      person(player, k > 0 ? blue : red, white, 3 * sin(a * 3));
      wave(player, a + k * PI / 2, white);
    }
    const ball = pose(150 + 40 * sin(a), ny + 1036 + 8 * cos(a), a);
    ball(0, 0, 13 + 18 * cos(a) ** 2, 10, 10, 10, 28);
    ball(0, 0, 23 + 18 * cos(a) ** 2, 2, 10, 1, ink);
  }
  // A pizza maker tosses dough outside the Pantheon.
  if (near(rome + 1030)) {
    const chef = pose(181, rome + 1030, 0);
    person(chef, white, white);
    chef(0, 0, 24, 15, 14, 6, cream);
    chef(0, 0, 12, 14, 10, 3, red);
    const f = (time * .73) % 1;
    chef(0, -11, 16 + 142 * f * (1 - f), 22, 17, 3, straw, time * 5);
    chef(0, -11, 19 + 142 * f * (1 - f), 17, 22, 2, cream, time * 5);
    const crowd = pose(217, rome + 1026, -PI / 2);
    person(crowd, green, straw);
    wave(crowd, time * 3, green);
  }
  if (near(london + 1150)) {
    for (let j = 0; j < 4; j++) {
      const a = time * .32 - j * .28;
      const p = pose(
        363 + 108 * cos(a),
        london + 1150 + 85 * sin(a),
        atan2(-108 * sin(a), -85 * cos(a)),
      );
      person(p, red, ink, 4 * sin(time * 8 + j));
      p(0, 0, 24, 13, 12, 9, ink);
    }
  }
  if (near(paris + 410)) {
    for (const k of [-1, 1]) {
      const p = pose(230 + k * 71, paris + 410 + k * 132, k * .53);
      person(p, blue, red);
      p(0, -18, 0, 4, 4, 27, wood);
      p(0, -18, 10, 23, 6, 18, cream);
      p(0, -18, 28, 15, 5, 1, aqua);
      p(8, -10 + 4 * sin(time * 4), 16, 2, 14, 2, wood);
    }
  }
  if (near(ny + 1130)) {
    const cart = pose(165, ny + 1096, 0);
    person(cart, red, white);
    cart(0, -15, 2, 32, 15, 11, gray);
    cart(0, -15, 13, 3, 3, 21, ink);
    for (let j = -2; j <= 2; j++) {
      cart(j * 8, -15, 32 - Math.abs(j) * 2, 8, 26, 4, j % 2 ? red : straw);
    }
    for (let j = 0; j < 3; j++) {
      const a = time * .65 + j * 2;
      person(
        pose(
          150 + 75 * sin(a),
          ny + 1130 + j * 10,
          cos(a) > 0 ? PI / 2 : -PI / 2,
        ),
        [green, aqua, red][j],
        white,
        4 * sin(time * 10 + j),
      );
    }
  }
  if (near(rome + 430)) {
    for (let j = 0; j < 5; j++) {
      const a = time * .27 + j * 1.26;
      const p = pose(
        300 + 147 * cos(a),
        rome + 430 + 122 * sin(a),
        atan2(-147 * sin(a), -122 * cos(a)),
      );
      person(p, j % 2 ? blue : red, cream, 3 * sin(time * 8 + j));
      p(0, -7, 11, 10, 5, 6, ink);
      p(0, -10, 12, 5, 3, 4, ice);
    }
  }
  return new Float32Array(data);
}
