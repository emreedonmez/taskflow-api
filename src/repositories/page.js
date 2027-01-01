import { transaction } from '../config/transaction.js';

export function readPage(
  db,
  {
    select,
    from,
    where = '',
    params = [],
    joins = '',
    groupBy = '',
    selectParams = [],
    orderBy,
    page,
    limit,
  },
) {
  function read() {
    const filter = where ? `WHERE ${where}` : '';
    const grouping = groupBy ? `GROUP BY ${groupBy}` : '';
    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM ${from} ${filter}`).get(...params);
    const rows = db
      .prepare(
        `SELECT ${select} FROM ${from} ${joins} ${filter} ${grouping} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      )
      .all(...selectParams, ...params, limit, (page - 1) * limit);

    return { rows, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  // The count and page use one snapshot, including when another process writes to the same file.
  return db.isTransaction ? read() : transaction(db, read, { readOnly: true });
}
