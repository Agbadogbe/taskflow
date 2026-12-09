import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { unauthorized } from './errors.js';

const TOKEN_TTL = '7d';

export function hashPassword(plain, rounds) {
  return bcrypt.hash(plain, rounds);
}

export function checkPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

export function signToken(user, secret) {
  return jwt.sign({ sub: String(user.id), v: user.token_version }, secret, {
    algorithm: 'HS256',
    expiresIn: TOKEN_TTL,
  });
}

export function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at, updatedAt: row.updated_at };
}

/**
 * Middleware : exige un jeton « Authorization: Bearer … » valide.
 * Le jeton porte la version du mot de passe (v) : changer de mot de passe invalide les anciennes sessions.
 */
export function requireAuth(db, secret) {
  const findUser = db.prepare('SELECT * FROM users WHERE id = ?');
  return (req, res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(unauthorized('Authentification requise.'));
    let payload;
    try {
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      return next(unauthorized());
    }
    const user = findUser.get(Number(payload.sub));
    if (!user || user.token_version !== payload.v) return next(unauthorized());
    req.user = user;
    next();
  };
}
