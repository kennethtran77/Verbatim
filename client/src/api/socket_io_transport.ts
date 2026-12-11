import type { Socket } from 'socket.io-client';
import type { SocketIORequests, SocketIOServerEvents } from '@verbatim/shared/socket_io';
import type { ConnectionState } from './request_client';
import type { EventTransport, ServerEvent } from './event_transport';

/** Bridge for Socket.IO's emit overloads; the transport port keeps callers typed. */
interface SocketEmitter {
  /** `ack` is Socket.IO's acknowledgement: the callback it calls with the server's reply. */
  emit<R>(eventName: string, payload: unknown, ack: (reply: R) => void): void;
}

export const createSocketIOTransport = (
  socket: Socket<SocketIOServerEvents, SocketIORequests>,
): EventTransport => {
  const emitter = socket as SocketEmitter;
  let state: ConnectionState = 'connecting';
  const listeners = new Set<(state: ConnectionState) => void>();
  const updateState = (next: ConnectionState) => {
    state = next;
    listeners.forEach(listener => listener(state));
  };

  socket.on('session:ready', () => updateState('connected'));
  socket.on('disconnect', () => updateState(socket.active ? 'disconnected' : 'unavailable'));
  socket.on('connect_error', () => updateState(socket.active ? 'disconnected' : 'unavailable'));

  return {
    isReady: () => state === 'connected' && socket.connected,
    onConnectionChange(listener) {
      listeners.add(listener);
      listener(state);
      return () => { listeners.delete(listener); };
    },
    onEvent(listener) {
      const receive = (name: string, ...args: unknown[]) => {
        // Socket.IO erases event names in onAny; restore the shared contract here.
        listener({ name, args } as ServerEvent);
      };
      socket.onAny(receive);
      return () => { socket.offAny(receive); };
    },
    send(eventName, args, onReply) {
      const payload = args.length > 0 ? args[0] : undefined;
      emitter.emit(eventName, payload, onReply);
    },
  };
};
