CREATE TABLE employees (
  id TEXT PRIMARY KEY NOT NULL,
  first_name TEXT NOT NULL CHECK (length(trim(first_name)) BETWEEN 1 AND 80),
  last_name TEXT NOT NULL CHECK (length(trim(last_name)) BETWEEN 1 AND 80),
  email TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  department TEXT NOT NULL CHECK (length(trim(department)) BETWEEN 1 AND 120),
  job_title TEXT NOT NULL CHECK (length(trim(job_title)) BETWEEN 1 AND 120),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE projects (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'archived')),
  start_date TEXT,
  due_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (start_date IS NULL OR due_date IS NULL OR start_date <= due_date)
) STRICT;

CREATE TABLE tasks (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 160),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  project_id TEXT REFERENCES projects(id) ON DELETE RESTRICT,
  assignee_id TEXT REFERENCES employees(id) ON DELETE RESTRICT,
  due_date TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (status = 'completed' AND completed_at IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ', completed_at) IS completed_at)
    OR (status <> 'completed' AND completed_at IS NULL)
  )
) STRICT;

CREATE TABLE task_activity (
  id TEXT PRIMARY KEY NOT NULL,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('status_changed', 'priority_changed', 'assignee_changed')),
  previous_value TEXT,
  new_value TEXT,
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE seed_runs (
  name TEXT PRIMARY KEY NOT NULL
) STRICT;

CREATE INDEX projects_status_idx ON projects (status);
CREATE INDEX tasks_created_idx ON tasks (created_at DESC, id);
CREATE INDEX tasks_status_idx ON tasks (status);
CREATE INDEX tasks_priority_idx ON tasks (priority);
CREATE INDEX tasks_project_idx ON tasks (project_id);
CREATE INDEX tasks_assignee_idx ON tasks (assignee_id);
CREATE INDEX tasks_due_idx ON tasks (due_date) WHERE due_date IS NOT NULL;
CREATE INDEX task_activity_order_idx ON task_activity (task_id, created_at, id);
