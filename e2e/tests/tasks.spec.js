// Tests E2E : vie d'une tâche (E2E-05 à E2E-08).
import { expect, test } from '@playwright/test';
import { chooseOption, createTask, createUser, login, statValue } from './helpers.js';

test('E2E-05 création d\'une tâche -> visible dans la liste, même après rechargement', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  await login(page, alice);

  await page.getByRole('button', { name: 'Nouvelle tâche' }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel('Titre').fill('Préparer la démo client');
  await form.getByText('Élevée', { exact: true }).click();
  await form.getByRole('button', { name: 'Créer la tâche' }).click();
  await expect(page.getByText('Tâche créée.')).toBeVisible();

  await page.goto('/tasks');
  const row = page.getByRole('row').filter({ hasText: 'Préparer la démo client' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Élevée');
  await expect(row).toContainText('À faire');
});

test('E2E-06 tâche passée à « Terminée » -> indicateurs du tableau de bord à jour', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  await createTask(request, alice, { title: 'Envoyer la facture' });
  await createTask(request, alice, { title: 'Appeler le fournisseur' });
  await login(page, alice);
  await expect(statValue(page, 'À faire')).toHaveText('2');
  await expect(statValue(page, 'Terminées')).toHaveText('0');

  await page.getByRole('menuitem', { name: 'Tâches' }).click();
  const row = page.getByRole('row').filter({ hasText: 'Envoyer la facture' });
  await chooseOption(page, row.getByRole('combobox', { name: 'Changer le statut' }), 'Terminée');
  await expect(page.getByText('Tâche terminée, bravo !')).toBeVisible();

  await page.getByRole('menuitem', { name: 'Tableau de bord' }).click();
  await expect(statValue(page, 'À faire')).toHaveText('1');
  await expect(statValue(page, 'Terminées')).toHaveText('1');
  await expect(page.getByText('1 terminée sur 2')).toBeVisible();
});

test('E2E-07 recherche et filtre de priorité combinés -> seule la bonne tâche reste', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  await createTask(request, alice, { title: 'Rapport annuel', priority: 'high' });
  await createTask(request, alice, { title: 'Rapport de stage', priority: 'low' });
  await createTask(request, alice, { title: 'Réserver la salle', priority: 'high' });
  await login(page, alice);
  await page.goto('/tasks');
  await expect(page.getByText('3 tâches')).toBeVisible();

  await page.getByLabel('Rechercher une tâche').fill('rapport');
  await page.getByLabel('Rechercher une tâche').press('Enter');
  await expect(page.getByText('2 tâches')).toBeVisible();
  await chooseOption(page, page.getByRole('combobox', { name: 'Filtrer par priorité' }), 'Élevée');

  await expect(page.getByText('1 tâche', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Rapport annuel' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Rapport de stage' })).toBeHidden();
  await expect(page.getByRole('link', { name: 'Réserver la salle' })).toBeHidden();

  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await expect(page.getByText('3 tâches')).toBeVisible();
});

test('E2E-08 suppression -> annuler conserve la tâche, confirmer la supprime', async ({ page, request }) => {
  const alice = await createUser(request, 'Alice');
  const task = await createTask(request, alice, { title: 'Tâche à supprimer' });
  await login(page, alice);
  await page.goto(`/tasks/${task.id}`);
  const heading = page.getByRole('heading', { name: 'Tâche à supprimer' });
  const dialog = page.getByRole('dialog', { name: 'Supprimer cette tâche ?' });

  await page.getByRole('button', { name: 'Supprimer' }).click();
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(heading).toBeVisible();

  await page.getByRole('button', { name: 'Supprimer' }).click();
  await dialog.getByRole('button', { name: 'Supprimer' }).click();
  await expect(page.getByText('Tâche supprimée.')).toBeVisible();
  await expect(page).toHaveURL('/tasks');
  await expect(page.getByText('Aucune tâche pour l’instant.')).toBeVisible();

  await page.goto(`/tasks/${task.id}`);
  await expect(page.getByText('Tâche introuvable.')).toBeVisible();
});
