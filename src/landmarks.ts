import { cityStarts } from "./tour.ts";
type Point3 = [number, number, number];
const iron = 0x343247,
  brass = 0xf3b747,
  linen = 0xffedc6,
  stone = 0xd8b883,
  slate = 0x40516a,
  teal = 0x369ba3,
  white = 0xfff9ec,
  brick = 0xbf6246,
  green = 0x499053,
  blue = 0x338ccc;
const tau = Math.PI * 2;
export function landmarks(city: number) {
  const data: number[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color: number,
    yaw = 0,
    pitch = 0,
  ) {
    data.push(
      x,
      cityStarts[city] + y,
      z + h / 2,
      yaw,
      w,
      d,
      h,
      pitch,
      (color >> 16) / 255,
      ((color >> 8) & 255) / 255,
      (color & 255) / 255,
      0,
    );
  }
  function beam(a: Point3, b: Point3, width: number, color: number) {
    const [x, y, z] = a, dx = b[0] - x, dy = b[1] - y, dz = b[2] - z;
    box(
      x + dx / 2,
      y + dy / 2,
      z + dz / 2 - width / 2,
      Math.hypot(dx, dy, dz),
      width,
      width,
      color,
      Math.atan2(dy, dx),
      Math.atan2(dz, Math.hypot(dx, dy)),
    );
  }
  function ring(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    h: number,
    w: number,
    color: number,
    n = 40,
  ) {
    for (let j = 0; j < n; j++) {
      const a = tau * j / n;
      box(
        x + rx * Math.cos(a),
        y + ry * Math.sin(a),
        z,
        Math.hypot(rx * Math.sin(a), ry * Math.cos(a)) * tau / n + 1,
        w,
        h,
        color,
        Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)),
      );
    }
  }
  function tree(x: number, y: number) {
    box(x, y, 0, 5, 5, 9, iron);
    box(x, y, 7, 18, 18, 13, green, .35);
    box(x, y, 19, 12, 12, 5, 0x83b952, .35);
  }
  const sides = [-1, 1];
  // Reserve generous sight lines around each landmark.
  const plazas = [
    [[205, 385, 206, 115], [365, 1170, 179, 175]],
    [[230, 410, 148, 240], [400, 1200, 169, 169], [105, 1070, 126, 139]],
    [[150, 1180, 125, 245], [412, 1060, 116, 137]],
    [[300, 430, 204, 182], [210, 1150, 122, 157], [388, 1375, 196, 38]],
  ][city];
  for (let col = -2; col < 8; col++) {
    for (let row = 1; row < 15; row++) {
      const x = 50 + 100 * col, y = 50 + 100 * row;
      const river = city === 3
        ? 800 - 60 * Math.sin((x - 300) * .012)
        : 800 + 48 * Math.sin((x - 300) * .009);
      if (
        city === 2
          ? y < 700 || (x === 450 && y === 750)
          : Math.abs(y - river) < 152 ||
            (Math.abs(x - 300) < 90 && Math.abs(y - 800) < 210)
      ) continue;
      if (
        plazas.some(([a, b, w, h]) =>
          Math.abs(x - a) < w + 35 && Math.abs(y - b) < h + 35
        )
      ) continue;
      const n = (col * 43 + row * 17 + row * col * 5 + 500) % 29;
      if (n % 6 === 0) {
        for (let j = -1; j <= 1; j++) {
          tree(x + j * 21, y + Math.sin(j * 3 + n) * 17);
        }
        continue;
      }
      const height = city === 2 ? 42 + n * 3 : 15 + n % 5 * 4;
      const roof = [[brick, slate, 0x82534a], [slate, 0x627381, 0x546883], [
        0x7596aa,
        0x4e7188,
        0x98aabb,
      ], [0xd66b46, 0xc26b44, 0xe28c54]][city][n % 3];
      for (const s of sides) {
        const u = x + s * 17;
        const h = height + (s === 1 ? n % 4 * 4 : 0);
        const depth = 44 + n % 4 * 6;
        box(u, y, 0, 29, depth, h, city === 2 ? slate : stone);
        box(u, y, h, 32, depth + 2, 4, roof);
        box(u, y, h + 4, 19, depth - 14, 4, roof);
        box(u + 6, y + 12, h + 8, 7, 9, 6, linen);
        if (city === 2) {
          for (let z = 6; z < h; z += 12) {
            box(u, y - depth * .5, z, 24, 2, 5, 0x73adbd);
          }
        } else {
          for (const k of sides) {
            box(u + 7 * k, y - depth * .5, h * .3, 6, 2, 9, slate);
          }
        }
      }
    }
  }
  if (city !== 0) {
    const y = city === 2 ? 450 : 800;
    const x = city === 2 ? 450 : 300;
    const length = city === 2 ? 600 : 350;
    box(x, y, 3, 54, length, 5, slate);
    for (const s of sides) {
      box(x + s * 25, y, 8, 4, length, 4, linen);
      if (city === 2) {
        for (const v of sides) {
          const mast = y + v * 110;
          box(x + s * 25, mast, 0, 15, 20, 75, brick);
          beam([x + s * 25, mast, 75], [x + s * 25, y + v * 272, 12], 4, iron);
          beam([x + s * 25, mast, 75], [x + s * 25, y, 32], 4, iron);
        }
      }
    }
  }
  // Westminster, Tower Bridge and the London Eye.
  if (city === 0) {
    for (let i = 0; i < 6; i++) {
      const x = 135 + i * 45;
      box(x, 400, 0, 43, 75, 36, stone);
      box(x, 400, 36, 44, 66, 9, slate);
      for (const s of sides) box(x + 17 * s, 366, 0, 7, 10, 53, linen);
    }
    const x = 205, y = 340;
    box(x, y, 0, 47, 47, 112, stone);
    for (const s of sides) {
      for (const v of sides) box(x + s * 22, y + v * 22, 0, 6, 6, 157, linen);
    }
    box(x, y, 111, 56, 56, 44, iron);
    box(x, y, 155, 58, 58, 6, brass);
    for (let i = 0; i < 8; i++) {
      box(x, y, 161 + i * 6, 50 - 6 * i, 50 - 6 * i, 6, i % 3 ? slate : brass);
    }
    box(x, y, 209, 4, 4, 13, brass);
    for (let j = -18; j <= 18; j += 2) {
      box(x, y - 29, 132 + j, 2 * Math.sqrt(361 - j * j), 2, 2.1, white);
    }
    for (let j = 0; j < 24; j++) {
      const a = j * tau / 24;

      box(x + 19 * Math.cos(a), y - 31, 132 + 18 * Math.sin(a), 3, 3, 3, brass);
    }
    beam([205, 307, 132], [205, 307, 147], 3, iron);
    beam([205, 307, 132], [218, 307, 128], 3, iron);
    for (const v of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        box(205 + v * 14, 316, 9 + 19 * j, 5, 2, 14, iron);
      }
    }
    // Suspension bridge with twin Gothic portals.
    box(300, 800, 5, 69, 354, 9, slate);
    for (const s of sides) {
      const x = 300 + 32 * s;
      box(x, 800, 14, 5, 354, 6, blue);
      for (const v of sides) {
        const y = 800 + v * 65;
        box(x, y, 0, 30, 45, 78, linen);
        box(x, y, 78, 33, 46, 5, blue);
        for (let j = 0; j < 5; j++) {
          box(x, y, 83 + j * 6, 30 - 6 * j, 40 - 8 * j, 6, slate);
        }
        box(x, y, 113, 3, 3, 12, brass);
        beam([x, y, 73], [x, 800 + v * 171, 16], 5, blue);
        for (let k = 1; k < 7; k++) {
          box(x, y + v * k * 15, 15, 2, 2, 58 - k * 8, white);
        }
      }
      box(x, 800, 65, 9, 130, 9, blue);
    }
    for (const v of sides) {
      for (const s of sides) {
        const y = 800 + 65 * v, x = 300 + 32 * s;
        for (let j = 0; j < 4; j++) {
          box(x, y - 23, 18 + 14 * j, 8, 3, 10, slate);
        }
      }
    }
    for (const y of [735, 865]) box(300, y, 55, 69, 20, 13, stone);
    const wheel = (
      a: number,
    ): Point3 => [365 + 104 * Math.cos(a), 1170, 118 + 104 * Math.sin(a)];
    for (let j = 0; j < 32; j++) {
      const a = tau * j / 32;
      beam(wheel(a), wheel(a + tau / 32), 5, white);
      const [x, y, z] = wheel(a);
      if (j % 2 === 0) {
        beam([365, 1170, 118], wheel(a), 1.6, white);
        box(x, y, z - 6, 14, 16, 12, blue);
      }
    }
    for (const s of sides) {
      beam([365 + 45 * s, 1140, 0], [365, 1170, 118], 9, white);
    }
  }
  if (city === 1) {
    // Eiffel Tower: four splayed legs, crossed lattice and observation decks.
    const levels = [[0, 81], [61, 44], [100, 24], [157, 11], [222, 4]];
    for (let j = 1; j < levels.length; j++) {
      const [z, a] = levels[j - 1], [top, b] = levels[j];
      for (const s of sides) {
        for (const v of sides) {
          const p: Point3 = [230 + s * a, 410 + v * a, z],
            q: Point3 = [230 + s * b, 410 + v * b, top];
          beam(p, q, j === 1 ? 13 : 8, iron);
          if (j > 1) {
            beam(p, [230 - s * b, q[1], top], 3, 0x875339);
            beam(p, [q[0], 410 - v * b, top], 3, 0x875339);
          }
        }
      }
      if (j < 3) {
        box(230, 410, top, 2 * b + 22, 2 * b + 22, 8, iron);
        box(230, 410, top + 7, 2 * b + 20, 2 * b + 20, 3, brass);
      }
    }
    for (const s of sides) {
      for (let j = 0; j < 12; j++) {
        const arc = (
          a: number,
        ): Point3 => [
          230 + 66 * Math.cos(a),
          410 + s * (81 - 31 * Math.sin(a)),
          51 * Math.sin(a),
        ];
        beam(arc(j * Math.PI / 12), arc((j + 1) * Math.PI / 12), 6, iron);
      }
    }
    box(230, 410, 222, 18, 18, 6, brass);
    box(230, 410, 228, 4, 4, 19, iron);
    for (let i = 0; i < 12; i++) {
      for (const s of sides) tree(230 + s * 111, 236 + i * 32);
    }
    // Arc de Triomphe and Louvre glass pyramid.
    ring(400, 1200, 0, 92, 92, 2, 14, linen);
    for (const s of sides) {
      box(400 + 40 * s, 1200, 0, 32, 56, 71, linen);
      box(400 + 40 * s, 1171, 10, 21, 3, 37, stone);
    }
    for (const s of sides) {
      for (let k = 0; k < 4; k++) {
        box(400 + s * (23 - 4 * k), 1200, 51 + 5 * k, 5, 56, 19 - 5 * k, linen);
      }
    }
    box(400, 1200, 69, 116, 60, 27, linen);
    box(400, 1200, 96, 124, 66, 5, stone);
    for (let i = -4; i <= 4; i++) box(400 + 12 * i, 1169, 80, 7, 3, 9, stone);
    box(400, 1200, 101, 107, 52, 4, linen);
    for (let i = 0; i < 8; i++) {
      const w = 106 - 13 * i;
      box(105, 1070, i * 8, w, w, 8, teal);
      box(105, 1070, i * 8 + 7, w, w, 1, white);
    }
    for (const s of sides) box(105 + s * 85, 1070, 0, 35, 194, 26, stone);
    box(105, 1160, 0, 170, 33, 26, stone);
  }
  if (city === 2) {
    // Liberty's stepped pedestal, robe, crown, tablet and torch.
    const x = 208, y = 394;
    for (let j = 0; j < 4; j++) {
      box(x, y, j * 12, 94 - j * 15, 94 - j * 15, 12, j % 2 ? stone : linen);
    }
    for (let j = 0; j < 10; j++) {
      box(
        x,
        y,
        48 + j * 8,
        54 - j * 2,
        43 - j * 2,
        8,
        j % 2 ? 0x389789 : 0x53ac98,
      );
    }
    box(x, y, 128, 27, 28, 28, 0x73c7ac);
    box(x, y - 15, 147, 30, 3, 5, teal);
    for (const s of sides) box(x + 6 * s, y - 15, 139, 4, 2, 3, iron);
    beam([188, 374, 64], [226, 381, 113], 6, 0x73c7ac);
    for (let j = 0; j < 7; j++) {
      const a = j * Math.PI / 6;
      beam(
        [x, y, 151],
        [x + 37 * Math.cos(a), y + 24 * Math.sin(a), 167],
        4,
        teal,
      );
    }
    beam([190, y, 111], [172, y, 178], 15, 0x66bfa4);
    box(172, y, 177, 11, 11, 21, iron);
    box(172, y, 195, 22, 22, 7, brass);
    box(172, y, 202, 16, 14, 16, 0xff9322);
    beam([172, y, 214], [166, y, 230], 8, brass);
    beam([226, y, 109], [239, 379, 87], 16, teal);
    box(236, 377, 91, 19, 13, 33, 0x98cdb5, .3);
    // Empire State Building and Central Park.
    for (
      const [z, w, h] of [
        [0, 116, 37],
        [37, 87, 36],
        [73, 63, 82],
        [155, 44, 23],
        [178, 26, 21],
        [199, 14, 19],
        [218, 5, 23],
      ]
    ) {
      box(412, 1060, z, w, w * .78, h, linen);
      if (w > 30) {
        for (let k = -2; k <= 2; k++) {
          box(412 + k * w * .16, 1060 - w * .39, z, 4, 3, h - 3, slate);
        }
      }
    }
    for (let j = 0; j < 18; j++) {
      for (const s of sides) tree(150 + s * 84, 992 + j * 22);
    }
  }
  if (city === 3) {
    // Colosseum: arena, terraced seating and broken upper arcade.
    const x = 300, y = 430;
    for (let k = 0; k < 6; k++) {
      ring(x, y, k * 4, 66 + k * 9, 42 + k * 7, 5, 10, k % 2 ? stone : linen);
    }
    for (let k = 0; k < 3; k++) {
      const n = k === 2 ? 22 : 36;
      for (let j = 0; j < n; j++) {
        const a = tau * j / 36;
        const u = x + 126 * Math.cos(a), v = y + 94 * Math.sin(a);
        box(u, v, k * 18, 9, 12, 16, linen, a);
        box(u, v, k * 18 + 15, 14, 24, 4, stone, a);
      }
    }
    for (const s of sides) {
      for (let j = 0; j < 8; j++) tree(300 + 155 * s, 266 + j * 44);
    }
    // Pantheon dome, oculus and portico.
    for (let j = 0; j < 10; j++) {
      ring(210, 1180, 4 + j * 5, 70 - j * 6, 70 - j * 6, 7, 11, 0xafa998, 28);
    }
    box(210, 1180, 39, 21, 21, 6, iron);
    for (let i = 0; i < 8; i++) box(158 + i * 15, 1088, 0, 8, 8, 37, linen);
    box(210, 1100, 37, 122, 54, 8, brick);
    for (let j = 0; j < 10; j++) {
      const x = 204 + j * 40;
      box(x, 1375, 0, 12, 22, 71, stone);
      box(x, 1375, 68, 41, 24, 9, brick);
      if (j < 9) {
        for (const v of sides) {
          beam([x + 20, 1375, 69], [x + 20 + 16 * v, 1375, 47], 8, stone);
        }
      }
    }
  }
  return new Float32Array(data);
}
