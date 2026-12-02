import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents } from '@verbatim/shared/events';
import { createGameEventHandler } from './game_event_handler';
import { createSocketIOTransport } from './socket_io_transport';

const SESSION_KEY = 'verbatim.resumeToken';

export const createSocketEventHandler = (url: string) => {
    let resumeToken: string | null = null;
    // Keep one player per browser profile so a new tab can resume a closed tab's game.
    try {
        resumeToken = localStorage.getItem(SESSION_KEY);
    } catch {
        /* Storage may be disabled. */
    }
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(url, {
        autoConnect: false,
        auth: callback => callback({ resumeToken }),
    });
    socket.on('session:ready', session => {
        resumeToken = session.resumeToken;
        try { localStorage.setItem(SESSION_KEY, resumeToken); } catch { /* In-memory reconnection still works. */ }
    });
    const eventHandler = createGameEventHandler(createSocketIOTransport(socket));
    socket.connect();
    return eventHandler;
};
