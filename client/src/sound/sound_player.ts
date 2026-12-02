/** Builds one sound into `destination`, starting at `time` (in the context's seconds). */
export type SoundRecipe = (ctx: BaseAudioContext, destination: AudioNode, time: number) => void;

export interface SoundPlayer {
  /** Plays a recipe now, unless sound is muted or unavailable. Never throws. */
  play(recipe: SoundRecipe): void;
  isMuted(): boolean;
  setMuted(muted: boolean): void;
  /** Notifies when the mute setting changes; shaped for React's useSyncExternalStore. */
  subscribe(listener: () => void): () => void;
}

/** The part of Web Storage the player needs, to remember the mute setting. */
export interface MuteStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const MUTED_KEY = 'verbatim:muted';

/**
 * Creates the player. The audio context is made on the first sound, which always follows a
 * click or key press, so browsers allow it to start.
 */
export const createSoundPlayer = (
  createContext: () => AudioContext | null,
  storage: MuteStorage | null,
  volume = 0.5,
): SoundPlayer => {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const listeners = new Set<() => void>();

  let muted = false;
  try {
    muted = storage?.getItem(MUTED_KEY) === '1';
  } catch {
    // Storage can be blocked; sound then starts unmuted.
  }

  const output = (): [AudioContext, GainNode] | null => {
    if (!ctx) {
      try {
        ctx = createContext();
      } catch {
        ctx = null;
      }
      if (!ctx) return null;
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    return master ? [ctx, master] : null;
  };

  return {
    play(recipe) {
      if (muted) return;
      const out = output();
      if (!out) return;
      const [context, destination] = out;
      try {
        if (context.state === 'suspended') void context.resume();
        recipe(context, destination, context.currentTime + 0.01);
      } catch {
        // A sound that fails to build is skipped; the game goes on.
      }
    },
    isMuted: () => muted,
    setMuted(next) {
      if (next === muted) return;
      muted = next;
      try {
        storage?.setItem(MUTED_KEY, next ? '1' : '0');
      } catch {
        // The setting still applies for this visit.
      }
      listeners.forEach(listener => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
};
