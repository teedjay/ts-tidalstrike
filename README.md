# Tidal Strike

Tidal Strike is a vertical arcade shooter with cel-shaded 3D graphics. Fly
through eleven regions, from tropical islands to polar ice fields and four city
flyovers. Dodge enemy formations, launch homing missiles, and loop over incoming
fire.

## Requirements

- **To play**, use a keyboard and a browser with WebGPU and Web Audio enabled.
- **To build or run the development server**, install [Deno](https://deno.com/).
  The project was tested with Deno 2.9.8 on macOS. No third-party packages are
  needed.

## Run locally

From the project root, run

```sh
deno task dev
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000/) and press **Space** to
launch. The server rebuilds automatically when you edit files in `src/`. Refresh
the browser to see your changes. Press **Ctrl+C** in the terminal to stop the
server.

## Build for offline play

```sh
deno task build
```

The build produces a single self-contained file,
[dist/game.html](dist/game.html). You can open it directly in a browser that
allows WebGPU for local files. If your browser blocks WebGPU there, use the
local server above.

## Controls

Fly close to collect a drop. A gold medal from a small enemy adds 250 points.
Green **+** pickups from medium enemies strengthen both equipped weapons up to
power level 5. Large enemies drop cyan **P** and pink **M** upgrades.

- **Space** advances from bullets to homing bullets, short lasers and long
  plasma beams.
- **M** starts with a missile that seeks the largest visible enemy. The next
  upgrade drops a bomb that clears nearby enemies and shots in the upper quarter
  of the screen. At the final upgrade, press **M** to deploy one robot and
  return to missiles. Upgrade again or collect pink **R** badges to build a
  fleet of up to six. Each robot moves in and out independently as it orbits and
  fires outward only when you fire with **Space**. Robots always intercept enemy
  bullets on contact, even while idle. With all six deployed, the final **M**
  upgrade becomes a tsunami. It sweeps from bottom left to top right, clearing
  enemies and shots across the screen. You keep the robots and return to homing
  missiles.

You start with three lives and five hull points per life. After losing a life,
press **Space** to continue immediately or wait for the nine-second countdown.
Your score and position carry over. Recovery pickups fly back to the ship and
restore your best equipment from the run, including robots. You have three
seconds of protection. After **GAME OVER**, press **Space** to start a new run.

| Key     | Action                                                                                |
| ------- | ------------------------------------------------------------------------------------- |
| W A S D | Move                                                                                  |
| Space   | Launch, continue or hold to fire                                                      |
| M       | Use the current secondary weapon                                                      |
| N       | Loop to clear all shots and destroy nearby enemies                                    |
| Esc     | Pause or resume                                                                       |
| Q       | Quit to the title screen while paused                                                 |
| R       | Restart                                                                               |
| 1–7     | Sea, coastal city, farms, peaks, dunes, glaciers, or ice floes                        |
| 8       | London – Big Ben, Tower Bridge and the London Eye                                     |
| 9       | Paris – Eiffel Tower, Louvre Pyramid and Arc de Triomphe                              |
| 0       | New York – Statue of Liberty, Brooklyn Bridge, Empire State Building and Central Park |
| -       | Rome – Colosseum, Pantheon and Roman aqueduct                                         |

The four city stages follow the polar sea. Each combines landmarks in a stylized
layout designed for the flight path. Press a stage key at any time to start a
new run there.
