import { resumeAudio } from "../resumeAudio";

export const stations = {
  coast: {
    name: "pacific dusk",
    levels: [85, 10, 38],
    voices: ["surf", "sea spray", "glass"],
  },
  forest: {
    name: "cedar rain",
    levels: [34, 85, 20],
    voices: ["wind", "rain", "chimes"],
  },
  train: {
    name: "night train",
    levels: [73, 44, 28],
    voices: ["engine", "tracks", "keys"],
  },
  orbit: {
    name: "low orbit",
    levels: [25, 12, 80],
    voices: ["drift", "static", "halo"],
  },
};
export type Station = keyof typeof stations;
export const channels = Object.keys(stations) as Station[];
export type Mix = { levels: number[]; saved: boolean };
export type Mixes = Record<Station, Mix>;
export const storageKey = "pane.airwaves.v1";
export function mixes(stored?: string | null): Mixes {
  let data: Partial<Mixes> = {};
  try {
    data = JSON.parse(stored ?? "{}");
  } catch {
    /* Discard broken data. */
  }
  return Object.fromEntries(
    channels.map((id) => {
      const levels = data?.[id]?.levels;
      return [
        id,
        {
          saved: data?.[id]?.saved === true,
          levels:
            Array.isArray(levels) &&
            levels.length === 3 &&
            levels.every((n) => Number.isInteger(n) && n >= 0 && n <= 100)
              ? levels
              : stations[id].levels,
        },
      ];
    }),
  ) as Mixes;
}

// One graph per listening session. Slow independent envelopes let the chord
// breathe without callbacks, streaming, samples or a JavaScript audio clock.
export function radio(context: AudioContext, station: Station, volume: number) {
  const output = context.createGain();
  output.gain.value = 0;
  // Keep the master level independent of station mixes and playback fades.
  const master = context.createGain();
  master.gain.value = volume / 100;
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  output.connect(master).connect(analyser).connect(context.destination);
  const inputs = stations[station].voices.map(() => {
    const node = context.createGain();
    node.connect(output);
    node.gain.value = 0;
    return node;
  });
  function pulse(param: AudioParam, frequency: number, amount: number) {
    const lfo = context.createOscillator();
    lfo.frequency.value = frequency;
    const depth = context.createGain();
    depth.gain.value = amount;
    lfo.connect(depth).connect(param);
    lfo.start();
  }
  // Wide stereo noise, filtered into a low swell and a brighter texture.
  const buffer = context.createBuffer(
    2,
    context.sampleRate * 4,
    context.sampleRate,
  );
  for (let c = 0; c < 2; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const noise = context.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const rail = station === "train";
  const ocean = station === "coast";
  const rate = rail ? 2.1 : ocean ? 0.108 : 0.044;
  function band(layer: number, hz: number, amplitude: number) {
    const filter = context.createBiquadFilter();
    filter.type = layer === 0 ? "lowpass" : "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = layer === 0 ? 1 : 0.65;
    pulse(filter.frequency, rate, hz * 0.34);
    const envelope = context.createGain();
    envelope.gain.value = amplitude;
    pulse(envelope.gain, rate, amplitude * (rail || ocean ? 0.73 : 0.16));
    noise.connect(filter).connect(envelope).connect(inputs[layer]);
  }
  band(0, rail ? 122 : ocean ? 430 : 220, 0.88);
  band(1, rail ? 860 : 3200, rail ? 0.34 : 0.19);
  noise.start();
  const notes = {
    coast: [146.83, 220, 277.18, 329.63, 440],
    forest: [196, 293.66, 392, 493.88, 587.33],
    train: [110, 164.81, 246.94, 261.63, 329.63],
    orbit: [82.41, 123.47, 164.81, 246.94, 369.99],
  };
  notes[station].forEach((hz, i) => {
    const tone = context.createOscillator();
    tone.frequency.value = hz;
    pulse(tone.detune, 0.08 + i * 0.017, 3);
    const pan = context.createStereoPanner();
    pan.pan.value = i % 2 ? -0.42 : 0.42;
    const level = context.createGain();
    level.gain.value = 0.057 / (1 + i * 0.5);
    pulse(level.gain, 0.032 + i * 0.021, level.gain.value);
    tone.connect(level).connect(pan).connect(inputs[2]);
    tone.start();
  });
  return {
    analyser,
    async start() {
      await resumeAudio(context);
      if (context.state !== "running") throw Error("Output unavailable");
      output.gain.setTargetAtTime(0.68, context.currentTime, 0.15);
    },
    setVolume(value: number) {
      master.gain.setTargetAtTime(value / 100, context.currentTime, 0.025);
    },
    adjust(values: number[]) {
      values.forEach((n, i) =>
        inputs[i].gain.setTargetAtTime(n / 100, context.currentTime, 0.035),
      );
    },
    stop() {
      output.gain.setTargetAtTime(0, context.currentTime, 0.022);
      window.setTimeout(() => void context.close(), 140);
    },
  };
}
