// Tests E2E : compte et session (E2E-01 à E2E-04).
import { expect, test } from '@playwright/test';
import { createTask, createUser, fillLogin, login, PASSWORD, uniqueEmail } from './helpers.js';

test('E2E-01 inscription -> compte créé et tableau de bord affiché', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Nom', { exact: true }).fill('Alice Martin');
  await page.getByLabel('Adresse e-mail').fill(uniqueEmail('alice'));
  await page.getByLabel('Mot de passe', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirmer le mot de passe').fill(PASSWORD);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  await expect(page.getByText('Compte créé, bienvenue sur TaskFlow !')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bonjour Alice' })).toBeVisible();
  await expect(page).toHaveURL('/');
});

test('E2E-02 connexion avec un mauvais mot de passe -> message d\'erreur et accès refusé', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');

  await page.goto('/login');
  await fillLogin(page, alice.email, 'mauvais-mot-de-passe');

  await expect(page.getByRole('alert')).toContainText('Adresse e-mail ou mot de passe incorrect.');
  await expect(page).toHaveURL('/login');
});

test('E2E-03 déconnexion -> la session est fermée, même après rechargement', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  await login(page, alice);

  await page.getByRole('button', { name: 'Menu du compte' }).click();
  await page.getByRole('menuitem', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL('/login');

  await page.goto('/tasks');
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('E2E-04 page privée sans session -> connexion puis retour à la page demandée', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  const task = await createTask(request, alice, { title: 'Relire le contrat' });

  await page.goto(`/tasks/${task.id}`);
  await expect(page).toHaveURL('/login');
  await fillLogin(page, alice.email);

  await expect(page).toHaveURL(`/tasks/${task.id}`);
  await expect(page.getByRole('heading', { name: 'Relire le contrat' })).toBeVisible();
});
