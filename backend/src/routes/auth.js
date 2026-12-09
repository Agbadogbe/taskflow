import { Router } from 'express';
import { checkPassword, hashPassword, publicUser, signToken } from '../auth.js';
import { conflict, HttpError } from '../errors.js';
import { loginSchema, parse, registerSchema } from '../validation.js';

export function authRoutes({ db, config, requireUser, authLimiter }) {
  const router = Router();
  const byEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const insert = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING *');
  // Hash factice : on compare quand même si l'e-mail est inconnu, pour ne pas révéler par le temps de réponse
  // qu'un compte existe.
  const dummyHash = hashPassword('taskflow-dummy-password', config.bcryptRounds);

  router.post('/register', authLimiter, async (req, res) => {
    const data = parse(registerSchema, req.body);
    if (byEmail.get(data.email)) {
      throw conflict('EMAIL_TAKEN', 'Un compte existe déjà avec cette adresse e-mail.');
    }
    const hash = await hashPassword(data.password, config.bcryptRounds);
    let user;
    try {
      user = insert.get(data.name, data.email, hash);
    } catch (err) {
      // Deux inscriptions simultanées : la contrainte UNIQUE tranche.
      if (String(err.message).includes('UNIQUE')) {
        throw conflict('EMAIL_TAKEN', 'Un compte existe déjà avec cette adresse e-mail.');
      }
      throw err;
    }
    res.status(201).json({ user: publicUser(user), token: signToken(user, config.jwtSecret) });
  });

  router.post('/login', authLimiter, async (req, res) => {
    const data = parse(loginSchema, req.body);
    const user = byEmail.get(data.email);
    const ok = await checkPassword(data.password, user ? user.password_hash : await dummyHash);
    if (!user || !ok) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Adresse e-mail ou mot de passe incorrect.');
    }
    res.json({ user: publicUser(user), token: signToken(user, config.jwtSecret) });
  });

  router.get('/me', requireUser, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  return router;
}
