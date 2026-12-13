import { type Crash, displacement } from "./crashes.ts";
import { farmerPose, stats } from "./waves.ts";
import type { Game } from "./game.ts";
const ink = 0,
  slate = 1,
  white = 2,
  red = 3,
  gold = 4,
  green = 5,
  cyan = 6,
  cream = 7,
  orange = 8,
  violet = 9,
  skin = 10,
  olive = 12,
  army = 13;
// The extra material bank carries descent progress in the fractional part.
// The shader closes the gap to the shadow and puts wrecks behind live craft.
function debris(data: number[], c: Crash) {
  const age = c.age - c.duration;
  const piece = (
    x: number,
    y: number,
    w: number,
    d: number,
    angle: number,
    spin: number,
    color: number,
    z = 1,
  ) => {
    data.push(c.x + x, c.y + y, angle, spin, 0, 0, z, color + 16.9, w, d, 4, 0);
  };
  // Torn panels tumble out during the fall, followed by a radial impact burst.
  for (let i = 0; i < (c.duration ? 18 : 5); i++) {
    const early = c.duration > 0 && i < 9;
    const release = early ? .08 + i * .092 : 1;
    const life = c.age - c.duration * release;
    if (life < 0) continue;
    const a = i * 2.4 + c.phase;
    const f = Math.min(1, life / (.46 + i % 4 * .09));
    const r = (early ? 16 : 0) +
      (1 - (1 - f) ** 2) * (35 + i % 5 * 14) * c.size;
    const lift = 4 * f * (1 - f);
    const origin = displacement(c, release);
    const x = c.originX + origin.x - c.x + Math.cos(a) * r;
    const y = c.originY + origin.y - c.y + Math.sin(a) * r + 23 * f - lift * 27;
    piece(
      x,
      y,
      (13 - i % 5) * c.size,
      5 + i % 4,
      a + f * 7,
      f * 12,
      i % 3 === 0 && f < 1 ? orange : i % 2 ? ink : slate,
      4 + lift * 43,
    );
  }
  if (age < 0) return;
  const h = c.heading;
  if (c.size < .7) {
    const s = c.size;
    const hull = c.kind === "boat" || c.kind === "kayak";
    const rotor = c.kind === "scout" || c.kind === "wasp";
    piece(0, 0, 38 * s, 48 * s, h, .12, ink, 1);
    piece(0, 0, 24 * s, 39 * s, h, -.36, slate, 5);
    for (const k of [-1, 1]) {
      piece(
        k * 16 * s * Math.cos(h),
        -k * 16 * s * Math.sin(h),
        8 * s,
        (hull ? 48 : 32) * s,
        h + k * .28,
        0,
        ink,
        6,
      );
    }
    if (rotor) piece(0, 0, 64 * s, 5 * s, h + .48, .1, slate, 9);
    piece(2, 0, 12 * s, 16 * s, h, .24, ink, 10);
    piece(
      -3,
      1,
      7 * s,
      10 * s,
      h,
      0,
      Math.sin(age * 7 + c.phase) > .2 ? orange : red,
      14,
    );
    return;
  }
  const water = c.kind === "boat" || c.kind === "cutter";
  const width = c.size * (c.airborne ? 34 : 39);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    piece(
      16 * Math.cos(a),
      17 * Math.sin(a),
      width,
      22,
      a,
      0,
      c.floating ? slate : ink,
      -9,
    );
  }
  // Orient the remaining landmarks of each silhouette along its final heading.
  const remnant = (
    u: number,
    v: number,
    w: number,
    d: number,
    a: number,
    color: number,
    z: number,
  ) => {
    piece(
      u * Math.cos(h) - v * Math.sin(h),
      -u * Math.sin(h) - v * Math.cos(h),
      w,
      d,
      h + a,
      .15,
      color,
      z,
    );
  };
  const sides = [-1, 1];
  if (c.kind === "balloon") {
    // Collapsed cloth with alternating scorched panels, ropes and basket.
    for (let i = -4; i <= 4; i++) {
      const len = 48 - i * i * 2;
      remnant(
        i * 6,
        6 + 4 * Math.sin(i * 2),
        8,
        len,
        i * .08,
        i % 2 ? ink : c.lane?.slot === 1 ? violet : red,
        4 + Math.cos(i),
      );
    }
    for (const k of sides) remnant(6 * k, -18, 2, 26, -k * .27, slate, 8);
    remnant(1, -33, 22, 14, .25, ink, 8);
    remnant(1, -33, 16, 9, .25, 11, 11);
  } else if (c.kind === "airship") {
    // Exposed ribs of the airship's broken frame.
    remnant(0, 0, 21, 78, .07, ink, 5);
    for (let j = -3; j <= 3; j++) {
      const width = 52 - 3 * j * j;
      remnant(3 * Math.sin(j), j * 10, width, 4, j * .06, slate, 8);
      if (Math.abs(j) === 2) {
        remnant(-6, j * 10, width * .61, 7, j * .06, red, 10);
      }
    }
    remnant(12, 38, 31, 11, -.4, ink, 7);
  } else if (c.kind === "gunship" || c.kind === "tandem") {
    const twin = c.kind === "tandem";
    remnant(0, 0, 25, twin ? 68 : 47, .1, army, 6);
    remnant(0, -17, 19, 15, -.13, ink, 9);
    if (!twin) remnant(-7, 32, 8, 42, .38, slate, 7);
    for (const v of twin ? [-21, 21] : [0]) {
      remnant(0, v, 75, 5, v * .021 + .28, slate, 10);
      remnant(3, v, 5, 46, v * .021 + .55, ink, 11);
      remnant(0, v, 10, 10, .25, olive, 13);
    }
  } else if (water) {
    for (const k of sides) {
      remnant(16 * k, 0, 11, 63, k * .16, ink, 6);
      remnant(16 * k, 14, 8, 22, k * .16, slate, 8);
    }
    remnant(0, 5, 38, 20, .18, slate, 9);
    remnant(3, 8, 22, 11, .18, ink, 12);
  } else if (c.kind === "harvester") {
    remnant(0, 0, 30, 39, -.12, slate, 6);
    for (const k of sides) remnant(k * 18, 2, 10, 27, k * .16, ink, 8);
    remnant(-4, -24, 65, 12, .18, ink, 8);
    for (let i = -3; i <= 3; i++) {
      remnant(i * 9 - 4, -23 + i * 1.6, 4, 14, .17, i % 2 ? 11 : slate, 10);
    }
  } else {
    remnant(0, 0, 15, 51, .13, slate, 6);
    remnant(-4, 21, 25, 9, .32, ink, 9);
    for (const k of sides) {
      remnant(k * 20, 4 * k, 31, 12, k * .46, ink, 8);
      remnant(
        k * 27,
        7 * k,
        11,
        8,
        k * .46,
        c.kind === "skiPlane" ? slate : red,
        11,
      );
    }
    remnant(0, -6, 11, 15, .12, ink, 10);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    piece(
      10 * Math.cos(a),
      11 * Math.sin(a),
      7,
      3,
      a,
      0,
      Math.sin(c.age * 9 + i + c.phase) > 0 ? gold : red,
      15,
    );
  }
}

export function waveModels(g: Game) {
  const data: number[] = [];
  for (const e of [...g.enemies, ...g.crashes]) {
    const falling = "duration" in e ? e as Crash : undefined;
    if (falling) {
      debris(data, falling);
      if (falling.age >= falling.duration) continue;
    }
    const t = falling ? falling.age / falling.duration : 0;
    const descent = falling?.airborne ? t * t : 0;
    const scale = 1 - .47 * descent;
    if (!e.lane || e.y < -95 || Math.abs(e.x - g.cameraX - 300) > 440) continue;
    const part = (
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      spin = 0,
      yaw = e.heading,
    ) => {
      const envelope = e.kind === "balloon" && y >= 0;
      const size = envelope ? 1 + t * (.95 + .06 * Math.sin(t * 24)) : scale;
      if (t > .4 && Math.abs(x) > 28 && !envelope) return;
      if (t > .7 && Math.abs(x) > 19 && !envelope) return;
      const paint = e.flash > 0 && color !== ink ? white : color;
      data.push(
        e.x,
        e.y,
        yaw,
        e.roll ?? 0,
        x * size,
        y * scale + (envelope ? 15 * t : e.kind === "balloon" ? -27 * t : 0),
        z * size,
        falling ? paint + 16 + .9 * descent : paint,
        w * size,
        d * size,
        h * size,
        spin,
      );
    };
    const sides = [-1, 1];
    const rider = (color: number) => {
      part(0, 5, 13, 16, 21, 10, color);
      part(0, 1, 21, 14, 15, 10, ink);
      part(0, 3, 26, 13, 10, 4, color);
      part(0, -5, 24, 11, 4, 4, cyan);
      for (const side of sides) part(side * 10, -2, 14, 5, 14, 6, color);
    };
    switch (e.lane.kind) {
      case "drone": {
        // Four counter-rotating pods, striped arms and a pulsing central eye.
        const lift = 3 + 1.4 * Math.sin(g.time * 5);
        const eye = Math.sin(g.time * 12) > .2 ? white : cyan;
        for (const side of sides) {
          for (const end of sides) {
            const x = side * 23, y = end * 18;
            part(x * .55, y * .55, lift, 23, 7, 6, ink, side * end * .66);
            part(x * .55, y * .55, lift + 3, 18, 4, 3, gold, side * end * .66);
            part(x, y, lift + 3, 18, 16, 7, ink);
            part(x, y, lift + 7, 14, 12, 3, violet);
            const spin = side * end * g.time * 26;
            part(x, y, lift + 10, 25, 4, 2, slate, spin);
            part(x, y, lift + 10, 4, 25, 2, white, spin);
            part(x, y, lift + 12, 6, 6, 3, cyan);
          }
        }
        part(0, 0, lift + 3, 31, 25, 13, ink);
        part(0, 0, lift + 10, 26, 21, 6, violet);
        part(0, 0, lift + 14, 20, 14, 4, ink);
        part(0, 0, lift + 17, 14, 8, 3, eye);
        part(0, 0, lift + 19, 5, 6, 2, white);
        part(0, -14, lift + 4, 10, 9, 7, ink);
        part(0, -18, lift + 7, 8, 4, 4, red);
        break;
      }
      case "scout":
      case "wasp":
      case "gunship":
      case "tandem": {
        const big = e.kind === "gunship" || e.kind === "tandem";
        const slot = e.lane.slot;
        const twin = e.kind === "tandem", wasp = e.kind === "wasp";
        const paint = twin ? olive : big ? army : wasp ? gold : red;
        const scale = twin ? 1.08 : big ? 1 : wasp ? .59 : .51;
        const piece = (
          x: number,
          y: number,
          z: number,
          w: number,
          d: number,
          h: number,
          color: number,
          rotation = 0,
        ) => {
          const c = Math.cos(rotation), s = Math.sin(rotation);
          part(
            (x * c + y * s) * scale,
            (-x * s + y * c) * scale,
            z * scale,
            w * scale,
            d * scale,
            h * scale,
            color,
            0,
            e.heading + rotation,
          );
        };
        // The cabin follows the target while the rotors turn about their own hubs.
        const rotor = (y: number, z: number, r: number, direction: number) => {
          const a = (g.time * (big ? 15 : 23) + slot) * direction;
          for (let blade = 0; blade < (big ? 2 : 1); blade++) {
            const spin = a + blade * Math.PI / 2;
            const stick = (u: number, len: number, color: number) => {
              piece(
                u * Math.cos(spin),
                y + u * Math.sin(spin),
                z,
                len,
                4,
                2,
                color,
                spin,
              );
            };
            stick(0, 2 * r, ink);
            for (const s of sides) stick(s * (r + 5), 10, big ? gold : white);
          }
          piece(0, y, z + 2, 9, 9, 4, slate);
          piece(0, y, z + 5, 5, 5, 3, gold);
        };
        const bob = 1.7 * Math.sin(g.time * 6 + e.lane.slot);
        piece(0, 0, 5, 39, twin ? 82 : 55, 19, ink);
        piece(0, 0, 12, 34, twin ? 76 : 50, 15, paint);
        const nose = twin ? -34 : -22;
        piece(0, nose, 9, 30, 21, 15, ink);
        piece(0, nose, 17, 25, 14, 6, cyan);
        piece(0, nose, 21, 4, 15, 3, ink);
        piece(-7, nose + 3, 21, 7, 3, 3, white);
        for (const s of sides) {
          piece(s * 20, 0, 2, 4, 46, 4, slate);
          if (big || wasp) {
            piece(s * 24, 1, 7, 26, 12, 7, ink);
            piece(s * 31, 0, 11, 12, twin ? 50 : 28, 11, paint);
            piece(s * 31, twin ? -22 : -10, 17, 10, 8, 3, orange);
          }
          if (big) {
            piece(s * 10, 10, 20, 9, 20, 8, olive);
            piece(s * 10, 17, 24, 8, 6, 4, ink);
          }
        }
        if (twin) {
          piece(0, 32, 18, 28, 12, 5, orange);
          rotor(-29, 29 + bob, 45, 1);
          rotor(31, 35 + bob, 45, -1);
        } else {
          piece(0, 39, 7, 11, 42, 9, ink);
          piece(0, 39, 12, 7, 42, 6, paint);
          piece(0, 53, 13, 30, 7, 4, paint);
          piece(0, 59, 17, 22, 4, 4, white, g.time * 27);
          piece(0, 59, 20, 6, 6, 4, red);
          rotor(0, 29 + bob, wasp ? 45 : 50, 1);
        }
        break;
      }
      case "jeep": {
        part(0, 0, 3, 42, 63, 12, ink);
        part(0, 0, 10, 37, 58, 9, green);
        for (const side of sides) {
          for (const y of [-18, 18]) part(side * 21, y, 6, 9, 18, 13, ink);
          part(side * 13, -29, 13, 7, 6, 5, gold);
          part(side * 16, 8, 18, 3, 30, 10, slate);
        }
        part(0, -11, 18, 33, 5, 8, cyan);
        part(0, 6, 15, 29, 25, 3, ink);
        part(0, 26, 18, 16, 13, 6, ink);
        part(0, 26, 22, 7, 6, 3, slate);
        part(0, -20, 16, 10, 4, 3, white);
        part(0, -20, 16, 4, 11, 3, white);
        rider(red);
        break;
      }
      case "bike":
      case "snowmobile": {
        const sled = e.kind === "snowmobile";
        part(0, 0, 4, 12, 55, 11, ink);
        part(0, 1, 10, sled ? 24 : 15, 35, 9, sled ? orange : red);
        part(0, -14, 14, 28, 4, 6, ink);
        part(0, -20, 14, 9, 8, 7, gold);
        if (sled) {
          for (const side of sides) {
            part(side * 14, -16, 3, 6, 38, 5, slate);
            part(side * 14, -23, 6, 4, 24, 3, cyan);
          }
          part(0, 21, 3, 20, 16, 7, ink);
        }
        rider(sled ? red : gold);
        break;
      }
      case "kayak": {
        for (let j = -4; j <= 4; j++) {
          const w = 23 - Math.abs(j) * 4;
          part(0, j * 8, 0, w, 9, 6, ink);
          part(0, j * 8, 4, w - 4, 8, 4, orange);
        }
        part(0, 0, 7, 16, 26, 5, slate);
        rider(red);
        const stroke = e.heading + .74 * Math.sin(g.time * 6 + e.lane.slot);
        part(0, -6, 19, 62, 3, 3, cream, 0, stroke);
        for (const side of sides) {
          part(side * 29, -6, 19, 13, 7, 3, gold, 0, stroke);
        }
        break;
      }
      case "cutter": {
        part(0, 3, 0, 46, 74, 10, ink);
        part(0, 3, 6, 40, 69, 7, red);
        for (let i = 0; i < 3; i++) {
          part(0, -33 - i * 5, 5, 36 - i * 10, 6, 9, red);
        }
        part(0, 4, 12, 30, 51, 7, white);
        part(0, 9, 18, 26, 25, 10, slate);
        part(0, 5, 23, 23, 11, 5, cyan);
        part(0, 11, 26, 18, 9, 5, orange);
        part(0, -13, 18, 13, 12, 7, ink);
        for (const side of sides) part(side * 17, 24, 14, 5, 16, 5, gold);
        break;
      }
      case "skiPlane":
      case "prop": {
        part(0, -4, 0, 82, 19, 6, ink);
        part(0, -4, 0, 76, 14, 8, e.kind === "skiPlane" ? white : red);
        if (e.kind === "skiPlane") {
          for (const side of sides) {
            part(side * 16, 0, -9, 8, 71, 6, ink);
            part(side * 16, 0, -5, 6, 68, 3, cyan);
            part(side * 16, -31, -2, 6, 10, 4, orange);
            part(side * 16, 10, 0, 3, 8, 14, slate);
          }
        }
        part(0, 23, 0, 38, 10, 5, ink);
        part(0, 23, 0, 33, 6, 7, gold);
        for (const s of sides) {
          part(s * 29, -4, 0, 6, 14, 9, cream);
          part(s * 38, -4, 0, 6, 11, 8, gold);
        }
        part(0, 3, 0, 14, 55, 15, ink);
        part(0, 4, 0, 10, 50, 17, red);
        part(0, 4, 9, 9, 15, 5, ink);
        part(0, 4, 12, 6, 10, 3, cyan);
        part(0, 24, 8, 5, 15, 13, red);
        part(0, -25, 0, 16, 9, 16, gold);
        part(0, -32, 0, 44, 3, 4, ink, g.time * 38);
        part(0, -34, 0, 9, 6, 9, white);
        break;
      }
      case "jet": {
        for (const s of sides) {
          for (let j = 0; j < 5; j++) {
            part(s * (9 + j * 5), j * 5 - 3, 0, 6, 24 - j * 2, 5, ink);
            part(
              s * (9 + j * 5),
              j * 5 - 3,
              3,
              5,
              19 - j * 2,
              3,
              j >= 3 ? red : slate,
            );
          }
          part(s * 10, 18, 2, 9, 25, 10, ink);
          part(s * 10, 20, 9, 5, 18, 11, red);
          part(s * 10, 34, 1, 6, 10 + Math.sin(g.time * 45) * 5, 4, cyan);
        }
        part(0, 0, 0, 16, 60, 12, ink);
        part(0, -3, 6, 12, 53, 6, white);
        part(0, -31, 1, 7, 14, 7, red);
        part(0, -10, 10, 8, 20, 5, cyan);
        break;
      }
      case "tractor":
      case "harvester": {
        const combine = e.kind === "harvester", paint = combine ? gold : green;
        part(0, 0, 3, 36, 52, 10, ink);
        part(0, 0, 10, 30, 48, 11, paint);
        part(0, -17, 17, 19, 14, 5, slate);
        for (const s of sides) {
          for (const y of [-15, 15]) {
            part(s * 19, y, 5, 11, y > 0 ? 24 : 16, 15, ink);
            for (let i = -1; i <= 1; i++) {
              part(s * 19, y + i * 6, 13, 10, 3, 3, slate);
            }
          }
        }
        if (combine) {
          part(0, -31, 4, 78, 14, 10, ink);
          part(0, -30, 10, 75, 6, 5, red);
          for (let i = -4; i <= 4; i++) {
            part(
              i * 8,
              -36 + Math.sin(g.time * 23 + i) * 2,
              8,
              4,
              14,
              5,
              cream,
            );
          }
        }
        // The driver's arms, head and launcher turn together on the cab.
        const { angle } = farmerPose(e, g);
        const recoil = Math.max(
          0,
          1 - (stats[e.lane.kind].reload - e.delay) / .22,
        );
        const crew = (
          x: number,
          y: number,
          z: number,
          w: number,
          d: number,
          h: number,
          c: number,
        ) => part(x, y + recoil * 4, z, w, d, h, c, 0, angle);
        part(0, 6, 18, 32, 26, 7, ink);
        crew(-4, 2, 24, 26, 21, 10, red);
        crew(-4, -3, 29, 18, 12, 4, slate);
        for (const side of sides) {
          crew(-4 + side * 6, -10, 23, 7, 11, 7, slate);
          crew(-4 + side * 6, -15, 24, 8, 6, 6, ink);
        }
        crew(-6, 3, 33, 19, 17, 12, skin);
        crew(-6, -5, 38, 16, 5, 4, ink);
        for (const side of sides) {
          crew(-6 + side * 5, -1, 40, 8, 7, 4, white);
          crew(-6 + side * 5, -2, 43, 4, 4, 2, ink);
        }
        crew(-6, 10, 42, 29, 10, 4, orange);
        crew(-6, 12, 46, 19, 10, 6, gold);
        crew(-6, 7, 47, 18, 3, 2, red);
        crew(13, -7, 32, 12, 42, 10, ink);
        crew(13, -8, 38, 8, 38, 5, green);
        crew(13, -28, 36, 14, 8, 13, slate);
        crew(13, -31, 42, 12, 4, 3, orange);
        crew(13, 11, 37, 13, 5, 8, gold);
        crew(5, -10, 32, 17, 6, 6, red);
        crew(18, 1, 29, 7, 18, 7, red);
        crew(16, -4, 39, 7, 6, 6, skin);
        crew(10, -16, 40, 8, 6, 5, skin);
        if (recoil > .5) crew(13, -37, 37, 10, 13, 8, gold);
        break;
      }
      case "airship": {
        for (const s of sides) {
          part(s * 23, 34, 0, 28, 18, 7, ink);
          part(s * 25, 34, 4, 19, 13, 4, red);
          part(s * 31, -7, 0, 12, 27, 12, ink);
          part(s * 31, -7, 7, 8, 19, 5, gold);
          part(s * 31, 10, 0, 24, 3, 3, white, g.time * 32);
        }
        for (let j = -6; j <= 6; j++) {
          const r = Math.sqrt(1 - (j / 6.5) ** 2);
          part(0, j * 8, 0, 58 * r, 9, 42 * r, ink);
          part(0, j * 8, 1, 53 * r, 9, 45 * r, Math.abs(j) === 4 ? red : cream);
          part(
            19 * r,
            j * 8,
            22 * r,
            10 * r,
            9,
            4,
            Math.abs(j) === 4 ? red : 11,
          );
          part(-8 * r, j * 8, 21 * r, 7 * r, 9, 4, white);
        }
        part(0, 37, 17, 6, 26, 14, red);
        part(0, 0, 24, 19, 19, 4, red);
        part(0, 0, 27, 6, 13, 3, gold);
        break;
      }
      case "balloon": {
        for (const s of sides) part(s * 10, -29, 0, 3, 26, 4, ink);
        part(0, -40, 0, 22, 16, 11, ink);
        part(0, -40, 6, 17, 11, 6, orange);
        for (let j = -4; j <= 4; j++) {
          const r = Math.sqrt(1 - (j / 4.5) ** 2);
          part(j * 6, 5, 0, 7, 61 * r, 39 * r, ink);
          part(
            j * 6,
            5,
            2,
            6,
            56 * r,
            41 * r,
            j % 2 === 0
              ? (j >= 2 ? 11 : cream)
              : e.lane.slot === 1
              ? violet
              : red,
          );
        }
        part(0, 5, 24, 13, 13, 5, ink);
        part(0, 5, 27, 9, 9, 4, gold);
        break;
      }
    }
  }
  return new Float32Array(data);
}

export const waveShader = `
fn bankPart(p:vec3f,a:f32)->vec3f{
 return vec3f(p.x*cos(a)+p.z*sin(a),p.y,p.z*cos(a)-p.x*sin(a));
}
@vertex fn wave(@builtin(vertex_index) i:u32,@location(0) motion:vec4f,
 @location(1) piece:vec4f,@location(2) size:vec4f)->Out{
 let idx=i%36u;
 let v=bankPart(piece.xyz+bankPart((cube(idx)-.5)*size.xyz,size.w),motion.w);
 let yaw=motion.z;
 let xy=mat2x2f(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*v.xy;
 var p=motion.xy+xy*vec2f(1.,-1.)-vec2f(camera.y,0.);
 let colors=array<vec3f,14>(vec3f(.045,.04,.11),vec3f(.25,.32,.46),vec3f(1.),vec3f(1.,.12,.08),vec3f(1.,.83,.11),vec3f(.19,.75,.19),vec3f(.12,.92,1.),vec3f(1.,.89,.62),vec3f(1.,.45,.05),vec3f(.61,.26,.92),vec3f(1.,.65,.38),vec3f(.65,.44,.31),vec3f(.59,.64,.26),vec3f(.25,.42,.21));
 let normals=array<vec3f,6>(vec3f(0,-1,0),vec3f(0,1,0),vec3f(-1,0,0),vec3f(1,0,0),vec3f(0,0,1),vec3f(0,0,-1));
 let normal=bankPart(normals[idx/6u],motion.w+size.w);
 let sun=dot(normal,vec3f(-.42,.38,.8));
 let falling=piece.w>=16.;
 let descent=select(0.,fract(piece.w)/.9,falling);
 var color=vec4f(colors[u32(piece.w)%16u]*select(select(.42,.71,sun>0.),1.,sun>.5),1.);
 if(piece.w>=32.){
   let pt=motion.xy+vec2f(v.x-.23*v.z,-v.y-.42*v.z);
   return Out(vec4f((pt-vec2f(300.,450.))*vec2f(1./300.,-1./450.),.055-v.z*.0006,1.),color);
 }
 var depth=.185+.21*descent-v.z*.001;
 if(i>=36u){
 p+=vec2f(15.,20.)*(1.-descent);
 depth=.32+.15*descent;
 color=vec4f(.015,.02,.11,.36);
 }
 return Out(vec4f((p-vec2f(300.,450.))*camera.z*vec2f(1./300.,-1./450.),depth,1.),color);
}
`;
