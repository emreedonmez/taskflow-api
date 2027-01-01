# TaskFlow Teams · HTTP v1

The team deployment uses a separate origin. The Express routes in openapi.yaml remain local. Both entry points use the same task service, field validators, history and SQL repositories. A SQLite Durable Object isolates each team. A synchronous transaction encloses authentication, revision check, write and event. Board snapshots never include session tokens, stored digests or employee email addresses.

Send a same-origin POST to /api/{action} with application/json, X-TaskFlow set to 1, X-TaskFlow-User set to the current member ID for authenticated changes and a body of at most 8192 bytes.

| Action        | Fields                      | Access                                                  |
| ------------- | --------------------------- | ------------------------------------------------------- |
| create        | team, name                  | New seven-day board, returns a personal access key once |
| login         | key                         | Personal key, replaces previous session                 |
| join          | key, name                   | Single-use invitation, returns a personal key once      |
| board, logout | Empty object                | Current member                                          |
| history       | id                          | Member, up to 1000 field events                         |
| invite        | role (editor or viewer)     | Owner, replaces prior invitation, expires in 15 minutes |
| remove        | id, revision                | Owner, revokes membership and sessions                  |
| add, edit     | task, revision, id for edit | Owner or editor                                         |
| delete        | id, revision                | Owner or editor, removes the task and field history     |
| close         | revision                    | Owner, clears the board                                 |

A task includes title, description, priority, status, dueDate and assigneeId. Use an alias and fictional tasks only. Keep the personal key private. Sessions use a Secure HttpOnly SameSite=Strict cookie for up to 24 hours. An expired session requires the key. Lost keys cannot be recovered. The owner can revoke a member. The 30 most recent board events are visible, including titles of deleted tasks. Inactive member aliases remain for history until the board expires. Limits are 100 tasks, 12 lifetime memberships and 3000 board changes. Expired boards reject further access. The storage alarm clears the data. This is a disposable collaboration demo.

Invalid input returns 400, missing sessions 401, role or origin violations 403, missing records 404, stale revisions and capacity limits 409, rate limits 429. A stale client must refresh before resubmitting. The UI does not write pending changes to local storage.

Build the sibling taskflow-workspace repository with npm run build:teams. Copy its .artifacts/teams/ directory into tmp/teams/ here. Use Wrangler 4 with wrangler dev --local-protocol https. No external database or secrets are required. Only use the team Worker for a public demo.

## Check an invitation with a teammate

Create a board with fictional data. Generate an editor invitation, then replace it with a viewer invitation **before anyone joins**. Share only the current invitation privately. Have a teammate join in a separate browser and check that they can read the board but cannot add a task. Replacing a pending invitation does not change the role of someone who already joined.

To reproduce the replacement case without sharing any keys, run the [in-memory integration test](../tests/integration/teams.test.js) after `npm ci`.

```sh
npm test -- tests/integration/teams.test.js -t "replacing an editor invitation"
```

The old key should return `401`. The current one should still work, and a viewer write should return `403`. If reporting a discrepancy, include the action sequence, expected role and observed status. Keep keys, cookies, board contents and request captures private.
