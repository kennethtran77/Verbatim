import type { ClientToServerEvents, EmitParams, EmitResponse } from '@verbatim/shared/events';
import type { EventHandler } from './event_handler';
import type { EventTransport } from './event_transport';
import { createPendingRequests } from './pending_requests';

/** Composes request handling and event subscriptions over an injected transport. */
export const createGameEventHandler = (transport: EventTransport, timeoutMs = 5000): EventHandler => {
    const requests = createPendingRequests(timeoutMs);
    const subscriptions = new Set<() => void>();

    transport.onConnectionChange(state => {
        if (state !== 'connected') {
            // Updates after a dropped connection no longer follow the snapshot they were meant for.
            [...subscriptions].forEach(unsubscribe => unsubscribe());
            requests.cancelAll();
        }
    });

    const send = <K extends keyof ClientToServerEvents>(
        eventName: K,
        args: EmitParams<ClientToServerEvents[K]>,
        onResponse?: (response: EmitResponse<ClientToServerEvents[K]>) => void,
    ) => {
        type R = EmitResponse<ClientToServerEvents[K]>;
        const failure = {
            success: false,
            message: 'Connection interrupted. Please reconnect and try again.',
        } as R;

        // Offline actions must not be queued for a later connection.
        if (!transport.isReady()) return Promise.resolve(failure);

        return requests.run<R>(
            acknowledge => transport.send(eventName, args, acknowledge),
            failure,
            onResponse,
        );
    };

    return {
        onConnectionChange: transport.onConnectionChange,
        emit: (eventName, ...args) => send(eventName, args),
        async emitAndListen(eventName, args, onEvent) {
            let unsubscribe = () => {};
            const response = await send(eventName, args, reply => {
                // Runs inside the acknowledgement, before any later packet is dispatched.
                if (!(reply as { success?: boolean }).success) return;
                const stop = transport.onEvent(onEvent);
                unsubscribe = () => {
                    stop();
                    subscriptions.delete(unsubscribe);
                };
                subscriptions.add(unsubscribe);
            });
            return { response, unsubscribe: () => unsubscribe() };
        },
    };
};
