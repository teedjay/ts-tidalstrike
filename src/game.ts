import { updateDrone } from "./drone.ts";
import type { Cue } from "./audio.ts";
import { enemySize, guide, Loadout, robotPose } from "./loadout.ts";
import { projectile, type Round, rounds } from "./projectiles.ts";
import { advanceCrashes, type Crash, crash } from "./crashes.ts";
import {
  farmerPose,
  type Lane,
  maneuver,
  stats,
  type WaveKind,
  waves,
} from "./waves.ts";
import { helicopterPosition, volley } from "./helicopters.ts";
import { tourEnd } from "./tour.ts";
import { Effects, vent } from "./effects.ts";
import { fleet, position, type Route } from "./fleet.ts";
export const feel = {
  speed: 355,
  response: 14,
  scroll: 95,
  intro: 1.65,
  countdown: 9,
  loop: 1.7,
  bombDuration: .7,
  crashShield: 3,
  crashDamage: 7,
  loopRadius: 250,
  tsunami: 1,
  loopCooldown: 2.6,
};
export type Point = { x: number; y: number };
type Body = Point & { vx: number; vy: number; life: number };
export type Enemy = Point & {
  kind: "boat" | "gun" | "tank" | WaveKind;
  lane?: Lane;
  roll?: number;
  hp: number;
  delay: number;
  flash: number;
  route?: Route;
  heading: number;
  wake: number;
};
export type Shot = Body & {
  kind:
    | "bullet"
    | "seeker"
    | "bot"
    | "laser"
    | "beam"
    | "bomb"
    | "rocket"
    | Round
    | "rock";
  damage?: number;
};
export function isRound(kind: Shot["kind"]): kind is Round {
  return kind in rounds;
}
export const lengthOfRoute = tourEnd;
export class Game {
  readonly lakeSeed = Math.random();
  readonly trafficSeed = Math.random();
  time = 0;
  distance = 0;
  x = 300;
  y = 1040;
  vx = 0;
  vy = 0;
  hp = 5;
  shield = 0;
  score = 0;
  fire = 0;
  missile = 0;
  missileDuration = 1;
  loopTime = 0;
  loopCooldown = 0;
  gear = new Loadout();
  lives = 3;
  tsunamiTime = 0;
  // Signed diagonal distance from the bottom left. Leave room for trailing foam.
  get tsunamiFront() {
    return (1 - this.tsunamiTime / feel.tsunami) * 1940 - 60;
  }
  launchTsunami() {
    this.tsunamiTime = feel.tsunami;
    this.missile = feel.tsunami + .25;
    this.missileDuration = this.missile;
    this.bombWave = undefined;
    this.sound("tsunami", feel.tsunami);
  }
  deathTime = -1;
  bombWave?: Point & { age: number; radius: number };
  get waiting() {
    return this.deathTime >= 0 && this.lives > 0;
  }
  private hurt(duration: number) {
    this.hp--;
    this.gear.losePower(this);
    this.shield = duration;
    this.burst(this, 24);
    if (this.hp) this.sound("hurt");
    if (!this.hp) this.loseLife();
  }
  private loseLife() {
    this.lives--;
    this.deathTime = 0;
    this.shots = [];
    this.bombWave = undefined;
    this.gear.scatter(this);
    this.effects.breakApart(this);
    this.sound("death", 3.1);
  }
  resumeLife() {
    if (!this.waiting) return;
    this.deathTime = -1;
    this.hp = 5;
    this.shield = 3;
    this.vx = this.vy = 0;
    this.fire = this.missile = this.loopCooldown = 0;
    this.sound("respawn");
  }
  private detonate(s: Shot) {
    const radius = 120 + (this.gear.power - 1) * 16;
    this.bombWave = { x: s.x, y: s.y, age: 0, radius };
    this.effects.explode(s, .85);
    this.sound("ripple", feel.bombDuration);
    for (const e of this.enemies) {
      if (e.hp > 0 && e.y >= 0 && Math.hypot(e.x - s.x, e.y - s.y) <= radius) {
        e.hp = 0;
        this.destroy(e, true);
      }
    }
    for (const other of this.shots) {
      if (
        (isRound(other.kind) || other.kind === "rock") &&
        Math.hypot(other.x - s.x, other.y - s.y) <= radius
      ) other.life = 0;
    }
    s.life = 0;
  }
  dodge() {
    if (
      this.hp <= 0 || this.done || this.time < feel.intro ||
      this.loopCooldown > 0
    ) return;
    this.loopTime = feel.loop;
    this.vy = Math.max(0, this.vy);
    this.loopCooldown = feel.loopCooldown;
    this.sweepLoop();
    this.sound("loop", feel.loop);
  }
  private destroy(e: Enemy, loop = false) {
    this.score += 100;
    this.gear.drop(e);
    const falling = crash(e, this.distance, this.time, loop);
    this.crashes.push(falling);
    if (falling.duration) {
      this.effects.emit("flash", e.x, e.y, 0, 0, .18, 42);
      if (!loop) this.sound("fall", falling.duration);
    } else {
      const scale = e.kind === "scout" || e.kind === "wasp" ? .64 : 1;
      this.effects.explode(e, scale);
      this.sound("blast", scale);
    }
  }

  private dissolve(s: Shot) {
    const round = isRound(s.kind) ? rounds[s.kind] : undefined;
    const r = round?.radius ?? (s.kind === "rock" ? 19 : 7);
    this.effects.emit(
      "dissolve",
      s.x,
      s.y,
      s.vx * .07,
      s.vy * .07 - feel.scroll,
      .36,
      r,
      round?.core ?? (s.kind === "laser" ? 0x39ffff : 0xffae30),
    );
  }
  private sweepTsunami(dt: number) {
    this.tsunamiTime = Math.max(0, this.tsunamiTime - dt);
    const front = this.tsunamiFront;
    const reached = (p: Point) => p.x - this.cameraX + 900 - p.y <= front;
    this.shots = this.shots.filter((s) => {
      if (front < 1500 && !reached(s)) return true;
      this.dissolve(s);
      return false;
    });
    this.enemies = this.enemies.filter((e) => {
      if (
        e.y < 0 || e.y > 900 || Math.abs(e.x - this.cameraX - 300) > 300 ||
        !reached(e)
      ) return true;
      this.destroy(e, true);
      return false;
    });
  }
  private sweepLoop() {
    for (const s of this.shots) this.dissolve(s);
    this.shots.length = 0;
    this.enemies = this.enemies.filter((e) => {
      if (
        e.y < 0 || e.y > 900 ||
        Math.hypot(e.x - this.x, e.y - this.y) > feel.loopRadius
      ) return true;
      this.destroy(e, true);
      return false;
    });
  }
  crashes: Crash[] = [];
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  sparks: Body[] = [];
  effects = new Effects();
  private plume = 0;
  private eruption = 0;
  get eyeX() {
    return this.cameraX + 300 + (this.x - this.cameraX - 300) * .65;
  }
  volcano(dt: number, active = true) {
    const y = this.distance - vent.d;
    if (y < 40 || y > 980) return;
    const k = 1 / (1 - vent.z / 650);
    const origin = {
      x: this.eyeX + (vent.x - this.eyeX) * k,
      y: 590 + (y - 590) * k,
    };
    this.plume -= dt;
    if (this.plume <= 0) {
      this.plume = .055;
      const { x, y } = origin;
      this.effects.emit(
        "smoke",
        x,
        y,
        35 + Math.random() * 45,
        -85 - Math.random() * 35,
        1.6,
        24 + Math.random() * 24,
      );
      for (let i = 0; i < 3; i++) {
        this.effects.emit(
          "lava",
          x,
          y,
          Math.random() * 180 - 90,
          -60 - Math.random() * 135,
          .54 + Math.random() * .65,
          3 + Math.random() * 6,
        );
      }
    }
    if (active && this.eruption < 2 && y >= 340 + this.eruption * 320) {
      this.eruption++;
      this.effects.explode(origin, 1.35);
      this.sound("blast", 1.35);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + this.eruption * .29, v = 130 + i % 3 * 42;
        this.shots.push({
          ...origin,
          kind: "rock",
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 4,
        });
      }
    }
  }
  sound: (cue: Cue, amount?: number) => void = () => {};
  constructor(startDistance = 0) {
    this.distance = startDistance;
    const add = (kind: "gun" | "tank", x: number, d: number) =>
      this.enemies.push({
        kind,
        x,
        y: startDistance - d,
        hp: 4,
        delay: .6 + x % 7 * .13,
        flash: 0,
        heading: 0,
        wake: 0,
      });
    for (const lane of waves()) {
      this.enemies.push({
        ...maneuver(lane, startDistance, feel.scroll),
        lane,
        kind: lane.kind,
        hp: stats[lane.kind].hp,
        delay: .68 + Math.abs(lane.slot) * .17,
        flash: 0,
        wake: 0,
      });
    }
    for (const route of fleet()) {
      this.enemies.push({
        ...position(route, startDistance, feel.scroll),
        route,
        kind: "boat",
        wake: 0,
        hp: route.hull === "skiff" ? 2 : route.hull === "catamaran" ? 8 : 6,
        delay: 1 + Math.abs(route.x % 5) * .21,
        flash: 0,
      });
    }
    for (let i = 0; i < 4; i++) add("gun", i % 2 ? 450 : 150, 700 + i * 400);
    for (let i = 0; i < 7; i += 2) {
      add("tank", 150 + (i % 3) * 150, 2300 + i * 135);
    }
    for (let i = 0; i < 12; i += 2) {
      const y = 3300 + i * 175;
      add(
        i % 3 === 0 ? "gun" : "tank",
        300 + 85 * Math.sin((y - 3175) * .007),
        y,
      );
    }
    add("tank", 0, 2640);
    add("tank", 600, 2920);
    this.enemies = this.enemies.filter((e) => e.y < 960);
  }
  // Central dead zone allows fine dodges without dragging the map.
  get cameraX() {
    return Math.sign(this.x - 300) * Math.max(0, Math.abs(this.x - 300) - 120) *
      .5;
  }
  get done() {
    return this.lives === 0 || (this.hp > 0 && this.distance >= lengthOfRoute);
  }
  burst(p: Point, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 35 + Math.random() * 220;
      this.sparks.push({
        x: p.x,
        y: p.y,
        vx: v * Math.cos(a),
        vy: v * Math.sin(a),
        life: .12 + Math.random() * .42,
      });
    }
  }
  step(dt: number, keys: Set<string>) {
    if (this.deathTime >= 0) {
      this.deathTime += dt;
      if (this.waiting) this.gear.driftRecovery(dt);
      this.effects.step(dt, 0);
      if (this.waiting && this.deathTime >= feel.countdown) this.resumeLife();
      return;
    }
    if (this.done) return;
    if (this.bombWave) {
      this.bombWave.age += dt;
      this.bombWave.y += dt * feel.scroll;
      if (this.bombWave.age >= feel.bombDuration) this.bombWave = undefined;
    }
    this.time += dt;
    const previousDistance = this.distance;
    this.distance += feel.scroll * dt;
    this.effects.step(dt, feel.scroll);
    advanceCrashes(this, dt, feel.scroll);
    this.volcano(dt);
    this.shield -= dt;
    this.loopCooldown = Math.max(0, this.loopCooldown - dt);
    const airborne = this.loopTime > 0;
    this.loopTime = Math.max(0, this.loopTime - dt);
    this.fire -= dt;
    this.missile -= dt;
    if (this.time < feel.intro) {
      this.y = 700 + 340 * (1 - this.time / feel.intro) ** 3;
    } else {
      const dx = +keys.has("KeyD") - +keys.has("KeyA"),
        dy = +keys.has("KeyS") - +(!airborne && keys.has("KeyW"));
      const speed = feel.speed / Math.max(1, Math.hypot(dx, dy)),
        gain = 1 - Math.exp(-feel.response * dt);
      this.vx += (dx * speed - this.vx) * gain;
      this.vy += (dy * speed - this.vy) * gain;
      this.x = Math.max(-120, Math.min(720, this.x + this.vx * dt));
      this.y = Math.max(50, Math.min(855, this.y + this.vy * dt));
      this.gear.update(this, dt);
      if (!this.loopTime && !this.tsunamiTime) this.gear.fire(this, dt, keys);
    }
    for (const e of this.enemies) {
      if (e.lane) {
        if (this.distance < e.lane.entry - 140) continue;
        if (e.lane.kind === "drone") {
          Object.assign(e, maneuver(e.lane, this.distance, feel.scroll));
          e.flash -= dt;
          if (this.time >= feel.intro) {
            updateDrone(
              this,
              e,
              (previousDistance - e.lane.entry) / feel.scroll,
              (this.distance - e.lane.entry) / feel.scroll,
              e.lane.slot,
            );
          }
          continue;
        }
        if ("pattern" in e.lane) {
          const h = e.lane, t = (this.distance - h.entry) / feel.scroll;
          const pose = helicopterPosition(h, t);
          const dx = pose.x - e.x;
          e.x = pose.x;
          e.y = pose.y;
          e.roll = Math.max(-.32, Math.min(.32, dx / (dt * 1350)));
          e.heading = Math.atan2(this.x - e.x, this.y - e.y);
          e.flash -= dt;
          if (
            this.time >= feel.intro && e.y > 30 && e.y < 815 &&
            Math.abs(e.x - this.cameraX - 300) < 278 &&
            Math.hypot(this.x - e.x, this.y - e.y) > 95
          ) {
            const heavy = e.kind === "tandem" || e.kind === "gunship";
            for (
              const offset of volley(
                h,
                (previousDistance - h.entry) / feel.scroll,
                t,
              )
            ) {
              const a = e.heading + offset, speed = heavy ? 212 : 168;
              this.shots.push({
                kind: projectile(e, offset),
                x: e.x,
                y: e.y,
                vx: Math.sin(a) * speed,
                vy: Math.cos(a) * speed,
                life: 5,
              });
            }
          }
          continue;
        }
        Object.assign(e, maneuver(e.lane, this.distance, feel.scroll));
        if (
          (e.kind === "jeep" || e.kind === "bike" || e.kind === "snowmobile") &&
          e.y > 0
        ) {
          e.wake -= dt;
          if (e.wake <= 0) {
            const width = e.kind === "bike" ? 0 : 13;
            for (const side of [-1, 1]) {
              this.effects.emit(
                e.kind === "snowmobile" ? "powder" : "dust",
                e.x + side * width,
                e.y - 22,
                side * (8 + Math.random() * 20),
                -30 - Math.random() * 35,
                .4 + Math.random() * .35,
                5 + Math.random() * 5,
              );
            }
            e.wake = .052;
          }
        }
        if ((e.kind === "kayak" || e.kind === "cutter") && e.y > 0) {
          e.wake -= dt;
          if (e.wake <= 0) {
            this.effects.wake(e, e.heading, e.kind === "kayak");
            e.wake = .045;
          }
        }
      } else if (e.route) {
        Object.assign(e, position(e.route, this.distance, feel.scroll));
        if (e.y > -50 && Math.abs(e.x - this.cameraX - 300) < 420) {
          e.wake -= dt;
          if (e.wake <= 0) {
            this.effects.wake(e, e.heading, e.route.hull === "skiff");
            e.wake = .04;
          }
        }
      } else {
        e.y += feel.scroll * dt;
        if (e.kind === "tank" && e.y > -50) {
          const d = this.distance - e.y;
          if (d > 3200) {
            // Follow the centerline of the winding highway, including its tangent.
            const blocked = this.enemies.some((other) =>
              other !== e && !other.lane && !other.route && other.y > e.y &&
              other.y - e.y < 68
            );
            if (!blocked) e.y += 35 * dt;
            const phase = (this.distance - e.y - 3175) * .007;
            e.x = 300 + 85 * Math.sin(phase);
            e.heading = Math.atan(-85 * .007 * Math.cos(phase));
          } else if (d > 2275 && d < 3175) {
            e.y += Math.min(d - 2275, dt * 42);
          }
        }
      }
      e.flash -= dt;
      if (e.y < 30 || e.y > 850 || Math.abs(e.x - this.cameraX - 300) > 285) {
        continue;
      }

      if (this.time < feel.intro) continue;
      e.delay -= dt;
      if (e.delay <= 0) {
        const farm = e.kind === "tractor" || e.kind === "harvester";
        const origin = farm ? farmerPose(e, this) : e;
        const angle = Math.atan2(this.y - origin.y, this.x - origin.x);
        const speed = farm ? 223 : e.kind === "jet" ? 285 : 185;
        const spread = e.kind === "airship"
          ? [-.31, 0, .31]
          : e.kind === "harvester"
          ? [-.13, .13]
          : [0];
        for (const offset of spread) {
          this.shots.push({
            kind: projectile(e, offset),
            x: origin.x,
            y: origin.y,
            vx: speed * Math.cos(angle + offset),
            vy: speed * Math.sin(angle + offset),
            life: 5,
          });
        }
        e.delay = e.lane && !("pattern" in e.lane)
          ? stats[e.lane.kind].reload
          : e.route?.hull === "skiff"
          ? 4
          : 2.25;
      }
    }
    if (this.loopTime > 0) this.sweepLoop();
    if (this.tsunamiTime > 0) this.sweepTsunami(dt);
    if (
      this.time >= feel.intro && !this.loopTime && !this.tsunamiTime &&
      this.shield <= 0
    ) {
      for (const e of this.enemies) {
        if (
          e.hp <= 0 || Math.hypot(e.x - this.x, e.y - this.y) > enemySize(e) + 8
        ) continue;
        e.hp -= feel.crashDamage;
        e.flash = .12;
        if (e.hp <= 0) this.destroy(e);
        this.hurt(feel.crashShield);
        break;
      }
    }
    const guards = Array.from(
      { length: this.gear.robots },
      (_, i) => robotPose(this, i),
    );
    for (const s of this.shots) {
      if (s.life <= 0) continue;
      if (s.kind === "rocket" || s.kind === "seeker") guide(this, s);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (guards.length && isRound(s.kind)) {
        const reach = 15 + rounds[s.kind].radius;
        if (guards.some((r) => Math.hypot(s.x - r.x, s.y - r.y) <= reach)) {
          this.dissolve(s);
          s.life = 0;
          continue;
        }
      }
      if (s.kind === "bomb") {
        if (s.y <= 225) {
          s.y = Math.max(25, s.y);
          this.detonate(s);
        }
        continue;
      }
      if (
        (s.kind === "rock" || s.kind === "shell") &&
        Math.floor(s.life * 24) !== Math.floor((s.life + dt) * 24)
      ) {
        this.effects.emit(
          "trail",
          s.x,
          s.y,
          -s.vx * .15 + Math.random() * 70 - 35,
          -s.vy * .15 - feel.scroll + Math.random() * 70 - 35,
          .36,
          s.kind === "shell" ? 7 : 19,
        );
      }
      if (s.kind === "rock" || isRound(s.kind)) {
        if (
          !this.loopTime && !this.tsunamiTime && this.shield <= 0 &&
          Math.hypot(s.x - this.x, s.y - this.y) <
            (s.kind === "rock" ? 29 : 6 + rounds[s.kind].radius)
        ) {
          s.life = 0;
          this.hurt(1.4);
          if (!this.hp) break;
        }
        continue;
      }
      for (const e of this.enemies) {
        if (
          e.hp <= 0 || e.y < 0 ||
          Math.hypot(
              e.x - s.x,
              Math.max(
                0,
                Math.abs(e.y - s.y) -
                  (s.kind === "beam" ? 36 : s.kind === "laser" ? 9 : 0),
              ),
            ) >
            (e.lane ? stats[e.lane.kind].radius : 24)
        ) {
          continue;
        }
        s.life = 0;
        e.hp -= s.damage ?? (s.kind === "rocket" ? 10 : 1);
        e.flash = .06;
        this.burst(s, 4);
        if (e.hp <= 0) this.destroy(e);
        break;
      }
    }
    for (const p of this.sparks) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.sparks = this.sparks.filter((p) => p.life > 0);
    this.enemies = this.enemies.filter((e) => e.hp > 0 && e.y < 960);
    this.shots = this.shots.filter((s) => s.life > 0 && s.y > -40 && s.y < 940);
  }
}
