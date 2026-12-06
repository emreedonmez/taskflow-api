export function sendData(res, data) {
  res.json({ success: true, data });
}

export function sendPage(res, { data, meta }) {
  res.json({ success: true, data, meta });
}

export function resourceController(service) {
  return {
    create(_req, res) {
      const data = service.create(res.locals.input.body);
      res
        .location(`${res.locals.routePrefix}/${data.id}`)
        .status(201)
        .json({ success: true, data });
    },
    list(_req, res) {
      sendPage(res, service.list(res.locals.input.query));
    },
    detail(_req, res) {
      sendData(res, service.get(res.locals.input.params.id));
    },
    replace(_req, res) {
      const { params, body } = res.locals.input;
      sendData(res, service.replace(params.id, body));
    },
    update(_req, res) {
      const { params, body } = res.locals.input;
      sendData(res, service.update(params.id, body));
    },
    remove(_req, res) {
      service.remove(res.locals.input.params.id);
      res.status(204).end();
    },
  };
}
