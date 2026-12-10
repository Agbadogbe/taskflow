# Cahier de tests — TaskFlow

| Catégorie | Responsable | Cas | Fichier de tests |
|---|---|---|---|
| Tests unitaires | Maitriya | UT-01 à UT-10 | `backend/test/unit/` |
| Tests de sécurité (contrôle d'accès) | Maitriya | ST-01 à ST-05 | `backend/test/security/access.test.js` |
| Tests de sécurité (authentification) | Melina | ST-06 à ST-10 | *à compléter* |
| Tests d'intégration | Melina | IT-01 à IT-10 | *à compléter* |
| Tests E2E ou de performance | Imhotep | *à compléter* | *à compléter* |

**Lancer les tests :** `npm test` à la racine du projet (couverture : `npm --prefix backend run test:coverage`).
**Environnement d'exécution :** Windows 11, Node.js 24.12.0, base SQLite en mémoire (données de test créées par les tests, séparées des données réelles).
**Preuves d'exécution :** [preuves/execution-tests.txt](preuves/execution-tests.txt) (rapport des tests) et [preuves/couverture.txt](preuves/couverture.txt) (couverture du code).

---

## 1. Tests unitaires (Maitriya)

Les tests unitaires vérifient une fonction seule, sans serveur ni base de données. Les données sont écrites à la main dans le test et la date du jour est fixée pour que le résultat soit reproductible.

### UT-01 — Tâche en retard
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une tâche non terminée dont l'échéance est passée est signalée en retard |
| Préconditions | Aucune |
| Données | Tâche `{ due_date: '2026-12-09', status: 'todo' }`, date du jour `2026-12-10` |
| Étapes | Appeler `isOverdue(tache, '2026-12-10')` |
| Résultat attendu | `true` |
| Résultat obtenu | `true` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-01 » |

### UT-02 — Tâche terminée jamais en retard
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une tâche terminée n'est pas en retard, même si son échéance est passée |
| Préconditions | Aucune |
| Données | Tâche `{ due_date: '2026-12-09', status: 'done' }`, date du jour `2026-12-10` |
| Étapes | Appeler `isOverdue(tache, '2026-12-10')` |
| Résultat attendu | `false` |
| Résultat obtenu | `false` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-02 » |

### UT-03 — Tâche sans échéance
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une tâche sans date d'échéance n'est jamais en retard |
| Préconditions | Aucune |
| Données | Tâche `{ due_date: null, status: 'todo' }`, date du jour `2026-12-10` |
| Étapes | Appeler `isOverdue(tache, '2026-12-10')` |
| Résultat attendu | `false` |
| Résultat obtenu | `false` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-03 » |

### UT-04 — Échéance aujourd'hui (cas limite)
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une tâche dont l'échéance est le jour même n'est pas encore en retard |
| Préconditions | Aucune |
| Données | Tâche `{ due_date: '2026-12-09', status: 'todo' }`, date du jour `2026-12-09` |
| Étapes | Appeler `isOverdue(tache, '2026-12-09')` |
| Résultat attendu | `false` |
| Résultat obtenu | `false` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-04 » |

### UT-05 — Date inexistante refusée
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une date bien formée mais inexistante (30 février) est refusée |
| Préconditions | Aucune |
| Données | `'2025-02-30'` |
| Étapes | Appeler `isRealDate('2025-02-30')` |
| Résultat attendu | `false` |
| Résultat obtenu | `false` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-05 » |

### UT-06 — Titre de tâche vide refusé
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que le titre d'une tâche est obligatoire (un titre fait d'espaces est refusé) |
| Préconditions | Aucune |
| Données | `{ title: '   ' }` |
| Étapes | Valider les données avec `parse(taskCreateSchema, donnees)` |
| Résultat attendu | Erreur 422, champ `title` : « Le titre est obligatoire. » |
| Résultat obtenu | Erreur 422, champ `title` : « Le titre est obligatoire. » |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-06 » |

### UT-07 — Priorité inconnue refusée
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que seules les priorités basse, normale et élevée sont acceptées |
| Préconditions | Aucune |
| Données | `{ title: 'Ma tâche', priority: 'urgente' }` |
| Étapes | Valider les données avec `parse(taskCreateSchema, donnees)` |
| Résultat attendu | Erreur 422, champ `priority` : « Priorité invalide (basse, normale ou élevée). » |
| Résultat obtenu | Erreur 422, champ `priority` : « Priorité invalide (basse, normale ou élevée). » |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-07 » |

### UT-08 — Mot de passe trop court (cas limite)
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un mot de passe d'un caractère de moins que le minimum (8) est refusé à l'inscription |
| Préconditions | Aucune |
| Données | `{ name: 'Alice', email: 'alice@test.fr', password: '1234567' }` (7 caractères) |
| Étapes | Valider les données avec `parse(registerSchema, donnees)` |
| Résultat attendu | Erreur 422, champ `password` : « Le mot de passe doit contenir au moins 8 caractères. » |
| Résultat obtenu | Erreur 422, champ `password` : « Le mot de passe doit contenir au moins 8 caractères. » |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-08 » |

### UT-09 — Le créateur peut modifier sa tâche
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que le créateur d'une tâche peut la modifier, même s'il n'est que simple membre du projet |
| Préconditions | Aucune |
| Données | Tâche `{ creator_id: 1, assignee_id: null, my_role: 'member' }`, utilisateur 1 |
| Étapes | Appeler `canEditTask(tache, 1)` |
| Résultat attendu | `true` |
| Résultat obtenu | `true` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-09 » |

### UT-10 — Le responsable ne peut pas supprimer la tâche
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que le responsable d'une tâche (simple membre, non créateur) ne peut pas la supprimer |
| Préconditions | Aucune |
| Données | Tâche `{ creator_id: 1, assignee_id: 2, my_role: 'member' }`, utilisateur 2 |
| Étapes | Appeler `canDeleteTask(tache, 2)` |
| Résultat attendu | `false` |
| Résultat obtenu | `false` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « UT-10 » |

---

## 2. Tests de sécurité — contrôle d'accès (Maitriya)

Ces tests lancent la vraie API sur une base en mémoire et envoient de vraies requêtes HTTP, en jouant un utilisateur (Bruno) qui essaie d'accéder aux données des autres.

**Préconditions communes** (préparées avant les tests) :
- comptes Alice, Bruno et Chloé inscrits via l'API ;
- Alice possède une tâche personnelle « Tâche perso Alice » et un projet « Secret » dont elle est seule membre ;
- projet « Équipe » : Alice administratrice, Bruno et Chloé simples membres ; Chloé y a créé « Tâche de Chloé ».

### ST-01 — Lire la tâche personnelle d'un autre
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un utilisateur ne peut pas lire la tâche personnelle d'un autre, ni savoir qu'elle existe |
| Préconditions | Communes |
| Données | Jeton de Bruno, id de « Tâche perso Alice » |
| Étapes | Bruno envoie `GET /api/tasks/:id` |
| Résultat attendu | 404, code `NOT_FOUND` |
| Résultat obtenu | 404, code `NOT_FOUND` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « ST-01 » |

### ST-02 — Modifier la tâche d'un autre
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un utilisateur ne peut pas modifier la tâche d'un autre et que la tâche reste intacte |
| Préconditions | Communes |
| Données | Jeton de Bruno, id de « Tâche perso Alice », corps `{ title: 'Piraté par Bruno' }` |
| Étapes | 1. Bruno envoie `PATCH /api/tasks/:id` — 2. Alice relit sa tâche |
| Résultat attendu | 404 ; le titre est toujours « Tâche perso Alice » |
| Résultat obtenu | 404 ; le titre est toujours « Tâche perso Alice » |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « ST-02 » |

### ST-03 — Supprimer la tâche d'un autre membre du projet
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un simple membre qui voit la tâche d'un autre ne peut pas la supprimer |
| Préconditions | Communes |
| Données | Jeton de Bruno, id de « Tâche de Chloé » |
| Étapes | 1. Bruno envoie `DELETE /api/tasks/:id` — 2. Chloé relit sa tâche |
| Résultat attendu | 403, code `FORBIDDEN` ; la tâche existe toujours (200) |
| Résultat obtenu | 403, code `FORBIDDEN` ; la tâche existe toujours (200) |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « ST-03 » |

### ST-04 — Consulter un projet dont on n'est pas membre
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un utilisateur ne peut pas consulter un projet dont il n'est pas membre |
| Préconditions | Communes |
| Données | Jeton de Bruno, id du projet « Secret » |
| Étapes | Bruno envoie `GET /api/projects/:id` |
| Résultat attendu | 404, code `NOT_FOUND` |
| Résultat obtenu | 404, code `NOT_FOUND` |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « ST-04 » |

### ST-05 — Injection SQL dans la recherche
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une injection SQL dans la recherche ne permet pas de voir toutes les tâches |
| Préconditions | Communes |
| Données | Jeton de Bruno, recherche `' OR '1'='1` |
| Étapes | Bruno envoie `GET /api/tasks?q=' OR '1'='1` |
| Résultat attendu | 200 avec 0 résultat (le texte est traité comme un mot à chercher, pas comme du SQL) |
| Résultat obtenu | 200 avec 0 résultat |
| Statut | ✅ Réussi (10/12/2026) |
| Preuve | `execution-tests.txt` — ligne « ST-05 » |

---

## 3. Tests de sécurité — authentification (Melina)

*À compléter.*

## 4. Tests d'intégration (Melina)

*À compléter.*

## 5. Tests E2E ou de performance (Imhotep)

*À compléter.*
