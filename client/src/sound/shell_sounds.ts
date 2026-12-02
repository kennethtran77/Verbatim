import { SoundRecipe } from './sound_player';
import { noise, tone } from './synth';

/** Sounds shared by every game mode: the lobby and the end of a game. */

/** A woodblock tick for the lobby countdown; the last second is higher. */
export const countdownTick = (last: boolean): SoundRecipe => (ctx, out, time) => {
  const freq = last ? 1320 : 880;
  tone(ctx, out, { time, freq, duration: 0.11, gain: 0.5 });
  tone(ctx, out, { time, freq: freq * 2.5, duration: 0.035, gain: 0.12, type: 'triangle' });
  noise(ctx, out, { time, freq: 3000, duration: 0.012, gain: 0.25, q: 0.8 });
};

/** A soft rising pop when a player joins the lobby. */
export const playerJoined: SoundRecipe = (ctx, out, time) => {
  tone(ctx, out, { time, freq: 320, endFreq: 760, duration: 0.13, gain: 0.35, attack: 0.006 });
};

/** A bright bell arpeggio when the game ends. */
export const gameEnd: SoundRecipe = (ctx, out, time) => {
  [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
    const at = time + i * 0.11;
    tone(ctx, out, { time: at, freq, duration: 1.1, gain: 0.22 });
    // A quiet inharmonic partial makes it ring like a bell.
    tone(ctx, out, { time: at, freq: freq * 2.76, duration: 0.35, gain: 0.04 });
  });
};
