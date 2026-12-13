import type { Enemy, Game } from "./game.ts";

const families = {
  drone: "rotor",
  scout: "rotor",
  wasp: "rotor",
  tandem: "heavy",
  gunship: "heavy",
  jet: "jet",
  prop: "prop",
  skiPlane: "prop",
  airship: "prop",
  jeep: "motor",
  bike: "motor",
  snowmobile: "motor",
  tank: "diesel",
  tractor: "diesel",
  harvester: "diesel",
  boat: "marine",
  cutter: "marine",
  kayak: null,
  balloon: null,
  gun: null,
} as const satisfies Record<Enemy["kind"], string | null>;
type Family = NonNullable<typeof families[Enemy["kind"]]>;

// Full volume matches the measured RMS of a standard player bullet.
const bulletRms = .044;
export const defaultEnemyVolume = .75;
export function engineWave(family: Family, rate: number) {
  const data = new Float32Array(rate);
  let rumble = 0;
  for (let i = 0; i < rate; i++) {
    const t = i / rate * Math.PI * 2;
    const tone = (hz: number) => Math.sin(t * hz);
    const noise = Math.random() * 2 - 1;
    rumble += .095 * (noise - rumble);
    switch (family) {
      case "rotor":
      case "heavy": {
        const hz = family === "heavy" ? 9 : 14;
        const chop = (.5 + .5 * tone(hz)) ** 4;
        data[i] = (.15 + .85 * chop) *
            (.57 * tone(hz * 8) + .95 * rumble + .13 * noise) +
          .07 * tone(hz * 34);
        break;
      }
      case "jet":
        data[i] = 1.15 * rumble + .26 * noise + .12 * tone(915) +
          .08 * tone(921);
        break;
      case "prop":
        data[i] = (.64 + .36 * tone(34)) *
          (.44 * tone(102) + .26 * tone(204) + .14 * tone(306) + .36 * rumble);
        break;
      case "diesel":
        data[i] = (.55 + .45 * tone(12)) *
          (.5 * tone(72) + .31 * tone(144) + .67 * rumble);
        break;
      case "motor":
        data[i] = .42 * Math.sin(164 * t + 2 * tone(3)) + .14 * tone(328) +
          .28 * rumble;
        break;
      case "marine":
        data[i] = .31 * tone(80) + .19 * tone(161) +
          (.65 + .3 * tone(5)) * rumble;
        break;
    }
  }
  const rms = Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
  for (let i = 0; i < data.length; i++) data[i] *= bulletRms / rms;
  return data;
}

type Mix = { level: number; pan: number; pitch: number };
export function engineMix(g: Game, volume = defaultEnemyVolume) {
  const mix = new Map<Family, Mix>();
  if (g.done || !g.hp) return mix;
  let power = 0;
  for (const e of g.enemies) {
    const family = families[e.kind], dx = e.x - g.cameraX - 300;
    if (!family || e.hp <= 0 || Math.abs(dx) > 330 || e.y < -30 || e.y > 930) {
      continue;
    }
    const strength = 1 - Math.min(1, Math.hypot(e.x - g.x, e.y - g.y) / 950);
    if (!strength) continue;
    const m = mix.get(family) ?? { level: 0, pan: 0, pitch: 0 };
    const pitch = family === "jet"
      ? 1 + .23 * Math.tanh((g.y - e.y) / 150)
      : e.kind === "airship"
      ? .65
      : e.kind === "drone"
      ? 1.65
      : e.kind === "bike"
      ? 1.34
      : e.kind === "tandem"
      ? .84
      : e.route?.hull === "skiff"
      ? 1.35
      : 1;
    m.level += strength;
    m.pan += strength * dx / 400;
    m.pitch += strength * pitch;
    mix.set(family, m);
  }
  for (const m of mix.values()) {
    m.pan /= m.level;
    m.pitch /= m.level;
    m.level = Math.min(1, Math.sqrt(m.level));
    power += m.level * m.level;
  }
  const gain = Math.max(0, Math.min(1, volume)) / Math.sqrt(Math.max(1, power));
  for (const m of mix.values()) m.level *= gain;
  return mix;
}

type Engine = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  pan: StereoPannerNode;
};
export class Engines {
  // Live slider value, 0 (mute) to 1 (bullet level).
  volume = defaultEnemyVolume;
  private active = new Map<Family, Engine>();
  constructor(private ctx: AudioContext, private bus: AudioNode) {}
  update(game: Game) {
    const mix = engineMix(game, this.volume), now = this.ctx.currentTime;
    for (const [family, v] of this.active) {
      if (mix.has(family)) continue;
      v.gain.gain.setTargetAtTime(0, now, .045);
      v.source.stop(now + .25);
      this.active.delete(family);
    }
    for (const [family, m] of mix) {
      let v = this.active.get(family);
      if (!v) {
        const source = this.ctx.createBufferSource(),
          gain = this.ctx.createGain(),
          pan = this.ctx.createStereoPanner();
        const rate = this.ctx.sampleRate;
        const buffer = this.ctx.createBuffer(1, rate, rate);
        buffer.copyToChannel(engineWave(family, rate), 0);
        source.buffer = buffer;
        source.loop = true;
        gain.gain.value = 0;
        source.connect(gain).connect(pan).connect(this.bus);
        source.start();
        v = { source, gain, pan };
        this.active.set(family, v);
      }
      v.gain.gain.setTargetAtTime(m.level, now, .09);
      v.pan.pan.setTargetAtTime(m.pan, now, .1);
      v.source.playbackRate.setTargetAtTime(m.pitch, now, .08);
    }
  }
}
