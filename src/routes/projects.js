import { resourceController, sendData, sendPage } from '../controllers/resources.js';
import { validate } from '../middlewares/validate.js';
import { idParams } from '../validators/common.js';
import { projectBody, projectPatch } from '../validators/projects.js';
import { projectTaskQuery } from '../validators/tasks.js';
import { addCrudRoutes, resourceRouter } from './resource-router.js';

export function projectRoutes(service) {
  const router = resourceRouter('/projects');
  router.get('/:id/tasks', validate({ params: idParams, query: projectTaskQuery }), (_req, res) => {
    const { params, query } = res.locals.input;
    sendPage(res, service.tasks(params.id, query));
  });
  router.get('/:id/summary', validate({ params: idParams }), (_req, res) => {
    sendData(res, service.summary(res.locals.input.params.id));
  });
  addCrudRoutes(router, resourceController(service), { body: projectBody, patch: projectPatch });
  return router;
}
