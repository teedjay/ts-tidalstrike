import { pipelines } from "./src/shader.ts";
import { cloudCount, snowCount } from "./src/weather.ts";
import { cityStarts } from "./src/tour.ts";
import { createScene } from "./src/render.ts";
import { feel, Game } from "./src/game.ts";
Deno.test("City parallax, visible enemies and 3D loop projection", async () => {
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw Error("GPU unavailable");
  const device = await adapter.requestDevice();
  try {
    device.pushErrorScope("validation");
    const width = 384, height = 576, format = "bgra8unorm";
    const target = device.createTexture({
      size: [width, height],
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    });
    const draw = await createScene(
      device,
      format,
      { width, height },
      () => target,
    );
    const game = new Game();
    game.distance = 3140;
    game.enemies = [];
    // Keep the aircraft below the viewport to isolate the camera movement.
    const pixels = device.createBuffer({
      size: width * height * 4,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    });
    const capture = (x: number, shake = true) => {
      game.x = x;
      draw(game, shake);
      return readFrame();
    };
    const readFrame = async () => {
      const encoder = device.createCommandEncoder();
      encoder.copyTextureToBuffer({ texture: target }, {
        buffer: pixels,
        bytesPerRow: width * 4,
      }, [width, height]);
      device.queue.submit([encoder.finish()]);
      await pixels.mapAsync(GPUMapMode.READ);
      const values = new Uint32Array(pixels.getMappedRange()).slice();
      pixels.unmap();
      return values;
    };
    const left = await capture(180), right = await capture(420);
    for (
      const d of [
        950,
        1150,
        1550,
        1950,
        2350,
        2550,
        2760,
        3020,
        3700,
        3860,
        4080,
        4790,
        4870,
        5540,
        6540,
        6950,
        7530,
        8350,
        8650,
        9120,
        10400,
        10800,
        11800,
      ]
    ) {
      const stage = new Game(d);
      game.distance = d;
      game.enemies = stage.enemies;
      const units = await capture(300);
      game.enemies = [];
      const ground = await capture(300);
      if (units.filter((pixel, i) => pixel !== ground[i]).length < 150) {
        throw Error("Missing enemies at " + d);
      }
    }
    game.distance = 200;
    game.time = 3;
    game.y = 450;
    const silhouette = async (remaining: number) => {
      game.loopTime = remaining;
      game.hp = 5;
      const ship = await capture(300);
      game.hp = 0;
      const sea = await capture(300);
      return ship.filter((pixel, i) => pixel !== sea[i]).length;
    };
    const normal = await silhouette(0),
      inverted = await silhouette(feel.loop / 2);
    if (!normal || inverted < normal * 2) {
      throw Error("Fighter did not approach camera");
    }
    for (
      const [start, seconds] of [
        [0, 2.57],
        [0, 7.3],
        [0, 4.85],
        [1300, 4],
        [2480, 3.9],
        [3490, 3.9],
        [4470, 4.45],
        [6300, 4.4],
        [2220, 3.5],
        [3260, 4.2],
        [4410, 5.5],
        [4920, 6.4],
        [5980, 6],
        [7860, 6],
        [9780, 6],
      ]
    ) {
      const stage = new Game(start);
      stage.shield = 20;
      const input = new Set(seconds < 3 ? ["Space"] : []);
      for (let i = 0; i < seconds * 120; i++) stage.step(1 / 120, input);
      draw(stage);
    }
    for (const start of cityStarts) {
      for (const offset of [890, 1530]) {
        const scene = new Game(start + offset);
        scene.time = 4;
        scene.y = 700;
        draw(scene);
      }
    }
    // At matching zoom, well beyond the shockwave, only the initial kick
    // should shift the scenery. Re-rendering a paused loop must be stable.
    Object.assign(game, new Game(3100), {
      hp: 0,
      y: 450,
      time: 3,
      enemies: [],
    });
    const preBomb = await capture(300);
    game.bombWave = { x: 300, y: 225, age: .04, radius: 120 };
    const blast = await capture(300);
    for (const fraction of [.84, .96]) {
      game.bombWave.age = feel.bombDuration * fraction;
      const moving = await capture(300), fixed = await capture(300, false);
      const changes = moving.slice(-width * 70).filter((pixel, i) =>
        pixel !== fixed[fixed.length - width * 70 + i]
      ).length;
      if (fraction === .84 ? changes < width * 15 : changes !== 0) {
        throw Error("Bomb shake timing at " + fraction);
      }
    }
    game.bombWave = undefined;
    let shifted = 0;
    for (let i = preBomb.length - width * 70; i < preBomb.length; i++) {
      if (preBomb[i] !== blast[i]) shifted++;
    }
    if (shifted < width * 15) throw Error("Bomb did not shake distant scenery");
    game.loopTime = feel.loop - .06;
    const kick = await capture(300), paused = await capture(300);
    game.loopTime = .06;
    const settled = await capture(300);
    let moved = 0;
    for (let i = 0; i < kick.length; i++) {
      if (kick[i] !== paused[i]) throw Error("Shake advanced while paused");
      if (i < width * 70 && kick[i] !== settled[i]) moved++;
    }
    if (moved < width * 15) {
      throw Error("Loop kick did not move distant scenery");
    }
    for (const remaining of [.16, .04]) {
      game.loopTime = feel.loop * remaining;
      const moving = await capture(300), fixed = await capture(300, false);
      const changes = moving.slice(0, width * 70).filter((pixel, i) =>
        pixel !== fixed[i]
      ).length;
      if (remaining === .16 ? changes < width * 15 : changes !== 0) {
        throw Error("Loop shake timing at " + remaining);
      }
    }
    // Equal camera zoom, fixed clock, hidden ship. Only the traveling wave
    // should change the surface well inside the outer ring.
    for (const d of [200, 3800, 5400, 13200]) {
      Object.assign(game, new Game(d), { hp: 0, y: 450, time: 3, enemies: [] });
      game.loopTime = feel.loop * .58;
      const early = await capture(300, false);
      game.loopTime = feel.loop * .42;
      const late = await capture(300, false);
      let changed = 0;
      for (let i = 0; i < early.length; i++) {
        const r = Math.hypot(
          i % width - width / 2,
          Math.floor(i / width) - height / 2,
        );
        if (r > 35 && r < 105 && early[i] !== late[i]) changed++;
      }
      if (changed < 2500) throw Error("Ground wave missing at " + d);
    }
    // Hold the camera fixed and sample a small patch away from the shore.
    for (
      const [x, y] of [
        [300, 340],
        [75, 2950],
        [40, 3800],
        [561, 4680],
        [63, 5470],
        [80, 6300],
        [520, 6760],
        [300, 10500],
        [215, 13070],
        [133, 16750],
      ]
    ) {
      const g = new Game(y + 450);
      g.time = 3;
      g.y = 1080;
      g.enemies = [];
      Object.assign(game, g);
      const first = await capture(300);
      game.time += .71;
      const second = await capture(300);
      let changed = 0;
      for (let v = -5; v <= 5; v++) {
        for (let u = -5; u <= 5; u++) {
          const index = (height / 2 + v) * width + Math.round(x * width / 600) +
            u;
          if (first[index] !== second[index]) changed++;
        }
      }
      if (changed < 25) throw Error("Still water at " + x + ", " + y);
    }
    // Traffic regression
    // A visible bumper impact sounds once, even if the frame is drawn again.
    let bangs = 0;
    Object.assign(game, new Game(13000), {
      trafficSeed: .32,
      time: 14.5,
      enemies: [],
    });
    game.sound = () => {
      bangs++;
    };
    await capture(300);
    bangs = 0;
    for (let n = 1; n <= 6; n++) {
      game.time = 14.5 + n * .06;
      await capture(300);
    }
    const frozen = await capture(300);
    const repeated = await capture(300);
    if (bangs !== 1 || frozen.some((value, i) => value !== repeated[i])) {
      throw Error("Impact replayed or missing " + bangs);
    }
    // Verify actual extruded lettering and all three special effects.
    const demo = new Game(3700);
    demo.time = 3;
    demo.y = 700;
    demo.enemies = [];
    demo.gear.drops.push({ kind: "primary", x: 140, y: 352, age: 0 });
    demo.effects.explode({ x: 140, y: 352 });
    for (let secondary = 0; secondary < 3; secondary++) {
      demo.gear.secondary = secondary;
      demo.gear.primary = secondary + 1;
      demo.missile = 0;
      for (let i = 0; i < 100; i++) {
        demo.step(1 / 120, new Set(["Space", "KeyM"]));
      }
      draw(demo);
    }
    Object.assign(game, demo, { hp: 0, lives: 2, deathTime: .3 });
    game.effects.breakApart(game);
    for (let i = 0; i < 36; i++) game.effects.step(1 / 120, 0);
    const nine = await capture(300);
    game.deathTime = 1.3;
    const eight = await capture(300);
    game.lives = 0;
    const over = await capture(300);
    if (
      nine.filter((p, i) => p !== eight[i]).length < 500 ||
      eight.filter((p, i) => p !== over[i]).length < 3000
    ) throw Error("Missing countdown or game over text");
    // With the scene frozen the crest must move between opposite corners.
    Object.assign(game, new Game(2900), { time: 3, enemies: [], y: 550 });
    const still = await capture(300);
    const waveAt = async (front: number) => {
      game.tsunamiTime = feel.tsunami * (1 - (front + 60) / 1940);
      return await capture(300);
    };
    const earlyWave = await waveAt(235), lateWave = await waveAt(1385);
    for (
      const [x, y, near, far] of [[60, 790, earlyWave, lateWave], [
        540,
        110,
        lateWave,
        earlyWave,
      ]] as const
    ) {
      let moved = 0, quiet = 0;
      for (let i = -14; i <= 14; i++) {
        for (let j = -14; j <= 14; j++) {
          const k = (Math.round(y * height / 900) + i) * width +
            Math.round(x * width / 600) + j;
          if (still[k] !== near[k]) moved++;
          if (still[k] !== far[k]) quiet++;
        }
      }
      if (moved < 500 || quiet > 100) {
        throw Error("Incorrect tsunami front " + [x, y, moved, quiet]);
      }
    }
    // Isolate the weather over a transparent surface to measure parallax
    // independently of moving terrain, landmarks and water.
    const sky = (await pipelines(device, format))[7];
    const uniform = () =>
      device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.UNIFORM,
      });
    const skyFrame = uniform(), camera = uniform();
    const bindings = device.createBindGroup({
      layout: sky.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: skyFrame } }, {
        binding: 1,
        resource: { buffer: camera },
      }],
    });
    const weather = (distance: number, pan: number, layer: number) => {
      device.queue.writeBuffer(
        skyFrame,
        0,
        new Float32Array([distance, 3, width, height]),
      );
      device.queue.writeBuffer(camera, 0, new Float32Array([300, pan, 1, 0]));
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: target.createView(),
          loadOp: "clear",
          storeOp: "store",
        }],
        depthStencilAttachment: {
          view: skyDepth,
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "discard",
        },
      });
      pass.setPipeline(sky);
      pass.setBindGroup(0, bindings);
      pass.draw(
        6,
        layer === 2 ? snowCount : cloudCount / 2,
        0,
        layer * cloudCount / 2,
      );
      pass.end();
      device.queue.submit([encoder.finish()]);
      return readFrame();
    };
    const skyDepth = device.createTexture({
      size: [width, height],
      format: "depth24plus",
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    }).createView();
    for (const [layer, rate] of [1.19, 1.63].entries()) {
      const a = await weather(1050, 0, layer),
        b = await weather(1050, 100, layer);
      const errorAt = (shift: number) => {
        let total = 0;
        for (let i = 0; i < a.length; i++) {
          if (i % width < width - 110) {
            total += Math.abs((a[i + shift] >>> 24) - (b[i] >>> 24));
          }
        }
        return total;
      };
      if (
        errorAt(Math.round(rate * width / 6)) >=
          errorAt(Math.round(width / 6)) || a.some((p) => (p >>> 24) > 220)
      ) throw Error("Cloud motion or opacity " + layer);
    }
    for (const d of [2900, 8950, 10700, 13500]) {
      const flakes = await weather(d, 0, 2);
      if (
        (flakes.filter((p) => p >>> 24).length > 200) !==
          (d === 8950 || d === 10700)
      ) throw Error("Snow coverage " + d);
    }
    const error = await device.popErrorScope();
    if (error) throw Error(error.message);
    const fraction = left.filter((pixel, i) => pixel !== right[i]).length /
      left.length;
    if (fraction < .08 || fraction > .75) {
      throw Error("Unexpected parallax coverage " + fraction);
    }
  } finally {
    device.destroy();
  }
});
