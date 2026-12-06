export function readPage(db, { select, from, where = '', params = [], orderBy, page, limit }) {
  const filter = where ? `WHERE ${where}` : '';
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM ${from} ${filter}`).get(...params);
  const rows = db
    .prepare(`SELECT ${select} FROM ${from} ${filter} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
    .all(...params, limit, (page - 1) * limit);

  return { rows, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
