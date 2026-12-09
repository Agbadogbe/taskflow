import { Router } from 'express';
import { checkPassword, hashPassword, publicUser, signToken } from '../auth.js';
import { conflict, validationError } from '../errors.js';
import { parse, passwordChangeSchema, profileSchema } from '../validation.js';

export function userRoutes({ db, config }) {
  const router = Router();
  const byEmail = db.prepare('SELECT id FROM users WHERE email = ?');
  const byId = db.prepare('SELECT * FROM users WHERE id = ?');

  // Personnes avec qui l'utilisateur partage au moins un projet (lui compris) : sert au filtre « responsable ».
  router.get('/contacts', (req, res) => {
    const rows = db
      .prepare(
        `SELECT DISTINCT u.id, u.name, u.email FROM users u
         JOIN project_members m ON m.user_id = u.id
         WHERE m.project_id IN (SELECT project_id FROM project_members WHERE user_id = :uid)
         UNION SELECT id, name, email FROM users WHERE id = :uid
         ORDER BY name COLLATE NOCASE`,
      )
      .all({ uid: req.user.id });
    res.json({ items: rows });
  });

  router.patch('/me', (req, res) => {
    const data = parse(profileSchema, req.body);
    if (data.email !== undefined) {
      const other = byEmail.get(data.email);
      if (other && other.id !== req.user.id) {
        throw conflict('EMAIL_TAKEN', 'Un compte existe déjà avec cette adresse e-mail.');
      }
    }
    db.prepare(
      `UPDATE users SET name = COALESCE(?, name), email = COALESCE(?, email),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
    ).run(data.name ?? null, data.email ?? null, req.user.id);
    res.json({ user: publicUser(byId.get(req.user.id)) });
  });

  router.put('/me/password', async (req, res) => {
    const data = parse(passwordChangeSchema, req.body);
    if (!(await checkPassword(data.currentPassword, req.user.password_hash))) {
      throw validationError({ currentPassword: 'Le mot de passe actuel est incorrect.' }, 'Le mot de passe actuel est incorrect.');
    }
    const hash = await hashPassword(data.newPassword, config.bcryptRounds);
    // token_version + 1 : toutes les sessions ouvertes avec l'ancien mot de passe deviennent invalides.
    db.prepare(
      `UPDATE users SET password_hash = ?, token_version = token_version + 1,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
    ).run(hash, req.user.id);
    const user = byId.get(req.user.id);
    res.json({ user: publicUser(user), token: signToken(user, config.jwtSecret) });
  });

  return router;
}
