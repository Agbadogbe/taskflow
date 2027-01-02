# Cahier de tests — TaskFlow

| Catégorie | Responsable | Cas | Fichier de tests |
|---|---|---|---|
| Tests unitaires | Maitriya | UT-01 à UT-10 | `backend/test/unit/` |
| Tests de sécurité (contrôle d'accès) | Maitriya | ST-01 à ST-05 | `backend/test/security/access.test.js` |
| Tests de sécurité (authentification) | Melina | ST-06 à ST-10 | *à compléter* |
| Tests d'intégration | Melina | IT-01 à IT-10 | *à compléter* |
| Tests E2E | Imhotep | E2E-01 à E2E-10 | `e2e/tests/` |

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

## 5. Tests E2E (Imhotep)

Ces tests pilotent un vrai navigateur (Chromium, avec [Playwright](https://playwright.dev)) sur l'application complète : interface compilée, API et base SQLite. Ils refont les parcours d'un utilisateur, du clic jusqu'à l'enregistrement en base.

**Lancer les tests :** `npm run setup` et `npm run setup:e2e` (une seule fois), puis `npm run test:e2e`. Rapport détaillé : `npm --prefix e2e run report`.
**Environnement d'exécution :** macOS, Node.js 26.12.1, Playwright 1.66.1, base SQLite en mémoire, port 3100. Exécutés aussi sous Windows Server 2025 (Node.js 24.24.0) avec GitHub Actions.
**Preuves d'exécution :** [preuves/execution-tests-e2e.txt](preuves/execution-tests-e2e.txt) (macOS) et [preuves/execution-tests-e2e-windows.txt](preuves/execution-tests-e2e-windows.txt) (Windows).
**Préconditions communes :** chaque test crée ses propres comptes (adresses e-mail uniques) ; les tests sont indépendants et leur ordre n'a pas d'importance. Les données de départ sont créées par l'API, le parcours testé passe toujours par l'interface.

### E2E-01 — Inscription
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une personne peut créer son compte et arrive directement connectée sur son tableau de bord |
| Préconditions | Aucune |
| Données | Nom « Alice Martin », adresse e-mail unique, mot de passe de 13 caractères saisi deux fois |
| Étapes | 1. Ouvrir `/register` — 2. Remplir le formulaire — 3. Cliquer sur « Créer mon compte » |
| Résultat attendu | Message « Compte créé, bienvenue sur TaskFlow ! » ; page `/` avec le titre « Bonjour Alice » |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-01 » |

### E2E-02 — Connexion avec un mauvais mot de passe
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un mauvais mot de passe est refusé avec un message clair |
| Préconditions | Compte d'Alice existant |
| Données | E-mail d'Alice, mot de passe `mauvais-mot-de-passe` |
| Étapes | 1. Ouvrir `/login` — 2. Saisir l'e-mail et le mauvais mot de passe — 3. Cliquer sur « Se connecter » |
| Résultat attendu | Message « Adresse e-mail ou mot de passe incorrect. » ; on reste sur `/login` |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-02 » |

### E2E-03 — Déconnexion
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que la déconnexion ferme vraiment la session, même après rechargement |
| Préconditions | Alice connectée |
| Données | Compte d'Alice |
| Étapes | 1. Menu du compte → « Se déconnecter » — 2. Ouvrir directement `/tasks` |
| Résultat attendu | Redirection vers `/login` après chacune des deux étapes ; page « Connexion » affichée |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-03 » |

### E2E-04 — Page privée demandée sans session
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une page privée exige une connexion, puis qu'on revient à la page demandée |
| Préconditions | Compte d'Alice avec la tâche « Relire le contrat » ; personne n'est connecté |
| Données | Adresse `/tasks/:id` de la tâche |
| Étapes | 1. Ouvrir `/tasks/:id` — 2. Se connecter sur la page affichée |
| Résultat attendu | Redirection vers `/login`, puis retour sur `/tasks/:id` avec le titre « Relire le contrat » |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-04 » |

### E2E-05 — Création d'une tâche
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'une tâche créée par le formulaire est bien enregistrée |
| Préconditions | Alice connectée, sans tâche |
| Données | Titre « Préparer la démo client », priorité élevée |
| Étapes | 1. Cliquer sur « Nouvelle tâche » — 2. Remplir le titre et la priorité — 3. Cliquer sur « Créer la tâche » — 4. Recharger sur `/tasks` |
| Résultat attendu | Message « Tâche créée. » ; la ligne affiche le titre, « Élevée » et « À faire » |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-05 » |

### E2E-06 — Tâche terminée et tableau de bord
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que terminer une tâche met à jour les indicateurs du tableau de bord |
| Préconditions | Alice connectée avec 2 tâches à faire |
| Données | Tâche « Envoyer la facture » |
| Étapes | 1. Lire les indicateurs — 2. Dans « Tâches », passer la tâche à « Terminée » — 3. Revenir au tableau de bord |
| Résultat attendu | « À faire » passe de 2 à 1, « Terminées » de 0 à 1 ; « 1 terminée sur 2 » affiché |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-06 » |

### E2E-07 — Recherche et filtre combinés
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que la recherche et le filtre de priorité se combinent, puis se réinitialisent |
| Préconditions | Alice connectée avec 3 tâches : « Rapport annuel » (élevée), « Rapport de stage » (basse), « Réserver la salle » (élevée) |
| Données | Recherche `rapport`, priorité « Élevée » |
| Étapes | 1. Rechercher `rapport` — 2. Filtrer sur « Élevée » — 3. Cliquer sur « Réinitialiser » |
| Résultat attendu | 2 tâches, puis 1 seule (« Rapport annuel »), puis de nouveau 3 |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-07 » |

### E2E-08 — Suppression avec confirmation
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'annuler conserve la tâche et que confirmer la supprime |
| Préconditions | Alice connectée, sur la page de sa tâche |
| Données | « Tâche à supprimer » |
| Étapes | 1. « Supprimer » puis « Annuler », recharger — 2. « Supprimer » puis confirmer — 3. Rouvrir l'adresse de la tâche |
| Résultat attendu | 1. La tâche est toujours là — 2. Message « Tâche supprimée. » et liste vide — 3. « Tâche introuvable. » |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-08 » |

### E2E-09 — Projet partagé
| Champ | Contenu |
|---|---|
| Objectif | Vérifier qu'un membre ajouté à un projet le voit, sans pouvoir l'administrer |
| Préconditions | Comptes d'Alice et de Bruno, chacun dans son propre navigateur |
| Données | Projet « Refonte du site », e-mail de Bruno, rôle « Membre » |
| Étapes | 1. Alice crée le projet et ajoute Bruno — 2. Bruno se connecte et ouvre le projet |
| Résultat attendu | « Membres (2) » chez Alice et Bruno ; Bruno n'a ni le bouton « Supprimer » ni le formulaire « Ajouter un membre » |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-09 » |

### E2E-10 — Tâche attribuée à un collègue
| Champ | Contenu |
|---|---|
| Objectif | Vérifier que l'avancement et le commentaire du responsable sont visibles par l'auteur de la tâche |
| Préconditions | Projet « Lancement » d'Alice, dont Bruno est membre ; tâche « Rédiger le communiqué » attribuée à Bruno |
| Données | Statut « En cours », commentaire « Première version prête ce soir. » |
| Étapes | 1. Bruno ouvre la tâche, change le statut et publie le commentaire — 2. Alice ouvre la même tâche |
| Résultat attendu | Alice voit le statut « En cours » et le commentaire signé Bruno |
| Résultat obtenu | Conforme au résultat attendu |
| Statut | ✅ Réussi (02/01/2027) |
| Preuve | `execution-tests-e2e.txt` — ligne « E2E-10 » |
