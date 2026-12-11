import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventTransport, ServerEvent } from '../../src/api/event_transport';
import { createRequestClient, type ConnectionState, type RequestClient } from '../../src/api/request_client';

const setup = (initialState: ConnectionState = 'connected') => {
  let state = initialState;
  const connectionListeners = new Set<(state: ConnectionState) => void>();
  const eventListeners = new Set<(event: ServerEvent) => void>();
  const send = vi.fn<EventTransport['send']>();
  const transport: EventTransport = {
    isReady: () => state === 'connected',
    // A mock cannot carry send's generic signature, so it is cast where it stands in for it.
    send: send as EventTransport['send'],
    onConnectionChange(listener) {
      connectionListeners.add(listener);
      listener(state);
      return () => { connectionListeners.delete(listener); };
    },
    onEvent(listener) {
      eventListeners.add(listener);
      return () => { eventListeners.delete(listener); };
    },
  };

  return {
    handler: createRequestClient(transport),
    send,
    changeConnection(next: ConnectionState) {
      state = next;
      connectionListeners.forEach(listener => listener(state));
    },
    receive(event: ServerEvent) {
      eventListeners.forEach(listener => listener(event));
    },
  };
};

describe('game event handling over an injected transport', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it.each(['connecting', 'disconnected', 'unavailable'] as const)(
    'rejects offline answers while %s without sending them',
    async state => {
      const { handler, send } = setup(state);
      const result = await handler.send('game:conjugationRace:submitAnswer', { verbNumber: 1, answer: 'suis' });
      expect(result.success).toBe(false);
      expect(send).not.toHaveBeenCalled();
    },
  );

  it('returns an acknowledgement and keeps it after the timeout deadline', async () => {
    const { handler, send } = setup();
    const request = handler.send('game:getStatus', { gameCode: 'ABCDEF' });
    const response = { success: true, message: 'Found', data: 'waiting' as const };
    send.mock.calls[0][2](response);
    vi.advanceTimersByTime(5000);
    await expect(request).resolves.toEqual(response);
    expect(send.mock.calls[0].slice(0, 2)).toEqual(['game:getStatus', [{ gameCode: 'ABCDEF' }]]);
  });

  it('settles outstanding requests on disconnect and accepts new requests after reconnecting', async () => {
    const { handler, send, changeConnection } = setup();
    const first = handler.send('game:getPlayer');
    const join = handler.send('game:joinGame', { gameCode: 'ABCDEF' });
    changeConnection('disconnected');
    const results = await Promise.all([first, join]);
    expect(results.every(result => !result.success)).toBe(true);

    changeConnection('connected');
    const next = handler.send('game:getStatus', { gameCode: 'ABCDEF' });
    send.mock.calls[2][2]({ success: true, message: 'Found', data: 'waiting' });
    await expect(next).resolves.toMatchObject({ success: true, data: 'waiting' });
  });

  describe('sendAndListen', () => {
    const join = (handler: RequestClient, onEvent: (event: ServerEvent) => void) =>
      handler.sendAndListen('game:joinGame', [{ gameCode: 'ABCDEF' }], onEvent);

    it('delivers every event after the reply, including those before the promise resumes', async () => {
      const { handler, send, receive } = setup();
      const onEvent = vi.fn();
      const subscribing = join(handler, onEvent);
      receive({ name: 'game:counterChange', args: [43] });
      send.mock.calls[0][2]({ success: true, message: 'Joined' });
      // Delivered synchronously after the reply, before the awaiting caller resumes.
      receive({ name: 'game:counterChange', args: [42] });
      const { response } = await subscribing;
      receive({ name: 'game:counterChange', args: [41] });

      expect(response.success).toBe(true);
      expect(onEvent.mock.calls.map(([event]) => event.args[0])).toEqual([42, 41]);
    });

    it('stops delivering after unsubscribing', async () => {
      const { handler, send, receive } = setup();
      const onEvent = vi.fn();
      const subscribing = join(handler, onEvent);
      send.mock.calls[0][2]({ success: true, message: 'Joined' });
      (await subscribing).unsubscribe();
      receive({ name: 'game:counterChange', args: [42] });
      expect(onEvent).not.toHaveBeenCalled();
    });

    it('stops delivering when the connection drops', async () => {
      const { handler, send, receive, changeConnection } = setup();
      const onEvent = vi.fn();
      const subscribing = join(handler, onEvent);
      send.mock.calls[0][2]({ success: true, message: 'Joined' });
      await subscribing;
      changeConnection('disconnected');
      changeConnection('connected');
      receive({ name: 'game:counterChange', args: [42] });
      expect(onEvent).not.toHaveBeenCalled();
    });

    it.each([
      ['a failed reply', (ack: (r: unknown) => void) => ack({ success: false, message: 'No game' })],
      ['a timeout followed by a late reply', (ack: (r: unknown) => void) => {
        vi.advanceTimersByTime(5000);
        ack({ success: true, message: 'Late' });
      }],
    ])('does not subscribe after %s', async (_, reply) => {
      const { handler, send, receive } = setup();
      const onEvent = vi.fn();
      const subscribing = join(handler, onEvent);
      reply(send.mock.calls[0][2] as (r: unknown) => void);
      await expect(subscribing).resolves.toMatchObject({ response: { success: false } });
      receive({ name: 'game:counterChange', args: [42] });
      expect(onEvent).not.toHaveBeenCalled();
    });
  });
});
