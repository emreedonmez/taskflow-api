import { resourceController, sendPage } from './resources.js';

export function taskController(service) {
  return {
    ...resourceController(service),
    assigneeTasks(_req, res) {
      const { params, query } = res.locals.input;
      sendPage(res, service.byAssignee(params.name, query));
    },
    history(_req, res) {
      const { params, query } = res.locals.input;
      sendPage(res, service.history(params.id, query));
    },
  };
}
