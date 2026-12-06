import { sendData, sendPage } from '../controllers/resources.js';
import { validate } from '../middlewares/validate.js';
import { pageQuery } from '../validators/common.js';
import { taskOrderQuery } from '../validators/tasks.js';
import { resourceRouter } from './resource-router.js';

export function reportRoutes(service) {
  const router = resourceRouter('/reports');
  router.get('/summary', validate(), (_req, res) => sendData(res, service.summary()));

  const listRoutes = [
    ['completed', taskOrderQuery, service.completed],
    ['pending', taskOrderQuery, service.pending],
    ['overdue', taskOrderQuery, service.overdue],
    ['workload', pageQuery, service.workload],
    ['projects', pageQuery, service.projects],
  ];
  for (const [path, query, list] of listRoutes) {
    router.get(`/${path}`, validate({ query }), (_req, res) =>
      sendPage(res, list(res.locals.input.query)),
    );
  }
  return router;
}
