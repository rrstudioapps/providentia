import { expect, test } from './fixtures';

const PAGES = [
  { label: 'Overview', path: '/overview' },
  { label: 'Users', path: '/users' },
  { label: 'Reports', path: '/reports' },
  { label: 'Billing', path: '/billing' },
  { label: 'Settings', path: '/settings' },
];

test.describe('navigation', () => {
  test('every sidebar entry opens its page', async ({ signedIn: page, isMobile }) => {
    for (const { label, path } of PAGES) {
      if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label }).click();
      await expect(page).toHaveURL(new RegExp(`${path}(/|$)`));
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(label === 'Settings' ? 'Settings' : label);
    }
  });

  test('unknown URLs show the 404 page inside the app', async ({ signedIn: page }) => {
    await page.goto('/this/does/not/exist');
    await expect(page.getByText('Error 404')).toBeVisible();
    await expect(page.getByText('/this/does/not/exist')).toBeVisible();
    await expect(page).toHaveTitle('Page not found · Providentia');

    await page.getByRole('link', { name: 'Back to overview' }).click();
    await expect(page).toHaveURL(/\/overview$/);
  });

  test('signed-in users opening an auth page land on the dashboard', async ({ signedIn: page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/overview$/);
    await page.goto('/forgot-password');
    await expect(page).toHaveURL(/\/overview$/);
  });

  test('the page does not scroll horizontally', async ({ signedIn: page }) => {
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      // Not innerWidth: on phones it grows with the content and would hide the overflow.
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, path).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  });

  test('charts shrink back after the phone is rotated to landscape and back', async ({ signedIn: page, isMobile }) => {
    test.skip(!isMobile, 'Phones only');
    const portrait = { width: 390, height: 844 };
    await page.setViewportSize(portrait);
    await page.goto('/overview');
    const chart = page.getByRole('img', { name: 'Monthly recurring revenue over time' });
    await expect(chart).toBeVisible();
    const canvasWidth = () => chart.locator('canvas').first().evaluate((c) => c.getBoundingClientRect().width);
    await page.setViewportSize({ width: portrait.height, height: portrait.width });
    // Wait for the chart to redraw at landscape width before turning the phone back.
    await expect.poll(canvasWidth).toBeGreaterThan(portrait.width);
    await page.setViewportSize(portrait);
    // On phones innerWidth grows with the content, so compare with the screen width instead.
    await expect.poll(canvasWidth).toBeLessThan(portrait.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(portrait.width);
  });

  test('global search opens pages and customers', async ({ signedIn: page, isMobile }) => {
    test.skip(isMobile, 'Keyboard shortcut is a desktop feature');
    await page.keyboard.press('Control+k');
    const search = page.getByRole('combobox');
    await search.fill('billing');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/billing$/);

    await page.getByRole('button', { name: /Search/ }).first().click();
    await search.fill('bluefin');
    await expect(page.getByRole('option').first()).toContainText('Bluefin Logistics');
    await page.getByRole('option').first().click();
    await expect(page).toHaveURL(/\/users\?q=/);
    await expect(page.locator('tbody tr').first()).toContainText('Bluefin Logistics');
  });

  test('notifications link to the related view and get marked read', async ({ signedIn: page }) => {
    await page.getByRole('button', { name: 'Notifications' }).click();
    const unread = page.getByRole('menuitem').filter({ hasText: 'Unread' });
    await expect(unread).toHaveCount(3);
    await page.getByRole('menuitem', { name: /payment failed/ }).click();
    await expect(page).toHaveURL(/\/users\?status=past_due$/);
    await expect(page.getByRole('tab', { name: /Past due/ })).toHaveAttribute('aria-selected', 'true');

    await page.getByRole('button', { name: 'Notifications' }).click();
    await expect(unread).toHaveCount(2);
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(unread).toHaveCount(0);
  });

  test('phones get a card list of users with sorting and details', async ({ signedIn: page, isMobile }) => {
    test.skip(!isMobile, 'The card list replaces the table on phones only');
    await page.goto('/users');
    const list = page.getByRole('list', { name: 'Users' });
    await expect(list.getByRole('listitem').first()).toBeVisible();
    await expect(page.locator('table')).toBeHidden();

    await page.getByLabel('Sort by').selectOption('name:asc');
    await expect(page).toHaveURL(/sort=name/);

    await list.getByRole('button').first().click();
    await expect(page.getByText('Customer details')).toBeVisible();
  });
});

