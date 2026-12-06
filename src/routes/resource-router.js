import { Router } from 'express';
import { jsonBody, validate } from '../middlewares/validate.js';
import { idParams, pageQuery } from '../validators/common.js';

export function resourceRouter(prefix) {
  const router = Router();
  router.use((_req, res, next) => {
    res.locals.routePrefix = prefix;
    next();
  });
  return router;
}

export function addCrudRoutes(router, controller, { body, patch, list = pageQuery }) {
  router.post('/', jsonBody, validate({ body }), controller.create);
  router.get('/', validate({ query: list }), controller.list);
  router.get('/:id', validate({ params: idParams }), controller.detail);
  router.put('/:id', jsonBody, validate({ params: idParams, body }), controller.replace);
  router.patch('/:id', jsonBody, validate({ params: idParams, body: patch }), controller.update);
  router.delete('/:id', validate({ params: idParams }), controller.remove);
}
