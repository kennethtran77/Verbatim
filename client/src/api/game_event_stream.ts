import type { EventHandler } from './event_handler';
import type { ServerEvent } from './event_transport';

type Listener = (...args: unknown[]) => void;

/** Delivers game updates and retains those arriving between a snapshot and UI subscription. */
export const createGameEventStream = () => {
    let buffering = false;
    const listeners = new Map<ServerEvent['name'], Listener[]>();
    const buffered = new Map<ServerEvent['name'], unknown[][]>();

    const subscriptions: Pick<EventHandler, 'listen' | 'unlisten'> = {
        listen(eventName, listener) {
            // The public methods preserve event-specific types; storage erases them locally.
            const callback = listener as Listener;
            const registered = listeners.get(eventName) ?? [];
            registered.push(callback);
            listeners.set(eventName, registered);

            const queued = buffered.get(eventName);
            buffered.delete(eventName);
            queued?.forEach(args => callback(...args));
        },
        unlisten(eventName) {
            listeners.delete(eventName);
        },
    };

    return {
        ...subscriptions,
        startBuffering() {
            buffered.clear();
            buffering = true;
        },
        reset() {
            buffering = false;
            buffered.clear();
        },
        receive({ name, args }: ServerEvent) {
            const registered = listeners.get(name);
            if (registered?.length) {
                [...registered].forEach(listener => listener(...args));
            } else if (buffering && name.startsWith('game:')) {
                const queued = buffered.get(name) ?? [];
                queued.push(args);
                buffered.set(name, queued);
            }
        },
    };
};
