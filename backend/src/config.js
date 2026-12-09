import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Lit la configuration dans les variables d'environnement (fichier .env chargé par Node). */
export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  let jwtSecret = env.JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    if (production) throw new Error('JWT_SECRET manquant ou trop court (32 caractères minimum) en production.');
    jwtSecret = crypto.randomBytes(48).toString('hex');
    console.warn('[taskflow] JWT_SECRET absent : secret aléatoire généré, les sessions seront perdues au redémarrage.');
  }
  return {
    production,
    port: Number(env.PORT ?? 3000),
    dbFile: env.DB_FILE ?? path.join(root, 'data', 'taskflow.db'),
    jwtSecret,
    bcryptRounds: Number(env.BCRYPT_ROUNDS ?? 12),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    authRateLimit: Number(env.AUTH_RATE_LIMIT ?? 20),
    staticDir: env.STATIC_DIR ?? path.resolve(root, '..', 'frontend', 'dist'),
  };
}
