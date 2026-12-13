import { engineMix, engineWave } from "./src/engines.ts";
import { type Cue, rate, synth } from "./src/audio.ts";
import { feel, Game } from "./src/game.ts";

Deno.test("Synth produces distinct weapon voices and larger blasts carry more energy", () => {
  const energy = (data: Float32Array) =>
    data.reduce((sum, v) => sum + v * v, 0);
  const durations = new Set<number>();
  for (
    const cue of [
      "bullet",
      "seeker",
      "laser",
      "beam",
      "rocket",
      "bomb",
      "bot",
    ] as const
  ) {
    const voice = synth(cue);
    if (!(energy(voice) > 0) || !voice.every(Number.isFinite)) throw Error(cue);
    durations.add(voice.length);
  }
  if (durations.size !== 7) throw Error("Missing weapon envelope");
  if (
    !(energy(synth("death", 3.1)) > energy(synth("blast", 1.9)) &&
      energy(synth("blast", 1.9)) > energy(synth("blast", .64)))
  ) throw Error("Blast scaling");
});

Deno.test("Weapon and wave cues follow game events and wave durations", () => {
  const g = new Game();
  g.enemies = [];
  g.time = 2;
  g.y = 500;
  const cues: Cue[] = [];
  g.sound = (cue, amount) => {
    cues.push(cue);
    const duration = cue === "loop"
      ? feel.loop
      : cue === "tsunami"
      ? feel.tsunami
      : cue === "ripple"
      ? feel.bombDuration
      : 0;
    if (duration && synth(cue, amount).length !== Math.ceil(duration * rate)) {
      throw Error(cue);
    }
  };
  for (let i = 0; i < 4; i++) {
    g.gear.primary = i;
    g.fire = 0;
    g.step(1 / 120, new Set(["Space"]));
  }
  g.gear.secondary = 1;
  g.step(1 / 120, new Set(["KeyM"]));
  if (cues.includes("ripple")) throw Error("Premature ripple");
  for (let i = 0; i < 65; i++) g.step(1 / 120, new Set());
  g.dodge();
  for (let i = 0; i < 220; i++) g.step(1 / 120, new Set());
  g.launchTsunami();
  if (cues.join() !== "bullet,seeker,laser,beam,bomb,ripple,loop,tsunami") {
    throw Error(cues.join());
  }
});

Deno.test("Engine mix follows passing aircraft and stays quiet across swarms", () => {
  const g = new Game();
  g.y = 500;
  const jet = { ...g.enemies[0], kind: "jet" as const, x: 120, y: 300 };
  g.enemies = [jet];
  const inbound = engineMix(g).get("jet")!;
  jet.x = 480;
  jet.y = 700;
  const outbound = engineMix(g).get("jet")!;
  if (
    inbound.pan >= 0 || outbound.pan <= 0 || inbound.pitch <= outbound.pitch
  ) throw Error("Flyby");
  const kinds = [
    "jet",
    "scout",
    "tandem",
    "prop",
    "boat",
    "bike",
    "tractor",
  ] as const;
  g.enemies = Array.from(
    { length: 140 },
    (_, i) => ({ ...jet, kind: kinds[i % kinds.length] }),
  );
  const mix = engineMix(g);
  let sum = 0;
  for (const [family, m] of mix) {
    sum += m.level ** 2;
    const data = engineWave(family, rate);
    const rms = Math.sqrt(data.reduce((s, x) => s + x * x, 0) / rate);
    if (!(Math.abs(rms - .044) < .0001)) throw Error(family);
  }
  if (mix.size !== 7 || Math.abs(Math.sqrt(sum) - .75) > .00001) {
    throw Error("Swarm volume");
  }
  for (const volume of [0, .25, 1]) {
    const levels = [...engineMix(g, volume).values()].map((m) => m.level);
    if (Math.abs(Math.hypot(...levels) - volume) > .00001) {
      throw Error("Enemy slider");
    }
  }
  g.hp = 0;
  if (engineMix(g).size) throw Error("Engines during countdown");
});
