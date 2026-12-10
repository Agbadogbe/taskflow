import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApi, createUser } from '../helpers.js';

/**
 * Tests de sécurité : contrôle d'accès aux tâches et aux projets.
 * On joue le rôle d'un utilisateur malveillant (Bruno) qui essaie d'accéder aux données des autres.
 *
 * Données préparées une fois pour tout le fichier :
 * - Alice : une tâche PERSONNELLE (hors projet) + un projet « Secret » dont elle est seule membre.
 * - Projet « Équipe » : Alice admin, Bruno et Chloé simples membres ; Chloé y a créé une tâche.
 */
let api, stop;
let alice, bruno, chloe;
let tachePersoAlice, projetSecret, tacheChloe;

before(async () => {
  ({ api, stop } = await startApi());
  alice = await createUser(api, 'Alice');
  bruno = await createUser(api, 'Bruno');
  chloe = await createUser(api, 'Chloe');

  tachePersoAlice = (await api('POST', '/tasks', { token: alice.token, body: { title: 'Tâche perso Alice' } })).body.task;
  projetSecret = (await api('POST', '/projects', { token: alice.token, body: { name: 'Secret' } })).body.project;

  const equipe = (await api('POST', '/projects', { token: alice.token, body: { name: 'Équipe' } })).body.project;
  await api('POST', `/projects/${equipe.id}/members`, { token: alice.token, body: { email: bruno.email } });
  await api('POST', `/projects/${equipe.id}/members`, { token: alice.token, body: { email: chloe.email } });
  tacheChloe = (
    await api('POST', '/tasks', { token: chloe.token, body: { title: 'Tâche de Chloé', projectId: equipe.id } })
  ).body.task;
});

after(() => stop());

// ST-01 : Bruno ne doit pas pouvoir lire la tâche personnelle d'Alice (ni même savoir qu'elle existe).
test('ST-01 lecture de la tâche personnelle d\'un autre -> 404', async () => {
  const res = await api('GET', `/tasks/${tachePersoAlice.id}`, { token: bruno.token });

  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

// ST-02 : Bruno ne doit pas pouvoir modifier la tâche personnelle d'Alice, et la tâche doit rester intacte.
test('ST-02 modification de la tâche d\'un autre -> 404 et tâche inchangée', async () => {
  const res = await api('PATCH', `/tasks/${tachePersoAlice.id}`, {
    token: bruno.token,
    body: { title: 'Piraté par Bruno' },
  });
  assert.equal(res.status, 404);

  // On vérifie côté Alice que le titre n'a pas bougé.
  const verif = await api('GET', `/tasks/${tachePersoAlice.id}`, { token: alice.token });
  assert.equal(verif.body.task.title, 'Tâche perso Alice');
});

// ST-03 : Bruno voit la tâche de Chloé (même projet) mais, simple membre et non créateur, ne peut pas la supprimer.
test('ST-03 suppression de la tâche d\'un autre membre du projet -> 403 et tâche conservée', async () => {
  const res = await api('DELETE', `/tasks/${tacheChloe.id}`, { token: bruno.token });
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');

  // La tâche existe toujours.
  const verif = await api('GET', `/tasks/${tacheChloe.id}`, { token: chloe.token });
  assert.equal(verif.status, 200);
});

// ST-04 : Bruno n'est pas membre du projet « Secret » : il ne doit pas pouvoir le consulter.
test('ST-04 consultation d\'un projet dont on n\'est pas membre -> 404', async () => {
  const res = await api('GET', `/projects/${projetSecret.id}`, { token: bruno.token });

  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

// ST-05 : une injection SQL dans la recherche ne doit ni révéler les tâches des autres, ni casser la base.
test('ST-05 injection SQL dans la recherche -> aucune fuite, base intacte', async () => {
  // Tentative 1 : condition toujours vraie, pour essayer d'afficher TOUTES les tâches.
  const fuite = await api('GET', `/tasks?q=${encodeURIComponent("' OR '1'='1")}`, { token: bruno.token });
  assert.equal(fuite.status, 200);
  const titres = fuite.body.items.map((t) => t.title);
  assert.ok(!titres.includes('Tâche perso Alice'), 'la tâche perso d\'Alice ne doit pas apparaître');

  // Tentative 2 : essayer de supprimer la table des tâches.
  const destruction = await api('GET', `/tasks?q=${encodeURIComponent("'; DROP TABLE tasks; --")}`, {
    token: bruno.token,
  });
  assert.equal(destruction.status, 200);

  // La table existe toujours : Alice retrouve sa tâche.
  const verif = await api('GET', `/tasks/${tachePersoAlice.id}`, { token: alice.token });
  assert.equal(verif.status, 200);
});
