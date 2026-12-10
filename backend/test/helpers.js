/**
 * Outils communs aux tests qui passent par l'API (intégration, sécurité).
 * Chaque appel à startApi() lance une vraie API TaskFlow sur une base SQLite EN MÉMOIRE :
 * données de test isolées, recréées à chaque fois, sans jamais toucher à backend/data/taskflow.db.
 */
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

// Configuration réservée aux tests : secret factice (aucun vrai secret dans le dépôt),
// hachage rapide et limite de connexions haute pour ne pas ralentir les tests.
export const TEST_CONFIG = {
  production: false,
  jwtSecret: 'secret-de-test-uniquement-0123456789abcdef',
  bcryptRounds: 4,
  corsOrigin: 'http://localhost:5173',
  authRateLimit: 1000,
  staticDir: null,
};

/** Démarre l'API sur un port libre. Renvoie { api, stop }. */
export async function startApi(config = {}) {
  const db = openDb(':memory:');
  const app = createApp({ db, config: { ...TEST_CONFIG, ...config } });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://localhost:${server.address().port}/api`;

  /** Envoie une requête à l'API. Renvoie { status, body }. */
  async function api(method, path, { token, body } = {}) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  async function stop() {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { api, stop };
}

/** Crée un compte et renvoie { id, token }. */
export async function createUser(api, name) {
  const email = `${name.toLowerCase()}@test.fr`;
  const res = await api('POST', '/auth/register', { body: { name, email, password: 'motdepasse123' } });
  if (res.status !== 201) throw new Error(`Inscription de ${name} impossible : ${JSON.stringify(res.body)}`);
  return { id: res.body.user.id, email, token: res.body.token };
}
