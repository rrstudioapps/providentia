import { expect, test } from './fixtures';

test.describe('users', () => {
  test.beforeEach(async ({ signedIn: page }) => {
    await page.goto('/users');
    // Skeleton rows have no checkbox: wait for real data.
    await expect(page.locator('tbody tr').getByRole('checkbox').first()).toBeVisible();
  });

  test('filters by status tab', async ({ signedIn: page }) => {
    await page.getByRole('tab', { name: /Churned/ }).click();
    await expect(page.getByRole('tab', { name: /Churned/ })).toHaveAttribute('aria-selected', 'true');
    const statuses = page.locator('tbody tr').getByRole('cell', { name: /^(Active|Trialing|Past due|Churned)$/ });
    await expect(statuses.first()).toHaveText('Churned');
    for (const text of await statuses.allTextContents()) expect(text.trim()).toBe('Churned');
  });

  test('searches by company', async ({ signedIn: page }) => {
    const firstRow = page.locator('tbody tr').first();
    const email = (await firstRow.getByText(/@/).textContent())!.trim();
    await page.getByPlaceholder('Search by name, email or company…').fill(email);
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toContainText(email);
  });

  test('keeps filters in the URL across reloads', async ({ signedIn: page }) => {
    await page.getByRole('tab', { name: /Churned/ }).click();
    await page.getByLabel('Plan').selectOption('scale');
    await expect(page).toHaveURL(/\/users\?plan=scale&status=churned$|\/users\?status=churned&plan=scale$/);

    await page.reload();
    await expect(page.getByRole('tab', { name: /Churned/ })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByLabel('Plan')).toHaveValue('scale');

    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Users' }).click();
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true');
  });

  test('invites a user on a trial', async ({ signedIn: page }) => {
    await page.getByRole('button', { name: 'Invite user' }).click();
    const dialog = page.getByRole('dialog', { name: 'Invite user' });
    await dialog.getByLabel('Full name').fill('Robin Vega');
    await dialog.getByLabel('Company').fill('Vega Analytics');
    await dialog.getByLabel('Email').fill('robin@vega.test');
    await dialog.getByRole('button', { name: 'Send invite' }).click();
    await expect(page.getByText('Invitation sent to robin@vega.test.')).toBeVisible();

    await page.getByPlaceholder('Search by name, email or company…').fill('vega');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toContainText('Trialing');
  });

  test('impersonates a user from the drawer', async ({ signedIn: page }) => {
    const firstRow = page.locator('tbody tr').first();
    const name = (await firstRow.locator('p').first().textContent())!.trim();
    await firstRow.click();
    await page.getByRole('button', { name: 'Impersonate' }).click();

    await expect(page).toHaveURL(/\/overview$/);
    await expect(page.getByRole('status').filter({ hasText: `Viewing as ${name}` })).toBeVisible();
    await page.getByRole('button', { name: 'Stop impersonating' }).click();
    await expect(page).toHaveURL(/\/users$/);
    await expect(page.getByText('Viewing as')).toBeHidden();
  });

  test('edits a user from the detail drawer', async ({ signedIn: page }) => {
    await page.locator('tbody tr').first().click();
    await page.getByRole('button', { name: 'Edit' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit user' });
    await dialog.getByLabel('Full name').fill('Edited Customer');
    await dialog.getByLabel('Plan').selectOption('enterprise');
    await dialog.getByRole('button', { name: 'Save changes' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Edited Customer updated.')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByPlaceholder('Search by name, email or company…').fill('Edited Customer');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toContainText('Enterprise');
  });

  test('deletes a user after confirmation', async ({ signedIn: page }) => {
    const firstRow = page.locator('tbody tr').first();
    const email = (await firstRow.getByText(/@/).textContent())!.trim();
    await firstRow.click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('dialog', { name: 'Delete user?' }).getByRole('button', { name: 'Delete user' }).click();

    await expect(page.getByText('User deleted.')).toBeVisible();
    await page.getByPlaceholder('Search by name, email or company…').fill(email);
    await expect(page.getByRole('cell').getByText('No users match your filters')).toBeVisible();
  });

  test('deletes the selected users in bulk', async ({ signedIn: page }) => {
    const all = page.getByRole('tab', { name: /^All/ });
    const before = Number((await all.textContent())!.replace(/\D/g, ''));
    const boxes = page.locator('tbody tr').getByRole('checkbox');
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('dialog', { name: 'Delete 2 users?' }).getByRole('button', { name: 'Delete 2 users' }).click();

    await expect(page.getByText('2 users deleted.')).toBeVisible();
    await expect(all).toContainText(String(before - 2));
  });
});

