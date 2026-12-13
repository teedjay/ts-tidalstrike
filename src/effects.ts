import type { Point } from "./game.ts";

type Effect =
  | "shard"
  | "dissolve"
  | "dust"
  | "powder"
  | "trail"
  | "foam"
  | "smoke"
  | "fire"
  | "spark"
  | "flash"
  | "lava";
type Particle = Point & {
  kind: Effect;
  vx: number;
  vy: number;
  life: number;
  total: number;
  size: number;
  tone: number;
};
export const vent = { x: 160, d: 5100, z: 145 };
export class Effects {
  particles: Particle[] = [];
  emit(
    kind: Effect,
    x: number,
    y: number,
    vx: number,
    vy: number,
    total: number,
    size: number,
    tone = 0,
  ) {
    this.particles.push({ kind, x, y, vx, vy, total, life: total, size, tone });
  }
  wake(p: Point, heading: number, small: boolean) {
    const x = Math.sin(heading), y = Math.cos(heading);
    const length = small ? 20 : 30;
    for (const side of [-1, 1]) {
      const offset = side * (small ? 7 : 13);
      const spread = side * (14 + Math.random() * 20);
      this.emit(
        "foam",
        p.x - x * length + y * offset,
        p.y - y * length - x * offset,
        y * spread - 20 * x,
        -x * spread - 20 * y,
        .55 + Math.random() * .55,
        3 + Math.random() * 5,
      );
    }
    this.emit(
      "foam",
      p.x - x * length,
      p.y - y * length,
      -x * 40,
      -y * 40,
      .6,
      8,
    );
  }
  explode(p: Point, scale = 1) {
    this.emit("flash", p.x, p.y, 0, 0, .38, 115 * scale);
    for (let i = 0; i < 65; i++) {
      const a = i * 2.4, v = (.4 + Math.random() * .6) * scale;
      const x = Math.cos(a) * v, y = Math.sin(a) * v;
      if (i < 12) {
        this.emit(
          "smoke",
          p.x,
          p.y,
          x * 93,
          y * 87 - 54,
          1 + Math.random() * .55,
          48 * v,
        );
      }
      if (i < 18) {
        this.emit(
          "fire",
          p.x,
          p.y,
          x * 185,
          y * 185,
          .38 + Math.random() * .22,
          44 * v,
        );
      }
      this.emit(
        "spark",
        p.x,
        p.y,
        x * 440,
        y * 440,
        .42 + Math.random() * .56,
        3 + Math.random() * 3,
      );
    }
  }
  breakApart(p: Point) {
    this.explode(p, 3.1);
    for (let i = 0; i < 20; i++) {
      const angle = (i + Math.random() * .6) * Math.PI / 10;
      const speed = 260 + Math.random() * 430;
      this.emit(
        "shard",
        p.x,
        p.y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        1 + Math.random() * .7,
        5 + Math.random() * 8,
        i,
      );
    }
  }
  step(dt: number, scroll: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += (p.vy + scroll) * dt;
      if (p.kind === "shard") {
        const age = p.total - p.life;
        p.vx *= 1 - dt;
        p.vy += (230 - p.vy) * dt;
        const r = p.size * Math.min(1, p.life * 3);
        if (
          p.life > 0 && Math.floor(age * 24) !== Math.floor((age - dt) * 24)
        ) {
          this.emit("trail", p.x, p.y, 0, -26, .18, r);
          if (Math.floor(age * 24) % 2 === 0) {
            this.emit("smoke", p.x, p.y, 0, -45, .55, r * 1.5, p.tone % 2);
            this.emit(
              "spark",
              p.x,
              p.y,
              Math.random() * 160 - 80,
              -110,
              .34,
              2,
            );
          }
        }
      }
      if (p.kind === "spark" || p.kind === "lava") p.vy += 260 * dt;
      if (p.kind === "fire" || p.kind === "spark") {
        p.vx *= 1 - 1.6 * dt;
        p.vy *= 1 - 1.6 * dt;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }
}
