import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, registerSchema, taskCreateSchema } from '../../src/validation.js';

// UT-06 : vérifie qu'on ne peut pas créer une tâche avec un titre vide.
test('UT-06 validation tâche : titre vide -> refusé', () => {
  // Données : une tâche dont le titre ne contient que des espaces
  const donnees = { title: '   ' };

  // Action + vérification : parse doit lever une erreur 422 avec un message sur le champ "title"
  assert.throws(() => parse(taskCreateSchema, donnees), {
    status: 422,
    fields: { title: 'Le titre est obligatoire.' },
  });
});


// UT-07 : vérifie qu'on ne peut pas choisir une priorité autre que basse, normale ou élevée.
test('UT-07 validation tâche : priorité inconnue -> refusée', () => {
  // Données : un titre valide (pour ne tester que la priorité) et une priorité qui n'existe pas
  const donnees = { title: 'Ma tâche', priority: 'urgente' };

  // Action + vérification : parse doit lever une erreur 422 avec un message sur le champ "priority"
  assert.throws(() => parse(taskCreateSchema, donnees), {
    status: 422,
    fields: { priority: 'Priorité invalide (basse, normale ou élevée).' },
  });
});

// UT-08 (cas limite) : vérifie qu'un mot de passe de 7 caractères est refusé à l'inscription (minimum 8).
test('UT-08 validation inscription : mot de passe de 7 caractères -> refusé', () => {
  // Données : nom et e-mail valides, mot de passe d'un caractère de moins que le minimum
  const donnees = { name: 'Alice', email: 'alice@test.fr', password: '1234567' };

  // Action + vérification : parse doit lever une erreur 422 avec un message sur le champ "password"
  assert.throws(() => parse(registerSchema, donnees), {
    status: 422,
    fields: { password: 'Le mot de passe doit contenir au moins 8 caractères.' },
  });
});
