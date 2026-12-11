# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Real-time multiplayer French language game. Players join lobbies by short game code, compete in timed "Conjugation Race" rounds (current gamemode), and leaderboards update live over Socket.IO.

## Repository layout

npm workspace monorepo managed by the root [package.json](package.json):

- `client/` (`verbatim-client`) — Vite + React 19 SPA (TypeScript, CSS modules, MUI, react-router v6).
- `server/` (`verbatim-server`) — Node + Express + Socket.IO + `pg`, written in TypeScript, compiled with `tsc`.
- `shared/` (`@verbatim/shared`) — shared types and runtime constants under `shared/src/`, compiled to `shared/dist/`. Both applications resolve this workspace package's built output, so build it before starting or building them.

## Commands

Install dependencies once from the repository root with `npm install`. The root scripts below delegate to the appropriate workspace; workspace scripts can also run from their own directories.

**Root**:

- `npm run dev` — start everything in one terminal: the dev database (waits until it is healthy), a shared build, then the shared watcher, server and client together via `concurrently`. Ctrl+C stops all three; the database keeps running until `npm run db:dev:down`.
- `npm run build:shared` — compile the shared package, including type declarations.
- `npm run dev:shared` — watch and rebuild the shared package while editing it.
- `npm run dev:server` — start the server's development process.
- `npm run dev:client` — start the client's Vite development server.
- `npm run bundle` — clean the server output, build shared → server → client, copy `client/dist/` to `server/dist/public/`, then remove `client/dist/`. This root script uses `cp` and `rm`; on Windows, npm's script shell must provide those commands.

**Local development**:

1. Run `npm install` and `npm run build:shared` from the root.
2. Start Postgres with `npm run db:dev:up` and configure `server/.env` to match [infra/docker-compose.dev.yml](infra/docker-compose.dev.yml).
3. Set `VITE_API_URL=http://localhost:8000/api` in `client/.env.local` (or the client process environment). The default is `${window.location.origin}/api`, and Vite has no backend proxy, so the separate local server needs this explicit URL.
4. Run `npm run dev` from the root. To run the pieces separately instead, use `npm run dev:server` and `npm run dev:client` in their own terminals, plus `npm run dev:shared` when changing shared code.

**Client** (`cd client`):

- `npm run dev` — Vite at `http://localhost:3000`, with automatic browser opening.
- `npm run build` — type-check (`tsc --noEmit`) then build into `client/dist/`.
- `npm run preview` — preview the built client.
- `npm run storybook` — launch the component explorer at `http://localhost:6006`.
- `npm run build-storybook` — build the static explorer into `client/storybook-static/`.

**Server** (`cd server`):

- `npm run dev` — hot-reload `src/index.ts` via `ts-node-dev`.
- `npm run build` — compile with `tsconfig.build.json` (`rootDir: ./src`) into `server/dist/`; the entry point is `dist/index.js`.
- `npm run start` — run `node dist/index.js` after building.
- `npm run clean` — remove `server/dist/`, including any bundled client assets.

**Database and environment**:

Postgres supports REST history and end-of-game persistence. [infra/init_db.sql](infra/init_db.sql) initializes new dev/test databases. Run container commands from the root:

- `npm run db:dev:up` / `npm run db:dev:down` — start/stop the dev database on port 5432, preserving its named volume.
- `npm run db:dev:reset` — delete the dev volume and recreate the database.
- `npm run db:test:up` / `npm run db:test:down` — start the test database on port 5433 and wait for readiness / stop it and remove its volumes.
- `npm run db:test:reset` — drop and recreate the test database's public schema using `init_db.sql`; the test container must already be running.

The server loads `server/.env` when launched through its workspace scripts. Configure `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, and `PGPORT` for the dev database. Without `PGHOST` the server runs with no database: games play normally, finished games are discarded through [discard.ts](server/src/features/conjugation-race/adapters/discard.ts), and the history routes are not mounted. Integration tests use the fixed local test connection in [server/tests/helpers/test_db.ts](server/tests/helpers/test_db.ts).

Other server variables are `PORT` (default 8000), `FRONTEND_URL` (default `http://localhost:3000`, used for CORS), and `ENV` (`dev` | `prod`). With `ENV=prod`, the server serves the bundled SPA from `server/dist/public/`.

**Tests**:

- Build shared code before running tests.
- From `client/`, `npm run test:unit` runs the transport-independent event-handler tests in [client/tests/unit/](client/tests/unit/), without a browser or Postgres.
- From `server/`, `npm run test:unit` runs [server/tests/unit/](server/tests/unit/) and the Socket.IO reconnection flows in [server/test-flows/](server/test-flows/), without Postgres.
- From the root, run `npm run db:test:up`; then run `npm run test:integration` from `server/`. Its `pretest:integration` hook wipes and recreates the test schema before running [server/tests/integration/](server/tests/integration/).
- Client stories are co-located as `<Component>.stories.tsx`. From `client/`, run `npx vitest run --project=storybook` for the configured Playwright/Chromium tests. Install Chromium with `npx playwright install chromium` if needed. `npm run storybook` opens the interactive explorer.
- Browser e2e tests for full user flows are not yet set up; the server's reconnection flows test transport and game logic without rendering React.

## Architecture

**Hexagonal architecture with function-based DI and currying to make dependencies explicit.** This is the core convention — preserve it when adding code.

- Domain logic does not import frameworks. It depends on `ports/` (interfaces). Concrete framework code lives in `adapters/` and is wired up only in `server/src/index.ts`.
- DI is done by passing dependencies as the **first arguments to a factory function** that returns the service. No classes-with-constructors-as-DI, no containers. Example pattern: `createX = (depA, depB) => ({ doThing: () => depA.foo() })`. Socket handlers follow the same rule: `createGameHandlers(context)` returns the feature's handler table with the deps closed over.
- A feature's `index.ts` defines its `*Context` interface and `create*Context` factory, which compose the feature's services. `server/src/index.ts` builds the dependency graph in roughly this order: adapters → repositories → context → handler tables (combined once with `combineHandlers`) → the per-connection binder.

**Feature layout** (mirrored under `server/src/features/<feature>/`):
- `models/` — domain entities (e.g. `Game`, `ConjugationRace`). Entities own their own event emission via the injected `EventEmitterService`.
- `services/` — domain services (the live-game lifecycle coordinator, the verb service, generators).
- `handlers.ts` — the feature's Socket.IO handler table (`Handlers` from [ports/handlers.ts](server/src/ports/handlers.ts)): one entry per client event, keyed by event name, with a `validate` type guard for events that carry a payload and a `handle(playerId, payload)` that returns the reply. Wrap in-game actions in `inGame` ([game/handlers.ts](server/src/features/game/handlers.ts)), which finds the sender's player and game. Handlers are built once at startup and know nothing of sockets; [bindHandlers](server/src/adapters/socket_io/bind_handlers.ts) is the only per-socket code. Adding a client event means its shared type plus one table entry.
- `controllers/` — `rest.ts` registers the feature's REST routes on the [Router](server/src/ports/router.ts) port; `payloads.ts` holds the runtime payload checks the handler tables use as `validate`.
- `ports/` — repository interfaces for the feature (e.g. `live_repository.ts`, `repository.ts`).
- `adapters/` — concrete repository implementations (e.g. `memory.ts`, `postgres.ts`).
- `index.ts` — assembles the feature's context.

Two features exist: `game` (base lobby/lifecycle) and `conjugation-race` (the gamemode). Gamemodes plug in by composition, not inheritance: each `Game` holds a `GameModeLogic` ([game_mode.ts](server/src/features/game/models/game_mode.ts)) with `start`, `snapshot` and `save`, and keeps mode-specific state such as per-player progress. There is one `Player` class. Modes are registered by id in `server/src/index.ts` and passed to `createGameContext`; the `game` feature must not import any gamemode. A mode's own client events (e.g. `submitAnswer`) live in its feature's `handlers.ts` and reach its logic through `game.modeLogic`.

**Game state machine**: `waiting → starting → active → ending`. Transitions are owned by `LiveGameService` ([server/src/features/game/services/live_game_service.ts](server/src/features/game/services/live_game_service.ts)) — creating games and players, countdowns, starting the mode, saving through the mode on end, and `leave`, which applies a departure's consequences (stop the countdown, end the round, remove an empty game) for both the leave request and an expired reconnect grace period. Rules that outlive one request belong there, not in a handler. Its interface holds only what handlers call (`createGame`, `createPlayer`, `startCountdownIfAllReady`, `leave`); timer and removal steps stay internal. `Game` guards each transition by state.

**Live vs persisted state**: `LiveGameRepository` ([port](server/src/features/game/ports/live_repository.ts), [in-memory adapter](server/src/features/game/adapters/memory.ts)) holds active games and their players (single-process, not Redis — fault tolerance is on the todo list). Postgres history is written once, when a round ends, through the mode's repository (`ConjugationRaceRepository`, which saves the base game rows too), and read through `GameRepository` / `ConjugationRaceRepository` by the REST history routes. Do not mix the two: `live*` for in-flight state, `*Repository` (postgres) for history.

## Client architecture

UI is built from a small set of primitives and shared components — compose these instead of writing layout CSS from scratch.

- **Layout primitives** ([client/src/components/](client/src/components/)): `Stack` (vertical, `gap` prop), `Cluster` (horizontal, with `justify` / `gap` / `wrap`), `Sidebar` (sidebar + content), `Grid` (auto-fit cells, `min` width), `Columns` (explicit ratios). Use these before reaching for raw flex/grid CSS.
- **Page scaffold**: every page renders inside `<Page maxWidth={N} padding="...">`. Top of the page is `<PageHeading icon=... title=... subtitle=...>`. Sections inside use `<SectionHeader icon=... title=...>`.
- **Containers**: `Card` is the styled white-bg / thin-border container, polymorphic via `as` prop (`'div' | 'section' | 'aside' | 'article'`) and accepts a `padding` prop. Don't reimplement card styling inline with `.mainCard` / `.sideCard` rules.
- **Forms**: `<FormField label=... hint?=... caption?=...>` wraps every form control. Variants: `'default'` (mixed-case label) and `'caps'` (uppercase eyebrow). `Modal` uses `{ active, onClose }` — no separate setter prop.

**Spacing rule**: components do NOT carry outer `margin-top` / `margin-bottom`. Vertical spacing between siblings is owned by the parent via `<Stack gap={N}>`. Inside a component, use `gap` on flex/grid containers, not `margin-bottom` on children. Asymmetric per-element spacing (e.g. extra space below one specific child) is the only acceptable exception.

**CSS**: per-component CSS Modules (`*.module.css`); React components live one-per-folder with their stylesheet. The `typescript-plugin-css-modules` TS plugin provides class-name typing. Global [client/src/App.css](client/src/App.css) holds only design tokens (`:root` CSS variables for colour, type and motion), a body reset, the reduced-motion rule, and one utility class (`.uppercase`). Don't add new global utilities — reach for a CSS module or a layout primitive. Use the tokens (`var(--ink)`, `var(--font-display)`, `var(--dur-base)`…) instead of literal values.

**Visual language: a brand shell plus a theme per game mode.**
- The **shell** (landing, join, lobby, results, and the top bar of every page) is built from the logo ("On parle": the lowercase wordmark, its i dotted with an upside-down triangle, in a plum speech bubble answered by a yellow one; the top bar shows the wordmark alone): flat, square-cornered shapes; lilac label bars (`SectionHeader`, mode names); thin `--line` borders and no drop shadows; Gabarito headings (`--font-display`) over Karla (`--font-body`); text in `--ink`, never white on lilac. Brand shapes (logo, label bars, cards) are square; controls you press (buttons, steppers, segment options) round their corners by `--radius-control` (4px). `Button` `type="purple"` is the primary action, filled in `--action` (plum, a deeper shade of the lilac, with light text); `yellow` a secondary fill, `white` an outline, `clear` a quiet text button. The `accent` prop adds the logo's yellow triangle; use it only on the landing page's hero call to action, never on every primary button. Avoid rounded "pressable" buttons with a solid bottom edge; they read as a copy of other learning apps.
- Each **game mode** brings its own theme to its create page and its play screen, below the shell's top bar, and keeps its theme components in its own page folder. Conjugation Race is a French school notebook ([ConjugationRaceGame/](client/src/pages/GamePage/ConjugationRaceGame/)): `NotebookPaper`, handwriting (`--font-hand`) only for answers and teacher's marks, red-pen marks for right and wrong.
- **A theme changes the setting, never the actions.** A mode's action buttons (create, submit, skip, next) are the shell's `Button`, so "plum = press this" holds in every mode; the theme styles everything around them, including its own form inputs.
- **Shell vs theme CSS.** The shell uses the shared components and the global tokens in `App.css`. A mode theme may write its own CSS, but only through its own tokens: one `<theme>.module.css` in the mode's folder declares them on a `.theme` class (prefixed, e.g. `--cahier-ink`), and every theme component's root class does `composes: theme from '../<theme>.module.css'`, so the tokens exist only inside that theme and `App.css` stays shell-only. No literal colours in a theme's component stylesheets; reach for shared components only once a second mode needs the same piece. See [cahier.module.css](client/src/pages/GamePage/ConjugationRaceGame/cahier.module.css), which also holds the handwriting size scale. A theme file holds only custom properties: a composed class that sets real properties can load after the component CSS that overrides it.
- **Create pages.** Each mode gets its own create page at `/create/:mode`. [CreateGame.tsx](client/src/pages/CreateGame/CreateGame.tsx) owns the route, the top bar and the request; below the top bar the mode renders its whole setup in its own theme, taking the `GameSetup` props from [game_setup.ts](client/src/pages/CreateGame/game_setup.ts) (Conjugation Race: a worksheet, [ConjugationRaceSetup](client/src/pages/CreateGame/ConjugationRaceSetup/ConjugationRaceSetup.tsx)). The landing card previews the mode's theme through [ModePreview](client/src/pages/GamePage/ModePreview.tsx). For a new mode, add a case there and in `renderSetup`.

**Motion.** Motion confirms something happened; it never makes a player wait.
- Timing comes from the tokens: `--dur-fast` (120ms) for small state changes, `--dur-base` (180ms) for entrances and hovers, `--dur-slow` (260ms) for pen strokes and rows that move, with `--ease-out` (and `--ease-in-out` for the timer wobble). Entrances rise by `--rise`.
- Pages fade and rise in through `Page`; there are no exit animations. Use `animation-fill-mode: backwards` (not `both`) on anything that animates `transform`, so no transform is left behind to trap `position: fixed` children such as the modal backdrop.
- Animate only what is new: a CSS animation on an element that mounts plays once (a joining player, a new answer line, a new tally mark). Key an element by its value to replay it (the lobby countdown, the timer wobble). Rows that reorder use `useFlipList` ([client/src/hooks/useFlipList.hook.ts](client/src/hooks/useFlipList.hook.ts)).
- In a timed game the current question and its input never animate and never lose focus; feedback animates on the line just answered.
- The logo's own hover moves (the speech bubble slides, the reply bubble grows and its dots type) are the brand's motion vocabulary; reuse them before inventing new ones.
- `prefers-reduced-motion` turns all of this off globally in `App.css`; `useFlipList` checks it too. Any new JavaScript-driven animation must check it as well.

**Sound.** Sounds mark the same moments as motion, and are synthesized in code with Web Audio; there are no audio files.
- `SoundPlayer` ([client/src/sound/sound_player.ts](client/src/sound/sound_player.ts)) is built once in `index.tsx` and reached through `useServices().sound`, like `useServices().api`. It remembers mute on the device, never throws, and creates its audio context on the first sound (which always follows a click or key press). Every `TopBar` shows the `MuteToggle`.
- A sound is a `SoundRecipe`, built from `tone` and `noise` in [synth.ts](client/src/sound/synth.ts). Shell sounds (player joined, countdown, game end) live in [shell_sounds.ts](client/src/sound/shell_sounds.ts); a mode's sounds live with its theme (Conjugation Race: pencil and paper, in [sounds.ts](client/src/pages/GamePage/ConjugationRaceGame/sounds.ts)).
- Play sounds from effects on store changes, and only for changes that happen while the player watches: a resumed snapshot replays nothing. No sounds on clicks or hovers. Frequent sounds stay quieter and shorter than rare ones.

**Stories**: most shared components have a `<Component>.stories.tsx` co-located alongside. Add a story when a component has multiple visual states that are useful to iterate on in isolation. Skip stories for pages and components whose stories would require mocking 3+ contexts / network calls.

## Client–server contract

The client and server share **strongly-typed requests and events** defined in [shared/src/events/](shared/src/events/). The conventions in [shared/src/events/index.ts](shared/src/events/index.ts) are load-bearing:

- Every client→server request is one line in a feature's `*Requests` table: `{ payload: P; reply: Response<T> }`, with `payload: undefined` for a request that sends nothing. The reply is a `Response<T>` (`{ success, message, data? }` from [shared/src/response/index.ts](shared/src/response/index.ts)). Server→client events are listed the same way in `*ServerEvents`, as the arguments each carries (`'game:playerJoined': [player: Player]`). The client's [RequestClient](client/src/api/request_client.ts) sends requests and resolves with their replies (`send`, `sendAndListen`); `createRequestClient` builds it over an injected [EventTransport](client/src/api/event_transport.ts); [createSocketIOTransport](client/src/api/socket_io_transport.ts) adapts Socket.IO. Request timeouts/cancellation live in a separate factory, with no Socket.IO dependency.
- Game UI state lives in a store, not in components. `Api.joinGame` returns a [GameSession](client/src/api/game_session.ts) whose store starts from the join snapshot and applies every later server event through the pure reducer in [game_store.ts](client/src/api/game_store.ts). `RequestClient.sendAndListen` subscribes synchronously with the join reply, so no event can fall between the snapshot and the store. Components read the view with `useGameView`; add new game state to the reducer, not to component `useState`.
- Server→client events are plain fire-and-forget functions, **addressed to players, not games**: `EventEmitterService.emit(eventName, playerIds, ...args)`. `Game.broadcast(eventName, ...args)` sends to everyone currently in the game, and a mode sends a player's private events with `emit(eventName, [playerId], ...)`. So joining, leaving and resuming need no subscription bookkeeping: a player who left is no longer in `game.players`, and a reconnected tab receives their events as soon as it connects. Only the Socket.IO adapter knows how players map to connections (each connection joins a room named after its player in [connection.ts](server/src/adapters/socket_io/connection.ts)).
- The `RequestPayload<K>` / `RequestReply<K>` / `RequestArgs<K>` helpers in `shared/src/events/index.ts` look a request's types up by name (`RequestReply<'game:joinGame'>`); `ServerEvents[K]` gives an event's arguments. These lists say nothing about the transport. The form Socket.IO's typed sockets need (each entry as a listener, with replies through Socket.IO's acknowledgement callback) is derived in [shared/src/socket_io/](shared/src/socket_io/index.ts) and imported only by Socket.IO adapters.
- The client never talks to socket.io-client directly outside `api/`. UI code consumes the `Api` from [api.ts](client/src/api/api.ts) (`useServices().api`), which is built once at module load in [client/src/index.tsx](client/src/index.tsx) and provided through `ServiceProvider`. Add new client capabilities by extending `Api` and `createApi`, not by importing the socket elsewhere.

## Conventions

- **Currying for DI**: when adding a service or handler table, write `createFoo = (deps...) => (args...) => result`. Don't introduce class-based services or a DI container.
- **Factory or class, or neither**: a factory is for a service with dependencies worth swapping (repositories, emitters, the live game service, handler tables); entities that hold changing state (`Game`, `Player`, `ConjugationRace`) are classes. Logic with one caller, or that only builds an object, goes where it is used, not behind its own factory and file. Export factories by name, not as `default`.
- **Co-locate by feature**, not by layer. A new gamemode is a new directory under `server/src/features/` mirroring `conjugation-race/`'s layout, plus a matching `shared/src/<feature>/index.ts` and `shared/src/events/<feature>.ts`, registered in the `gameModes` map in `server/src/index.ts`.
- **`Response<T>` at the application boundary** (handler replies, services that can fail for reasons a player should see). Build replies with `ok` / `fail` from `@verbatim/shared/response`. Don't throw across the socket layer — return `{ success: false, message }`. Inside the server, a lookup that finds nothing returns `undefined`, not a `Response` (e.g. `LiveGameRepository.getPlayer`).
- **Domain entities emit their own events** via the injected `EventEmitterService` (see `Game.setState`, `addPlayer`, etc.). Don't emit from services about state another object owns.
- **Client architecture conventions** (layout primitives, Page/Card/FormField, spacing rule, CSS Modules) are in their own section above — read that before adding UI code.
- **No co-author trailer** on commits in this repo.

## Architecture todo (from project owner)

- Finish history feature (`client/src/pages/GameHistory/` is in-progress, see git status).
- Playwright e2e for full user flows (backend unit + integration tests exist; Storybook covers per-component visual states).
- Performance measurement.
- Redis / make server fault-tolerant through redundancy (the in-memory `LiveGameRepository` is currently the single point of failure).
- Auth.
- Enforce max player rule - should prevent players from joining a full game
