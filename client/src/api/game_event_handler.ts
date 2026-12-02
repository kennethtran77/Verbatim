import type { ClientToServerEvents, EmitResponse } from '@verbatim/shared/events';
import type { EventHandler } from './event_handler';
import type { EventTransport } from './event_transport';
import { createGameEventStream } from './game_event_stream';
import { createPendingRequests } from './pending_requests';

/** Composes request handling and game replay policy over an injected transport. */
export const createGameEventHandler = (transport: EventTransport, timeoutMs = 5000): EventHandler => {
    const requests = createPendingRequests(timeoutMs);
    const events = createGameEventStream();

    transport.onEvent(events.receive);
    transport.onConnectionChange(state => {
        if (state !== 'connected') {
            events.reset();
            requests.cancelAll();
        }
    });

    return {
        onConnectionChange: transport.onConnectionChange,
        emit(eventName, ...args) {
            type R = EmitResponse<ClientToServerEvents[typeof eventName]>;
            const failure = {
                success: false,
                message: 'Connection interrupted. Please reconnect and try again.',
            } as R;

            // Offline actions must not be queued for a later connection.
            if (!transport.isReady()) return Promise.resolve(failure);
            if (eventName === 'game:leaveGame') events.reset();

            return requests.run<R>(
                acknowledge => transport.send(eventName, args, acknowledge),
                failure,
                response => {
                    // Enable replay before resolving the join and mounting the UI.
                    if (eventName === 'game:joinGame' && response.success) events.startBuffering();
                },
            );
        },
        listen: events.listen,
        unlisten: events.unlisten,
    };
};
