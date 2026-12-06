import { taskController } from '../controllers/tasks.js';
import { jsonBody, validate } from '../middlewares/validate.js';
import { idParams, pageQuery } from '../validators/common.js';
import {
  assigneeParams,
  assigneePatch,
  assigneeTaskQuery,
  statusPatch,
  taskBody,
  taskPatch,
  taskQuery,
  taskSearchQuery,
} from '../validators/tasks.js';
import { addCrudRoutes, resourceRouter } from './resource-router.js';

export function taskRoutes(service) {
  const router = resourceRouter('/tasks');
  const controller = taskController(service);

  router.get('/search', validate({ query: taskSearchQuery }), controller.list);
  router.get(
    '/assignee/:name',
    validate({ params: assigneeParams, query: assigneeTaskQuery }),
    controller.assigneeTasks,
  );
  router.get('/:id/history', validate({ params: idParams, query: pageQuery }), controller.history);
  router.patch(
    '/:id/status',
    jsonBody,
    validate({ params: idParams, body: statusPatch }),
    controller.update,
  );
  router.patch(
    '/:id/assignee',
    jsonBody,
    validate({ params: idParams, body: assigneePatch }),
    controller.update,
  );
  addCrudRoutes(router, controller, { body: taskBody, patch: taskPatch, list: taskQuery });

  return router;
}
