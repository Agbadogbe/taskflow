/**
 * Jeu de données de démonstration, reproductible et séparé des données réelles :
 * il écrit dans DB_FILE (par défaut data/taskflow.db) après l'avoir vidée.
 * Le mot de passe des comptes de démo vient de SEED_PASSWORD (fichier .env, jamais versionné) ;
 * s'il est absent, un mot de passe aléatoire est généré et affiché.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { openDb, transaction } from '../src/db.js';
import { addDays, today } from '../src/dates.js';
import { hashPassword } from '../src/auth.js';

const config = loadConfig();
const password = process.env.SEED_PASSWORD || crypto.randomBytes(9).toString('base64url');

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
for (const suffix of ['', '-wal', '-shm']) fs.rmSync(config.dbFile + suffix, { force: true });
const db = openDb(config.dbFile);
const hash = await hashPassword(password, config.bcryptRounds);
const d = (offset) => addDays(today(), offset);

transaction(db, () => {
  const user = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id');
  const alice = user.get('Alice Martin', 'alice@taskflow.test', hash).id;
  const bruno = user.get('Bruno Diallo', 'bruno@taskflow.test', hash).id;
  const chloe = user.get('Chloé Nguyen', 'chloe@taskflow.test', hash).id;

  const project = db.prepare('INSERT INTO projects (name, description, end_date, owner_id) VALUES (?, ?, ?, ?) RETURNING id');
  const member = db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)');
  const site = project.get('Refonte du site vitrine', 'Nouvelle charte, pages produits et formulaire de contact.', d(30), alice).id;
  member.run(site, alice, 'admin');
  member.run(site, bruno, 'member');
  member.run(site, chloe, 'member');
  const app = project.get('Application mobile', 'Première version iOS et Android.', d(75), bruno).id;
  member.run(app, bruno, 'admin');
  member.run(app, alice, 'member');

  const task = db.prepare(
    `INSERT INTO tasks (project_id, title, description, priority, status, due_date, assignee_id, creator_id, tags, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const now = new Date().toISOString();
  const rows = [
    [site, 'Valider la maquette de la page d’accueil', 'Retours du client attendus avant vendredi.', 'high', 'in_progress', d(1), alice, alice, ['design']],
    [site, 'Rédiger les textes des pages produits', null, 'normal', 'todo', d(5), chloe, alice, ['contenu']],
    [site, 'Intégrer le formulaire de contact', 'Validation côté client et côté serveur.', 'high', 'todo', d(-2), bruno, alice, ['dev', 'formulaire']],
    [site, 'Optimiser les images', null, 'low', 'todo', d(12), null, bruno, ['perf']],
    [site, 'Choisir l’hébergeur', null, 'normal', 'done', d(-6), alice, alice, ['infra'], now],
    [site, 'Configurer le nom de domaine', null, 'normal', 'todo', d(-1), alice, alice, ['infra']],
    [app, 'Écran de connexion', null, 'high', 'in_progress', d(3), bruno, bruno, ['dev', 'auth']],
    [app, 'Notifications push', 'Étudier Firebase Cloud Messaging.', 'normal', 'todo', d(20), alice, bruno, ['dev']],
    [app, 'Publier la bêta interne', null, 'high', 'todo', d(40), bruno, bruno, ['release']],
    [null, 'Préparer la réunion d’équipe', null, 'normal', 'todo', d(0), alice, alice, ['réunion']],
    [null, 'Mettre à jour mon profil', null, 'low', 'done', null, alice, alice, [], now],
  ];
  for (const [p, title, desc, prio, status, due, assignee, creator, tags, done = null] of rows) {
    task.run(p, title, desc, prio, status, due, assignee, creator, JSON.stringify(tags), done);
  }
});

db.close();
console.log(`[seed] Base prête : ${config.dbFile}`);
console.log('[seed] Comptes : alice@taskflow.test, bruno@taskflow.test, chloe@taskflow.test');
console.log(process.env.SEED_PASSWORD ? '[seed] Mot de passe : celui de SEED_PASSWORD (.env)' : `[seed] Mot de passe généré : ${password}`);
