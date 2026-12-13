import { meters } from "./src/osd.ts";
import { residents } from "./src/residents.ts";
import { campCenter, settlements } from "./src/expedition.ts";
import { islandLife } from "./src/islands.ts";
import { feel, Game, lengthOfRoute } from "./src/game.ts";
function run(g: Game, seconds: number, ...keys: string[]) {
  const input = new Set(keys);
  for (let i = 0; i < seconds * 120; i++) g.step(1 / 120, input);
}
Deno.test("arrival, acceleration and boundaries", () => {
  const g = new Game();
  run(g, feel.intro);
  if (Math.abs(g.y - 700) > 1) throw Error("landing");
  run(g, .3, "KeyD", "KeyW");
  if (g.x <= 300 || g.y >= 700 || Math.hypot(g.vx, g.vy) > feel.speed) {
    throw Error("movement");
  }
  run(g, 2, "KeyD");
  if (g.x !== 720 || g.cameraX !== 150) throw Error("boundary");
});
Deno.test("twin shots destroy first ship and missile has cooldown", () => {
  const g = new Game();
  run(g, 2.8, "Space");
  if (g.score !== 100) throw Error("hit");
  run(g, .3, "KeyM");
  if (g.shots.filter((s) => s.kind === "rocket").length !== 1) {
    throw Error("missile");
  }
});
Deno.test("route ends and freezes", () => {
  const g = new Game();
  g.shield = lengthOfRoute / feel.scroll + 2;
  run(g, lengthOfRoute / feel.scroll + 1);
  if (!g.done || g.distance < lengthOfRoute || g.distance > lengthOfRoute + 1) {
    throw Error("finish");
  }
});
Deno.test("lateral scrolling keeps shots in world space and clamps both edges", () => {
  const g = new Game();
  g.enemies = [];
  run(g, 2);
  run(g, .1, "Space");
  const shot = g.shots[0], origin = shot.x;
  run(g, .6, "KeyA");
  if (g.cameraX >= 0 || shot.x !== origin) throw Error("left pan");
  run(g, 1, "KeyA");
  if (g.x !== -120 || g.cameraX !== -150) throw Error("left edge");
  run(g, 3, "KeyD");
  if (Number(g.x) !== 720 || Number(g.cameraX) !== 150) {
    throw Error("right edge");
  }
});
Deno.test("loop dodges incoming shots, then restores damage and firing", () => {
  const g = new Game();
  g.enemies = [];
  run(g, 2);
  const hit = () =>
    g.shots.push({ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: .1 });
  g.dodge();
  hit();
  run(g, feel.loop / 2, "Space");
  if (g.hp !== 5 || g.shots.length || !g.loopTime) {
    throw Error("loop protection");
  }
  run(g, feel.loop / 2 + .05);
  g.dodge();
  if (g.loopTime) throw Error("cooldown");
  hit();
  run(g, .04, "Space");
  if (Number(g.hp) !== 4 || !g.shots.some((s) => s.kind === "bullet")) {
    throw Error("recovery");
  }
  run(g, 2);
  g.dodge();
  if (!g.loopTime) throw Error("recharge");
});
Deno.test("loop cancels upward momentum until landing while allowing lateral steering", () => {
  const g = new Game();
  g.enemies = [];
  run(g, 2, "KeyW");
  const y = g.y;
  if (g.vy >= 0) throw Error("expected upward momentum");
  g.dodge();
  const keys = new Set(["KeyW", "KeyD"]);
  for (let i = 0; i < Math.round(feel.loop * 120); i++) {
    g.step(1 / 120, keys);
    if (g.y !== y) throw Error("moved up during loop");
  }
  if (g.x <= 300) throw Error("lateral steering blocked");
  run(g, .1, "KeyW");
  if (g.y >= y) throw Error("upward steering did not resume");
});

import { fleet, position } from "./src/fleet.ts";
Deno.test("boat routes clear the islands and enter from both sides and the top", () => {
  const entries = new Set<number>();
  for (const r of fleet()) {
    for (let d = 0; d < 2900; d += 3) {
      const { x, y } = position(r, d, feel.scroll);
      if (y < -50 || y > 960) continue;
      for (let i = 0; i < 4; i++) {
        const clearance = Math.hypot(
          x - 150 - 300 * (i % 2),
          (d - y - 700 - i * 400) * .82,
        );
        if (clearance < 135) throw Error("boat too close to shore");
      }
      if (x > 0 && x < 600 && y > 0 && y < 900) entries.add(r.side);
    }
  }
  if (entries.size !== 3) throw Error("missing formation");
});
Deno.test("wake and explosion particles dissipate while wrecks keep smoking", () => {
  const g = new Game();
  run(g, 2.57, "Space");
  for (const kind of ["foam", "flash", "fire", "spark", "smoke"]) {
    if (!g.effects.particles.some((p) => p.kind === kind)) {
      throw Error("missing " + kind);
    }
  }
  g.enemies = [];
  const initial = new Set(g.effects.particles);
  run(g, 2);
  if (
    g.effects.particles.some((p) => initial.has(p)) ||
    !g.effects.particles.some((p) => p.kind === "smoke")
  ) throw Error("Unexpected wreck particle lifetime");
});
Deno.test("active crater emits smoke and lava before launching two rock volleys", () => {
  const g = new Game(4920);
  g.enemies = [];
  g.shield = 30;
  run(g, 5);
  if (
    !g.effects.particles.some((p) => p.kind === "lava") ||
    !g.effects.particles.some((p) => p.kind === "smoke")
  ) throw Error("inactive crater");
  for (const delay of [.5, 3.4]) {
    run(g, delay);
    const rocks = g.shots.filter((s) => s.kind === "rock" && s.life > 3.8);
    if (
      rocks.length !== 12 || !rocks.some((s) => s.vx < 0) ||
      !rocks.some((s) => s.vx > 0)
    ) throw Error("eruption");
  }
});

import { maneuver, stats, waves } from "./src/waves.ts";
Deno.test("city flights form a V, roll and return upright before jets cross", () => {
  const formation = waves().filter((l) => l.kind === "prop" && l.entry < 2600);
  const poses = formation.map((l) => maneuver(l, 2500, feel.scroll));
  if (
    poses.length !== 5 || poses[0].y >= poses[1].y ||
    poses[1].y >= poses[2].y || poses[0].y !== poses[4].y
  ) throw Error("formation");
  const wing = formation[1];
  const rollAt = (seconds: number) =>
    Math.abs(
      maneuver(wing, wing.entry + seconds * feel.scroll, feel.scroll).roll,
    );
  if (
    Math.abs(rollAt(1.39) - Math.PI) > .01 || rollAt(2) < 6.28 ||
    stats.jet.speed <= stats.prop.speed
  ) throw Error("maneuver");
});
Deno.test("farm vehicles launch cartoon rockets in singles and pairs", () => {
  for (const kind of ["tractor", "harvester"]) {
    const g = new Game(3260);
    g.enemies = g.enemies.filter((e) => e.kind === kind);
    run(g, 3.9);
    const count = g.shots.filter((s) => s.kind === "shell").length;
    if (count !== (kind === "tractor" ? 1 : 2)) {
      throw Error(kind + " fired " + count);
    }
  }
});
Deno.test("airships fire three-way spreads and bring two balloon escorts", () => {
  const g = new Game(4410);
  g.enemies = g.enemies.filter((e) =>
    e.kind === "airship" || e.kind === "balloon"
  );
  run(g, 3.4);
  if (
    g.enemies.filter((e) => e.kind === "balloon" && e.y > 0).length !== 2 ||
    g.shots.length !== 3
  ) throw Error("airship escort");
});

import { fishJumps, flightTime, lakes } from "./src/lakes.ts";
Deno.test("fish take off and land within each lake's irregular shoreline", () => {
  for (const lake of lakes) {
    let sightings = 0;
    for (let frame = 0; frame < 1200; frame++) {
      const jumps = fishJumps(lake.d + 450, frame / 60, .23);
      for (const j of jumps) {
        if (j.y < 300 || j.y > 600 || j.age > flightTime) continue;
        sightings++;
        for (const x of [j.x, j.x + j.dir * 46]) {
          if (
            Math.hypot(x - lake.x, (j.y - 450) * lake.aspect) + 33 >
              lake.r - 18.5
          ) throw Error("splash outside water");
        }
      }
    }
    if (sightings === 0) throw Error("no fish jumps");
  }
});

import { waveModels } from "./src/wave_models.ts";
Deno.test("each new shortcut reaches both formations and their surface effects", () => {
  for (
    const [start, types, effect] of [
      [5980, ["jeep", "bike"], "dust"],
      [7860, ["skiPlane", "snowmobile"], "powder"],
      [9780, ["kayak", "cutter"], "foam"],
    ] as const
  ) {
    const g = new Game(start);
    g.shield = 30;
    const seen = new Set<string>();
    let trail = false;
    for (let i = 0; i < 100; i++) {
      run(g, .2);
      for (const e of g.enemies) {
        if (e.y > 0 && e.y < 900 && e.x > 0 && e.x < 600) seen.add(e.kind);
      }
      if (g.effects.particles.some((p) => p.kind === effect)) trail = true;
      if (
        waveModels(g).byteLength > 65536 ||
        settlements(g.distance, g.time).byteLength > 32768
      ) throw Error("instance overflow");
    }
    if (!trail || !types.every((kind) => seen.has(kind))) {
      throw Error("missing wave at " + start);
    }
  }
});
Deno.test("farmers fire from the animated driver rather than vehicle center", () => {
  const g = new Game(3260);
  run(g, 3);
  const e = g.enemies.find((e) => e.kind === "tractor" && e.y > 30)!;
  e.delay = 0;
  run(g, 1 / 120);
  const shot = g.shots.find((s) => s.kind === "shell")!;
  const d = Math.hypot(shot.x - e.x, shot.y - e.y);
  if (d < 30 || d > 38) throw Error("misaligned shot");
});

import { cityLength, cityStarts } from "./src/tour.ts";
import { landmarks } from "./src/landmarks.ts";
Deno.test("each city has bounded 3D scenery and playable aircraft waves", () => {
  for (const [i, start] of cityStarts.entries()) {
    const mesh = landmarks(i);
    if (!mesh.length || mesh.length % 12 || !mesh.every(Number.isFinite)) {
      throw Error("invalid scene");
    }
    for (let j = 0; j < mesh.length; j += 12) {
      const y = mesh[j + 1] - start;
      if (
        y < 0 || y >= cityLength || mesh[j + 4] <= 0 || mesh[j + 5] <= 0 ||
        mesh[j + 6] <= 0
      ) throw Error("bad landmark dimensions");
    }
    const game = new Game(start);
    game.shield = 30;
    const seen = new Set<string>();
    for (let tick = 0; tick < 80; tick++) {
      run(game, .2);
      for (const e of game.enemies) {
        if (e.y > 0 && e.y < 900 && e.x > 0 && e.x < 600) seen.add(e.kind);
      }
    }
    if (!seen.has("jet") || !seen.has("prop") || game.done) {
      throw Error("missing flight");
    }
  }
});

import {
  helicopterPosition,
  helicopterWaves,
  patterns,
  volley,
} from "./src/helicopters.ts";
Deno.test("helicopters hover, strafe in both directions, reverse and depart", () => {
  const flights = helicopterWaves();
  for (const [name, { count, duration }] of Object.entries(patterns)) {
    const first = flights.find((h) => h.pattern === name)!;
    const group = flights.filter((h) => h.entry === first.entry);
    if (group.length !== count) throw Error(name + " size");
    const moves = new Set<string>();
    for (const h of group) {
      let p = helicopterPosition(h, 0), hold = 0, fired = 0;
      for (let step = 1; step < duration * 120; step++) {
        const t = step / 120, q = helicopterPosition(h, t);
        if (p.x > 15 && p.x < 585 && p.y > 30 && p.y < 815) {
          if (q.x > p.x) moves.add("right");
          if (q.x < p.x) moves.add("left");
          if (q.y > p.y) moves.add("down");
          if (q.y < p.y) moves.add("up");
          hold = p.x === q.x && p.y === q.y ? hold + 1 : 0;
          if (hold > 30) moves.add("hover");
          fired += volley(h, (step - 1) / 120, t).length;
        }
        p = q;
      }
      if (!fired || helicopterPosition(h, duration).y < 960) {
        throw Error(name + " incomplete");
      }
    }
    if (moves.size !== 5) throw Error(name + " missing movement " + [...moves]);
  }
});
Deno.test("helicopter salvos are independent of the simulation step", () => {
  for (const h of helicopterWaves()) {
    const shots = (hz: number) => {
      let count = 0;
      for (let i = 1; i <= hz * 9; i++) {
        count += volley(h, (i - 1) / hz, i / hz).length;
      }
      return count;
    };
    if (shots(60) !== shots(120)) throw Error("inconsistent fire");
  }
});

Deno.test("Residents fit alongside settlements and freeze with the game clock", () => {
  for (let d = 0; d < lengthOfRoute; d += 49) {
    const t = d / 113;
    const scenery = d > 5600 ? settlements(d, t) : islandLife(d, t);
    const actors = residents(d, t);
    if (
      actors.byteLength + scenery.byteLength > 65536 || actors.length % 8 ||
      !actors.every(Number.isFinite)
    ) throw Error("Invalid scenery at " + d);
  }
  for (
    const d of [
      1200,
      3000,
      3950,
      5050,
      6900,
      9100,
      10900,
      13700,
      14600,
      17000,
      17800,
    ]
  ) {
    const frame = residents(d, 3);
    const paused = residents(d, 3);
    const later = residents(d, 3.4);
    if (
      !frame.length || frame.some((x, i) => x !== paused[i]) ||
      frame.every((x, i) => x === later[i])
    ) throw Error("Resident motion at " + d);
  }
});

Deno.test("Each desert and igloo village has activity at its gathering spots", () => {
  function moving(x: number, y: number, r: number) {
    const sample = (time: number) => {
      const scene = residents(y + 450, time);
      const nearby: number[] = [];
      for (let i = 0; i < scene.length; i += 8) {
        if (Math.hypot(scene[i] - x, scene[i + 1] - y) < r) {
          nearby.push(...scene.subarray(i, i + 8));
        }
      }
      return nearby;
    };
    const a = sample(1), b = sample(2);
    if (!a.length || !b.length || a.every((v, i) => v === b[i])) {
      throw Error("Inactive gathering spot at " + x + ", " + y);
    }
  }
  for (let i = 0; i < 8; i++) {
    const { x, y, side } = campCenter(i, 0);
    if (i < 4) {
      moving(x + side * (i % 2 ? 30 : -26), y - 130, 32);
      moving(x - side * 320, y, 48);
    } else {
      moving(x - side * 89, y - 10, 39);
      moving(x + side * 81, y, 55);
    }
  }
});

import { lionMotion, seaLions } from "./src/sea_lions.ts";
import { cityDrivers, traffic } from "./src/traffic.ts";

Deno.test("Sea lions haul out, leap and stay visible throughout each dive", () => {
  let prev = lionMotion(0), land = false, jump = false, deep = false;
  for (let frame = 1; frame <= 15 * 60; frame++) {
    const t = frame / 60, now = lionMotion(t);
    const radius = Math.hypot(now.x, .69 * now.y);
    if (radius < 90 && now.z === 0) land = true;
    if (now.z > 18) jump = true;
    if (now.z < -22 && radius > 126) deep = true;
    if (Math.hypot(now.x - prev.x, now.y - prev.y, now.z - prev.z) > 4) {
      throw Error("Discontinuous dive at " + t);
    }
    let bodies = 0;
    seaLions(
      () => (_u, _v, _z, _w, _d, _h, color) => {
        if (color === 33) bodies++;
      },
      0,
      0,
      t,
    );
    if (bodies !== 3) throw Error("Missing sea lion at " + t);
    prev = now;
  }
  if (!land || !jump || !deep) throw Error("Incomplete sea lion cycle");
});

Deno.test("All four cities carry moving two-way traffic on the correct side", () => {
  for (const [city, start] of cityStarts.entries()) {
    const sample = (t: number) => {
      const row = city === 2 ? 800 : 100;
      const cars: number[] = [];
      traffic(start + 950, t, (x, y, yaw) => {
        const offset = y - start - row;
        if (Math.abs(offset) < 10) {
          if (offset * Math.sin(yaw) * (city === 0 ? -1 : 1) >= 0) {
            throw Error("Wrong lane");
          }
          cars.push(x);
        }
        return () => {};
      });
      return cars;
    };
    const cars = sample(1), later = sample(1.1);
    if (
      cars.length < 2 || !cars.some((x, i) => x < later[i]) ||
      !cars.some((x, i) => x > later[i])
    ) throw Error("Stopped traffic");
  }
});

Deno.test("City drivers turn smoothly, park, collide and move on", () => {
  for (let city = 0; city < 4; city++) {
    const sample = (t: number) => [...cityDrivers(city, t, .32)];
    let prior = sample(0);
    let turns = false, park = false, collision = false;
    for (let frame = 1; frame < 900; frame++) {
      const time = frame / 20;
      const now = sample(time);
      for (const [i, c] of now.entries()) {
        const last = prior[i];
        const delta = Math.hypot(c.x - last.x, c.y - last.y);
        if (!Number.isFinite(delta) || delta > 6 || c.kind !== last.kind) {
          throw Error("Discontinuous trip " + city + " " + c.id);
        }
        if (
          !c.parked && c.impact < 0 && Math.abs(Math.sin(2 * c.yaw)) > .95 &&
          delta > 2
        ) turns = true;
        if (!park && c.parked && delta < .001) {
          const later = sample(time + 3)[i];
          park = Math.hypot(later.x - c.x, later.y - c.y) > 12;
        }
        if (!collision && c.impact >= 0 && c.impact < .1) {
          const follower = now[i + 1];
          const later = sample(time + 3);
          collision = Math.hypot(c.x - follower.x, c.y - follower.y) < 24 &&
            Math.hypot(
                later[i].x - later[i + 1].x,
                later[i].y - later[i + 1].y,
              ) > 35;
        }
      }
      prior = now;
    }
    if (!park || !turns || !collision) {
      throw Error("Missing city activity " + city);
    }
  }
});

Deno.test("Large enemies score once, shed pieces and leave a smoking wreck", () => {
  for (
    const kind of [
      "airship",
      "tandem",
      "balloon",
      "harvester",
      "cutter",
      "boat",
    ]
  ) {
    const g = new Game();
    const e = g.enemies.find((e) =>
      e.kind === kind && (kind !== "boat" || e.route?.hull === "catamaran")
    )!;
    // Isolate crash particles from the volcano plume during the long scroll.
    g.volcano = () => {};
    g.distance = (e.lane?.entry ?? e.route!.d) + 170;
    g.enemies = [e];
    run(g, .1);
    e.hp = 1;
    g.shots = [{ x: e.x, y: e.y, life: 1, vx: 0, vy: 0, kind: "laser" }];
    run(g, 1 / 120);
    const c = g.crashes[0];
    if (!c || g.score !== 100 || g.enemies.length) {
      throw Error("Kill did not detach " + kind);
    }
    const start = waveModels(g);
    run(g, c.duration * .6);
    const burning = waveModels(g);
    if (
      !g.effects.particles.some((p) => p.kind === "fire") ||
      g.effects.particles.some((p) => p.kind === "flash") || !burning.length
    ) throw Error("Incorrect burn phase " + kind);
    if (kind === "balloon") {
      const envelope = (parts: Float32Array) =>
        Math.max(...parts.filter((_, i) => i % 12 === 9));
      if (envelope(burning) < 1.4 * envelope(start)) {
        throw Error("No inflation");
      }
    }
    run(g, c.duration * .4 + .05);
    const flashes = g.effects.particles.filter((p) => p.kind === "flash");
    if (flashes.length !== 1 || flashes[0].size < 180) {
      throw Error("Impact missing " + kind);
    }
    if (kind === "tandem" || kind === "airship") {
      run(g, .41);
      if (
        !g.effects.particles.some((p) => p.kind === "flash" && p.size < 100)
      ) throw Error("No secondary blast");
    }
    const d = g.distance - c.y;
    run(g, 2.5);
    if (
      Math.abs(g.distance - c.y - d) > (c.floating ? 7.1 : .001) ||
      g.score !== 100 ||
      !waveModels(g).length || !g.effects.particles.some((p) =>
        p.kind === "smoke"
      )
    ) throw Error("Wreck drifted or stopped smoking " + kind);
    run(g, 12);
    if (g.crashes.length || g.effects.particles.length) {
      throw Error("Wreck not collected " + kind);
    }
  }
});

import { crash, waterAt } from "./src/crashes.ts";
Deno.test("Water impacts float and turn while small land wrecks remain anchored", () => {
  if (
    !waterAt(300, 250, 0) || waterAt(150, 700, 0) || !waterAt(300, 10500, 0) ||
    waterAt(80, 9980, 0) || !waterAt(40, 3800, 0)
  ) throw Error("Water mask");
  const g = new Game();
  g.distance = 1000;
  const e = g.enemies.find((e) => e.kind === "gun")!;
  g.enemies = [];
  const sea = crash({ ...e, x: 300, y: 300 }, 1000, 0);
  const land = crash({ ...e, x: 150, y: 300 }, 1000, 0);
  g.crashes = [sea, land];
  const heading = land.heading;
  let bob = 0, turn = 0;
  for (let i = 0; i < 30; i++) {
    run(g, .1);
    if (
      Math.abs(land.y - g.distance + 700) > .001 || land.x !== 150 ||
      land.heading !== heading
    ) throw Error("Ground wreck moved");
    bob = Math.max(bob, Math.abs(sea.y - g.distance + 700));
    turn = Math.max(
      turn,
      Math.abs(sea.heading - sea.initialHeading - sea.twist),
    );
  }
  if (bob < 1 || bob > 3.51 || turn < .06 || !waveModels(g).length) {
    throw Error("Missing floating debris");
  }
});

import { projectile, type Round, rounds } from "./src/projectiles.ts";
Deno.test("Heavy enemies reserve the biggest rounds and halos never damage the player", () => {
  const g = new Game();
  const seen = new Set<Round>();
  for (const enemy of g.enemies) {
    const kind = projectile(enemy, 0);
    seen.add(kind);
    if (
      rounds[kind].radius >= 9 && enemy.route?.hull !== "catamaran" &&
      !["airship", "gunship", "tandem"].includes(enemy.kind)
    ) {
      throw Error("Oversized shot from " + enemy.kind);
    }
  }
  if (seen.size !== Object.keys(rounds).length) {
    throw Error("Unused projectile");
  }
  g.enemies = [];
  run(g, 2);
  for (const kind of seen) {
    const edge = 6 + rounds[kind].radius;
    for (const delta of [1, -1]) {
      g.shield = 0;
      g.hp = 5;
      g.shots = [{
        kind,
        x: g.x + edge + delta,
        y: g.y,
        vx: 0,
        vy: 0,
        life: .1,
      }];
      run(g, 1 / 120);
      if (g.hp !== (delta > 0 ? 5 : 4)) {
        throw Error("Incorrect hit area " + kind);
      }
    }
  }
});

Deno.test("Loop dissolves every shot and burns enemies entering its radius once", () => {
  const g = new Game(300);
  g.time = 3;
  g.y = 500;
  const gun = g.enemies.find((e) => e.kind === "gun")!;
  const scout = g.enemies.find((e) => e.kind === "scout")!;
  const far = { ...gun, x: g.x + feel.loopRadius + 10, y: g.y, delay: .05 };
  g.enemies = [
    { ...gun, x: g.x, y: g.y - feel.loopRadius },
    { ...scout, x: g.x + 140, y: g.y },
    { ...gun, x: g.x, y: g.y - feel.loopRadius - 15 },
    far,
  ];
  const kinds = [
    ...Object.keys(rounds) as Round[],
    "laser",
    "rocket",
    "rock",
  ] as const;
  for (const kind of kinds) {
    g.shots.push({ kind, x: far.x, y: far.y, vx: 0, vy: 0, life: 4 });
  }
  g.dodge();
  const fades = () => g.effects.particles.filter((p) => p.kind === "dissolve");
  if (
    g.shots.length || fades().length !== kinds.length || g.score !== 200 ||
    g.crashes.length !== 2 || !g.crashes.some((c) => c.airborne)
  ) throw Error("Failed initial loop sweep");
  run(g, .23);
  if (
    g.shots.length || fades().length !== kinds.length + 1 || far.hp !== 4 ||
    g.hp !== 5
  ) throw Error("Shots stayed active");
  if (
    Number(g.score) !== 300 || g.enemies.length !== 1 || g.enemies[0] !== far ||
    g.crashes.some((c) => !c.heat)
  ) throw Error("Incorrect moving radius");
  run(g, feel.loop);
  if (fades().length || Number(g.score) !== 300 || g.loopTime) {
    throw Error("Loop did not settle");
  }
  far.delay = 0;
  run(g, .05);
  if (!g.shots.length) throw Error("Fire did not resume after landing");
});

import {
  guide,
  powerDuration,
  recoveryLifetime,
  recoveryOpacity,
  robotLimit,
  robotPose,
} from "./src/loadout.ts";
import { arcadeText } from "./src/arcade.ts";
Deno.test("Drops award medals, shared power and both weapon paths in order", () => {
  const g = new Game();
  const small = g.enemies.find((e) => e.kind === "scout")!,
    medium = g.enemies.find((e) => e.kind === "tank")!,
    big = g.enemies.find((e) => e.kind === "tandem")!;
  g.enemies = [];
  run(g, 2);
  function take(e: typeof small) {
    g.gear.drop({ ...e, x: g.x, y: g.y });
    run(g, 1 / 120);
  }
  take(small);
  if (g.score !== 250) throw Error("Medal");
  take(medium);
  if (g.gear.power !== 2 || g.gear.primary || g.gear.secondary) {
    throw Error("Strength pickup");
  }
  for (const [i, kind] of ["bullet", "seeker", "laser", "beam"].entries()) {
    g.fire = 0;
    g.shots = [];
    run(g, 1 / 120, "Space");
    if (
      !g.shots.every((s) => s.kind === kind && (s.damage ?? 0) >= 2) ||
      g.shots.length !== 2
    ) throw Error("Missing " + kind);
    for (let n = 0; n < (i < 2 ? 2 : i === 2 ? 1 : 0); n++) {
      take(big);
      if (Number(g.gear.power) !== 1) {
        throw Error("Weapon upgrade must reset power");
      }
      take(medium);
    }
  }
  if (g.gear.secondary !== 2) throw Error("Missing special upgrade");
  run(g, 2, "KeyM");
  if (
    g.gear.robots !== 1 || Number(g.gear.secondary) !== 0 ||
    !g.shots.some((s) => s.kind === "rocket")
  ) throw Error("Robot deployment must switch back to missiles");
  if (
    g.shots.some((s) => s.kind === "bot") || g.gear.primary !== 3 ||
    g.gear.power !== 2
  ) throw Error("Unexpected robot fire or lost equipment");
  for (let count = 2; count <= robotLimit; count++) {
    take(big);
    if (Number(g.gear.secondary) !== 1 || g.gear.message !== "BOMB") {
      throw Error("Bomb upgrade after deployment");
    }
    take(big);
    run(g, 1.5, "KeyM");
    if (Number(g.gear.robots) !== count || Number(g.gear.secondary) !== 0) {
      throw Error("Incorrect deployment count");
    }
  }
  if (Number(g.gear.robots) !== robotLimit) throw Error("Robot count");
  const drones = Array.from({ length: robotLimit }, (_, i) => robotPose(g, i));
  if (
    drones.some((p, i) =>
      Math.hypot(p.x - g.x, p.y - g.y) < 63 ||
      i > 0 && Math.hypot(p.x - drones[0].x, p.y - drones[0].y) < 60
    )
  ) throw Error("Drone spacing");
  run(g, 1 / 120, "Space");
  if (
    !g.shots.some((s) =>
      s.kind === "bot" && s.vx * (s.x - g.x) + s.vy * (s.y - g.y) > 0
    )
  ) throw Error("Robot aim");
});
Deno.test("Missile prioritizes the largest visible target and bomb clears the upper quarter", () => {
  const g = new Game();
  const gun = g.enemies.find((e) => e.kind === "gun")!;
  const big = g.enemies.find((e) => e.kind === "tandem")!;
  g.enemies = [];
  run(g, 2);
  g.enemies = [{ ...gun, x: 295, y: 630 }, { ...big, x: 460, y: 200 }, {
    ...big,
    x: 300,
    y: -10,
  }];
  const s = { kind: "rocket" as const, x: 300, y: 700, vx: 0, vy: 0, life: 1 };
  guide(g, s);
  if (s.vx < 100 || s.vy >= 0) throw Error("Missile selection");
  const b = { ...s, kind: "seeker" as const };
  guide(g, b);
  if (b.vx >= 0) throw Error("Homing bullets should prefer closer enemy");
  g.enemies = [{ ...gun, x: 300, y: 148, delay: 10 }, {
    ...gun,
    x: 555,
    y: 148,
    delay: 10,
  }];
  g.gear.secondary = 1;
  run(g, .82, "KeyM");
  if (
    !g.bombWave || g.bombWave.y > 230 || g.bombWave.radius >= feel.loopRadius ||
    g.enemies.length !== 1 || g.score !== 100
  ) throw Error("Bomb impact");
  run(g, 1);
  if (g.bombWave) throw Error("Lingering wave");
});
Deno.test("Three lives preserve the best loadout after two deaths, then end the game", () => {
  const g = new Game();
  g.enemies = [];
  run(g, 2);
  const die = () => {
    g.hp = 1;
    g.shield = 0;
    g.shots.push({ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: 1 });
    run(g, 1 / 120);
  };
  if (g.lives !== 3) throw Error("Wrong starting lives");
  Object.assign(g.gear, { primary: 3, secondary: 2, power: 5, robots: 4 });
  die();
  if (
    g.done || !g.waiting || g.gear.power !== 1 || g.gear.drops.length !== 13
  ) throw Error("Wrong death state");
  const d = g.distance;
  run(g, 1);
  if (g.distance !== d || !arcadeText(g).length) throw Error("Countdown");
  g.resumeLife();
  if (g.waiting || !g.shield || g.hp !== 5) throw Error("Continue");
  run(g, .08);
  die();
  if (g.gear.drops.length !== 13 || Number(g.lives) !== 1) {
    throw Error("Previous strength lost");
  }
  run(g, feel.countdown + .8);
  if (g.waiting || g.gear.drops.length !== 13 || g.gear.power !== 1) {
    throw Error("Automatic recovery");
  }
  for (const p of g.gear.drops) {
    g.x = p.x;
    g.y = p.y;
    g.gear.update(g, 1 / 120);
  }
  if (
    g.waiting || g.gear.primary !== 3 || g.gear.secondary !== 2 ||
    Number(g.gear.power) !== 5 || g.gear.robots !== 4 ||
    Number(g.gear.drops.length)
  ) throw Error("Could not recover");
  die();
  g.resumeLife();
  if (
    !g.done || g.waiting || Number(g.lives) || Number(g.hp) ||
    !arcadeText(g).length
  ) throw Error("Game over");
});

Deno.test("Robots pulse independently and fire outward from their moving positions", () => {
  const g = new Game();
  g.gear.robots = robotLimit;
  const radii = (t: number) => {
    g.time = t;
    return Array.from({ length: robotLimit }, (_, i) => {
      const p = robotPose(g, i);
      return Math.hypot(p.x - g.x, p.y - g.y);
    });
  };
  const a = radii(2), b = radii(2.5);
  const changes = b.map((r, i) => r - a[i]);
  if (
    !changes.some((d) => d > 10) || !changes.some((d) => d < -10) ||
    changes.some((d) => Math.abs(d) < .01)
  ) throw Error("Synchronized or stationary orbit");
  g.gear.fire(g, 1 / 120, new Set(["Space"]));
  const shots = g.shots.filter((s) => s.kind === "bot");
  if (shots.length !== robotLimit) throw Error("Missing robot volley");
  for (const [i, s] of shots.entries()) {
    const p = robotPose(g, i);
    if (s.x !== p.x || s.y !== p.y || s.vx * p.dx + s.vy * p.dy < 649) {
      throw Error("Robot shot misaligned");
    }
  }
});

Deno.test("A full fleet upgrades to a diagonal tsunami then returns to missiles", () => {
  const g = new Game();
  g.time = 2;
  g.y = 700;
  g.enemies = [];
  g.gear.secondary = 2;
  run(g, .02, "KeyM");
  g.gear.scatter(g);
  run(g, 1);
  const robot = g.gear.drops.find((p) => p.kind === "robot")!;
  g.x = robot.x;
  g.y = robot.y;
  run(g, 1 / 120);
  if (g.gear.robots !== 1 || Number(g.gear.secondary) !== 0) {
    throw Error("Spent deployment recovered twice");
  }
  g.gear.robots = robotLimit;
  g.gear.primary = 3;
  for (let i = 0; i < 2; i++) {
    g.gear.drops.push({ x: g.x, y: g.y, kind: "secondary", age: 0 });
  }
  run(g, .01);
  if (g.gear.secondaryName !== "TSUNAMI") {
    throw Error("Missing tsunami upgrade");
  }
  g.x = 560;
  g.y = 700;
  const left = g.cameraX;
  const gun = new Game().enemies.find((e) => e.kind === "gun")!;
  g.enemies = [[45, 760], [300, 430], [560, 40], [800, 400], [150, -500]].map((
    [x, y],
  ) => ({ ...gun, x: x + left, y, delay: 9 }));
  for (const e of g.enemies.slice(0, 3)) {
    g.shots.push({ x: e.x, y: e.y, kind: "red", vx: 0, vy: 0, life: 5 });
  }
  run(g, .22, "KeyM");
  if (
    g.gear.secondary !== 0 || g.gear.robots !== robotLimit || !g.tsunamiTime
  ) throw Error("Tsunami activation");
  const check = (kills: number) => {
    if (
      g.score !== kills * 100 || g.enemies.length !== 5 - kills ||
      g.shots.filter((s) => s.kind === "red").length !== 3 - kills
    ) throw Error("Incorrect diagonal sweep at " + kills);
  };
  check(1);
  run(g, .3);
  check(2);
  run(g, .44);
  check(3);
  if (g.shots.length || g.crashes.length !== 3 || g.gear.drops.length !== 3) {
    throw Error("Screen clear lost rewards");
  }
  run(g, .4, "KeyM", "Space");
  if (
    g.tsunamiTime || !g.shots.some((s) => s.kind === "rocket") ||
    !g.shots.some((s) => s.kind === "bot")
  ) throw Error("Missiles and robots did not resume");
});

Deno.test("Robots only fire alongside a primary volley and stop on release", () => {
  const g = new Game();
  g.enemies = [];
  g.gear.robots = 3;
  run(g, 2);
  if (g.shots.length) throw Error("Idle robot fire");
  let volleys = 0;
  for (let i = 0; i < 120; i++) {
    g.shots = [];
    run(g, 1 / 120, "Space");
    if (g.shots.some((s) => s.kind === "bot")) {
      if (!g.shots.some((s) => s.kind === "bullet")) {
        throw Error("Unpaired robot shot");
      }
      volleys++;
    }
  }
  if (volleys < 2) throw Error("Missing sustained fire");
  g.shots = [];
  run(g, .5);
  if (g.shots.length) throw Error("Fired after release");
});

Deno.test("Orbiting robots intercept enemy rounds on contact even without firing", () => {
  for (const fire of [false, true]) {
    const g = new Game();
    g.enemies = [];
    run(g, 2);
    g.gear.robots = 3;
    const r = robotPose(g, 2);
    for (const kind of Object.keys(rounds) as Round[]) {
      g.shots.push({ kind, x: r.x, y: r.y, vx: 0, vy: 180, life: 2 });
    }
    g.shots.push({ kind: "red", x: r.x + 44, y: r.y, vx: 0, vy: 0, life: 2 });
    run(g, 1 / 120, ...(fire ? ["Space"] : []));
    const remaining = g.shots.filter((s) => s.kind in rounds);
    if (remaining.length !== 1 || remaining[0].x !== r.x + 44 || g.hp !== 5) {
      throw Error("Interception range");
    }
    if (g.shots.filter((s) => s.kind === "bot").length !== (fire ? 3 : 0)) {
      throw Error("Robot fire changed");
    }
    if (
      g.effects.particles.filter((p) => p.kind === "dissolve").length !==
        Object.keys(rounds).length
    ) throw Error("Missing intercept effect");
  }
});

Deno.test("Ramming hits both once and shields against contact and shots", () => {
  const g = new Game();
  g.time = 2;
  g.y = 500;
  const target = {
    ...g.enemies.find((e) => e.kind === "gun")!,
    x: g.x,
    y: g.y,
    hp: 10,
    delay: 99,
  };
  g.enemies = [target];
  run(g, 1 / 120);
  if (g.hp !== 4 || target.hp !== 3 || g.shield !== 3) {
    throw Error("Impact damage");
  }
  run(g, 2.9);
  target.y = g.y;
  g.shots.push({ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: .04 });
  run(g, .06);
  if (g.hp !== 4 || target.hp !== 3) throw Error("Impact immunity");
  run(g, .1);
  if (Number(g.hp) !== 3 || g.enemies.length || g.score !== 100) {
    throw Error("Second impact");
  }
});

Deno.test("Death scatters burning ship parts during the countdown", () => {
  const g = new Game();
  g.time = 2;
  g.hp = 1;
  g.y = 450;
  g.enemies = [];
  g.shots = [{ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: 1 }];
  run(g, .3);
  const parts = g.effects.particles.filter((p) => p.kind === "shard");
  const quadrants = new Set(
    parts.map((p) => Number(p.x > g.x) + 2 * Number(p.y > g.y)),
  );
  if (
    !g.waiting || quadrants.size !== 4 ||
    !g.effects.particles.some((p) => p.kind === "trail")
  ) throw Error("Missing burning debris");
  run(g, 2.5);
  if (g.effects.particles.length) throw Error("Lingering debris");
});

Deno.test("Recovery spreads during countdown and play, including at screen corners", () => {
  for (const x of [-120, 300, 720]) {
    for (const y of [50, 450, 855]) {
      const g = new Game();
      Object.assign(g, { time: 2, x, y, hp: 1, enemies: [] });
      Object.assign(g.gear, {
        primary: 3,
        secondary: 2,
        power: 5,
        robots: robotLimit,
      });
      g.shots.push({ kind: "red", x, y, vx: 0, vy: 0, life: 1 });
      run(g, 1 / 120);
      const distances = () =>
        g.gear.drops.map((p) => Math.hypot(p.x - x, p.y - y));
      const start = distances();
      run(g, 2);
      const countdown = distances();
      g.resumeLife();
      run(g, 2);
      if (
        g.gear.drops.length !== 15 ||
        distances().some((r, i) =>
          r <= countdown[i] || countdown[i] <= start[i] || r < 140
        )
      ) throw Error("Recovery drift");
      if (
        g.gear.drops.some((p) =>
          p.x < g.cameraX || p.x > g.cameraX + 600 || p.y < 50 || p.y > 855
        )
      ) throw Error("Unreachable pickup");
    }
  }
});

Deno.test("OSD tracks upgrades, deployment and recharge across weapon changes", () => {
  for (
    const [secondary, robots, name] of [[0, 0, "MISSILE"], [1, 0, "BOMB"], [
      2,
      0,
      "ROBOT",
    ], [2, 6, "TSUNAMI"]] as const
  ) {
    const g = new Game();
    g.time = 2;
    g.y = 500;
    g.enemies = [];
    Object.assign(g.gear, { primary: 3, power: 5, secondary, robots });
    const start = meters(g);
    if (
      start.primary !== "PLASMA" || start.power !== 5 ||
      start.secondary !== name || start.reload !== 1
    ) throw Error("Loadout");
    run(g, 1 / 120, "KeyM");
    const fired = meters(g);
    if (
      fired.reload !== 0 || fired.robots !== (name === "ROBOT" ? 1 : robots)
    ) throw Error("Launch " + name);
    run(g, g.missileDuration / 2);
    if (Math.abs(meters(g).reload - .5) > .02) throw Error("Reload " + name);
    run(g, 1);
    if (meters(g).reload !== 1) throw Error("Ready " + name);
    g.dodge();
    if (meters(g).loop !== 0) throw Error("Loop launch");
    run(g, feel.loopCooldown + .02);
    if (meters(g).loop !== 1) throw Error("Loop recharge");
  }
});

Deno.test("Hits drain power and unwind weapon upgrades in reverse order", () => {
  const g = new Game();
  g.time = 2;
  g.y = 500;
  g.enemies = [];
  const take = (kind: "primary" | "secondary" | "power") => {
    g.gear.drops.push({ kind, x: g.x, y: g.y, age: 0 });
    run(g, 1 / 120);
  };
  const hit = () => {
    g.shots.push({ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: 1 / 120 });
    run(g, 1 / 120);
    g.shots = [];
  };
  const check = (primary: number, secondary: number, power: number) => {
    if (
      g.gear.primary !== primary || g.gear.secondary !== secondary ||
      g.gear.power !== power
    ) throw Error(JSON.stringify(meters(g)));
  };
  hit();
  check(0, 0, 1);
  take("primary");
  take("secondary");
  take("power");
  hit();
  check(1, 1, 2);
  g.shield = 0;
  hit();
  check(1, 1, 1);
  g.shield = 0;
  hit();
  check(1, 0, 5);
  g.gear.power = 1;
  g.shield = 0;
  hit();
  check(0, 0, 5);
  if (g.gear.best.primary !== 1 || g.gear.best.secondary !== 1) {
    throw Error("Lost recovery checkpoint");
  }
});

Deno.test("Recovery fans out at varied speeds, flashes and expires only during play", () => {
  const g = new Game();
  Object.assign(g, { time: 2, y: 450, hp: 1, enemies: [] });
  Object.assign(g.gear, { primary: 3, secondary: 2, power: 5, robots: 6 });
  g.shots.push({ kind: "red", x: g.x, y: g.y, vx: 0, vy: 0, life: 1 });
  run(g, 1 / 120);
  const drops = g.gear.drops;
  const quadrants = new Set(
    drops.map((p) => Number(p.x > g.x) + 2 * Number(p.y > g.y)),
  );
  if (
    quadrants.size !== 4 || new Set(drops.map((p) => p.target?.speed)).size < 2
  ) throw Error("Missing radial spread");
  run(g, 8);
  if (drops.some((p) => p.age !== 0)) {
    throw Error("Countdown consumed recovery time");
  }
  g.resumeLife();
  run(g, recoveryLifetime - 1);
  if (
    g.gear.drops.length !== 15 || recoveryOpacity(8.25) >= recoveryOpacity(8) ||
    recoveryOpacity(11.5) >= recoveryOpacity(11)
  ) throw Error("Warning or fade missing");
  g.x = drops[0].x;
  g.y = drops[0].y;
  run(g, .05);
  if (!g.gear.primary) throw Error("Cannot collect during fade");
  run(g, 1);
  if (g.gear.drops.some((p) => p.recovery)) {
    throw Error("Expired pickups remained");
  }
});

Deno.test("Power drains during play, refreshes on upgrades and stops at basic bullets", () => {
  const g = new Game(6000);
  g.enemies = [];
  g.y = 500;
  g.time = 2;
  const take = (kind: "medal" | "primary" | "power") => {
    g.gear.drops.push({ kind, x: g.x, y: g.y, age: 0 });
    run(g, 1 / 120);
  };
  take("primary");
  run(g, powerDuration / 2);
  if (Math.abs(meters(g).powerMeter - .5) > .001) {
    throw Error("Meter not draining");
  }
  take("power");
  if (meters(g).powerMeter !== 2) throw Error("Pickup did not refill");
  run(g, powerDuration * .75);
  take("medal");
  run(g, powerDuration * .25);
  if (meters(g).power !== 1) throw Error("Medal prevented decay");
  run(g, powerDuration);
  if (g.gear.primary !== 0 || meters(g).power !== 5) {
    throw Error("No timed downgrade");
  }
  run(g, powerDuration * 5);
  if (meters(g).powerMeter !== 1 || g.hp !== 5) {
    throw Error("Basic power floor");
  }
});

import { droneDuration, droneVolley } from "./src/drone.ts";
Deno.test("Solo drones stop for three distinct sprays in the upper third and retreat", () => {
  const entries = waves().filter((l) => l.kind === "drone").map((l) => l.entry)
    .sort((a, b) => a - b);
  if (
    !entries.length ||
    entries.some((d, i) =>
      i > 0 && d - entries[i - 1] < droneDuration * feel.scroll
    )
  ) throw Error("Overlapping drones");
  const g = new Game(entries[0]);
  g.enemies = g.enemies.filter((e) =>
    e.kind === "drone" && e.lane?.entry === entries[0]
  );
  g.time = 2;
  g.y = 700;
  g.shield = 20;
  const drone = g.enemies[0];
  const stops = new Map<number, number>();
  for (let i = 0; i < Math.ceil(droneDuration * 120); i++) {
    const { x, y } = drone;
    run(g, 1 / 120);
    if (!g.enemies.length) break;
    if (drone.y > 300 || Math.hypot(drone.x - x, drone.y - y) > 6) {
      throw Error("Drone path");
    }
    if (g.shots.length) {
      if (x !== drone.x || y !== drone.y || !waveModels(g).length) {
        throw Error("Moving or invisible at launch");
      }
      stops.set(x, (stops.get(x) ?? 0) + g.shots.length);
      g.shots = [];
    }
  }
  if (g.enemies.length || [...stops.values()].join() !== "20,16,24") {
    throw Error("Bad drone stops " + [...stops.values()]);
  }
  for (const dt of [1 / 30, 1 / 120, .073]) {
    let count = 0;
    for (let t = 0; t < droneDuration; t += dt) {
      count += droneVolley(t, t + dt, 1, 0).length;
    }
    if (count !== 60) throw Error("Frame dependent drone volley");
  }
});
