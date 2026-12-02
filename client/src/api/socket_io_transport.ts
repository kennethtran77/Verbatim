import type { Socket } from 'socket.io-client';
import type { Ack, ClientToServerEvents, ServerToClientEvents } from '@verbatim/shared/events';
import type { ConnectionState } from './event_handler';
import type { EventTransport, ServerEvent } from './event_transport';

/** Bridge for Socket.IO's emit overloads; the transport port keeps callers typed. */
interface SocketEmitter {
    emit<R>(eventName: string, payload: unknown, acknowledge: Ack<R>): void;
}

export const createSocketIOTransport = (
    socket: Socket<ServerToClientEvents, ClientToServerEvents>,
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
        send(eventName, args, acknowledge) {
            const payload = args.length > 0 ? args[0] : undefined;
            emitter.emit(eventName, payload, acknowledge);
        },
    };
};
