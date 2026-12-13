import type { Enemy, Game, Point, Shot } from "./game.ts";
import { stats } from "./waves.ts";

export const primaryNames = ["BULLETS", "HOMING", "LASER", "PLASMA"];
export const secondaryNames = ["MISSILE", "BOMB", "ROBOT"];
const guns = ["bullet", "seeker", "laser", "beam"] as const;
export const robotLimit = 6;
type Prize = "medal" | "power" | "primary" | "secondary" | "robot";
export type Pickup = Point & { kind: Prize; age: number; recovery?: number };
export function enemySize(e: Enemy) {
  return e.lane
    ? stats[e.lane.kind].radius
    : e.route?.hull === "skiff"
    ? 17
    : e.route?.hull === "catamaran"
    ? 35
    : e.kind === "boat"
    ? 27
    : 24;
}
export function robotPose(g: Game, i: number) {
  const angle = g.time * 1.95 + i * 2 * Math.PI / g.gear.robots;
  const dx = Math.sin(angle), dy = -Math.cos(angle);
  // Each slot has its own breathing rate and phase, independent of fleet size.
  const radius = 92 + 28 * Math.sin(g.time * (2.15 + .23 * i) + i * 2.4);
  return { x: g.x + dx * radius, y: g.y + dy * radius, dx, dy, angle };
}
export function guide(g: Game, s: Shot) {
  const missile = s.kind === "rocket";
  let best = -Infinity, target: Enemy | undefined;
  for (const e of g.enemies) {
    if (
      e.hp <= 0 || e.y < 0 || e.y > 900 ||
      Math.abs(e.x - g.cameraX - 300) > 300 || (!missile && e.y > s.y)
    ) continue;
    const rank = (missile ? enemySize(e) * 2000 : 0) -
      Math.hypot(e.x - s.x, e.y - s.y);
    if (rank > best) {
      best = rank;
      target = e;
    }
  }
  if (!target) return;
  const a = Math.atan2(target.y - s.y, target.x - s.x);
  const speed = missile ? 570 : 810;
  s.vx = speed * Math.cos(a);
  s.vy = speed * Math.sin(a);
}

function initial() {
  return { primary: 0, secondary: 0, power: 1, robots: 0 };
}
export class Loadout {
  primary = 0;
  secondary = 0;
  power = 1;
  robots = 0;
  best = initial();
  drops: Pickup[] = [];
  message = "";
  messageUntil = 0;
  private chime = 0;
  private nextPrimary = true;
  private robotTimer = 0;
  private get secondaryLimit() {
    return this.robots >= robotLimit ? 1 : 2;
  }
  private remember() {
    for (const key of ["primary", "secondary", "power", "robots"] as const) {
      this.best[key] = Math.max(this.best[key], this[key]);
    }
  }
  drop(e: Enemy) {
    const size = enemySize(e);
    let kind: Prize = size < 23 ? "medal" : "power";
    if (size >= 29) {
      if (this.primary === 3 && this.secondary === this.secondaryLimit) {
        kind = this.robots < robotLimit ? "robot" : "power";
      } else {
        kind = this.primary < 3 &&
            (this.nextPrimary || this.secondary === this.secondaryLimit)
          ? "primary"
          : "secondary";
        this.nextPrimary = kind === "secondary";
      }
    }
    this.drops.push({ x: e.x, y: e.y, kind, age: 0 });
  }
  scatter(g: Game) {
    this.remember();
    this.messageUntil = 0;
    this.drops = this.drops.filter((p) => !p.recovery);
    Object.assign(this, initial());
    // Each token carries an absolute checkpoint, so collection order cannot
    // downgrade a weapon or duplicate levels across consecutive deaths.
    const missing: Pickup[] = [];
    for (const key of ["primary", "secondary", "power", "robots"] as const) {
      for (let i = this[key] + 1; i <= this.best[key]; i++) {
        missing.push({
          x: g.x,
          y: g.y,
          kind: key === "robots" ? "robot" : key,
          age: 0,
          recovery: i,
        });
      }
    }
    for (const [i, p] of missing.entries()) {
      const a = i * 2.4, r = 48 + Math.sqrt(i) * 25;
      p.x = Math.max(-115, Math.min(715, g.x + Math.cos(a) * r));
      p.y = Math.max(75, Math.min(820, g.y + Math.sin(a) * r));
      this.drops.push(p);
    }
  }
  private collect(g: Game, p: Pickup) {
    const previous = {
      primary: this.primary,
      secondary: this.secondary,
      robots: this.robots,
    };
    const score = g.score;
    if (p.kind === "medal") g.score += 250;
    else {
      const key = p.kind === "robot" ? "robots" : p.kind;
      const cap = {
        primary: 3,
        secondary: this.secondaryLimit,
        power: 5,
        robots: robotLimit,
      }[key];
      if (p.recovery) this[key] = Math.max(this[key], p.recovery);
      else if (this[key] < cap) this[key]++;
      else if (key === "primary" && this.secondary < this.secondaryLimit) {
        this.secondary++;
      } else if (key === "secondary" && this.primary < 3) this.primary++;
      else if (this.power < 5) this.power++;
      else g.score += 500;
      if (this.robots === robotLimit) {
        this.secondary = Math.min(this.secondary, 1);
        this.best.secondary = Math.min(this.best.secondary, 1);
      }
      this.remember();
    }
    this.message = p.recovery
      ? "LOADOUT RECOVERED"
      : g.score > score
      ? "+" + (g.score - score)
      : this.primary > previous.primary
      ? primaryNames[this.primary]
      : this.secondary > previous.secondary
      ? secondaryNames[this.secondary]
      : this.robots > previous.robots
      ? "ROBOT ×" + this.robots
      : "POWER " + this.power;
    this.messageUntil = g.time + .85;
    g.burst(p, 7);
    if (g.time < this.chime) return;
    this.chime = g.time + .065;
    g.sound(
      p.kind === "medal" ? 950 : 510,
      p.kind === "medal" ? 1600 : 1350,
      .16,
    );
  }
  update(g: Game, dt: number) {
    this.drops = this.drops.filter((p) => {
      p.age += dt;
      const dx = g.x - p.x, dy = g.y - p.y, r = Math.hypot(dx, dy);
      if (p.recovery && p.age < .2) return true;
      if (r < 33) {
        this.collect(g, p);
        return false;
      }
      if (p.recovery || r < 85) {
        const travel = Math.min(r, dt * (p.recovery ? 740 : 490));
        p.x += dx / r * travel;
        p.y += dy / r * travel;
      } else {
        p.y += dt * 88;
        p.x += dt * 18 * Math.cos(p.age * 3);
      }
      return p.y < 955;
    });
  }
  fire(g: Game, dt: number, keys: Set<string>) {
    if (keys.has("Space") && g.fire <= 0) {
      g.fire = .095 - (this.power - 1) * .006;
      g.sound(770 + this.primary * 100, 190, .075);
      for (const side of [-12, 12]) {
        g.shots.push({
          kind: guns[this.primary],
          x: g.x + side,
          y: g.y - 12,
          vx: 0,
          vy: -[900, 810, 1150, 1250][this.primary],
          life: 1.2,
          damage: [1, 1, 2, 3][this.primary] + this.power - 1,
        });
      }
    }
    if (keys.has("KeyM") && g.missile <= 0) {
      const cooldown = 1 - (this.power - 1) * .09;
      if (this.secondary === 2) {
        if (this.robots < robotLimit) {
          this.robots++;
          // The deployment is spent. Recover the robot itself after a death.
          this.secondary = 0;
          this.best.secondary = 0;
          this.remember();
          this.message = "ROBOT ×" + this.robots;
          this.messageUntil = g.time + .85;
          g.sound(430, 1250, .3);
        } else this.robotTimer = 0;
        g.missile = .86 * cooldown;
      } else {
        g.missile = 1.35 * cooldown;
        g.sound(110, 580, .32);
        g.shots.push({
          kind: this.secondary ? "bomb" : "rocket",
          x: g.x,
          y: g.y - 20,
          vx: 0,
          vy: -570,
          life: 2,
          damage: 10 + 3 * (this.power - 1),
        });
      }
    }
    this.robotTimer -= dt;
    if (this.robots && this.robotTimer <= 0) {
      this.robotTimer = .18 - this.power * .014;
      for (let i = 0; i < this.robots; i++) {
        const { x, y, dx, dy } = robotPose(g, i);
        g.shots.push({
          kind: "bot",
          x,
          y,
          vx: dx * 650,
          vy: dy * 650,
          life: 1.45,
          damage: this.power + 1,
        });
      }
    }
  }
}
