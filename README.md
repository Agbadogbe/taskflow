# TaskFlow

Application web de gestion et de suivi des tâches : comptes, tâches (priorité, statut, échéance, étiquettes),
projets avec membres et rôles, recherche et filtres combinés, tableau de bord.

- **Front** : React 19, Vite, [Ant Design 6](https://ant.design), React Router.
- **API** : Node.js, Express 5, SQLite (module `node:sqlite` intégré à Node), JWT, bcrypt, zod.

## Prérequis

Node.js **22.13 ou plus récent** (le module `node:sqlite` est utilisé, aucune base à installer).

## Installation et lancement

```bash
git clone <url-du-depot> taskflow && cd taskflow
npm run setup                      # installe backend/ et frontend/
cp backend/.env.example backend/.env
```

Dans `backend/.env`, renseigner `JWT_SECRET` (32 caractères minimum) et `SEED_PASSWORD` :

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Puis :

```bash
npm run seed    # base de démonstration : alice@, bruno@, chloe@taskflow.test (mot de passe = SEED_PASSWORD)
npm run dev     # API sur :3000 et interface sur http://localhost:5173
```

Production locale (l'API sert le front compilé sur un seul port) : `npm start` puis http://localhost:3000.

## Architecture

```
backend/
  src/
    app.js          assemblage Express : sécurité (helmet, CORS, limite de débit), routes, erreurs
    server.js       démarrage, ouverture de la base
    config.js       lecture des variables d'environnement
    db.js           schéma SQLite et transactions
    auth.js         hachage bcrypt, jetons JWT, middleware d'authentification
    access.js       règles d'accès aux projets et tâches
    validation.js   schémas zod (mêmes règles que le front)
    routes/         auth, users, projects, tasks, dashboard
  scripts/seed.js   données de démonstration
frontend/
  src/
    api/client.js   appels à l'API, gestion des erreurs et du jeton
    auth/           session (contexte React)
    tasks/          formulaire, tableau, actions communes sur les tâches
    projects/       formulaire de projet
    pages/          une page par route
    components/     mise en page, en-têtes, erreurs
e2e/                tests de bout en bout (Playwright) : npm run setup:e2e puis npm run test:e2e
docs/API.md         documentation de l'API
```

### Modèle de données

`users` 1—n `project_members` n—1 `projects` 1—n `tasks` 1—n `comments` ;
une tâche a un créateur (`creator_id`), un responsable facultatif (`assignee_id`) et un projet facultatif
(sans projet = tâche personnelle). Les étiquettes sont stockées en JSON dans la tâche.

## Choix techniques et sécurité

- Mots de passe hachés avec bcrypt (coût 12 par défaut), jamais renvoyés par l'API.
- Message identique pour un e-mail inconnu et un mauvais mot de passe ; temps de réponse équivalent.
- Changer de mot de passe révoque les sessions existantes.
- Requêtes SQL paramétrées ; le tri passe par une liste blanche.
- Les champs envoyés par le client sont filtrés par les schémas zod (pas d'affectation de masse).
- Aucun secret dans le dépôt : `.env` est ignoré par git, `.env.example` ne contient que des valeurs vides.
- Validation côté client (formulaires Ant Design) **et** côté serveur, avec messages par champ.

## Limites connues

- Pas d'invitation par e-mail : on ajoute à un projet une personne qui a déjà un compte.
- Le jeton est conservé dans `localStorage` (simple, mais exposé en cas de faille XSS ; React échappe le contenu affiché).
- SQLite convient à une petite équipe ; pour plus de charge, passer à PostgreSQL.
- Les dates d'échéance sont comparées au fuseau horaire du serveur.

Documentation détaillée de l'API : [docs/API.md](docs/API.md).
