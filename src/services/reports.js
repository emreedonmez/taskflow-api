import { requireResource } from '../utils/api-error.js';

function withCompletionRate(data) {
  const { totalTasks, completed } = data;
  const completionRate = totalTasks ? Math.round((completed * 10_000) / totalTasks) / 100 : 0;
  return { ...data, completionRate };
}

export function reportService({ reports, tasks, clock }) {
  const now = () => clock().toISOString();

  return {
    completed: (query) => tasks.list({ ...query, status: 'completed' }, now()),
    pending: (query) => tasks.list({ ...query, status: 'pending' }, now()),
    overdue: (query) => tasks.list({ ...query, overdue: true }, now()),
    workload: (query) => reports.workload(now(), query),
    projects(query) {
      const { data, meta } = reports.projects(now(), query);
      return { data: data.map(withCompletionRate), meta };
    },
    project(id) {
      return withCompletionRate(requireResource(reports.project(id, now()), 'Project'));
    },
    summary() {
      const { low, medium, high, urgent, ...summary } = reports.summary(now());
      return withCompletionRate({ ...summary, byPriority: { low, medium, high, urgent } });
    },
  };
}
