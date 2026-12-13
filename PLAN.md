The idea is to create a 2D vertical shooter with lots of eye candy created using shader, particle and 3D effects.
Create the initial project foundation with the following strict requirements.

**Technology**
- macOS development environment.
- Deno as the only build runtime.
- TypeScript in strict mode.
- Native WebGPU API.
- Native Web Audio API.
- WGSL shaders.
- Zero third-party dependencies by default.
- No Node.js, npm, Bun, Python or external game engines.
- No backend required for the finished game.

**Distribution**
- Generate a single self-contained dist/game.html.
- Embed all JavaScript, shaders, CSS and assets.
- No external runtime dependencies.
- No network requests.
- Prioritize small file size and performance.
- Support offline execution where browser security permits.

**Development**
- Use Deno's built-in bundler, type checker, formatter, linter and test runner.
- Verify available CLI options against the installed Deno version.
- Provide a minimal local development server with automatic rebuilding.
- Use modular source files.
- Keep the build system as small as possible.

**Phase 00**
- Create a starting point, player ship zooming in from out of screen down onto the top down scrolling playfield
- WASD for moving, SPACE for shooting main weapon, M for missiles (or other selected secondary weapons later)
- The background should be start out at sea, flying over small tropical, islands before entering the main land
- Have some enemies, ships on sea, turrets on islands, tanks and other items on the land
- I want to tweak the feeling of the gameplay before planning next phases, so implement in steps so I can playtest all the time if I want
