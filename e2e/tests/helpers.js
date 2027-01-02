/**
 * Outils communs aux tests E2E.
 * Les préconditions (comptes, tâches, projets) sont créées par l'API pour aller vite ;
 * le parcours testé, lui, passe toujours par l'interface.
 */
import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';

export const PASSWORD = 'motdepasse123';

/** Adresse unique : chaque test a ses propres comptes et ne dépend pas des autres. */
export const uniqueEmail = (name) => `${name.toLowerCase()}-${randomUUID().slice(0, 8)}@test.fr`;

async function post(request, path, { token, data }) {
  const res = await request.post(`/api${path}`, {
    data,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  expect(res.ok(), `POST ${path} : ${await res.text()}`).toBeTruthy();
  return res.json();
}

/** Crée un compte et renvoie { id, name, email, token }. */
export async function createUser(request, name) {
  const email = uniqueEmail(name);
  const { user, token } = await post(request, '/auth/register', { data: { name, email, password: PASSWORD } });
  return { id: user.id, name, email, token };
}

export async function createTask(request, user, data) {
  return (await post(request, '/tasks', { token: user.token, data })).task;
}

/** Crée un projet administré par `owner` et y ajoute `members` comme simples membres. */
export async function createProject(request, owner, name, members = []) {
  const { project } = await post(request, '/projects', { token: owner.token, data: { name } });
  for (const member of members) {
    await post(request, `/projects/${project.id}/members`, {
      token: owner.token,
      data: { email: member.email, role: 'member' },
    });
  }
  return project;
}

export async function fillLogin(page, email, password = PASSWORD) {
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

/** Se connecte par le formulaire et attend le tableau de bord. */
export async function login(page, user) {
  await page.goto('/login');
  await fillLogin(page, user.email);
  await expect(page.getByRole('heading', { name: `Bonjour ${user.name}` })).toBeVisible();
}

/** Ouvre une liste déroulante Ant Design et choisit une option. */
export async function chooseOption(page, select, option) {
  await select.click();
  await page.locator('.ant-select-dropdown:visible .ant-select-item-option').filter({ hasText: option }).click();
}

/** Valeur d'un indicateur du tableau de bord (« À faire », « Terminées »…). */
export const statValue = (page, label) =>
  page.locator('.stat-card').filter({ hasText: label }).locator('.stat-value');
