import { primaryNames, secondaryNames } from "./loadout.ts";
import { cities, cityLength, cityStarts, tourStart } from "./tour.ts";
import { Game } from "./game.ts";
import { renderer } from "./render.ts";
const lives = document.querySelector("#lives")!,
  primary = document.querySelector("#primary")!,
  power = document.querySelector("#power")!,
  hint = document.querySelector<HTMLElement>("#hint")!;
const gain = document.querySelector("#gain")!;
const place = document.querySelector("#place")!;
const shortcuts = "1234567890-";
const starts = [0, 2220, 3260, 4410, 5980, 7860, 9780, ...cityStarts];
const panel = document.querySelector("section")!,
  button = document.querySelector("button")!,
  title = document.querySelector("h1")!;
const loopStatus = document.querySelector("#loop")!;
const score = document.querySelector("#score")!,
  hull = document.querySelector("#hull")!,
  missile = document.querySelector("#missile")!;
let game = new Game(),
  started = false,
  paused = false,
  audio: AudioContext | undefined;
const keys = new Set<string>();
function sound(hz: number, end: number, duration: number) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = "triangle";
  osc.frequency.value = hz;
  osc.frequency.exponentialRampToValueAtTime(end, now + duration);
  gain.gain.value = .085;
  gain.gain.exponentialRampToValueAtTime(.001, now + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + duration);
}
function overlay(label: string, action: string) {
  panel.hidden = false;
  title.textContent = label;
  button.textContent = action;
}
function play(reset = false, startDistance = 0) {
  if (button.disabled) return;
  audio ??= new AudioContext();
  void audio.resume();
  if (reset || !started || game.done) {
    game = new Game(startDistance);
    game.sound = sound;
  }
  paused = false;
  started = true;
  panel.hidden = true;
  button.blur();
}
function pause() {
  keys.clear();
  if (started && !game.done) {
    paused = true;
    overlay("PAUSED", "RESUME [P]");
  }
}
async function main() {
  const draw = await renderer(document.querySelector("canvas")!);
  game.distance = 3100;
  game.y = 690;
  game.time = 2;
  game.enemies = [];
  button.disabled = false;
  button.textContent = "LAUNCH [SPACE]";
  button.onclick = () => play();
  globalThis.addEventListener("keydown", (e) => {
    if (e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "KeyN" && started && !paused) game.dodge();
    const stage = shortcuts.indexOf(e.key);
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && stage >= 0) {
      play(true, starts[stage]);
    }
    if (e.code === "KeyR") play(true);
    if (e.code === "KeyP" && started && !game.done) {
      if (paused) play();
      else pause();
    }
    if (e.code === "Space") {
      if (!started || game.done) play();
      else if (!paused && game.waiting) game.resumeLife();
    }
    keys.add(e.code);
  });
  globalThis.addEventListener("keyup", (e) => keys.delete(e.code));
  globalThis.addEventListener("blur", pause);
  let last = performance.now(), debt = 0;
  function tick(now: number) {
    const dt = Math.min(.075, (now - last) / 1000);
    last = now;
    if (!started) {
      game.time += dt;
      const prev = game.distance;
      game.distance = 4170 + 1520 * Math.sin(game.time * .105 - 1.1);
      game.effects.step(dt, (game.distance - prev) / Math.max(dt, .001));
      game.volcano(dt, false);
      game.x = 300 + 310 * Math.sin(game.time * .53);
    } else if (!paused && (!game.done || game.lives === 0)) {
      debt += dt;
      while (debt >= 1 / 120) {
        game.step(1 / 120, keys);
        debt -= 1 / 120;
      }
      loopStatus.textContent = game.loopTime
        ? "LOOPING"
        : game.loopCooldown
        ? "LOOP " + game.loopCooldown.toFixed(1) + "s"
        : "LOOP READY";
      score.textContent = String(game.score).padStart(6, "0");
      hull.textContent = "◆".repeat(game.hp) + "◇".repeat(5 - game.hp);
      const gear = game.gear;
      lives.textContent = "LIVES ×" + game.lives;
      primary.textContent = "SPACE  " + primaryNames[gear.primary];
      power.textContent = "PWR " + gear.power;
      missile.textContent = "M  " + secondaryNames[gear.secondary] +
        (gear.secondary === 2
          ? " ×" + gear.robots
          : game.missile > 0
          ? " " + game.missile.toFixed(1) + "s"
          : "");
      if (game.done && game.hp) overlay("CLEAR", "RETRY [R]");
    }
    gain.textContent =
      started && !paused && game.hp > 0 && game.gear.messageUntil > game.time
        ? game.gear.message
        : "";
    hint.hidden = !started || paused || game.deathTime < 0;
    if (!hint.hidden) {
      hint.textContent = game.waiting
        ? "SPACE  /  CONTINUE   ·   " + game.lives +
          (game.lives === 1 ? " LIFE" : " LIVES") + " LEFT"
        : "SPACE  /  PLAY AGAIN";
    }
    const district = Math.min(
      cities.length - 1,
      Math.floor((game.distance - tourStart) / cityLength),
    );
    place.textContent = district >= 0 ? cities[district].toUpperCase() : "";
    draw(game);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
main().catch((e) => {
  title.textContent = "OFFLINE";
  button.textContent = e.message;
  console.error(e);
});
