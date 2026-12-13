// Routes use map distance, so entering a stage mid-flight preserves formations.
export type Hull = "patrol" | "skiff" | "catamaran";
export type Route = {
  hull: Hull;
  x: number;
  d: number;
  speed: number;
  sway: number;
  side: number;
  bend?: number;
};
export function fleet() {
  const routes: Route[] = [];
  function south(
    x: number,
    d: number,
    hull: Hull,
    speed: number,
    sway: number,
    bend = 0,
  ) {
    routes.push({ x, d, hull, speed, sway, bend, side: 0 });
  }
  south(300, 60, "patrol", 34, 8);
  south(110, 300, "skiff", 80, 47);
  south(447, 480, "catamaran", 43, 55);
  south(615, 745, "patrol", 53, 30);
  south(40, 1360, "patrol", 40, 36);
  south(606, 1570, "catamaran", 48, 32);
  south(-22, 1950, "patrol", 43, 30);
  for (const [x, d] of [[220, 1090], [220, 1850]]) {
    for (let i = 0; i < 4; i++) {
      south(
        x + i * 54,
        d + Math.abs(i - 1.5) * 69,
        i === 2 ? "catamaran" : "skiff",
        112,
        12,
        175,
      );
    }
  }
  // East/west channels between islands. Offset the followers along the channel.
  for (
    const [d, side, speed] of [[390, 1, 188], [900, -1, 210], [1300, 1, 230], [
      1700,
      -1,
      198,
    ]]
  ) {
    for (let i = 0; i < 4; i++) {
      routes.push({
        x: 300 - side * (515 + i * 80),
        d: d + (i % 2 ? 19 : -19),
        speed,
        sway: 11,
        side,
        hull: i === 3 ? "catamaran" : "skiff",
      });
    }
  }
  return routes;
}
export function position(r: Route, distance: number, scroll: number) {
  const t = Math.max(0, (distance - r.d + (r.side ? 0 : 60)) / scroll);
  const phase = t * (r.side ? 2.2 : 1.15);
  const drift = r.sway * Math.sin(phase);
  const lateral = r.sway * Math.cos(phase) * (r.side ? 2.2 : 1.15);

  const vy = r.side ? lateral : r.speed;
  const channel = (r.d - vy * t - 700) * Math.PI / 400;
  const bend = r.bend ?? 0;
  const vx = r.side ? r.side * r.speed : lateral;
  return {
    x: r.x + (r.side ? vx * t : drift + bend * Math.cos(channel)),
    y: distance - r.d + (r.side ? drift : vy * t),
    heading: Math.atan2(vx + bend * Math.sin(channel) * vy * Math.PI / 400, vy),
  };
}
