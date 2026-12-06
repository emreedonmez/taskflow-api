import { resourceController, sendPage } from '../controllers/resources.js';
import { validate } from '../middlewares/validate.js';
import { idParams } from '../validators/common.js';
import { employeeBody, employeePatch } from '../validators/employees.js';
import { assigneeTaskQuery } from '../validators/tasks.js';
import { addCrudRoutes, resourceRouter } from './resource-router.js';

export function employeeRoutes(service) {
  const router = resourceRouter('/employees');
  router.get(
    '/:id/tasks',
    validate({ params: idParams, query: assigneeTaskQuery }),
    (_req, res) => {
      const { params, query } = res.locals.input;
      sendPage(res, service.tasks(params.id, query));
    },
  );
  addCrudRoutes(router, resourceController(service), { body: employeeBody, patch: employeePatch });
  return router;
}
