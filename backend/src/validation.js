import { z } from 'zod';
import { validationError } from './errors.js';
import { isRealDate } from './dates.js';

export const PRIORITIES = ['low', 'normal', 'high'];
export const STATUSES = ['todo', 'in_progress', 'done'];
export const ROLES = ['admin', 'member'];
export const PASSWORD_MIN = 8;

const email = z
  .string({ error: "L'adresse e-mail est obligatoire." })
  .trim()
  .toLowerCase()
  .max(254, "L'adresse e-mail est trop longue.")
  .pipe(z.email("Format d'adresse e-mail invalide (ex. nom@domaine.fr)."));

const password = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`)
  .max(128, 'Le mot de passe ne peut pas dépasser 128 caractères.');

const name = z
  .string({ error: 'Le nom est obligatoire.' })
  .trim()
  .min(1, 'Le nom est obligatoire.')
  .max(100, 'Le nom ne peut pas dépasser 100 caractères.');

const date = z
  .string()
  .refine(isRealDate, 'Date invalide, format attendu AAAA-MM-JJ.');

const id = z.coerce.number({ error: 'Identifiant invalide.' }).int('Identifiant invalide.').positive('Identifiant invalide.');

const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} ne peut pas dépasser ${max} caractères.`)
    .nullish()
    .transform((v) => (v ? v : null));

export const registerSchema = z.object({ name, email, password });

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Le mot de passe est obligatoire.' }).min(1, 'Le mot de passe est obligatoire.'),
});

export const profileSchema = z
  .object({ name: name.optional(), email: email.optional() })
  .refine((v) => v.name !== undefined || v.email !== undefined, 'Aucune modification fournie.');

export const passwordChangeSchema = z.object({
  currentPassword: z.string({ error: 'Le mot de passe actuel est obligatoire.' }).min(1, 'Le mot de passe actuel est obligatoire.'),
  newPassword: password,
});

const projectFields = {
  name: z
    .string({ error: 'Le nom du projet est obligatoire.' })
    .trim()
    .min(1, 'Le nom du projet est obligatoire.')
    .max(120, 'Le nom du projet ne peut pas dépasser 120 caractères.'),
  description: optionalText(2000, 'La description'),
  endDate: date.nullish().transform((v) => v ?? null),
};

export const projectCreateSchema = z.object(projectFields);
export const projectUpdateSchema = z
  .object(projectFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Aucune modification fournie.');

export const memberAddSchema = z.object({
  email,
  role: z.enum(ROLES, { error: 'Rôle invalide (admin ou member).' }).default('member'),
});

export const memberRoleSchema = z.object({
  role: z.enum(ROLES, { error: 'Rôle invalide (admin ou member).' }),
});

const tag = z.string().trim().min(1, 'Étiquette vide.').max(30, 'Une étiquette ne peut pas dépasser 30 caractères.');

const taskFields = {
  title: z
    .string({ error: 'Le titre est obligatoire.' })
    .trim()
    .min(1, 'Le titre est obligatoire.')
    .max(200, 'Le titre ne peut pas dépasser 200 caractères.'),
  description: optionalText(5000, 'La description'),
  priority: z.enum(PRIORITIES, { error: 'Priorité invalide (basse, normale ou élevée).' }),
  status: z.enum(STATUSES, { error: 'Statut invalide (à faire, en cours ou terminée).' }),
  dueDate: date.nullable(),
  projectId: id.nullable(),
  assigneeId: id.nullable(),
  tags: z
    .array(tag, { error: 'Les étiquettes doivent être une liste.' })
    .max(10, 'Dix étiquettes au maximum.')
    .transform((list) => [...new Set(list.map((t) => t.toLowerCase()))]),
};

export const taskCreateSchema = z.object({
  title: taskFields.title,
  description: taskFields.description,
  priority: taskFields.priority.default('normal'),
  status: taskFields.status.default('todo'),
  dueDate: taskFields.dueDate.optional().transform((v) => v ?? null),
  projectId: taskFields.projectId.optional().transform((v) => v ?? null),
  assigneeId: taskFields.assigneeId.optional().transform((v) => v ?? null),
  tags: taskFields.tags.default([]),
});

export const taskUpdateSchema = z
  .object(taskFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Aucune modification fournie.');

export const TASK_SORTS = {
  dueDate: 't.due_date IS NULL, t.due_date ASC, t.id DESC',
  '-dueDate': 't.due_date IS NULL, t.due_date DESC, t.id DESC',
  priority: "CASE t.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, t.due_date IS NULL, t.due_date",
  '-updatedAt': 't.updated_at DESC, t.id DESC',
  title: 't.title COLLATE NOCASE ASC',
};

export const taskQuerySchema = z
  .object({
    q: z.string().trim().max(100, 'Recherche trop longue (100 caractères max).').optional(),
    status: z.enum(STATUSES, { error: 'Statut invalide.' }).optional(),
    priority: z.enum(PRIORITIES, { error: 'Priorité invalide.' }).optional(),
    projectId: z.union([z.literal('none'), id], { error: 'Projet invalide.' }).optional(),
    assigneeId: z.union([z.literal('me'), z.literal('none'), id], { error: 'Responsable invalide.' }).optional(),
    dueFrom: date.optional(),
    dueTo: date.optional(),
    overdue: z.enum(['true', 'false'], { error: 'overdue doit valoir true ou false.' }).optional(),
    tag: tag.optional(),
    sort: z.enum(Object.keys(TASK_SORTS), { error: 'Tri invalide.' }).default('dueDate'),
    page: z.coerce.number().int().min(1, 'Page invalide.').default(1),
    pageSize: z.coerce.number().int().min(1).max(100, '100 tâches par page au maximum.').default(20),
  })
  .superRefine((v, ctx) => {
    if (v.dueFrom && v.dueTo && v.dueFrom > v.dueTo) {
      ctx.addIssue({ code: 'custom', path: ['dueTo'], message: "La date de fin doit être postérieure à la date de début." });
    }
  });

export const commentSchema = z.object({
  body: z
    .string({ error: 'Le commentaire est vide.' })
    .trim()
    .min(1, 'Le commentaire est vide.')
    .max(2000, 'Un commentaire ne peut pas dépasser 2000 caractères.'),
});

/** Valide `data` ; en cas d'échec lève une 422 avec un message par champ. */
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length ? String(issue.path[0]) : '_';
    if (!fields[key]) fields[key] = issue.message;
  }
  const message = fields._ ?? 'Certains champs sont invalides.';
  throw validationError(fields, message);
}

/** Valide un paramètre d'URL numérique (:id). */
export function parseId(value, label = 'Ressource') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw validationError({ id: `${label} : identifiant invalide.` });
  return n;
}
