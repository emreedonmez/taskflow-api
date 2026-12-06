import express from 'express';
import helmet from 'helmet';
import { createLogger } from './config/logger.js';
import { sendData } from './controllers/resources.js';
import { handleErrors, unknownRoute } from './middlewares/errors.js';
import { requestLog } from './middlewares/request-log.js';
import { validate } from './middlewares/validate.js';
import { employeeRepository } from './repositories/employees.js';
import { projectRepository } from './repositories/projects.js';
import { reportRepository } from './repositories/reports.js';
import { taskRepository } from './repositories/tasks.js';
import { addDocumentationRoutes } from './routes/docs.js';
import { employeeRoutes } from './routes/employees.js';
import { projectRoutes } from './routes/projects.js';
import { reportRoutes } from './routes/reports.js';
import { taskRoutes } from './routes/tasks.js';
import { employeeService } from './services/employees.js';
import { projectService } from './services/projects.js';
import { reportService } from './services/reports.js';
import { taskService } from './services/tasks.js';
import { ApiError } from './utils/api-error.js';

export function createApp({ db, logger = createLogger(), clock = () => new Date() }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('json escape', true);
  app.set('query parser', 'simple');
  app.use(requestLog(logger));
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));

  const employees = employeeRepository(db);
  const projects = projectRepository(db);
  const tasks = taskRepository(db);
  const reports = reportService({ reports: reportRepository(db), tasks, clock });
  app.use('/tasks', taskRoutes(taskService({ db, tasks, employees, projects, clock })));
  app.use('/employees', employeeRoutes(employeeService({ db, employees, tasks, clock })));
  app.use('/projects', projectRoutes(projectService({ db, projects, tasks, reports, clock })));
  app.use('/reports', reportRoutes(reports));

  app.get('/health', validate(), (_req, res) => {
    try {
      db.prepare('SELECT 1 FROM tasks LIMIT 1').get();
    } catch {
      throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'The database is unavailable.');
    }
    sendData(res, { status: 'ok', database: 'available' });
  });

  addDocumentationRoutes(app);
  app.use(unknownRoute);
  app.use(handleErrors(logger));
  return app;
}
