import { expect, test } from './fixtures';

test.describe('billing', () => {
  test.beforeEach(async ({ signedIn: page }) => {
    await page.goto('/billing');
  });

  test('updates the payment method', async ({ signedIn: page }) => {
    await page.getByRole('button', { name: 'Update payment method' }).click();
    const dialog = page.getByRole('dialog', { name: 'Update payment method' });

    await dialog.getByLabel('Card number').fill('4242 4242 4242 4241');
    await dialog.getByLabel('Expiry').fill('01/20');
    await dialog.getByRole('button', { name: 'Save card' }).click();
    await expect(dialog.getByText('This card number is not valid')).toBeVisible();
    await expect(dialog.getByText('This card has expired')).toBeVisible();

    await dialog.getByLabel('Card number').fill('5555555555554444');
    await dialog.getByLabel('Expiry').fill('12/39');
    await dialog.getByLabel('Security code').fill('123');
    await dialog.getByRole('button', { name: 'Save card' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('•••• •••• •••• 4444')).toBeVisible();
    await expect(page.getByText('Expires 12/2039')).toBeVisible();
  });

  test('changes plan to Scale', async ({ signedIn: page }) => {
    await page.getByRole('button', { name: /Scale/ }).first().click();
    await page.getByRole('button', { name: 'Confirm change' }).click();
    await expect(page.getByText("You're now on the Scale plan.")).toBeVisible();
  });
});
