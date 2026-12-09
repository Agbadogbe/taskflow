import { Router } from 'express';
import { forbidden, validationError } from '../errors.js';
import {
  canDeleteTask,
  canEditTask,
  loadTask,
  memberRole,
  serializeTask,
  TASK_SELECT,
  TASK_VISIBLE,
} from '../access.js';
import { today } from '../dates.js';
import {
  commentSchema,
  parse,
  parseId,
  TASK_SORTS,
  taskCreateSchema,
  taskQuerySchema,
  taskUpdateSchema,
} from '../validation.js';

const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Construit la clause WHERE des filtres de liste. Tous les filtres se combinent en ET. */
export function buildTaskFilters(query, userId, ref = today()) {
  const where = [TASK_VISIBLE];
  const params = { uid: userId };

  if (query.q) {
    // Chaque mot doit apparaître dans le titre, dans n'importe quel ordre.
    query.q
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 10)
      .forEach((word, i) => {
        where.push(`t.title LIKE :q${i} ESCAPE '\\'`);
        params[`q${i}`] = `%${escapeLike(word)}%`;
      });
  }
  if (query.status) (where.push('t.status = :status'), (params.status = query.status));
  if (query.priority) (where.push('t.priority = :priority'), (params.priority = query.priority));
  if (query.projectId === 'none') where.push('t.project_id IS NULL');
  else if (query.projectId) (where.push('t.project_id = :projectId'), (params.projectId = query.projectId));
  if (query.assigneeId === 'me') where.push('t.assignee_id = :uid');
  else if (query.assigneeId === 'none') where.push('t.assignee_id IS NULL');
  else if (query.assigneeId) (where.push('t.assignee_id = :assigneeId'), (params.assigneeId = query.assigneeId));
  if (query.dueFrom) (where.push('t.due_date >= :dueFrom'), (params.dueFrom = query.dueFrom));
  if (query.dueTo) (where.push('t.due_date <= :dueTo'), (params.dueTo = query.dueTo));
  if (query.overdue === 'true') {
    where.push("t.due_date IS NOT NULL AND t.due_date < :today AND t.status != 'done'");
    params.today = ref;
  } else if (query.overdue === 'false') {
    where.push("(t.due_date IS NULL OR t.due_date >= :today OR t.status = 'done')");
    params.today = ref;
  }
  if (query.tag) {
    where.push('EXISTS (SELECT 1 FROM json_each(t.tags) WHERE json_each.value = :tag)');
    params.tag = query.tag.toLowerCase();
  }
  return { where: where.join(' AND '), params };
}

export function taskRoutes({ db }) {
  const router = Router();

  /** Vérifie le projet cible et le responsable ; renvoie les erreurs par champ. */
  function checkProjectAndAssignee(projectId, assigneeId, userId) {
    if (projectId !== null && !memberRole(db, projectId, userId)) {
      throw validationError({ projectId: 'Projet introuvable ou vous n’en êtes pas membre.' });
    }
    if (assigneeId === null) return;
    if (projectId === null) {
      if (assigneeId !== userId) {
        throw validationError({ assigneeId: 'Une tâche personnelle ne peut être attribuée qu’à vous-même. Choisissez un projet.' });
      }
    } else if (!memberRole(db, projectId, assigneeId)) {
      throw validationError({ assigneeId: 'Cette personne ne fait pas partie du projet.' });
    }
  }

  const fetchTask = (id, userId) => serializeTask(loadTask(db, id, userId), userId);

  router.get('/', (req, res) => {
    const query = parse(taskQuerySchema, req.query);
    const ref = today();
    const { where, params } = buildTaskFilters(query, req.user.id, ref);
    const total = db.prepare(`SELECT COUNT(*) AS n FROM (${TASK_SELECT} WHERE ${where})`).get(params).n;
    const offset = (query.page - 1) * query.pageSize;
    const rows = db
      .prepare(`${TASK_SELECT} WHERE ${where} ORDER BY ${TASK_SORTS[query.sort]} LIMIT :limit OFFSET :offset`)
      .all({ ...params, limit: query.pageSize, offset });
    res.json({
      items: rows.map((r) => serializeTask(r, req.user.id, ref)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    });
  });

  router.post('/', (req, res) => {
    const data = parse(taskCreateSchema, req.body);
    checkProjectAndAssignee(data.projectId, data.assigneeId, req.user.id);
    const row = db
      .prepare(
        `INSERT INTO tasks (project_id, title, description, priority, status, due_date, assignee_id, creator_id, tags, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${data.status === 'done' ? "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')" : 'NULL'})
         RETURNING id`,
      )
      .get(
        data.projectId,
        data.title,
        data.description,
        data.priority,
        data.status,
        data.dueDate,
        data.assigneeId,
        req.user.id,
        JSON.stringify(data.tags),
      );
    res.status(201).json({ task: fetchTask(row.id, req.user.id) });
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Tâche');
    res.json({ task: fetchTask(id, req.user.id) });
  });

  router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Tâche');
    const current = loadTask(db, id, req.user.id);
    if (!canEditTask(current, req.user.id)) throw forbidden('Vous ne pouvez pas modifier cette tâche.');
    const data = parse(taskUpdateSchema, req.body);

    const projectId = data.projectId !== undefined ? data.projectId : current.project_id;
    let assigneeId = data.assigneeId !== undefined ? data.assigneeId : current.assignee_id;
    // Changer de projet sans préciser de responsable : on retire l'ancien s'il n'est pas membre du nouveau projet.
    if (data.projectId !== undefined && data.assigneeId === undefined && assigneeId !== null) {
      const stillValid = projectId === null ? assigneeId === req.user.id : memberRole(db, projectId, assigneeId);
      if (!stillValid) assigneeId = null;
    }
    if (data.projectId !== undefined || data.assigneeId !== undefined) {
      checkProjectAndAssignee(projectId, assigneeId, req.user.id);
    }

    const columns = {
      title: data.title,
      description: data.description,
      priority: data.priority,
      status: data.status,
      due_date: data.dueDate,
      project_id: data.projectId !== undefined ? projectId : undefined,
      assignee_id: data.projectId !== undefined || data.assigneeId !== undefined ? assigneeId : undefined,
      tags: data.tags !== undefined ? JSON.stringify(data.tags) : undefined,
    };
    const sets = [];
    const params = { id };
    for (const [col, value] of Object.entries(columns)) {
      if (value === undefined) continue;
      sets.push(`${col} = :${col}`);
      params[col] = value;
    }
    if (data.status !== undefined && data.status !== current.status) {
      sets.push(data.status === 'done' ? "completed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')" : 'completed_at = NULL');
    }
    sets.push("updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')");
    db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = :id`).run(params);
    res.json({ task: fetchTask(id, req.user.id) });
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Tâche');
    const task = loadTask(db, id, req.user.id);
    if (!canDeleteTask(task, req.user.id)) throw forbidden('Seul le créateur ou un administrateur du projet peut supprimer cette tâche.');
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    res.status(204).end();
  });

  router.get('/:id/comments', (req, res) => {
    const id = parseId(req.params.id, 'Tâche');
    loadTask(db, id, req.user.id);
    const rows = db
      .prepare(
        `SELECT c.id, c.body, c.created_at, u.id AS author_id, u.name AS author_name
         FROM comments c JOIN users u ON u.id = c.author_id WHERE c.task_id = ? ORDER BY c.created_at, c.id`,
      )
      .all(id);
    res.json({
      items: rows.map((r) => ({ id: r.id, body: r.body, createdAt: r.created_at, author: { id: r.author_id, name: r.author_name } })),
    });
  });

  router.post('/:id/comments', (req, res) => {
    const id = parseId(req.params.id, 'Tâche');
    loadTask(db, id, req.user.id);
    const data = parse(commentSchema, req.body);
    const row = db
      .prepare('INSERT INTO comments (task_id, author_id, body) VALUES (?, ?, ?) RETURNING id, body, created_at')
      .get(id, req.user.id, data.body);
    res.status(201).json({
      comment: { id: row.id, body: row.body, createdAt: row.created_at, author: { id: req.user.id, name: req.user.name } },
    });
  });

  return router;
}
