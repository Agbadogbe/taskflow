import { Router } from 'express';
import { transaction } from '../db.js';
import { conflict, forbidden, notFound } from '../errors.js';
import { loadProject, requireProjectAdmin } from '../access.js';
import { today } from '../dates.js';
import {
  memberAddSchema,
  memberRoleSchema,
  parse,
  parseId,
  projectCreateSchema,
  projectUpdateSchema,
} from '../validation.js';

const PROJECT_STATS = `
  (SELECT COUNT(*) FROM project_members m WHERE m.project_id = p.id) AS member_count,
  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'todo') AS todo_count,
  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'in_progress') AS in_progress_count,
  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done_count,
  (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status != 'done'
     AND t.due_date IS NOT NULL AND t.due_date < :today) AS overdue_count
`;

function serializeProject(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    endDate: row.end_date,
    ownerId: row.owner_id,
    myRole: row.my_role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    stats: {
      members: row.member_count,
      todo: row.todo_count,
      inProgress: row.in_progress_count,
      done: row.done_count,
      overdue: row.overdue_count,
    },
  };
}

export function projectRoutes({ db }) {
  const router = Router();

  const listMembers = db.prepare(
    `SELECT u.id, u.name, u.email, m.role, m.joined_at FROM project_members m
     JOIN users u ON u.id = m.user_id WHERE m.project_id = ?
     ORDER BY m.role = 'admin' DESC, u.name COLLATE NOCASE`,
  );
  const adminCount = db.prepare("SELECT COUNT(*) AS n FROM project_members WHERE project_id = ? AND role = 'admin'");

  const getWithStats = (projectId, userId) =>
    db
      .prepare(
        `SELECT p.*, pm.role AS my_role, ${PROJECT_STATS} FROM projects p
         JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = :uid WHERE p.id = :id`,
      )
      .get({ id: projectId, uid: userId, today: today() });

  const detail = (projectId, userId) => {
    const row = getWithStats(projectId, userId);
    if (!row) throw notFound('Projet introuvable.');
    return {
      ...serializeProject(row),
      members: listMembers.all(projectId).map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role: m.role,
        joinedAt: m.joined_at,
      })),
    };
  };

  router.get('/', (req, res) => {
    const rows = db
      .prepare(
        `SELECT p.*, pm.role AS my_role, ${PROJECT_STATS} FROM projects p
         JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = :uid
         ORDER BY p.updated_at DESC`,
      )
      .all({ uid: req.user.id, today: today() });
    res.json({ items: rows.map(serializeProject) });
  });

  router.post('/', (req, res) => {
    const data = parse(projectCreateSchema, req.body);
    const id = transaction(db, () => {
      const project = db
        .prepare('INSERT INTO projects (name, description, end_date, owner_id) VALUES (?, ?, ?, ?) RETURNING id')
        .get(data.name, data.description, data.endDate, req.user.id);
      db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'admin')").run(
        project.id,
        req.user.id,
      );
      return project.id;
    });
    res.status(201).json({ project: detail(id, req.user.id) });
  });

  router.get('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    res.json({ project: detail(id, req.user.id) });
  });

  router.patch('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    requireProjectAdmin(loadProject(db, id, req.user.id));
    const data = parse(projectUpdateSchema, req.body);
    const sets = [];
    const params = { id };
    if (data.name !== undefined) (sets.push('name = :name'), (params.name = data.name));
    if (data.description !== undefined) (sets.push('description = :description'), (params.description = data.description));
    if (data.endDate !== undefined) (sets.push('end_date = :endDate'), (params.endDate = data.endDate));
    db.prepare(
      `UPDATE projects SET ${sets.join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = :id`,
    ).run(params);
    res.json({ project: detail(id, req.user.id) });
  });

  router.delete('/:id', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    requireProjectAdmin(loadProject(db, id, req.user.id));
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    res.status(204).end();
  });

  router.post('/:id/members', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    requireProjectAdmin(loadProject(db, id, req.user.id));
    const data = parse(memberAddSchema, req.body);
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
    if (!user) throw notFound("Aucun compte TaskFlow n'utilise cette adresse. La personne doit d'abord s'inscrire.");
    const exists = db.prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?').get(id, user.id);
    if (exists) throw conflict('ALREADY_MEMBER', 'Cette personne fait déjà partie du projet.');
    db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(id, user.id, data.role);
    res.status(201).json({ project: detail(id, req.user.id) });
  });

  router.patch('/:id/members/:userId', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    const userId = parseId(req.params.userId, 'Membre');
    requireProjectAdmin(loadProject(db, id, req.user.id));
    const data = parse(memberRoleSchema, req.body);
    const member = db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(id, userId);
    if (!member) throw notFound('Ce membre ne fait pas partie du projet.');
    if (member.role === 'admin' && data.role !== 'admin' && adminCount.get(id).n <= 1) {
      throw conflict('LAST_ADMIN', 'Le projet doit garder au moins un administrateur.');
    }
    db.prepare('UPDATE project_members SET role = ? WHERE project_id = ? AND user_id = ?').run(data.role, id, userId);
    res.json({ project: detail(id, req.user.id) });
  });

  // Un administrateur retire un membre ; un membre peut aussi se retirer lui-même (quitter le projet).
  router.delete('/:id/members/:userId', (req, res) => {
    const id = parseId(req.params.id, 'Projet');
    const userId = parseId(req.params.userId, 'Membre');
    const project = loadProject(db, id, req.user.id);
    if (userId !== req.user.id && project.my_role !== 'admin') {
      throw forbidden('Seul un administrateur du projet peut retirer un membre.');
    }
    const member = db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(id, userId);
    if (!member) throw notFound('Ce membre ne fait pas partie du projet.');
    if (member.role === 'admin' && adminCount.get(id).n <= 1) {
      throw conflict('LAST_ADMIN', 'Le projet doit garder au moins un administrateur.');
    }
    transaction(db, () => {
      db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(id, userId);
      // Ses tâches du projet redeviennent non attribuées.
      db.prepare('UPDATE tasks SET assignee_id = NULL WHERE project_id = ? AND assignee_id = ?').run(id, userId);
    });
    res.status(204).end();
  });

  return router;
}
