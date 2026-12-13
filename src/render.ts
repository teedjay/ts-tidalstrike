import { cloudCount, snowCount } from "./weather.ts";
import { createScreenEffects } from "./tsunami.ts";
import { arcadeText } from "./arcade.ts";
import { recoveryOpacity, robotPose } from "./loadout.ts";
import { rounds } from "./projectiles.ts";
import { residents } from "./residents.ts";
import { landmarks } from "./landmarks.ts";
import { cityLength, cityStarts, tourStart } from "./tour.ts";
import { fishJumps, flightTime } from "./lakes.ts";
import { settlements } from "./expedition.ts";
import { islandLife } from "./islands.ts";
import { waveModels } from "./wave_models.ts";
import { fighterBlocks } from "./fighter.ts";
import { enemyBlocks } from "./enemies.ts";
import { cityBlocks } from "./city.ts";
import { feel, type Game, isRound } from "./game.ts";
import { pipelines } from "./shader.ts";
export async function renderer(canvas: HTMLCanvasElement) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) {
    throw Error("WebGPU unavailable. Try a recent browser on localhost.");
  }
  const device = await adapter.requestDevice(),
    ctx = canvas.getContext("webgpu")!,
    format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: "opaque" });
  return createScene(device, format, canvas, () => ctx.getCurrentTexture());
}
export async function createScene(
  device: GPUDevice,
  format: GPUTextureFormat,
  canvas: { width: number; height: number },
  target: () => GPUTexture,
) {
  const [sea, models, city, mountains, fighter, wave, monument, sky] =
    await pipelines(
      device,
      format,
    );
  const frame = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const camera = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const surge = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const skyGroup = device.createBindGroup({
    layout: sky.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frame } }, {
      binding: 1,
      resource: { buffer: camera },
    }],
  });
  const screenEffects = await createScreenEffects(
    device,
    format,
    canvas,
    surge,
    camera,
  );
  const uniforms = (pipeline: GPURenderPipeline) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 3, resource: { buffer: surge } }, {
        binding: 0,
        resource: { buffer: frame },
      }, {
        binding: 1,
        resource: { buffer: camera },
      }],
    });
  const waveBuffer = device.createBuffer({
    size: 262144,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const letters = device.createBuffer({
    size: 65536,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const waveCamera = device.createBindGroup({
    layout: wave.getBindGroupLayout(0),
    entries: [{ binding: 1, resource: { buffer: camera } }],
  });
  const sceneryBuffer = device.createBuffer({
    size: 65536,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const units = device.createBuffer({
    size: 65536,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  const group = uniforms(sea),
    buildings = uniforms(city),
    terrain = uniforms(mountains);
  const parts = fighterBlocks();
  const hull = device.createBuffer({
    size: parts.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  device.queue.writeBuffer(hull, 0, parts);
  const pose = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  const flight = device.createBindGroup({
    layout: fighter.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frame } }, {
      binding: 2,
      resource: { buffer: pose },
    }],
  });
  const metroCamera = uniforms(monument);
  const districts = cityStarts.map((start, i) => {
    const data = landmarks(i);
    const buffer = device.createBuffer({
      size: data.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(buffer, 0, data);
    return { start, buffer, count: data.length / 12 };
  });
  const blocks = cityBlocks();
  const instances = device.createBuffer({
    size: blocks.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  device.queue.writeBuffer(instances, 0, blocks);
  const depth = device.createTexture({
    size: [canvas.width, canvas.height],
    format: "depth24plus",
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  }).createView();
  const data = new Float32Array(393216), packed = new Uint32Array(data.buffer);
  const buffer = device.createBuffer({
    size: data.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
  });
  let zoom = 1, offset = 0, index = 0, x = 0, y = 0, sx = 1, sy = 1, angle = 0;
  function set(a: number, b: number, w = 1, h = w, r = 0) {
    x = a - offset;
    y = b;
    sx = w;
    sy = h;
    angle = r;
  }
  function poly(rgb: number, ...points: number[]) {
    const rgba = ((rgb & 255) << 16) | (rgb & 65280) | ((rgb >> 16) & 255) |
      ((rgb > 0xffffff ? rgb >>> 24 : 255) << 24);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    function vertex(i: number) {
      const u = points[i] * sx, v = points[i + 1] * sy;
      data[index++] = 300 + (x - 300 + cos * u - sin * v) * zoom;
      data[index++] = 450 + (y - 450 + sin * u + cos * v) * zoom;
      packed[index++] = rgba;
    }
    for (let i = 2; i < points.length - 2; i += 2) {
      vertex(0);
      vertex(i);
      vertex(i + 2);
    }
  }
  function box(c: number, w: number, h: number, dx = 0, dy = 0) {
    poly(c, dx - w, dy - h, dx + w, dy - h, dx + w, dy + h, dx - w, dy + h);
  }
  function gem(c: number, w: number, h = w) {
    poly(c, 0, -h, w, 0, 0, h, -w, 0);
  }
  function puff(color: number, r: number) {
    const b = .42 * r;
    poly(color, -b, -r, b, -r, r, -b, r, b, b, r, -b, r, -r, b, -r, -b);
  }
  function tint(rgb: number, alpha: number) {
    return (rgb |
      (Math.max(1, Math.min(255, Math.round(alpha * 255))) << 24)) >>> 0;
  }
  function splash(x: number, y: number, age: number, scale: number) {
    if (age < 0 || age > 1) return;
    for (const delay of [0, .19]) {
      const t = age - delay;
      if (t <= 0) continue;
      const r = scale * (4 + t * 29);
      set(x, y, 1, .58);
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10, b = a + Math.PI / 10;
        const u = Math.cos(a),
          v = Math.sin(a),
          s = Math.cos(b),
          q = Math.sin(b);
        const inner = r - 1.8 * (1 - t);
        poly(
          tint(0xbaffff, .82 * (1 - age)),
          u * r,
          v * r,
          s * r,
          q * r,
          s * inner,
          q * inner,
          u * inner,
          v * inner,
        );
      }
    }
    if (age < .43) {
      const t = age / .43;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, r = (13 + i * 2) * scale * t;
        set(
          x + Math.cos(a) * r,
          y + Math.sin(a) * r * .47 - 62 * t * (1 - t) * scale,
        );
        gem(tint(0xebffff, 1 - t), 1.8, 3.3);
      }
    }
  }
  const circle = Array.from(
    { length: 16 },
    (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)],
  ).flat();
  const smokeColors = [
    [0x19182e, 0x625976, 0xb9afbc],
    [0x16151a, 0x312e32, 0x696264],
    [0x56372c, 0x876054, 0xdbab80],
    [0x414957, 0x778599, 0xd6e3e6],
  ];
  const white = 0xf2fcff, orange = 0xff5926;
  const lettering = [
    "1110 0110 1001 0111 1",
    "1001 1001 1101 1000 1",
    "1110 1111 1111 1011 1",
    "1001 1001 1011 1001 0",
    "1110 1001 1001 0111 1",
  ];
  function bang(cx: number, cy: number, age: number) {
    // Smoke stays at the bumper while the caption springs out above it.
    for (let i = 0; i < 5; i++) {
      const f = (age - i * .078) / .93;
      if (f < 0 || f > 1) continue;
      set(cx + Math.sin(i * 7.7) * f * 24, cy - 33 * f);
      puff(tint(0x303049, .64 * (1 - f)), 6 + 9 * f);
      puff(tint(0xfff4d9, .9 * (1 - f)), 4 + 8 * f);
    }
    if (age > .87) return;
    const scale = (1 + .3 * Math.sin(age * 21) * Math.exp(-6 * age)) *
      Math.min(1, (.87 - age) * 6);
    const top = cy - 22 - age * 23;
    for (
      const [color, size] of [[0x28132d, 1], [0xf13b21, .91], [0xffda28, .75]]
    ) {
      set(cx, top, size * scale, size * scale, -.13);
      for (let j = 0; j < 14; j++) {
        const a = j * Math.PI / 7, b = (j + 1) * Math.PI / 7;
        const tip = (a + b) * .5, r = j % 2 ? 1 : 1.21;
        poly(
          color,
          0,
          0,
          43 * Math.cos(a),
          22 * Math.sin(a),
          60 * r * Math.cos(tip),
          37 * r * Math.sin(tip),
          43 * Math.cos(b),
          22 * Math.sin(b),
        );
      }
    }
    set(cx, top, scale, scale, -.13);
    for (let row = 0; row < lettering.length; row++) {
      for (let col = 0; col < lettering[row].length; col++) {
        if (lettering[row][col] === "1") {
          box(
            0x261128,
            1.86,
            2.12,
            (col - 10) * 3.6 + (2 - row) * .6,
            (row - 2) * 4,
          );
        }
      }
    }
  }
  let previousTime = 0;
  return (g: Game, shakeEnabled = true) => {
    index = 0;
    offset = g.cameraX;
    const progress = g.loopTime ? 1 - g.loopTime / feel.loop : 0;
    const pitch = progress * Math.PI * 2;
    const lift = (1 - Math.cos(pitch)) * .5;
    zoom = 1 - .16 * lift;
    const visible = g.hp > 0;
    const flash = g.shield > 0 && Math.ceil(g.shield * 10) % 2 === 0 ? 1 : 0;
    const entry = 2 * Math.max(0, 1 - g.time / feel.intro) ** 2;
    const bank = .54 * g.vx / feel.speed + .32 * Math.sin(pitch);
    // Pull the camera back around the midpoint of the playfield. Ease the
    // loop toward center at the edges so the enlarged ship stays on screen.
    const cx = 300 + (g.x - offset - 300) * zoom * (1 - .19 * lift);
    const cy = 450 + (g.y - 450) * zoom * (1 - .22 * lift) -
      Math.sin(pitch) * Math.min(86, g.y * .65, (900 - g.y) * .65);
    const scale = (1 + entry) / (1 - .6 * lift);
    device.queue.writeBuffer(
      pose,
      0,
      new Float32Array([cx, cy, pitch, bank, scale, flash, 0, 0]),
    );
    for (const p of g.effects.particles) {
      if (p.kind === "dust" || p.kind === "powder") {
        const t = p.life / p.total;
        set(p.x, p.y);
        puff(
          tint(p.kind === "dust" ? 0xffecaa : white, .68 * t),
          p.size * (1.55 - t),
        );
        continue;
      }
      if (p.kind !== "foam" || Math.abs(p.x - offset - 300) > 395) continue;
      const t = p.life / p.total;
      set(p.x, p.y, 1, 1, Math.atan2(p.vy, p.vx));
      gem(tint(0x52e3ff, t * .36), p.size * 2.4, p.size * 1.7);
      gem(tint(0xf4ffff, t * .91), p.size * 1.6, p.size * .72);
    }
    for (const jump of fishJumps(g.distance, g.time, g.lakeSeed)) {
      const { x, y, dir, age } = jump;
      splash(x, y, age, .62);
      if (age < flightTime) {
        const t = age / flightTime, arc = 4 * t * (1 - t);
        const px = x + dir * 46 * t;
        set(px, y);
        gem(0x62042b43, 10, 3);
        const scale = .72 + .45 * arc;
        set(
          px,
          y - 35 * arc,
          dir * scale,
          scale,
          dir * Math.atan2(140 * (2 * t - 1), 46),
        );
        poly(0xffab35, -5, 0, -14, -6, -14, 6);
        gem(0x05334f, 11, 6);
        poly(0x34dcd6, -9, 0, 0, -5, 9, -2, 10, 1, 0, 4);
        poly(white, -6, 1, 9, 1, 1, 5);
        poly(0xffb22d, -5, -3, -4, -8, 2, -4);
        box(0x082840, 1.3, 1.3, 5, -1);
      }
      splash(x + dir * 46, y, age - flightTime, 1);
    }
    // Waterline rings sit behind the floating hulls.
    for (const c of g.crashes) {
      const age = c.age - c.duration;
      if (age < 0 || Math.abs(c.x - offset - 300) > 430) continue;
      if (c.floating) {
        const phase = age * (.54 + .17 * c.haze);
        for (let j = 0; j < 2; j++) {
          const f = (phase + j * .5) % 1;
          const r = (30 + f * 54) * c.size;
          set(c.x, c.y, 1, .72);
          for (let i = 0; i < 26; i++) {
            const a = i * Math.PI / 13, b = a + .22;
            const u = r + 1.4 * Math.sin(3 * a + age * 2);
            const v = u + 3.5 * (1 - f);
            poly(
              tint(0xc2ffff, (1 - f) * (.72 + .23 * Math.cos(i * 3 + c.phase))),
              u * Math.cos(a),
              u * Math.sin(a),
              u * Math.cos(b),
              u * Math.sin(b),
              v * Math.cos(b),
              v * Math.sin(b),
              v * Math.cos(a),
              v * Math.sin(a),
            );
          }
        }
      }
    }
    const surfaceCount = index / 3;
    if (visible) {
      const span = 1 - .22 * lift;
      const chord = Math.cos(pitch);
      const shadow = 0x001428 | ((Math.round(82 - 47 * lift)) << 24);
      set(
        g.x + 15 + 34 * lift,
        g.y + 22 + 24 * lift - 36 * Math.sin(pitch),
        span * Math.cos(bank),
        span,
      );
      // Flatten the silhouette as the nose pitches through vertical.
      const length = .27 + .73 * Math.abs(chord);
      box(shadow, 9, 24 * length);
      box(shadow, 5, 7 * length, 0, -31 * chord);
      for (const side of [-1, 1]) {
        box(shadow, 6, 21 * length, 15 * side, 6 * chord);
        for (let i = 0; i < 3; i++) {
          box(
            shadow,
            3,
            (13 - i * 2) * length,
            (24 + i * 6) * side,
            (6 + i * 4) * chord,
          );
        }
      }
    }
    const waveParts = waveModels(g);
    if (waveParts.length) device.queue.writeBuffer(waveBuffer, 0, waveParts);
    const scenery = g.distance > 5600
      ? settlements(g.distance, g.time)
      : islandLife(g.distance, g.time);
    const locals = residents(
      g.distance,
      g.time,
      g.trafficSeed,
      (x, y, age) => {
        const screenY = g.distance - y;
        bang(x, screenY, age);
        if (
          age < Math.min(.12, g.time - previousTime) &&
          Math.abs(x - offset - 300) < 300 && screenY > 0 && screenY < 900
        ) {
          g.sound("bumper");
        }
      },
    );
    previousTime = g.time;
    if (locals.length) {
      device.queue.writeBuffer(sceneryBuffer, scenery.byteLength, locals);
    }
    if (scenery.length) device.queue.writeBuffer(sceneryBuffer, 0, scenery);
    const enemies = enemyBlocks(g);
    if (g.loopTime > 0) {
      const age = feel.loop - g.loopTime;
      const fade = Math.min(1, g.loopTime * 5);
      const radius = feel.loopRadius;
      for (let j = 0; j < 112; j++) {
        const a = j * Math.PI / 56 + age * .9;
        set(g.x, g.y, 1, 1, a);
        box(tint(0x28ebff, fade * .17), 5, radius * .029, radius, 0);
        box(
          tint(j % 10 < 2 ? white : 0x61ffff, fade * .76),
          j % 10 === 0 ? 4 : 1.6,
          5,
          radius,
          0,
        );
      }
    }
    for (const c of g.crashes) {
      if (c.age < c.duration) continue;
      set(c.x, c.y);
      const pulse = .5 + .5 * Math.sin(c.phase + c.age * 6);
      puff(tint(0xff4700, .13 + .11 * pulse), c.size * (19 + 7 * pulse));
      puff(tint(0xff8c12, .36 + .26 * pulse), c.size * (6 + 4 * pulse));
    }
    if (enemies.length) device.queue.writeBuffer(units, 0, enemies);
    for (const p of g.effects.particles) {
      if (p.kind === "foam" || Math.abs(p.x - offset - 300) > 550) continue;
      const t = p.life / p.total;
      const r = p.size;
      set(p.x, p.y, 1, 1, Math.atan2(p.vy, p.vx));
      switch (p.kind) {
        case "dissolve": {
          const age = 1 - t;
          const size = r * (1 + age * 2);
          set(p.x, p.y, size);
          poly(tint(p.tone, .68 * t * t), ...circle);
          set(p.x, p.y, r * t);
          poly(tint(white, t), ...circle);
          for (let j = 0; j < 6; j++) {
            const a = j * Math.PI / 3 + age * 1.7 + p.x;
            const reach = r + age * (19 + 6 * (j % 2));
            set(p.x + reach * Math.cos(a), p.y + reach * Math.sin(a), 1, 1, a);
            gem(tint(j % 2 ? 0x5cffff : white, t), 6 * t, 2 * t);
          }
          break;
        }
        case "smoke": {
          const [shade, body, highlight] = smokeColors[p.tone];
          const size = r * (1.22 - t);
          puff(tint(shade, t * .92), size);
          puff(tint(body, t * .95), size * .83);
          set(p.x - size * .2, p.y - size * .35);
          puff(tint(highlight, t * .78), size * .44);
          break;
        }
        case "flash": {
          if (r > 180) {
            const radius = r * (1 - t * t);
            for (let j = 0; j < 32; j++) {
              set(p.x, p.y, 1, 1, j * Math.PI / 16);
              box(tint(0xffed91, .84 * t), 2 + 6 * t, radius * .1, radius, 0);
            }
            set(p.x, p.y);
          }
          for (let j = 0; j < 7; j++) {
            puff(
              tint(0xff7418, t * (.032 + .017 * j)),
              r * (1.4 - t * .74) * (1 - j * .105),
            );
          }
          for (let i = 0; i < 12; i++) {
            set(p.x, p.y, 1, 1, i * Math.PI / 6);
            const length = r * (1 - t * .65) * (i % 2 ? .8 : 1.3);
            poly(tint(0xffbe32, t), length * .5, -9, length, 0, length * .5, 9);
          }
          puff(tint(white, t), r * t * .72);
          break;
        }
        case "trail":
          puff(tint(0xff4306, t * .76), r * (.2 + t));
          puff(tint(0xffc348, t), r * t * .83);
          break;
        case "fire":
          puff(tint(0xff450d, t * .92), r * (1.3 - t * .5));
          puff(tint(0xffac16, t), r * .88);
          puff(tint(0xfff68a, t), r * t * .85);
          break;
        case "lava":
          puff(tint(0xff3200, t * .45), r * 2);
          puff(orange, r * t);
          puff(0xffee55, r * t * .64);
          break;
        case "spark":
          gem(tint(orange, t), r * 4, r);
          gem(tint(0xfffa95, t), r * 2, r * .58);
      }
    }
    // Keep tumbling wing panels and engine pods in front of their exhaust.
    for (const p of g.effects.particles) {
      if (p.kind !== "shard") continue;
      const age = p.total - p.life, r = p.size * Math.min(1, p.life * 3);
      set(p.x, p.y, r, r, Math.atan2(p.vy, p.vx));
      poly(0xff510c, -2.6 - .6 * Math.sin(age * 45), 0, 0, -.65, 0, .65);
      gem(0xffef76, 1.5, .45);
      set(
        p.x,
        p.y,
        r,
        r * (.35 + .65 * Math.abs(Math.cos(age * 7 + p.tone))),
        p.tone + age * (p.tone % 2 ? 9 : -12),
      );
      if (p.tone % 3) {
        poly(0x101833, -1.3, -.8, 1.3, .12, .8, .8, -1.3, .8);
        poly(0xe7f4ff, -1, -.52, 1, .24, .68, .58, -1, .58);
        box(p.tone % 2 ? 0xf33620 : 0x2566c2, .22, .35, -.64, .15);
      } else {
        box(0x121532, 1, .66);
        box(0x5378ae, .78, .44);
        box(0xc5faff, .58, .12, 0, -.22);
        box(0xff9822, .18, .44, -.82);
      }
    }
    for (const s of g.shots) {
      set(s.x, s.y, 1, 1, Math.atan2(s.vx, -s.vy));
      if (s.kind === "rock") {
        set(s.x, s.y, 1, 1, g.time * 4 + s.life);
        puff(0x36ff3c00, 40);
        puff(0x7aff6a00, 30);
        puff(0xff5312, 22);
        puff(0xffdf4b, 18);
        puff(0x401f35, 15);
        poly(0x9e4032, -13, -5, -4, -14, 8, -9, 1, -2);
        poly(0xff970d, -12, 7, -1, 0, 6, 1, 2, 4);
      } else if (isRound(s.kind)) {
        const { radius: r, rim, core, tail } = rounds[s.kind];
        const pulse = .5 + .5 * Math.sin(s.life * 13);
        const dir = Math.atan2(s.vx, -s.vy);
        const disk = (color: number, size: number, behind = 0) => {
          set(s.x - Math.sin(dir) * behind, s.y + Math.cos(dir) * behind, size);
          poly(color, ...circle);
        };
        for (let j = tail; j > 0; j--) {
          const f = 1 - j / (tail + 1);
          disk(tint(rim, .18 + .49 * f), r * (.32 + .58 * f), j * r * 1.08);
        }
        disk(tint(rim, .11), r * (2.55 + .45 * pulse));
        disk(tint(rim, .2), r * (1.95 + .21 * pulse));
        disk(tint(rim, .45), r * 1.42);
        if (s.kind === "frost" || s.kind === "plasma") {
          const f = (s.life * 2) % 1;
          const a = r * (1.15 + f * .94);
          for (let j = 0; j < 20; j++) {
            set(s.x, s.y, 1, 1, j * Math.PI / 10);
            box(tint(core, .82 * (1 - f)), .86, a * .165, a, 0);
          }
        }
        disk(0x451644, r + 1);
        disk(rim, r);
        disk(core, r * (.64 + .11 * pulse));
        disk(white, r * .4);
      } else if (s.kind === "bomb") {
        puff(0x66ffc337, 24);
        puff(0x16152b, 14);
        puff(0xff8d22, 11);
        puff(0x321d42, 8);
        gem(white, 4 + Math.sin(g.time * 25) * 2, 6);
      } else if (
        s.kind === "bullet" || s.kind === "bot" || s.kind === "seeker"
      ) {
        const color = s.kind === "bullet"
          ? 0xffda46
          : s.kind === "bot"
          ? 0x4affea
          : 0x78ff83;
        gem(tint(color, .37), 7, 17);
        box(color, 3.4, 7);
        box(white, 1.6, 5, 0, -2);
      } else if (s.kind === "beam") {
        gem(0x688b42ff, 13, 56);
        box(0xd470ff, 6, 36);
        box(0x72ffff, 4, 36);
        box(white, 2, 36);
      } else if (s.kind === "laser") {
        gem(0x6600faff, 6, 22);
        box(0x39ffff, 2, 11);
        box(white, 1, 9);
      } else {
        poly(orange, -5, 6, 0, 38, 5, 6);
        gem(white, 6, 16);
        box(orange, 4, 3);
      }
    }
    for (const p of g.sparks) {
      set(p.x, p.y);
      gem(p.life > .32 ? white : p.life > .15 ? 0xffc338 : orange, p.life * 10);
    }
    // Drops are painted above the blast so their symbols remain legible.
    for (const p of g.gear.drops) {
      const opacity = p.recovery ? recoveryOpacity(p.age) : 1;
      const ink = (rgb: number) => tint(rgb, opacity);
      const t = g.time + Math.max(0, g.deathTime);
      const y = p.y + 4 * Math.sin(t * 5 + p.x);
      const medal = p.kind === "medal";
      const color = medal
        ? 0xffca32
        : p.kind === "power"
        ? 0x61ff76
        : p.kind === "primary"
        ? 0x4cffff
        : 0xff87e9;
      const s = medal ? 12 : p.kind === "power" ? 14 : 18;
      set(p.x, y);
      puff(tint(color, opacity * (.24 + .08 * Math.sin(t * 9))), s * 1.55);
      if (medal) {
        set(p.x, y, .53 + .47 * Math.abs(Math.cos(t * 5 + p.x)), 1);
        puff(0x491832, 14);
        puff(0xff8a10, 12);
        puff(0xfff072, 10);
        puff(0xffaf09, 8);
        gem(ink(white), 4, 7);
      } else {
        puff(ink(0x141331), s + 2);
        puff(ink(color), s);
        puff(ink(0x092136), s - 3);
        if (p.kind === "power") {
          box(ink(color), 8, 2.5);
          box(ink(color), 2.5, 8);
        } else {
          const rows = p.kind === "primary"
            ? [30, 17, 30, 16, 16]
            : p.kind === "robot"
            ? [30, 17, 30, 18, 17]
            : [17, 27, 21, 17, 17];
          for (let i = 0; i < 5; i++) {
            for (let j = 0; j < 5; j++) {
              if (rows[i] & (16 >> j)) {
                box(ink(color), 1.9, 1.9, (j - 2) * 3.7, (i - 2) * 3.7);
              }
            }
          }
        }
      }
      const shine = Math.max(0, Math.cos(t * 6 + p.x));
      set(p.x + s * .68, y - s * .66, shine);
      gem(ink(white), 2, 10);
      gem(ink(white), 9, 2);
    }
    for (let i = 0; i < g.gear.robots; i++) {
      const r = robotPose(g, i);
      set(r.x, r.y, 1, 1, r.angle);
      puff(0x503affff, 20);
      box(0x11162b, 11, 10);
      for (const k of [-1, 1]) {
        box(0x1d4268, 5, 8, k * 11, 2);
        box(0xffab22, 3, 6, k * 12, 0);
        box(0x77fcff, 2, 3 + 2 * Math.sin(g.time * 28), k * 10, 10);
      }
      box(white, 9, 8);
      box(0x123251, 8, 4, 0, -3);
      box(0x3cffff, 5, 2, 0, -4);
      box(0x65afff, 4, 2, 0, 5);
    }
    if (g.deathTime >= 0) {
      set(offset + 300, 450);
      box(0x97041127, 380, 560);
    }
    device.queue.writeBuffer(
      frame,
      0,
      new Float32Array([g.distance, g.time, canvas.width, canvas.height]),
    );
    device.queue.writeBuffer(buffer, 0, data, 0, index);
    const bomb = g.loopTime ? undefined : g.bombWave;
    const waveProgress = bomb ? bomb.age / feel.bombDuration : progress;
    const shake = shakeEnabled && (g.loopTime || bomb)
      ? Math.min(1, waveProgress / .94)
      : 1;
    device.queue.writeBuffer(
      camera,
      0,
      new Float32Array([g.eyeX - offset, offset, zoom, shake]),
    );
    const sweeping = g.tsunamiTime > 0;
    const composite = sweeping || shake < 1;
    device.queue.writeBuffer(
      surge,
      0,
      new Float32Array(
        sweeping ? [offset, g.distance, g.tsunamiFront, -1] : [
          bomb?.x ?? g.x,
          g.distance - (bomb?.y ?? g.y),
          waveProgress,
          g.loopTime ? feel.loopRadius : bomb?.radius ?? 0,
        ],
      ),
    );
    const encoder = device.createCommandEncoder();
    const output = target().createView();
    const pass = encoder.beginRenderPass({
      depthStencilAttachment: {
        view: depth,
        depthClearValue: 1,
        depthLoadOp: "clear",
        depthStoreOp: "discard",
      },
      colorAttachments: [{
        view: composite ? screenEffects.view : output,
        loadOp: "clear",
        storeOp: "store",
      }],
    });
    pass.setPipeline(sea);
    pass.setBindGroup(0, group);
    pass.draw(sweeping || g.loopTime || bomb ? 96 * 144 * 6 : 3);
    if (g.distance > 3300 && g.distance < tourStart + 1100) {
      pass.setPipeline(mountains);
      pass.setBindGroup(0, terrain);
      pass.draw(54 * 58 * 6);
    }
    if (surfaceCount) {
      pass.setPipeline(models);
      pass.setVertexBuffer(0, buffer);
      pass.draw(surfaceCount);
    }
    pass.setPipeline(city);
    pass.setBindGroup(0, buildings);
    pass.setVertexBuffer(0, instances);
    pass.draw(60, blocks.length / 8);
    if (scenery.length || locals.length) {
      pass.setVertexBuffer(0, sceneryBuffer);
      pass.draw(60, (scenery.length + locals.length) / 8);
    }
    if (enemies.length) {
      pass.setVertexBuffer(0, units);
      pass.draw(60, enemies.length / 8);
    }
    for (const district of districts) {
      if (
        g.distance < district.start - 200 ||
        g.distance > district.start + cityLength + 1100
      ) continue;
      pass.setPipeline(monument);
      pass.setBindGroup(0, metroCamera);
      pass.setVertexBuffer(0, district.buffer);
      pass.draw(72, district.count);
    }
    if (waveParts.length) {
      pass.setPipeline(wave);
      pass.setBindGroup(0, waveCamera);
      pass.setVertexBuffer(0, waveBuffer);
      pass.draw(72, waveParts.length / 12);
    }
    pass.setPipeline(sky);
    pass.setBindGroup(0, skyGroup);
    const snow = g.distance > 7650 && g.distance < tourStart + 1050;
    pass.draw(6, cloudCount + (snow ? snowCount : 0));
    pass.setPipeline(models);
    pass.setVertexBuffer(0, buffer);
    pass.draw(index / 3 - surfaceCount, 1, surfaceCount);
    if (visible) {
      pass.setPipeline(fighter);
      pass.setBindGroup(0, flight);
      pass.setVertexBuffer(0, hull);
      pass.draw(36, parts.length / 8);
    }
    if (g.deathTime >= 0) {
      const text = arcadeText(g);
      device.queue.writeBuffer(letters, 0, text);
      pass.setPipeline(wave);
      pass.setBindGroup(0, waveCamera);
      pass.setVertexBuffer(0, letters);
      pass.draw(36, text.length / 12);
    }
    pass.end();
    if (composite) screenEffects.draw(encoder, output);
    device.queue.submit([encoder.finish()]);
  };
}
declare global {
  interface HTMLCanvasElement {
    getContext(id: "webgpu"): GPUCanvasContext | null;
  }
}
