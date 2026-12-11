import express, { Express } from 'express';
import http from 'http';
import { randomUUID } from 'crypto';
import { createPlayerSessionService } from './features/game/services/player_session_service';
import { Server } from 'socket.io';
import cors, { CorsOptions } from 'cors';
import { SocketIORequests, SocketIOServerEvents } from '@verbatim/shared/socket_io';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { createGameContext, createGameHandlers } from './features/game';
import { createRaceHandlers } from './features/conjugation-race/handlers';
import { combineHandlers } from './ports/handlers';
import { createConjugationRaceMode } from './features/conjugation-race/models/conjugation_race';
import { createVerbService } from './features/conjugation-race/services/verb_service';
import { GameModes } from './features/game/models/game_mode';
import { createGameRoutes } from './features/game/controllers/rest';
import { createConjugationRaceRoutes } from './features/conjugation-race/controllers/rest';
import { createSocketIOConnectionHandler } from './adapters/socket_io/connection';
import { createSocketIOEventEmitter } from './adapters/socket_io/event_emitter';
import { createExpressRouter } from './adapters/express/router';
import { createInMemoryLiveGameRepository } from './features/game/adapters/memory';
import { createPostgresConjugationRaceRepository } from './features/conjugation-race/adapters/postgres';
import { createDiscardingConjugationRaceRepository } from './features/conjugation-race/adapters/discard';
import { createPostgresGameRepository } from './features/game/adapters/postgres';
import { RouteBinder } from './ports/router';
import { createConsoleLogger } from './adapters/console/logger';

dotenv.config();

const PORT = process.env.PORT || 8000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const env = process.env.ENV as 'dev' | 'prod';

const corsOptions: CorsOptions = {
  credentials: true,
  origin: [FRONTEND_URL, 'https://admin.socket.io']
};

const app: Express = express();
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ limit: "30mb", extended: true }));
app.use(cors(corsOptions));

const server: http.Server = http.createServer(app);

const io = new Server<SocketIORequests, SocketIOServerEvents>(server, {
  cors: corsOptions
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Adapters
const gameNamespace = io.of('/api');
const eventEmitter = createSocketIOEventEmitter(gameNamespace);
const logger = createConsoleLogger(env);

// History needs Postgres; without PGHOST the server runs games but keeps no history.
const pool = process.env.PGHOST ? new Pool() : undefined;
pool?.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});
if (!pool) console.warn('No database configured (PGHOST is unset): finished games will not be saved.');

// Repositories
const liveGameRepository = createInMemoryLiveGameRepository();
const conjugationRaceRepository = pool
  ? createPostgresConjugationRaceRepository(pool)
  : createDiscardingConjugationRaceRepository();

// Gamemodes, by id. Adding a mode means registering it here.
const gameModes: GameModes = {
  'conjugation-race': createConjugationRaceMode(eventEmitter, createVerbService(), conjugationRaceRepository),
};

// Feature services
const gameContext = createGameContext(logger, eventEmitter, liveGameRepository, gameModes);
const playerSessions = createPlayerSessionService(randomUUID);

// Socket.IO: every feature's handlers, built once; each connection only binds them
const handlers = combineHandlers(
  createGameHandlers(gameContext),
  createRaceHandlers(liveGameRepository),
);
gameNamespace.on('connection', createSocketIOConnectionHandler(
  handlers, playerSessions, gameContext.liveGameService.leave, logger,
));

// REST: mount each feature's routes under /api, leaving page paths like /game/:code to the SPA
const mountRoutes = (path: string, bindRoutes: RouteBinder) => {
  const router = express.Router();
  app.use(path, router);
  bindRoutes(createExpressRouter(router, logger));
};
app.get('/api', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});
if (pool) {
  mountRoutes('/api/game', createGameRoutes(createPostgresGameRepository(pool)));
  mountRoutes('/api/conjugation', createConjugationRaceRoutes(conjugationRaceRepository));
}
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'Not found.' });
});

// Serve the SPA in production; registered last so it cannot shadow the API
if (env === 'prod') {
  app.use(express.static('dist/public'));
  app.get('*', (req, res) => {
    res.sendFile('index.html', { root: 'dist/public' });
  });
}
