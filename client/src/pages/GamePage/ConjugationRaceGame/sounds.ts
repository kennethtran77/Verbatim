import { SoundRecipe } from '../../../sound/sound_player';
import { noise, tone } from '../../../sound/synth';

/** The Conjugation Race theme's sounds: pencil on paper, with a pitched cue so right and wrong differ by ear. */

/** A pencil tick (a short down-stroke, a longer up-stroke) and a bright rising pluck. */
export const correctAnswer: SoundRecipe = (ctx, out, time) => {
  noise(ctx, out, { time, freq: 3200, duration: 0.035, gain: 0.5, q: 1.2 });
  noise(ctx, out, { time: time + 0.05, freq: 2600, endFreq: 4200, duration: 0.09, gain: 0.45, q: 1.2 });
  tone(ctx, out, { time: time + 0.05, freq: 1568, duration: 0.18, gain: 0.16 });
  tone(ctx, out, { time: time + 0.11, freq: 2093, duration: 0.26, gain: 0.14 });
};

/** A three-stroke scribble and a low, falling note. */
export const wrongAnswer: SoundRecipe = (ctx, out, time) => {
  [0, 0.07, 0.14].forEach((offset, i) => {
    noise(ctx, out, { time: time + offset, freq: i % 2 ? 2400 : 1700, duration: 0.06, gain: 0.4, q: 1.4 });
  });
  tone(ctx, out, { time, freq: 220, endFreq: 165, duration: 0.28, gain: 0.22, type: 'triangle' });
};

/** A quiet clock tick for the race's final seconds. */
export const clockTick: SoundRecipe = (ctx, out, time) => {
  tone(ctx, out, { time, freq: 2000, duration: 0.03, gain: 0.2 });
  noise(ctx, out, { time, freq: 4000, duration: 0.015, gain: 0.15 });
};
