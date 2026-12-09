import { forbidden, notFound } from './errors.js';
import { isOverdue, today } from './dates.js';

/**
 * Règles d'accès de TaskFlow
 * - Un projet n'est visible que de ses membres ; seul un administrateur du projet le modifie,
 *   le supprime et gère ses membres.
 * - Une tâche de projet est visible de tous les membres du projet.
 *   Modifier : administrateur du projet, créateur ou responsable de la tâche.
 *   Supprimer : administrateur du projet ou créateur.
 * - Une tâche personnelle (sans projet) n'est visible et modifiable que par son créateur.
 * - Une tâche ne peut être attribuée qu'à un membre du projet (à soi-même pour une tâche personnelle).
 * Une ressource invisible renvoie 404 (on ne révèle pas son existence) ; visible mais interdite, 403.
 */

export const TASK_SELECT = `
  SELECT t.*, p.name AS project_name, a.name AS assignee_name, a.email AS assignee_email,
         c.name AS creator_name, pm.role AS my_role
  FROM tasks t
  LEFT JOIN projects p ON p.id = t.project_id
  LEFT JOIN users a ON a.id = t.assignee_id
  JOIN users c ON c.id = t.creator_id
  LEFT JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = :uid
`;

export const TASK_VISIBLE = '(pm.user_id IS NOT NULL OR (t.project_id IS NULL AND t.creator_id = :uid))';

export function memberRole(db, projectId, userId) {
  const row = db
    .prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
  return row?.role ?? null;
}

/** Renvoie le projet si l'utilisateur en est membre, sinon 404. */
export function loadProject(db, projectId, userId) {
  const project = db
    .prepare(
      `SELECT p.*, pm.role AS my_role FROM projects p
       JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
       WHERE p.id = ?`,
    )
    .get(userId, projectId);
  if (!project) throw notFound('Projet introuvable.');
  return project;
}

export function requireProjectAdmin(project) {
  if (project.my_role !== 'admin') {
    throw forbidden('Seul un administrateur du projet peut faire cette action.');
  }
}

export function canEditTask(task, userId) {
  return task.my_role === 'admin' || task.creator_id === userId || task.assignee_id === userId;
}

export function canDeleteTask(task, userId) {
  return task.my_role === 'admin' || task.creator_id === userId;
}

/** Renvoie la tâche si l'utilisateur peut la voir, sinon 404. */
export function loadTask(db, taskId, userId) {
  const task = db.prepare(`${TASK_SELECT} WHERE t.id = :id AND ${TASK_VISIBLE}`).get({ id: taskId, uid: userId });
  if (!task) throw notFound('Tâche introuvable.');
  return task;
}

export function serializeTask(row, userId, ref = today()) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    dueDate: row.due_date,
    tags: JSON.parse(row.tags),
    project: row.project_id ? { id: row.project_id, name: row.project_name } : null,
    assignee: row.assignee_id ? { id: row.assignee_id, name: row.assignee_name, email: row.assignee_email } : null,
    creator: { id: row.creator_id, name: row.creator_name },
    overdue: isOverdue(row, ref),
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    permissions: { canEdit: canEditTask(row, userId), canDelete: canDeleteTask(row, userId) },
  };
}
