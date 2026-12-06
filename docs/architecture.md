# Architecture

TaskFlow is a layered Express monolith. `src/app.js` builds an application against an injected database, clock and logger. `src/server.js` owns configuration, migration, the HTTP listener and shutdown. Tests exercise the same Express application without depending on a development database.

```mermaid
flowchart LR
    Client --> Router[Express routes]
    Router --> Boundary[JSON and Zod validation]
    Boundary --> Controller[Controllers]
    Controller --> Service[Domain services]
    Service --> Repository[SQLite repositories]
    Repository --> DB[(SQLite)]
    Router --> Middleware[Request ID, Pino and error handling]
```

Services own rules that depend on existing records. Repositories use prepared statements, SQL constraints and fixed query fragments. Task changes that generate history share one write transaction with their history entries. The health route checks the migrated task table. One database connection per process is sufficient for the local and trusted development scope. File-backed databases use WAL journaling and a bounded lock wait.

The application uses the [built-in Node.js SQLite module](https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html). A synchronous driver keeps transactions explicit and does not require native add-on setup in Windows or Linux. Slow queries hold up the Node.js event loop. List sizes are bounded and frequently used filters have indexes. Keyword matching scans text columns and suits the project's expected dataset size.
