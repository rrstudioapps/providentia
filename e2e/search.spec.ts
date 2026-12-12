import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Opens the global search (@rrstudioapps/ngx-command-palette) from the topbar button. */
async function openSearch(page: Page, isMobile: boolean): Promise<void> {
  if (isMobile) await page.getByRole('button', { name: 'Search', exact: true }).click();
  else await page.getByRole('button', { name: /Search…/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

test.describe('global search', () => {
  test('finds a page and opens it', async ({ signedIn: page, isMobile }) => {
    await openSearch(page, isMobile);
    await page.keyboard.type('reports');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('searches customers and opens them in the users table', async ({
    signedIn: page,
    isMobile,
  }) => {
    await openSearch(page, isMobile);
    await page.keyboard.type('hana lo');
    const customer = page.getByRole('option', { name: /Hana Lopez/ });
    await expect(customer).toBeVisible();
    await customer.click();
    await expect(page).toHaveURL(/\/users\?q=hana\.lopez(%40|@)tidewater\.test$/);
  });

  test('opens with Ctrl+K, switches the theme and closes with Escape', async ({
    signedIn: page,
    isMobile,
  }) => {
    test.skip(isMobile, 'keyboard shortcut');
    const html = page.locator('html');
    const wasDark = (await html.getAttribute('class'))?.includes('dark') ?? false;

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.type(wasDark ? 'light mode' : 'dark mode');
    await page.keyboard.press('Enter');
    await expect(html).toHaveClass(wasDark ? /^(?!.*\bdark\b)/ : /\bdark\b/);

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
