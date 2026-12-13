import { logo } from "./logo.ts";
import { ArcadeAudio } from "./audio.ts";
import { createOsd } from "./osd.ts";
import { cities, cityLength, cityStarts, tourStart } from "./tour.ts";
import { Game } from "./game.ts";
import { renderer } from "./render.ts";
const lives = document.querySelector("#lives")!,
  hint = document.querySelector<HTMLElement>("#hint")!;
const gain = document.querySelector("#gain")!;
const place = document.querySelector("#place")!;
const shortcuts = "1234567890-";
const starts = [0, 2220, 3260, 4410, 5980, 7860, 9780, ...cityStarts];
const panel = document.querySelector("section")!,
  button = document.querySelector("button")!,
  title = document.querySelector("h1")!;
const titleMarkup = logo();
title.innerHTML = titleMarkup;
const pauseLabel = document.querySelector("#pauseLabel")!;
const updateOsd = createOsd();
const score = document.querySelector("#score")!,
  hull = document.querySelector("#hull")!;
let game = new Game(),
  started = false,
  paused = false,
  audio: ArcadeAudio | undefined;
const keys = new Set<string>();
function overlay(label: string, action: string) {
  panel.hidden = false;
  title.textContent = label;
  button.textContent = action;
}
function play(reset = false, startDistance = 0) {
  if (button.disabled) return;
  audio ??= new ArcadeAudio();
  void audio.context.resume();
  if (reset || !started || game.done) {
    game = new Game(startDistance);
    game.sound = audio.play;
  }
  paused = false;
  pauseLabel.textContent = "PAUSE";
  started = true;
  panel.hidden = true;
  button.blur();
}
function pause() {
  keys.clear();
  if (started && !game.done) {
    paused = true;
    void audio?.context.suspend();
    pauseLabel.textContent = "RESUME";
    overlay("PAUSED", "QUIT [Q]");
  }
}
function showTitle() {
  keys.clear();
  started = paused = false;
  void audio?.context.close();
  audio = undefined;
  game = new Game();
  panel.hidden = false;
  title.innerHTML = titleMarkup;
  pauseLabel.textContent = "PAUSE";
  button.blur();
  score.textContent = "000000";
  hull.textContent = "◆".repeat(game.hp);
  lives.textContent = "LIVES ×" + game.lives;
  game.distance = 3100;
  game.y = 690;
  game.time = 2;
  game.enemies = [];
  button.disabled = false;
  button.textContent = "LAUNCH [SPACE]";
}
async function main() {
  const draw = await renderer(document.querySelector("canvas")!);
  showTitle();
  button.onclick = () => paused ? showTitle() : play();
  globalThis.addEventListener("keydown", (e) => {
    if (e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    if (paused && e.code === "KeyQ" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      showTitle();
      return;
    }
    if (e.code === "KeyN" && started && !paused) game.dodge();
    const stage = shortcuts.indexOf(e.key);
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && stage >= 0) {
      play(true, starts[stage]);
    }
    if (e.code === "KeyR") play(true);
    if (e.code === "Escape" && started && !game.done) {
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
      audio?.engines.update(game);
      score.textContent = String(game.score).padStart(6, "0");
      hull.textContent = "◆".repeat(game.hp) + "◇".repeat(5 - game.hp);
      lives.textContent = "LIVES ×" + game.lives;
      if (game.done && game.hp) overlay("CLEAR", "RETRY [R]");
    }
    updateOsd(game, started && !paused);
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
