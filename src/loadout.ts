import type { Enemy, Game, Point, Shot } from "./game.ts";
import { stats } from "./waves.ts";

export const primaryNames = ["BULLETS", "HOMING", "LASER", "PLASMA"];
export const secondaryNames = ["MISSILE", "BOMB", "ROBOT"];
const guns = ["bullet", "seeker", "laser", "beam"] as const;
export const robotLimit = 6;
type Prize = "medal" | "power" | "primary" | "secondary" | "robot";
export type Pickup = Point & {
  kind: Prize;
  age: number;
  recovery?: number;
  target?: Point & { speed: number };
};
export const recoveryLifetime = 12;
export function recoveryOpacity(age: number) {
  const remaining = recoveryLifetime - age;
  if (remaining >= 4) return 1;
  if (remaining <= 0) return 0;
  if (remaining < 1.5) return remaining / 1.5;
  return .62 + .38 * Math.cos((4 - remaining) * Math.PI * 4);
}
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
export const powerDuration = 12;
export class Loadout {
  primary = 0;
  secondary = 0;
  power = 1;
  private elapsed = 0;
  get powerMeter() {
    return this.power - this.elapsed / powerDuration;
  }
  robots = 0;
  best = initial();
  drops: Pickup[] = [];
  message = "";
  messageUntil = 0;
  private upgrades: ("primary" | "secondary")[] = [];
  losePower(g: Game) {
    this.remember();
    if (this.power > 1) {
      this.power--;
      this.message = "POWER " + this.power;
    } else {
      const slot = this.upgrades.pop() ??
        (this.primary ? "primary" : "secondary");
      if (!this[slot]) return;
      this[slot]--;
      this.power = 5;
      this.message = "DOWN TO " +
        (slot === "primary" ? primaryNames[this.primary] : this.secondaryName);
    }
    this.messageUntil = g.time + .85;
  }
  private chime = 0;
  private nextPrimary = true;
  private robotTimer = 0;
  get secondaryName() {
    return this.secondary === 2 && this.robots === robotLimit
      ? "TSUNAMI"
      : secondaryNames[this.secondary];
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
      if (this.primary === 3 && this.secondary === 2) {
        kind = this.robots < robotLimit ? "robot" : "power";
      } else {
        kind = this.primary < 3 &&
            (this.nextPrimary || this.secondary === 2)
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
    this.elapsed = 0;
    this.upgrades = [];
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
    if (!missing.length) return;
    // Divide the available arc evenly. Near an edge, fan back into the viewport.
    const rays = [];
    for (let i = 0; i < 180; i++) {
      const a = i * Math.PI / 90, dx = Math.cos(a), dy = Math.sin(a);
      const reach = Math.min(
        420,
        dx === 0
          ? Infinity
          : ((dx > 0 ? g.cameraX + 566 : g.cameraX + 34) - g.x) / dx,
        dy === 0 ? Infinity : ((dy > 0 ? 804 : 68) - g.y) / dy,
      );
      if (reach >= 200) rays.push({ dx, dy, reach });
    }
    const phase = Math.random() * rays.length;
    for (const [i, p] of missing.entries()) {
      const { dx, dy, reach } = rays[
        Math.floor((phase + i * rays.length / missing.length) % rays.length)
      ];
      const distance = 200 +
        (reach - 200) * (.2 + .4 * (i % 2) + Math.random() * .4);
      p.target = {
        x: g.x + dx * distance,
        y: g.y + dy * distance,
        speed: .24 + Math.random() * .32,
      };
      p.x += dx * 64;
      p.y += dy * 64;
      this.drops.push(p);
    }
  }
  driftRecovery(dt: number) {
    for (const p of this.drops) {
      if (!p.target) continue;
      const step = 1 - Math.exp(-dt * p.target.speed);
      p.x += (p.target.x - p.x) * step;
      p.y += (p.target.y - p.y) * step;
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
      this.elapsed = 0;
      const key = p.kind === "robot" ? "robots" : p.kind;
      const cap = {
        primary: 3,
        secondary: 2,
        power: 5,
        robots: robotLimit,
      }[key];
      if (p.recovery) this[key] = Math.max(this[key], p.recovery);
      else if (this[key] < cap) this[key]++;
      else if (key === "primary" && this.secondary < 2) {
        this.secondary++;
      } else if (key === "secondary" && this.primary < 3) this.primary++;
      else if (this.power < 5) this.power++;
      else g.score += 500;

      // Recovery restores checkpoints in any order, including power first.
      for (const slot of ["primary", "secondary"] as const) {
        for (let level = previous[slot]; level < this[slot]; level++) {
          this.upgrades.push(slot);
          if (!p.recovery) this.power = 1;
        }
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
      ? this.secondaryName
      : this.robots > previous.robots
      ? "ROBOT ×" + this.robots
      : "POWER " + this.power;
    this.messageUntil = g.time + .85;
    g.burst(p, 7);
    if (g.time < this.chime) return;
    this.chime = g.time + .065;
    g.sound(p.kind === "medal" ? "medal" : "upgrade");
  }
  update(g: Game, dt: number) {
    if (this.power > 1 || this.primary || this.secondary) {
      this.elapsed += dt;
      if (this.elapsed >= powerDuration) {
        this.elapsed -= powerDuration;
        this.losePower(g);
      }
    } else this.elapsed = 0;
    this.driftRecovery(dt);
    this.drops = this.drops.filter((p) => {
      p.age += dt;
      if (p.recovery && p.age >= recoveryLifetime) return false;
      const dx = g.x - p.x, dy = g.y - p.y, r = Math.hypot(dx, dy);
      if (p.recovery && p.age < .2) return true;
      if (r < 33) {
        this.collect(g, p);
        return false;
      }
      if (p.recovery) return true;
      if (r < 85) {
        const travel = Math.min(r, dt * 490);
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
    const firing = keys.has("Space") && g.fire <= 0;
    if (firing) {
      g.fire = .095 - (this.power - 1) * .006;
      g.sound(guns[this.primary]);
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
          this.message = "ROBOT ×" + this.robots;
          g.sound("deploy");
          g.missileDuration = g.missile = .86 * cooldown;
        } else {
          g.launchTsunami();
          this.message = "TSUNAMI";
        }
        this.messageUntil = g.time + .85;
        this.secondary = 0;
        this.best.secondary = 0;
        this.upgrades = this.upgrades.filter((slot) => slot !== "secondary");
        this.remember();
      } else {
        g.missileDuration = g.missile = 1.35 * cooldown;
        g.sound(this.secondary ? "bomb" : "rocket");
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
    if (g.tsunamiTime > 0) return;
    this.robotTimer -= dt;
    if (firing && this.robots && this.robotTimer <= 0) {
      this.robotTimer = .18 - this.power * .014;
      g.sound("bot");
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
