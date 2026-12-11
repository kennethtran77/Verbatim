import { io, Socket } from 'socket.io-client';
import type { SocketIORequests, SocketIOServerEvents } from '@verbatim/shared/socket_io';
import { createRequestClient } from './request_client';
import { createSocketIOTransport } from './socket_io_transport';

const SESSION_KEY = 'verbatim.resumeToken';

/** Connects to the server over Socket.IO, resuming this browser's player, and returns the request client. */
export const createSocketRequestClient = (url: string) => {
  let resumeToken: string | null = null;
  // Keep one player per browser profile so a new tab can resume a closed tab's game.
  try {
    resumeToken = localStorage.getItem(SESSION_KEY);
  } catch {
    /* Storage may be disabled. */
  }
  const socket: Socket<SocketIOServerEvents, SocketIORequests> = io(url, {
    autoConnect: false,
    auth: callback => callback({ resumeToken }),
  });
  socket.on('session:ready', session => {
    resumeToken = session.resumeToken;
    try { localStorage.setItem(SESSION_KEY, resumeToken); } catch { /* In-memory reconnection still works. */ }
  });
  const requests = createRequestClient(createSocketIOTransport(socket));
  socket.connect();
  return requests;
};
