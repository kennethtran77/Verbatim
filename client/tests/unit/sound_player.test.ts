import { describe, expect, it, vi } from 'vitest';
import { createSoundPlayer, MuteStorage } from '../../src/sound/sound_player';

const fakeContext = (state: AudioContextState = 'running') => {
  const master = { gain: { value: 0 }, connect: vi.fn() };
  return {
    state,
    currentTime: 2,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    createGain: vi.fn(() => master),
    master,
  };
};

const memoryStorage = (initial: Record<string, string> = {}): MuteStorage & { data: Record<string, string> } => {
  const data = { ...initial };
  return { data, getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
};

describe('sound player', () => {
  it('builds each sound slightly ahead of now, into one shared output at the set volume', () => {
    const ctx = fakeContext();
    const create = vi.fn(() => ctx as unknown as AudioContext);
    const player = createSoundPlayer(create, memoryStorage(), 0.4);
    const recipe = vi.fn();

    player.play(recipe);
    player.play(recipe);

    expect(create).toHaveBeenCalledOnce();
    expect(ctx.master.gain.value).toBe(0.4);
    expect(recipe).toHaveBeenCalledTimes(2);
    expect(recipe).toHaveBeenCalledWith(ctx, ctx.master, 2.01);
  });

  it('stays silent and makes no audio context while muted', () => {
    const create = vi.fn(() => fakeContext() as unknown as AudioContext);
    const player = createSoundPlayer(create, memoryStorage({ 'verbatim:muted': '1' }));
    const recipe = vi.fn();

    player.play(recipe);

    expect(player.isMuted()).toBe(true);
    expect(recipe).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('remembers the mute setting and tells subscribers only when it changes', () => {
    const storage = memoryStorage();
    const player = createSoundPlayer(() => null, storage);
    const listener = vi.fn();
    player.subscribe(listener);

    player.setMuted(true);
    player.setMuted(true);

    expect(storage.data['verbatim:muted']).toBe('1');
    expect(listener).toHaveBeenCalledOnce();
    expect(createSoundPlayer(() => null, storage).isMuted()).toBe(true);
  });

  it('resumes a suspended context before playing', () => {
    const ctx = fakeContext('suspended');
    const player = createSoundPlayer(() => ctx as unknown as AudioContext, memoryStorage());
    player.play(vi.fn());
    expect(ctx.resume).toHaveBeenCalledOnce();
  });

  it('never throws: no audio support, blocked storage, or a recipe that fails', () => {
    const blocked: MuteStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    const silent = createSoundPlayer(() => null, blocked);
    expect(() => silent.play(vi.fn())).not.toThrow();
    expect(() => silent.setMuted(true)).not.toThrow();
    expect(silent.isMuted()).toBe(true);

    const player = createSoundPlayer(() => fakeContext() as unknown as AudioContext, memoryStorage());
    expect(() => player.play(() => { throw new Error('bad recipe'); })).not.toThrow();
  });
});
