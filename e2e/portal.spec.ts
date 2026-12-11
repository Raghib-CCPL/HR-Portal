import {test, expect, type Page} from '@playwright/test';

/* the sign-in form comes filled in with the demo company's details */
async function signIn(page: Page, hash = '') {
  await page.goto('/' + hash);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await expect(page.locator('.cc-shell')).toBeVisible();
}

test('signing in shows Home with its four figures', async ({page}) => {
  await signIn(page);
  await expect(page).toHaveURL(/#\/overview$/);
  await expect(page.locator('.cc-header h1')).toContainText('Sara');
  await expect(page.locator('.r8-cards .rcard')).toHaveCount(4);
  await expect(page.getByText('Lives covered').first()).toBeVisible();
});

const PAGES: [string, string][] = [['Reports', 'Reports'], ['Employees', 'Employees'], ['Requests', 'Requests'], ['Claims', 'Claims'], ['Policy and benefits', 'Policy and benefits'], ['Wellbeing', 'Wellbeing'], ['Downloads', 'Downloads']];
for (const [link, title] of PAGES) {
  test(`the side menu opens ${link}`, async ({page}) => {
    await signIn(page);
    await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: link}).click();
    await expect(page.locator('.cc-header h1')).toHaveText(title);
    await expect(page.locator('.state-box')).toHaveCount(0);
  });
}

test('a claim opens from its address', async ({page}) => {
  await signIn(page, '#/claim/C-26-05120');
  await expect(page.locator('.cc-header h1')).toHaveText('Claim C-26-05120');
  await expect(page.getByText('Claim journey')).toBeVisible();
});

test('an unknown address shows Home', async ({page}) => {
  await signIn(page, '#/no-such-page');
  await expect(page).toHaveURL(/#\/overview$/);
});

test('a status card filters the claims list', async ({page}) => {
  await signIn(page, '#/claims');
  const rows = page.locator('.hl-list .hl-row');
  const all = await rows.count();
  await page.locator('.st-rcard', {hasText: 'Rejected'}).click();
  await expect(page.locator('.st-rcard', {hasText: 'Rejected'})).toHaveAttribute('aria-pressed', 'true');
  expect(await rows.count()).toBeLessThanOrEqual(all);
  await expect(rows.first().locator('.cc-tag')).toHaveText('Rejected');
});

test('withdrawing an endorsement updates its status', async ({page}) => {
  await signIn(page, '#/endorsement/EN-26-0153');
  await page.getByRole('button', {name: 'Withdraw request'}).click();
  await page.getByRole('dialog').getByRole('button', {name: /withdraw/i}).last().click();
  await expect(page.locator('.head-title .cc-tag')).toHaveText('Withdrawn');
});

test('dark mode is remembered', async ({page}) => {
  await signIn(page);
  await page.locator('.cc-userchip').click();
  await page.getByRole('switch', {name: 'Dark mode'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('hrp-theme'))).toBe('dark');
});
