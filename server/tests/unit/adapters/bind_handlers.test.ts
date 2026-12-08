import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import { Socket } from 'socket.io';
import { bindHandlers } from '../../../src/adapters/socket_io/bind_handlers';
import { combineHandlers, Handlers } from '../../../src/ports/handlers';
import { isAnswerSubmission } from '../../../src/features/conjugation-race/controllers/payloads';

const createFakeSocket = () =>
  Object.assign(new EventEmitter(), { connected: true }) as unknown as Socket & EventEmitter;
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

describe('Socket.IO handler binding', () => {
  it('acknowledges a failure instead of throwing when a handler throws', () => {
    const socket = createFakeSocket();
    bindHandlers(socket, 'player', { 'game:setReady': { handle: () => { throw new Error('boom'); } } }, logger);
    const ack = vi.fn();
    expect(() => socket.emit('game:setReady', null, ack)).not.toThrow();
    expect(ack).toHaveBeenCalledWith(expect.objectContaining({ success: false }));
    expect(logger.error).toHaveBeenCalled();
  });

  it('finds the acknowledgement when a client omits the payload', () => {
    const socket = createFakeSocket();
    const handle = vi.fn(() => ({ success: true, message: 'ok' }));
    bindHandlers(socket, 'player', { 'game:setReady': { handle } }, logger);
    const ack = vi.fn();
    socket.emit('game:setReady', ack);
    expect(handle).toHaveBeenCalledWith('player', undefined);
    expect(ack).toHaveBeenCalledWith({ success: true, message: 'ok' });
  });

  it('does not pass a stray payload to an event that takes none', () => {
    const socket = createFakeSocket();
    const handle = vi.fn(() => ({ success: true, message: 'ok' }));
    bindHandlers(socket, 'player', { 'game:setReady': { handle } }, logger);
    socket.emit('game:setReady', { surprise: true }, vi.fn());
    expect(handle).toHaveBeenCalledWith(expect.anything(), undefined);
  });

  it('rejects a payload that fails validation without calling the handler', () => {
    const socket = createFakeSocket();
    const handle = vi.fn(() => ({ success: true, message: 'ok' }));
    const handlers: Handlers = {
      'game:conjugationRace:submitAnswer': { validate: isAnswerSubmission, handle },
    };
    bindHandlers(socket, 'player', handlers, logger);
    const ack = vi.fn();
    socket.emit('game:conjugationRace:submitAnswer', { answer: 'suis' }, ack);
    expect(handle).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledWith({ success: false, message: 'Invalid request.' });
  });

  it('still applies a request the client sent without an ack', () => {
    const socket = createFakeSocket();
    const handle = vi.fn(() => ({ success: true, message: 'ok' }));
    bindHandlers(socket, 'player', { 'game:setReady': { handle } }, logger);
    socket.emit('game:setReady');
    expect(handle).toHaveBeenCalledOnce();
  });

  it('ignores requests once the socket has disconnected', () => {
    const socket = createFakeSocket();
    const handle = vi.fn(() => ({ success: true, message: 'ok' }));
    bindHandlers(socket, 'player', { 'game:setReady': { handle } }, logger);
    (socket as unknown as { connected: boolean }).connected = false;
    socket.emit('game:setReady', vi.fn());
    expect(handle).not.toHaveBeenCalled();
  });
});

describe('combining handler tables', () => {
  it('refuses two handlers for one event', () => {
    const table: Handlers = { 'game:setReady': { handle: () => ({ success: true, message: '' }) } };
    expect(() => combineHandlers(table, table)).toThrow(/game:setReady/);
  });

  it('keeps every event from every table', () => {
    const handle = () => ({ success: true, message: '' });
    const combined = combineHandlers({ 'game:setReady': { handle } }, { 'game:leaveGame': { handle } });
    expect(Object.keys(combined).sort()).toEqual(['game:leaveGame', 'game:setReady']);
  });
});
