# TaskFlow API development

- Use Node.js 24 LTS and npm. Keep `package-lock.json` in Git and use `npm ci` for fresh installations.
- Keep task routes at `/tasks`. Update `docs/openapi.yaml` and the relevant integration tests when the HTTP contract changes.
- Keep HTTP handling in routes, controllers and middleware. Put cross-entity rules in services and SQL in repositories. Use bound parameters for values and fixed mappings for sortable SQL expressions.
- Add a numbered migration in `database/migrations` to change persisted data structures. Apply migrations and task history changes in transactions. Keep test databases isolated from development data.
- Run `npm run check` and `npm audit` before sharing a change. Run the Postman collection with isolated data when updating the walkthrough.
- Record verification from actual executions. Keep `.env`, logs and generated database files out of Git. Keep submission-facing documents in Turkish and code and API names in English.
