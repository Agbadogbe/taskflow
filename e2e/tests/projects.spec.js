// Tests E2E : travail à plusieurs (E2E-09 et E2E-10). Chaque personne a son propre navigateur.
import { expect, test } from '@playwright/test';
import { chooseOption, createProject, createTask, createUser, login } from './helpers.js';

test('E2E-09 projet partagé -> le membre ajouté voit le projet sans pouvoir l\'administrer', async ({ page, browser, request }) => {
  const alice = await createUser(request, 'Alice');
  const bruno = await createUser(request, 'Bruno');

  await login(page, alice);
  await page.getByRole('menuitem', { name: 'Projets' }).click();
  await page.getByRole('button', { name: 'Nouveau projet' }).click();
  await page.getByRole('dialog').getByLabel('Nom').fill('Refonte du site');
  await page.getByRole('dialog').getByRole('button', { name: 'Créer le projet' }).click();
  await expect(page.getByRole('heading', { name: 'Refonte du site' })).toBeVisible();

  await page.getByRole('tab', { name: 'Membres (1)' }).click();
  await page.getByPlaceholder("Adresse e-mail d'un compte TaskFlow").fill(bruno.email);
  await page.getByRole('button', { name: /Ajouter$/ }).click();
  await expect(page.getByText('Membre ajouté au projet.')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Membres (2)' })).toBeVisible();

  const brunoContext = await browser.newContext();
  const brunoPage = await brunoContext.newPage();
  await login(brunoPage, bruno);
  await brunoPage.getByRole('menuitem', { name: 'Projets' }).click();
  await brunoPage.getByText('Refonte du site').click();
  // L'onglet n'existe que sur la page du projet : on est sûr d'y être avant de vérifier les absences.
  await brunoPage.getByRole('tab', { name: 'Membres (2)' }).click();
  await expect(brunoPage.getByText('Administrateur')).toBeVisible();
  await expect(brunoPage.getByRole('button', { name: 'Supprimer' })).toBeHidden();
  await expect(brunoPage.getByText('Ajouter un membre')).toBeHidden();
  await brunoContext.close();
});

test('E2E-10 tâche attribuée -> le responsable l\'avance et commente, l\'auteur le voit', async ({ page, browser, request }) => {
  const alice = await createUser(request, 'Alice');
  const bruno = await createUser(request, 'Bruno');
  const project = await createProject(request, alice, 'Lancement', [bruno]);
  const task = await createTask(request, alice, {
    title: 'Rédiger le communiqué',
    projectId: project.id,
    assigneeId: bruno.id,
  });

  const brunoContext = await browser.newContext();
  const brunoPage = await brunoContext.newPage();
  await login(brunoPage, bruno);
  await brunoPage.goto('/tasks?assigneeId=me');
  await brunoPage.getByRole('link', { name: 'Rédiger le communiqué' }).click();
  await chooseOption(brunoPage, brunoPage.getByRole('combobox', { name: 'Changer le statut' }), 'En cours');
  await expect(brunoPage.getByText('Statut mis à jour.')).toBeVisible();
  await brunoPage.getByPlaceholder('Ajouter un commentaire…').fill('Première version prête ce soir.');
  await brunoPage.getByRole('button', { name: 'Publier' }).click();
  await expect(brunoPage.locator('.comment')).toContainText('Première version prête ce soir.');
  await brunoContext.close();

  await login(page, alice);
  await page.goto(`/tasks/${task.id}`);
  await expect(page.locator('.ant-descriptions')).toContainText('En cours');
  await expect(page.locator('.comment')).toContainText('Bruno');
  await expect(page.locator('.comment')).toContainText('Première version prête ce soir.');
});
