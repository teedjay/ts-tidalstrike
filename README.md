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

| Key     | Action                                                                                |
| ------- | ------------------------------------------------------------------------------------- |
| W A S D | Move                                                                                  |
| Space   | Launch or hold to fire                                                                |
| M       | Launch a homing missile                                                               |
| N       | Loop to clear all shots and destroy nearby enemies                                    |
| P       | Pause or resume                                                                       |
| R       | Restart                                                                               |
| 1–7     | Sea, coastal city, farms, peaks, dunes, glaciers, or ice floes                        |
| 8       | London – Big Ben, Tower Bridge and the London Eye                                     |
| 9       | Paris – Eiffel Tower, Louvre Pyramid and Arc de Triomphe                              |
| 0       | New York – Statue of Liberty, Brooklyn Bridge, Empire State Building and Central Park |
| -       | Rome – Colosseum, Pantheon and Roman aqueduct                                         |

The four city stages follow the polar sea. Each combines landmarks in a stylized
layout designed for the flight path. Press a stage key at any time to start a
new run there.
