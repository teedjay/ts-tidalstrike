import { feel, type Game } from "./game.ts";
import { primaryNames, robotLimit } from "./loadout.ts";

// Each silhouette uses a 16-pixel grid.
const icons: Record<string, string> = {
  BULLETS:
    "M2 12V5H3V3H4V2H5V3H6V5H7V12ZM9 12V5H10V3H11V2H12V3H13V5H14V12ZM2 13H7V15H2ZM9 13H14V15H9Z",
  HOMING: "M1 14V10H3V8H5V6H9V4H7V2H15V10H13V8H11V9H6V11H4V14ZM7 12H10V15H7Z",
  LASER:
    "M1 12H3V10H5V8H7V6H9V4H11V2H14V5H12V7H10V9H8V11H6V13H4V15H1ZM3 1H5V4H3ZM12 11H14V14H12Z",
  PLASMA:
    "M1 9H4V6H6V3H9V1H13V3H15V8H13V10H10V12H7V14H2V12H5V10H1ZM9 5V8H12V5Z",
  MISSILE:
    "M6 3H7V1H9V3H10V5H11V9H13V14H10V12H6V14H3V9H5V5H6ZM7 5V8H9V5ZM7 13H9V16H7Z",
  BOMB:
    "M8 4V2H11V1H14V3H11V5H10V6H12V8H14V13H12V15H4V13H2V8H4V6H6V4ZM5 8V11H7V8Z",
  ROBOT: "M7 1H9V4H13V6H15V12H12V14H4V12H1V6H3V4H7ZM4 7V10H7V7ZM9 7V10H12V7Z",
  TSUNAMI: "M1 13H3V10H5V6H7V4H9V2H14V4H16V7H13V6H10V9H12V12H15V15H1Z",
  LOOP:
    "M2 6H4V4H6V2H11V4H13V6H15V11H13V13H11V15H6V13H4V11H7V12H10V10H12V7H10V5H7V7H9V9H1V2H3V6Z",
};
export function meters(g: Game) {
  return {
    primary: primaryNames[g.gear.primary],
    secondary: g.gear.secondaryName,
    power: g.gear.power,
    powerMeter: g.gear.powerMeter,
    robots: g.gear.robots,
    reload: 1 - Math.max(0, g.missile) / g.missileDuration,
    loop: 1 - g.loopCooldown / feel.loopCooldown,
  };
}
export function createOsd() {
  const panel = document.querySelector<HTMLElement>("#osd")!;
  const slots = Array.from(panel.querySelectorAll<HTMLElement>(".slot"));
  const bars = slots.map((slot) => slot.querySelector("i")!);
  for (const index of [0, 1, 3]) {
    for (let i = 0; i < 5; i++) {
      const cell = bars[index].appendChild(document.createElement("span"));
      cell.style.setProperty("--offset", i * 100 + "%");
    }
  }
  const bots = Array.from(
    { length: robotLimit },
    () => bars[2].appendChild(document.createElement("span")),
  );
  function icon(element: Element, name: string) {
    element.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="' +
      icons[name] + '"/></svg>';
  }
  for (const bot of bots) icon(bot, "ROBOT");
  icon(slots[3].querySelector("em")!, "LOOP");
  let prev: ReturnType<typeof meters> | undefined;
  function flash(index: number) {
    slots[index].animate([{
      filter: "brightness(2.8)",
      background: "#ffffff66",
    }, { filter: "brightness(1)", background: "transparent" }], 420);
  }
  return (g: Game, playing: boolean) => {
    const visible = playing && g.hp > 0 && !g.done;
    panel.classList.toggle("show", visible);
    panel.classList.toggle("dim", visible && g.time >= feel.intro && g.y > 790);
    if (!visible) {
      prev = undefined;
      return;
    }
    const m = meters(g);
    for (const [i, key] of (["primary", "secondary"] as const).entries()) {
      if (prev?.[key] === m[key]) continue;
      slots[i].querySelector("strong")!.textContent = m[key];
      icon(slots[i].querySelector("em")!, m[key]);
      if (prev && (i === 0 || m.secondary !== "MISSILE")) flash(i);
    }
    if (m.powerMeter !== prev?.powerMeter) {
      bars[0].style.setProperty("--fill", m.powerMeter * 100 + "%");
      if (prev && m.power !== prev.power) flash(0);
    }
    if (m.robots !== prev?.robots) {
      bots.forEach((bot, i) => bot.classList.toggle("lit", i < m.robots));
      if (prev) flash(2);
    }
    if (m.reload !== prev?.reload) {
      bars[1].style.setProperty("--fill", m.reload * 500 + "%");
    }
    if (m.loop !== prev?.loop) {
      bars[3].style.setProperty("--fill", m.loop * 500 + "%");
      slots[3].classList.toggle("charged", m.loop === 1);
    }
    prev = m;
  };
}
