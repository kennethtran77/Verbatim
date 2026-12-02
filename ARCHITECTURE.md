# Verbatim architecture

Multiplayer French practice: join a lobby, race to conjugate verbs, see scores update live.

```mermaid
flowchart LR
    subgraph client["client/ · React + Vite"]
        UI["Pages & components"]
        API["Client API · IApi"]
        UI <--> API
    end

    subgraph server["server/ · Node.js"]
        Socket["Socket.IO<br/>Commands & live updates"]
        Game["Game logic<br/>Lobbies · timers · scoring"]
        Live[("In-memory store<br/>Live games & players")]
        REST["Express REST<br/>History endpoints"]
        Repo["Postgres adapters<br/>Saved-game repositories"]

        Socket <--> Game
        Game <--> Live
        Game -->|Save on game end| Repo
        REST <-->|Read history| Repo
    end

    Shared["shared/ · TypeScript contracts<br/>Events · responses · game data"]
    DB[("PostgreSQL<br/>Completed games & answers")]

    API <-->|Socket.IO| Socket
    Repo <--> DB
    Shared -.-> API
    Shared -.-> Game

    classDef browser fill:#e8f1ff,stroke:#4876b8,color:#172b4d
    classDef backend fill:#e9f6ee,stroke:#4d8b65,color:#193b28
    classDef storage fill:#fff3da,stroke:#b88b32,color:#4d3811
    classDef contract fill:#f1eafa,stroke:#8a68ae,color:#38234f
    class UI,API browser
    class Socket,Game,REST,Repo backend
    class Live,DB storage
    class Shared contract
```

- **Solid arrows:** runtime interactions. **Dotted arrows:** shared code contracts.
- **Live state:** held in one server process; completed results are saved to Postgres.
- **History:** REST endpoints exist; the client history page is still a stub.
- **Server design:** services use injected ports; adapters connect Socket.IO, Express and Postgres. Factories are assembled in [server/src/index.ts](server/src/index.ts).
- **Game modes:** each game holds its mode's logic (Conjugation Race: verbs, answers and scoring), registered by id at startup. The base game handles the lobby and lifecycle.

```mermaid
stateDiagram-v2
    direction LR
    waiting --> starting: Players ready
    starting --> waiting: Countdown cancelled
    starting --> active: Countdown finishes
    active --> ending: Timer expires
```
