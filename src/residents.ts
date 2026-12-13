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
