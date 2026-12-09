import { Router } from 'express';
import { serializeTask, TASK_SELECT, TASK_VISIBLE } from '../access.js';
import { addDays, today } from '../dates.js';
import { parse } from '../validation.js';
import { z } from 'zod';

export const DUE_SOON_DAYS = 3;

const querySchema = z.object({
  scope: z.enum(['all', 'mine'], { error: 'scope doit valoir all ou mine.' }).default('all'),
});

export function dashboardRoutes({ db }) {
  const router = Router();

  router.get('/', (req, res) => {
    const { scope } = parse(querySchema, req.query);
    const ref = today();
    const soon = addDays(ref, DUE_SOON_DAYS);
    const scopeSql = scope === 'mine' ? ' AND t.assignee_id = :uid' : '';
    const base = `${TASK_SELECT} WHERE ${TASK_VISIBLE}${scopeSql}`;
    const params = { uid: req.user.id };

    const counts = db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(status = 'todo'), 0) AS todo,
           COALESCE(SUM(status = 'in_progress'), 0) AS in_progress,
           COALESCE(SUM(status = 'done'), 0) AS done,
           COALESCE(SUM(status != 'done' AND due_date IS NOT NULL AND due_date < :today), 0) AS overdue,
           COALESCE(SUM(status != 'done' AND due_date BETWEEN :today AND :soon), 0) AS due_soon
         FROM (${base})`,
      )
      .get({ ...params, today: ref, soon });

    const overdue = db
      .prepare(`${base} AND t.status != 'done' AND t.due_date < :today ORDER BY t.due_date, t.id LIMIT 10`)
      .all({ ...params, today: ref });
    const dueSoon = db
      .prepare(`${base} AND t.status != 'done' AND t.due_date BETWEEN :today AND :soon ORDER BY t.due_date, t.id LIMIT 10`)
      .all({ ...params, today: ref, soon });

    res.json({
      scope,
      today: ref,
      dueSoonDays: DUE_SOON_DAYS,
      counts: {
        total: counts.total,
        todo: counts.todo,
        inProgress: counts.in_progress,
        done: counts.done,
        overdue: counts.overdue,
        dueSoon: counts.due_soon,
      },
      overdue: overdue.map((r) => serializeTask(r, req.user.id, ref)),
      dueSoon: dueSoon.map((r) => serializeTask(r, req.user.id, ref)),
    });
  });

  return router;
}
