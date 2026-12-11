import { expect, test } from './fixtures';

test.describe('reports', () => {
  test.beforeEach(async ({ signedIn: page }) => {
    await page.goto('/reports');
    await expect(page.locator('canvas').first()).toBeVisible();
  });

  test('changing the settings updates the table', async ({ signedIn: page }) => {
    const rows = page.locator('tbody tr');
    await expect(rows).toHaveCount(12);

    await page.getByRole('radiogroup', { name: 'Range' }).getByRole('radio', { name: '24M' }).click();
    await expect(rows).toHaveCount(24);

    await page.getByRole('radiogroup', { name: 'Group by' }).getByRole('radio', { name: 'Quarter' }).click();
    await expect(rows.first().locator('td').first()).toHaveText(/^Q[1-4] \d{4}$/);

    await page.getByRole('radiogroup', { name: 'Breakdown' }).getByRole('radio', { name: 'By plan' }).click();
    await expect(page.getByRole('columnheader', { name: 'Enterprise' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'All plans' })).toBeVisible();
  });

  test('opens a saved report', async ({ signedIn: page }) => {
    await page.getByRole('button', { name: /^Churn by plan/ }).click();
    await expect(page.getByRole('heading', { name: 'Churn by plan' })).toBeVisible();
    await expect(page.getByLabel('Metric')).toHaveValue('churnRate');
    await expect(page.getByRole('columnheader', { name: 'Starter' })).toBeVisible();
  });

  test('saves, edits and deletes a report', async ({ signedIn: page }) => {
    await page.getByLabel('Metric').selectOption('arpu');
    await page.getByRole('button', { name: 'Save report' }).click();
    const dialog = page.getByRole('dialog', { name: 'Save report' });
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Give the report a name')).toBeVisible();
    await dialog.getByLabel('Report name').fill('ARPU watch');
    await dialog.getByRole('button', { name: 'Save' }).click();

    const saved = page.getByRole('complementary', { name: 'Saved reports' });
    await expect(saved.getByRole('button', { name: /^ARPU watch/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ARPU watch' })).toBeVisible();

    // Edits mark the report as changed until saved.
    await page.getByRole('radiogroup', { name: 'Chart' }).getByRole('radio', { name: 'Bar' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Report updated')).toBeVisible();

    // Survives a reload (mock storage).
    await page.reload();
    await saved.getByRole('button', { name: /^ARPU watch/ }).click();
    await expect(page.getByRole('radiogroup', { name: 'Chart' }).getByRole('radio', { name: 'Bar' })).toHaveAttribute('aria-checked', 'true');

    await saved.getByRole('button', { name: 'Delete ARPU watch' }).click();
    await page.getByRole('dialog', { name: 'Delete report?' }).getByRole('button', { name: 'Delete report' }).click();
    await expect(saved.getByRole('button', { name: /^ARPU watch/ })).toHaveCount(0);
  });

  test('exports the report as CSV', async ({ signedIn: page }) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('providentia-report-mrr.csv');
    const content = await (await download.createReadStream()).toArray();
    const lines = Buffer.concat(content).toString().split('\n');
    expect(lines[0]).toBe('period,mrr');
    expect(lines).toHaveLength(13);
  });
});
