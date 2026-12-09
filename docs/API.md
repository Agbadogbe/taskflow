# API TaskFlow

Base : `/api` (en développement, `http://localhost:3000/api`, ou `/api` via le proxy Vite sur `http://localhost:5173`).
Toutes les requêtes et réponses sont en JSON (`Content-Type: application/json`, 100 ko maximum).

## Authentification

1. `POST /api/auth/register` ou `POST /api/auth/login` renvoie un jeton JWT (HS256, valable 7 jours).
2. Les routes privées exigent l'en-tête `Authorization: Bearer <jeton>`.
3. Changer de mot de passe révoque tous les jetons émis avant (champ de version dans le jeton).
4. La déconnexion se fait côté client en supprimant le jeton.

Les routes `register` et `login` sont limitées à `AUTH_RATE_LIMIT` requêtes (20 par défaut) par IP et par 15 minutes.

## Format des erreurs

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Certains champs sont invalides.", "fields": { "title": "Le titre est obligatoire." } } }
```

| Statut | Code | Cas |
| --- | --- | --- |
| 400 | `BAD_JSON` | Corps JSON mal formé |
| 401 | `UNAUTHENTICATED` | Jeton absent, invalide, expiré ou révoqué |
| 401 | `INVALID_CREDENTIALS` | E-mail ou mot de passe incorrect (même message dans les deux cas) |
| 403 | `FORBIDDEN` | Ressource visible mais action interdite (ex. simple membre qui modifie un projet) |
| 404 | `NOT_FOUND` | Ressource inexistante **ou** invisible pour l'utilisateur |
| 409 | `EMAIL_TAKEN` | Adresse déjà utilisée |
| 409 | `ALREADY_MEMBER` | La personne fait déjà partie du projet |
| 409 | `LAST_ADMIN` | Le projet doit garder au moins un administrateur |
| 413 | `PAYLOAD_TOO_LARGE` | Corps de plus de 100 ko |
| 422 | `VALIDATION_ERROR` | Champ invalide ; `fields` donne un message par champ |
| 429 | `TOO_MANY_REQUESTS` | Trop de tentatives de connexion/inscription |
| 500 | `INTERNAL` | Erreur inattendue (détail seulement dans les journaux serveur) |

## Objets

**Utilisateur** : `{ id, name, email, createdAt, updatedAt }`

**Tâche**
```json
{
  "id": 3, "title": "Intégrer le formulaire", "description": null,
  "priority": "high", "status": "todo", "dueDate": "2026-12-07", "tags": ["dev"],
  "project": { "id": 1, "name": "Site" }, "assignee": { "id": 2, "name": "Bruno", "email": "bruno@…" },
  "creator": { "id": 1, "name": "Alice" }, "overdue": true,
  "completedAt": null, "createdAt": "…", "updatedAt": "…",
  "permissions": { "canEdit": true, "canDelete": true }
}
```
- `priority` : `low` | `normal` | `high` ; `status` : `todo` | `in_progress` | `done`.
- Dates d'échéance au format `AAAA-MM-JJ` ; horodatages en ISO 8601 UTC.
- `overdue` : échéance passée et tâche non terminée.

**Projet** : `{ id, name, description, endDate, ownerId, myRole, createdAt, updatedAt, stats: { members, todo, inProgress, done, overdue } }` ; le détail ajoute `members: [{ id, name, email, role, joinedAt }]`.

## Routes

### Authentification et profil

| Méthode | Route | Corps | Réponse |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ name, email, password }` (mot de passe ≥ 8 caractères) | 201 `{ user, token }` ; 409, 422 |
| POST | `/auth/login` | `{ email, password }` | 200 `{ user, token }` ; 401 |
| GET | `/auth/me` | — | 200 `{ user }` |
| PATCH | `/users/me` | `{ name?, email? }` | 200 `{ user }` ; 409, 422 |
| PUT | `/users/me/password` | `{ currentPassword, newPassword }` | 200 `{ user, token }` (nouveau jeton) ; 422 |
| GET | `/users/contacts` | — | 200 `{ items: [{ id, name, email }] }` : personnes partageant un projet |

### Projets

| Méthode | Route | Droits | Corps / réponse |
| --- | --- | --- | --- |
| GET | `/projects` | membre | `{ items: Projet[] }` |
| POST | `/projects` | connecté | `{ name, description?, endDate? }` → 201 `{ project }` (le créateur devient administrateur) |
| GET | `/projects/:id` | membre | `{ project }` avec `members` |
| PATCH | `/projects/:id` | admin | champs partiels → `{ project }` |
| DELETE | `/projects/:id` | admin | 204 ; supprime aussi ses tâches |
| POST | `/projects/:id/members` | admin | `{ email, role? }` → 201 `{ project }` ; 404 si aucun compte, 409 si déjà membre |
| PATCH | `/projects/:id/members/:userId` | admin | `{ role }` → `{ project }` ; 409 `LAST_ADMIN` |
| DELETE | `/projects/:id/members/:userId` | admin, ou soi-même | 204 ; ses tâches du projet deviennent non attribuées |

### Tâches

| Méthode | Route | Droits | Corps / réponse |
| --- | --- | --- | --- |
| GET | `/tasks` | visibles | filtres ci-dessous → `{ items, total, page, pageSize }` |
| POST | `/tasks` | membre du projet (ou tâche personnelle) | `{ title, description?, priority?, status?, dueDate?, projectId?, assigneeId?, tags? }` → 201 `{ task }` |
| GET | `/tasks/:id` | visible | `{ task }` |
| PATCH | `/tasks/:id` | admin du projet, créateur ou responsable | champs partiels → `{ task }` |
| DELETE | `/tasks/:id` | admin du projet ou créateur | 204 |
| GET | `/tasks/:id/comments` | visible | `{ items: [{ id, body, createdAt, author }] }` |
| POST | `/tasks/:id/comments` | visible | `{ body }` → 201 `{ comment }` |

Paramètres de `GET /tasks`, tous combinables (ET logique) :

| Paramètre | Valeurs |
| --- | --- |
| `q` | mots-clés ; chaque mot doit apparaître dans le titre |
| `status`, `priority` | une valeur de la liste |
| `projectId` | id, ou `none` pour les tâches personnelles |
| `assigneeId` | id, `me` ou `none` |
| `dueFrom`, `dueTo` | `AAAA-MM-JJ` ; `dueFrom > dueTo` → 422 |
| `overdue` | `true` / `false` |
| `tag` | une étiquette |
| `sort` | `dueDate` (défaut), `-dueDate`, `priority`, `-updatedAt`, `title` |
| `page`, `pageSize` | 1…, 1 à 100 (défaut 20) |

Exemple : `GET /api/tasks?status=todo&priority=high&assigneeId=me&dueTo=2026-12-31`

### Tableau de bord

`GET /dashboard?scope=all|mine` →
```json
{ "scope": "all", "today": "2026-12-09", "dueSoonDays": 3,
  "counts": { "total": 11, "todo": 7, "inProgress": 2, "done": 2, "overdue": 2, "dueSoon": 3 },
  "overdue": [Tâche], "dueSoon": [Tâche] }
```

### Divers

`GET /health` → `{ "status": "ok" }` (sans authentification).

## Règles d'accès

- Un projet n'est visible que de ses membres. Seul un administrateur le modifie, le supprime et gère ses membres.
- Une tâche de projet est visible de tous les membres. La modifier : administrateur, créateur ou responsable. La supprimer : administrateur ou créateur.
- Une tâche personnelle (sans projet) n'est visible que de son créateur et ne peut être attribuée qu'à lui.
- On n'attribue une tâche qu'à un membre du projet.
- Une ressource invisible renvoie 404 (son existence n'est pas révélée), une action interdite sur une ressource visible renvoie 403.
