import {test, expect, type Page} from '@playwright/test';

/* the sign-in form comes filled in with the demo company's details */
async function signIn(page: Page, hash = '') {
  await page.goto('/' + hash);
  await page.getByRole('button', {name: 'Sign in'}).click();
  await expect(page.locator('.cc-shell')).toBeVisible();
}

test('signing in shows the dashboard with its twelve figures', async ({page}) => {
  await signIn(page);
  await expect(page).toHaveURL(/#\/overview$/);
  await expect(page.locator('.cc-view h1')).toContainText('Sara');
  await expect(page.locator('.kpis--grid .kpi')).toHaveCount(12);
  await expect(page.getByText('Lives covered').first()).toBeVisible();
});

const PAGES: [string, string][] = [['Reports', 'Reports'], ['Employees', 'Employees'], ['Requests', 'Endorsements'], ['Claims', 'Claims'], ['Policy and benefits', 'Policy and benefits'], ['Wellbeing', 'Wellbeing'], ['Downloads', 'Downloads']];
for (const [link, title] of PAGES) {
  test(`the tabs open ${link}`, async ({page}) => {
    await signIn(page);
    await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: link, exact: true}).click();
    await expect(page.locator('.cc-view h1')).toHaveText(title);
    await expect(page.locator('.state-box')).toHaveCount(0);
  });
}

test('a claim opens from its address', async ({page}) => {
  await signIn(page, '#/claim/C-26-05120');
  await expect(page.locator('.cc-view h1')).toHaveText('Claim C-26-05120');
  await expect(page.getByText('Claim journey')).toBeVisible();
});

test('an unknown address shows the dashboard', async ({page}) => {
  await signIn(page, '#/no-such-page');
  await expect(page).toHaveURL(/#\/overview$/);
});

test('a status figure filters the claims list', async ({page}) => {
  await signIn(page, '#/claims');
  const rows = page.locator('.cc-table tbody tr');
  await expect(rows).toHaveCount(12);
  await page.locator('.kpi', {hasText: 'Rejected'}).click();
  await expect(page.locator('.kpi', {hasText: 'Rejected'})).toHaveAttribute('aria-pressed', 'true');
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
  await page.getByRole('button', {name: 'Use dark mode'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('hrp-theme'))).toBe('dark');
});

/* [tab, menu name, entry, the open list's title] */
const VIEWS: [string, string, string, string][] = [['Employees', 'Employees', 'Parents', 'Parents'], ['Claims', 'Claims', 'Documents pending', 'Documents pending'], ['Requests', 'Requests', 'Endorsed', 'Endorsed'], ['Downloads', 'Downloads', 'Claim forms', 'Claim forms']];
for (const [tab, menu, entry, title] of VIEWS) {
  test(`the ${menu} menu opens ${entry}`, async ({page}) => {
    await signIn(page);
    await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: tab, exact: true}).click();
    const link = page.getByRole('complementary').getByRole('link', {name: entry, exact: true});
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.cc-view h2', {hasText: title}).first()).toBeVisible();
  });
}

test('the policy menu changes the policy and keeps the plan', async ({page}) => {
  await signIn(page, '#/policy?pol=fam&plan=C');
  const menu = page.getByRole('complementary');
  /* the menu learns the plan from the page, so wait until the page shows Plan C */
  await expect(page.getByRole('group', {name: 'Plan'}).getByRole('button', {name: 'Plan C'})).toHaveAttribute('aria-pressed', 'true');
  await menu.getByRole('link', {name: 'Parents'}).click();
  await expect(menu.getByRole('link', {name: 'Parents'})).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveURL(/plan=C/);
});

test('the search finds a claim by its number', async ({page}) => {
  await signIn(page);
  await page.getByRole('combobox', {name: /^Search/}).fill('C-26-05120');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cc-view h1')).toHaveText('Claim C-26-05120');
});

test('changing a plan: the form page sends the request and shows it', async ({page}) => {
  await signIn(page, '#/new-endorsement?type=plan&emp=1042');
  await expect(page.locator('.stepper [aria-current="step"]')).toContainText('Details');
  const plan = page.locator('.form select').last();
  await plan.selectOption({index: 1});
  await page.getByRole('button', {name: 'Send request'}).click();
  await expect(page).toHaveURL(/#\/endorsement\/EN-26-/);
});

test('leaving a half-filled form asks first', async ({page}) => {
  await signIn(page);
  await page.getByRole('button', {name: /Add employee or dependent/}).click();
  await page.getByLabel(/First name/).first().fill('Test');
  page.once('dialog', d => d.dismiss());
  await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: 'Claims', exact: true}).click();
  await expect(page.locator('.cc-view h1')).toHaveText('New endorsement');
  await expect(page.getByLabel(/First name/).first()).toHaveValue('Test');
  page.once('dialog', d => d.dismiss());
  await page.goBack();
  await expect(page.locator('.cc-view h1')).toHaveText('New endorsement');
  page.once('dialog', d => d.accept());
  await page.getByRole('navigation', {name: 'Main'}).getByRole('link', {name: 'Claims', exact: true}).click();
  await expect(page.locator('.cc-view h1')).toHaveText('Claims');
});

test('on a phone the section menu is a drawer and no page scrolls sideways', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await signIn(page, '#/claims');
  await page.getByRole('button', {name: 'Open the Claims menu'}).click();
  await page.getByRole('complementary').getByRole('link', {name: 'Paid', exact: true}).click();
  await expect(page.locator('.cc-sidenav')).not.toBeInViewport();
  await expect(page.locator('.kpi[aria-pressed="true"]')).toContainText('Paid');
  for (const path of ['overview', 'insured', 'claims', 'requests', 'policy', 'wellbeing', 'reports', 'downloads', 'new-endorsement', 'new-revision', 'person/1042', 'claim/C-26-05120', 'endorsement/EN-26-0153']) {
    await page.goto('/#/' + path);
    await expect(page.locator('.page-loading')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), path).toBe(true);
  }
});
