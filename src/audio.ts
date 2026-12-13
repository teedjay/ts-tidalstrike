import { Engines } from "./engines.ts";
// All voices are synthesized from phase, envelopes and filtered noise.
export type Cue =
  | "bullet"
  | "seeker"
  | "laser"
  | "beam"
  | "rocket"
  | "bomb"
  | "bot"
  | "deploy"
  | "medal"
  | "upgrade"
  | "hurt"
  | "bumper"
  | "respawn"
  | "fall"
  | "blast"
  | "death"
  | "loop"
  | "ripple"
  | "tsunami";
export const rate = 24000;

export function synth(cue: Cue, amount = 1) {
  const blast = cue === "blast" || cue === "death";
  const duration = blast
    ? .24 + .54 * amount
    : cue === "loop" || cue === "ripple" || cue === "tsunami" || cue === "fall"
    ? amount
    : ({
      bullet: .07,
      seeker: .095,
      laser: .11,
      beam: .135,
      rocket: .39,
      bomb: .32,
      bot: .06,
      deploy: .3,
      medal: .16,
      upgrade: .22,
      hurt: .34,
      bumper: .24,
      respawn: .45,
    })[cue];
  const out = new Float32Array(Math.ceil(duration * rate));
  type Wave = "triangle" | "sine" | "pulse" | "noise" | "saw";
  // Frequency sweeps double as moving low-pass cutoffs for noise voices.
  function voice(
    wave: Wave,
    from: number,
    to: number,
    level: number,
    start = 0,
    length = 1,
    decay = 2,
  ) {
    const first = Math.floor(start * out.length),
      n = Math.floor(length * out.length);
    const slide = (to / from) ** (1 / n);
    let hz = from, phase = 0, filtered = 0;
    for (let i = 0; i < n && i + first < out.length; i++) {
      phase = (phase + hz / rate) % 1;
      const t = i / n;
      let v: number;
      switch (wave) {
        case "noise":
          filtered += (Math.random() * 2 - 1 - filtered) *
            Math.min(1, 5 * hz / rate);
          v = filtered;
          break;
        case "sine":
          v = Math.sin(phase * 2 * Math.PI);
          break;
        case "pulse":
          v = phase < .25 ? .75 : -.25;
          break;
        case "saw":
          v = phase * 2 - 1;
          break;
        case "triangle":
          v = 1 - 4 * Math.abs(phase - .5);
      }
      out[first + i] += level * v * Math.min(1, i / 42) * (1 - t) ** decay;
      hz *= slide;
    }
  }
  // Fast impact followed by a sustained low fundamental and its octave.
  function boom(gain: number, pitch = 72) {
    voice("sine", 184, 55, .45 * gain, 0, .17, 1.4);
    voice("sine", pitch, 36, .44 * gain, .025, .975, 1.35);
    voice("triangle", pitch * 2, 72, .22 * gain, .025, .85, 1.65);
  }
  switch (cue) {
    case "bullet":
      voice("pulse", 890, 120, .21);
      voice("noise", 5400, 300, .18, 0, .43);
      break;
    case "seeker":
      voice("triangle", 440, 1550, .16, 0, .68);
      voice("pulse", 1230, 430, .1, .35, .65);
      break;
    case "laser":
      voice("sine", 2360, 235, .14, 0, 1, 1);
      voice("saw", 1180, 118, .07);
      break;
    case "beam":
      voice("saw", 370, 58, .17);
      voice("triangle", 388, 64, .15);
      voice("sine", 740, 160, .085);
      break;
    case "rocket":
      voice("noise", 500, 6200, .42, 0, 1, .8);
      voice("triangle", 90, 960, .19);
      break;
    case "bomb":
      voice("sine", 920, 95, .19, 0, 1, .7);
      break;
    case "bot":
      voice("pulse", 1540, 870, .075);
      break;
    case "deploy":
    case "respawn":
    case "upgrade":
    case "medal": {
      const base = { deploy: 330, respawn: 262, upgrade: 523, medal: 880 }[cue];
      const notes = cue === "medal" ? [1, 1.5] : [1, 1.25, 1.5, 2];
      notes.forEach((ratio, i) =>
        voice("triangle", base * ratio, base * ratio, .16, i * .18, .46, 1)
      );
      break;
    }
    case "bumper":
      voice("triangle", 375, 36, .13);
      voice("triangle", 1080, 125, .1, 0, .4);
      break;
    case "hurt":
      voice("saw", 170, 28, .22);
      voice("noise", 3500, 200, .36);
      break;
    case "fall":
      voice("triangle", 760, 58, .12, 0, 1, .6);
      break;
    case "blast":
    case "death": {
      const size = Math.min(amount, 3.1), gain = .62 + .26 * size;
      voice("noise", 7300, 90, .68 * gain, 0, 1, 1.4);
      boom(gain, 82 - 7 * size);
      voice("saw", 124, 27, .16 * gain);
      // Stagger secondary detonations across the tail of larger blasts.
      for (let i = 0; i < Math.floor(size * 2.5); i++) {
        const at = .09 + i * .105;
        voice("noise", 4800, 180, .48, at, .24);
        voice("triangle", 180 + Math.random() * 160, 42, .2, at, .22);
      }
      if (cue === "death") {
        for (let i = 0; i < 5; i++) {
          voice("pulse", 1300 - i * 170, 65, .085, i * .09, .49);
        }
      }
      break;
    }
    case "loop":
      voice("noise", 4200, 240, .52, 0, .28);
      boom(.74);
      for (const f of [1, 1.025]) {
        voice("triangle", 110 * f, 810 * f, .1, 0, .5, .42);
        voice("triangle", 810 * f, 75 * f, .1, .5, .5, .65);
      }
      voice("noise", 300, 3400, .28, .48, .52, .6);
      break;
    case "ripple":
      voice("noise", 6800, 105, .65);
      boom(.94);
      for (let i = 0; i < 5; i++) {
        voice("triangle", 580 - i * 74, 79, .18 - i * .02, .14 * i, .4, 1);
      }
      break;
    case "tsunami":
      voice("noise", 120, 6800, .62, 0, 1, .55);
      voice("noise", 4200, 220, .54, .52, .48);
      voice("saw", 52, 210, .2);
      voice("sine", 205, 35, .29, .42, .58);
      for (let i = 0; i < 7; i++) {
        voice("sine", 210 + i * 62, 880 + i * 125, .09, i * .11, .21);
      }
      break;
  }
  return out;
}

export class ArcadeAudio {
  context = new AudioContext();
  private bus = this.context.createDynamicsCompressor();
  engines = new Engines(this.context, this.bus);
  private lastBlast = -1;
  private lastSize = 0;
  constructor() {
    this.bus.threshold.value = -12;
    this.bus.ratio.value = 8;
    this.bus.knee.value = 10;
    this.bus.connect(this.context.destination);
  }
  play = (cue: Cue, amount = 1) => {
    const ctx = this.context, now = ctx.currentTime;
    // Swarms can land together. Keep the strongest accent audible.
    if (cue === "blast") {
      if (now - this.lastBlast < .04 && amount <= this.lastSize) return;
      this.lastBlast = now;
      this.lastSize = amount;
    }
    const data = synth(cue, amount);
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, data.length, rate);
    source.buffer.copyToChannel(data, 0);
    if (cue === "tsunami") {
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(-.92, now);
      pan.pan.linearRampToValueAtTime(.92, now + amount);
      source.connect(pan).connect(this.bus);
    } else source.connect(this.bus);
    source.start();
  };
}
