// Map centers, vertical compression and radii shared with the shoreline shader.
export const lakes = [
  { x: 40, d: 3800, aspect: .63, r: 143 },
  { x: 561, d: 4680, aspect: .76, r: 119 },
  { x: 63, d: 5470, aspect: .52, r: 98 },
];
export const lakeDistances = lakes.map(({ x, d, aspect, r }) =>
  `(length((p-vec2f(${x}.,${d}.))*vec2f(1.,${aspect}))-${r}.)`
);
export const flightTime = .68;

// Sample the event from game time so pausing freezes even the splash droplets.
export function fishJumps(distance: number, time: number, seed: number) {
  const jumps = [];
  for (const lake of lakes) {
    const y = distance - lake.d;
    if (y < -180 || y > 1060) continue;
    const clock = time + lake.d * .013 + seed * 9;
    const slot = Math.floor(clock / 4.5);
    const random = (n: number) => {
      const v = Math.sin(slot * 73.3 + lake.x + n * 19 + seed * 211) *
        43758.545;
      return v - Math.floor(v);
    };
    const age = clock - slot * 4.5 - .2 - random(1) * 2.3;
    if (age < 0 || age > flightTime + .98) continue;
    const dir = random(2) < .5 ? -1 : 1;
    const center = lake.x + (random(3) - .5) * 24;
    jumps.push({
      age,
      dir,
      x: center - 23 * dir,
      y: y + (random(4) - .5) * 84,
    });
  }
  return jumps;
}
