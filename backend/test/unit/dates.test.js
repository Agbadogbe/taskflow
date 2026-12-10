import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOverdue, isRealDate } from '../../src/dates.js';

// UT-01 : vérifie que isOverdue dit « en retard » pour une tâche pas finie dont la date limite est passée.
test('UT-01 isOverdue : échéance passée et tâche non terminée -> en retard', () => {
  // Données : une tâche à faire, échéance au 9 décembre
  const tache = { due_date: '2026-12-09', status: 'todo' };

  // Action : on demande si elle est en retard, en fixant « aujourd'hui » au 10 décembre
  const resultat = isOverdue(tache, '2026-12-10');

  // Vérification : on attend true
  assert.equal(resultat, true);
});

// UT-02 : vérifie qu'une tâche terminée n'est jamais « en retard », même si sa date limite est passée.
test('UT-02 isOverdue : tâche terminée -> pas en retard', () => {
  // Données : une tâche terminée, échéance au 9 décembre
  const tache = { due_date: '2026-12-09', status: 'done' };

  // Action : on demande si elle est en retard le 10 décembre
  const resultat = isOverdue(tache, '2026-12-10');

  // Vérification : on attend false
  assert.equal(resultat, false);
});

// UT-03 : vérifie qu'une tâche sans date limite n'est jamais « en retard ».
test('UT-03 isOverdue : tâche sans échéance -> pas en retard', () => {
  // Données : une tâche à faire, sans date d'échéance (null = pas de date)
  const tache = { due_date: null, status: 'todo' };

  // Action : on demande si elle est en retard le 10 décembre
  const resultat = isOverdue(tache, '2026-12-10');

  // Vérification : on attend false
  assert.equal(resultat, false);
});

// UT-04 (cas limite) : vérifie qu'une tâche dont la date limite est aujourd'hui n'est pas encore « en retard ».
test('UT-04 isOverdue : échéance aujourd\'hui -> pas en retard', () => {
  // Données : une tâche à faire, échéance au 9 décembre
  const tache = { due_date: '2026-12-09', status: 'todo' };

  // Action : on demande si elle est en retard le 9 décembre (le jour même)
  const resultat = isOverdue(tache, '2026-12-09');

  // Vérification : on attend false
  assert.equal(resultat, false);
});

// UT-05 : vérifie que isRealDate refuse une date qui n'existe pas dans le calendrier.
test('UT-05 isRealDate : 30 février -> date refusée', () => {
  // Données + action : le 30 février 2025 n'existe pas
  const resultat = isRealDate('2025-02-30');

  // Vérification : on attend false
  assert.equal(resultat, false);
});