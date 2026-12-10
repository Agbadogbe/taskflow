import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canDeleteTask, canEditTask } from '../../src/access.js';

// UT-09 : vérifie que le créateur d'une tâche peut la modifier, même s'il n'est que simple membre du projet.
test('UT-09 droits : le créateur peut modifier sa tâche', () => {
  // Données : tâche créée par l'utilisateur 1, qui est simple membre du projet
  const tache = { creator_id: 1, assignee_id: null, my_role: 'member' };

  // Action : l'utilisateur 1 peut-il modifier la tâche ?
  const resultat = canEditTask(tache, 1);

  // Vérification : on attend true
  assert.equal(resultat, true);
});

// UT-10 : vérifie que le responsable d'une tâche peut la modifier mais PAS la supprimer (s'il n'en est pas le créateur).
test('UT-10 droits : le responsable (simple membre) ne peut pas supprimer la tâche', () => {
  // Données : tâche créée par l'utilisateur 1 et attribuée à l'utilisateur 2, simple membre
  const tache = { creator_id: 1, assignee_id: 2, my_role: 'member' };

  // Action : l'utilisateur 2 peut-il supprimer la tâche ?
  const resultat = canDeleteTask(tache, 2);

  // Vérification : on attend false
  assert.equal(resultat, false);
});
