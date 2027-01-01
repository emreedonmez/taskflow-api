# TaskFlow API

[Open TaskFlow Teams](https://taskflow-teams.e-emreedonmez.workers.dev/?lang=en) · [Team API contract](docs/teams.md)

Try the shared board with two browsers. Create a board, save your personal key, then invite an editor from Team. Move a card in the second browser and refresh the first one. The board expires after seven days. Use fictional data only. The separate Worker reuses the task service and SQLite repositories below.

A Node.js, Express and SQLite REST API for assigning tasks and tracking project progress. A task update and its activity history are written in one transaction.

[OpenAPI contract](docs/openapi.yaml) · [Request examples](docs/api-usage-guide.md) · [Integration tests](tests/integration) · [Türkçe](README.tr.md)

[Check invitation replacement with a teammate or an in-memory test](docs/teams.md#check-an-invitation-with-a-teammate)

## What happens when a project is archived?

| Action                                                   | Expected response                              |
| -------------------------------------------------------- | ---------------------------------------------- |
| Add a task to an active project                          | `201 Created` with a location for the new task |
| Archive the project, then edit the existing task’s title | `200 OK` with the original project link intact |
| Assign new work to the archived project                  | `409 Conflict` with `ARCHIVED_PROJECT`         |

Compare the [service rule](src/services/tasks.js) with the [relationship test](tests/integration/relationships.test.js). This API runs locally. The separate [TaskFlow Workspace](https://github.com/emreedonmez/taskflow-workspace) demo stores its data in the browser.

## Run TaskFlow

Install Node.js **24.19.0 or a later 24.x release** and npm 11 or later. `.nvmrc` pins the tested runtime. Git is needed to clone the repository. Windows PowerShell users can run `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.

### Download or clone from GitHub

To download the source, open the [GitHub repository](https://github.com/emreedonmez/taskflow-api), choose **Code → Download ZIP**, extract the archive, and open a terminal in the extracted folder. To clone with Git, run the following commands.

```sh
git clone https://github.com/emreedonmez/taskflow-api.git
cd taskflow-api
```

### Install and start

Run from the repository root.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm start
```

`npm run dev` restarts the server on source changes. `npm start` runs without watch mode and applies any pending migrations. The explicit seed command inserts 6 fictional employees, 4 projects, and 24 sample tasks once per database. It can be omitted for an empty installation. Starting the server never loads demo data.

Copy `.env.example` to `.env` to customize the defaults. Operating-system environment variables take precedence.

| Setting         | Default                  | Purpose                                             |
| --------------- | ------------------------ | --------------------------------------------------- |
| `HOST`          | `127.0.0.1`              | Listener address                                    |
| `PORT`          | `3000`                   | HTTP port, 1–65535                                  |
| `DATABASE_PATH` | `./data/taskflow.sqlite` | SQLite file, or `:memory:` for a disposable session |
| `LOG_LEVEL`     | `info`                   | Pino level, from `trace` to `fatal`, or `silent`    |

### First requests

Open [Swagger UI](http://127.0.0.1:3000/api-docs) for interactive requests or [download the OpenAPI document](http://127.0.0.1:3000/openapi.json) from the running API. An empty installation accepts a task with only a title.

```bash
curl -fsS http://127.0.0.1:3000/health
curl -fsS http://127.0.0.1:3000/tasks -H 'Content-Type: application/json' \
  --data '{"title":"Implement onboarding endpoint","priority":"high"}'
curl -fsS 'http://127.0.0.1:3000/tasks?status=pending&priority=high&page=1&limit=10'
```

```powershell
$base = 'http://127.0.0.1:3000'
$task = Invoke-RestMethod -Uri "$base/tasks" -Method Post -ContentType 'application/json' `
  -Body (@{ title = 'Implement onboarding endpoint'; priority = 'high' } | ConvertTo-Json)
Invoke-RestMethod -Uri "$base/tasks/$($task.data.id)"
```

| Method | Path          | Meaning                                     |
| ------ | ------------- | ------------------------------------------- |
| POST   | `/tasks`      | Create a task, returns 201 and `Location`   |
| GET    | `/tasks`      | List tasks with filters and pagination      |
| GET    | `/tasks/{id}` | Get task details                            |
| PUT    | `/tasks/{id}` | Replace writable task fields                |
| DELETE | `/tasks/{id}` | Delete a task and its activity, returns 204 |

Also available are task search, tasks by assignee name, partial updates, status or assignee changes, and task activity. Employee and project endpoints include their task lists. Reports show completed, pending and overdue tasks, system totals, employee workload, and project progress. See the [API usage guide](docs/api-usage-guide.md) and [contract](docs/openapi.yaml) for the full route list and examples.

### Swagger UI

The screenshot shows the task operations in the running Swagger UI, captured in Chrome.

<img src="docs/images/swagger-ui-chrome.png" alt="TaskFlow Swagger UI showing the task REST operations" width="920">

## Architecture and tools

```mermaid
flowchart LR
    Client --> Express[Express routes and middleware]
    Express --> Controllers
    Controllers --> Services
    Services --> Repositories
    Repositories --> SQLite[(SQLite)]
```

Express 5 routes requests to controllers and Zod validates input at the boundary. Services handle task assignment, date rules, and activity transactions. Repositories use the Node.js `node:sqlite` driver and bound SQL parameters. Pino logs request IDs, route templates, timestamps, statuses, and durations. Helmet sets HTTP security headers. The JSON API and Swagger UI share an origin.

| Path                 | Contents                                                               |
| -------------------- | ---------------------------------------------------------------------- |
| `src/`               | Application, listener, configuration, middleware, and resource modules |
| `database/`          | Explicit SQL migrations and deterministic demo data                    |
| `tests/`             | Vitest unit tests and Supertest integration tests                      |
| `postman/`           | Collection and local environment                                       |
| `docs/`              | API contract, design, verification, and submission material            |
| `.github/workflows/` | Windows and Linux quality checks in GitHub Actions                     |

## Test and inspect

```sh
npm test
npm run test:coverage
npm run check
npm audit --audit-level=low
```

`npm run check` runs ESLint, Prettier, the suite with coverage thresholds, and the OpenAPI validator. Open `coverage/index.html` after a coverage run. GitHub Actions is configured to run the same checks on Windows and Linux. See the [test report](docs/test-report.md) for observed results.

For Postman Desktop, import both JSON files in [`postman/`](postman/), select **TaskFlow Local**, and send the five requests under **01 - Mandatory CRUD Demonstration** in order. The create request stores `taskId`. The separate verification folder checks that the deleted task returns 404. See the [evidence guide](docs/screenshots/README.md).

Run the full collection using `npm run test:postman` with the server on port 3000. The command obtains the pinned Postman CLI on first use and exercises demo writes and deletes. Use a dedicated `:memory:` server or a test database. The run uses local files and works without a Postman account.

## Run with Docker

Docker is optional. The image uses a non-root Node user and stores SQLite files in a named volume. The published host port stays on loopback.

```sh
docker build -t taskflow-api .
docker run --rm --name taskflow -p 127.0.0.1:3000:3000 -v taskflow-data:/app/data taskflow-api
```

To load the sample data into the running container, run `docker exec taskflow node scripts/database.js seed`. An existing named volume keeps its database across container runs. See the [test report](docs/test-report.md) for the Docker verification status.

## Scope

Run TaskFlow locally or inside a trusted development environment. User identity and access control are outside this internship project. Authenticate and authorize access before exposing writable endpoints to an untrusted network. The single-process SQLite setup suits a small dataset and local demonstration. Keyword search scans title and description, and activity entries disappear with their parent task. See [security](docs/security.md) and the [data model](docs/data-model.md).

See the [submission checklist](docs/submission-checklist.md) for publication and hand-in steps.

## Internship context

TaskFlow is a REST API for a software team to track tasks, assign work to employees, and review project progress. Emre Dönmez developed it for the first backend project in the TNC Group – Software Persona Yazılım / Kariyer Merkezi voluntary internship, 20th cohort.

The assignment covers task CRUD, Express routing, a request logger, documentation, and Postman evidence. Task filters, search, pagination, sorting, validation, and three basic reports fulfill the optional assignment requirements. Employee and project CRUD, activity history, workload and overdue reports, SQLite persistence, and automated checks extend that scope.

## Review materials

[Project introduction (PDF)](docs/Backend-Gelistirme-Proje-Envanteri.pdf) · [Türkçe README](README.tr.md) · [Postman screenshots](docs/screenshots/README.md)

[OpenAPI documentation](docs/openapi.yaml) · [Test and verification report](docs/test-report.md) · [Requirements traceability](docs/requirements-traceability.md)
