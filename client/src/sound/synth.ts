/** Building blocks for sound recipes: short pitched notes and bursts of filtered noise. */

const SILENT = 0.0001;
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** One second of white noise, made once per audio context. */
const noiseBuffer = (ctx: BaseAudioContext): AudioBuffer => {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
};

/** A gain node that rises quickly to `peak`, then decays to silence over `duration`. */
const envelope = (ctx: BaseAudioContext, time: number, peak: number, duration: number, attack: number): GainNode => {
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(SILENT, time);
  amp.gain.exponentialRampToValueAtTime(peak, time + attack);
  amp.gain.exponentialRampToValueAtTime(SILENT, time + duration);
  return amp;
};

export type ToneOptions = {
  time: number;
  freq: number;
  /** Glide to this frequency over the note. */
  endFreq?: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
  attack?: number;
};

/** A pitched note with a fast attack and an exponential decay. */
export const tone = (ctx: BaseAudioContext, destination: AudioNode, options: ToneOptions) => {
  const { time, freq, endFreq, duration, gain, type = 'sine', attack = 0.004 } = options;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
  osc.connect(envelope(ctx, time, gain, duration, attack)).connect(destination);
  osc.start(time);
  osc.stop(time + duration + 0.02);
};

export type NoiseOptions = {
  time: number;
  /** Centre of the band of noise that is kept: lower is duller, higher is scratchier. */
  freq: number;
  /** Sweep the band to this frequency over the burst. */
  endFreq?: number;
  duration: number;
  gain: number;
  q?: number;
  attack?: number;
};

/** A burst of band-passed noise: pencil strokes, scribbles and clicks. */
export const noise = (ctx: BaseAudioContext, destination: AudioNode, options: NoiseOptions) => {
  const { time, freq, endFreq, duration, gain, q = 1, attack = 0.003 } = options;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, time);
  if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, time + duration);
  source.connect(filter).connect(envelope(ctx, time, gain, duration, attack)).connect(destination);
  source.start(time, Math.random() * 0.5);
  source.stop(time + duration + 0.02);
};
