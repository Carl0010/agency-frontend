import { expect, test, type Page } from '@playwright/test';
import { list, signupToBoard } from './helpers';
import { ownerApi } from './access-helpers';
import type { Board } from '../src/lib/types';

async function addCard(page: Page, title: string) {
  await list(page, 'To do').getByTestId('add-card-end').click();
  await list(page, 'To do').getByLabel('Card title').fill(title);
  await page.keyboard.press('Enter');
  await expect(list(page, 'To do').getByRole('button', { name: new RegExp(title) })).toBeVisible();
  await page.keyboard.press('Escape');
}

test('card drawer leaves the board usable, switches cards safely and retains filters', async ({ browser }, info) => {
  const { page, account } = await signupToBoard(browser, { viewport: { width: 1440, height: 1000 } });
  await addCard(page, 'Review first concept');
  await addCard(page, 'Review final layout');
  const first = list(page, 'To do').getByRole('button', { name: /Review first concept/ });
  const second = list(page, 'To do').getByRole('button', { name: /Review final layout/ });
  const drawer = page.getByRole('dialog', { name: 'Card details' });
  await first.click();
  await expect(drawer).toHaveAttribute('aria-modal', 'false');
  await expect(drawer.getByTestId('card-title')).toHaveText('Review first concept');
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  const [boardBox, drawerBox] = await Promise.all([page.locator('#board-view').boundingBox(), drawer.boundingBox()]);
  expect(boardBox).not.toBeNull();
  expect(drawerBox).not.toBeNull();
  expect(boardBox!.x + boardBox!.width).toBeLessThanOrEqual(drawerBox!.x + 1);

  await drawer.getByRole('button', { name: 'Focus board' }).click();
  await expect(page.locator('#board-view')).toBeFocused();
  const filter = page.getByRole('searchbox', { name: 'Search by card name' });
  await filter.fill('Review');
  await expect(filter).toBeFocused();
  await expect(drawer.getByTestId('card-title')).toHaveText('Review first concept');
  await expect(page).toHaveURL(/q=Review/);

  // The description is always editable and saves itself.
  const description = drawer.getByRole('textbox', { name: 'Description', exact: true });
  await description.click();
  await description.fill('Draft for the first concept');
  // Enough lines that the card details scroll on their own.
  for (let line = 1; line <= 16; line++) { await page.keyboard.press('Enter'); await page.keyboard.type(`Note ${line}`); }
  await expect(drawer.getByTestId('description-status')).toHaveText('Saved', { timeout: 5_000 });
  const content = drawer.getByTestId('card-drawer-content');
  const boardScroll = await page.getByTestId('board-lists').evaluate((element) => element.scrollTop);
  await content.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(drawer.getByRole('button', { name: 'Close card' })).toBeVisible();
  expect(await page.getByTestId('board-lists').evaluate((element) => element.scrollTop)).toBe(boardScroll);
  await second.click();
  await expect(drawer.getByTestId('card-title')).toHaveText('Review final layout');
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(description).toHaveText('');
  await first.click();
  await expect(description).toContainText('Draft for the first concept');

  // A board editor owns Escape independently; it must not close card details.
  await list(page, 'To do').getByTestId('add-card-end').click();
  await list(page, 'To do').getByLabel('Card title').fill('Review next steps');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(drawer.getByTestId('card-title')).toHaveText('Review first concept');
  await expect(list(page, 'To do').getByRole('button', { name: /Review next steps/ })).toBeVisible();
  await page.screenshot({ path: info.outputPath('card-drawer-desktop.png'), fullPage: true, style: 'nextjs-portal { visibility: hidden; }' });

  await drawer.focus();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(page).toHaveURL(`${account.boardUrl}?q=Review`);
  await expect(filter).toHaveValue('Review');
  await expect(first).toBeFocused();
  await page.context().close();
});

test('mobile card opens full screen, has no full-page toggle and returns focus to the card', async ({ browser }, info) => {
  const { page } = await signupToBoard(browser, { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await addCard(page, 'Review the new client onboarding flow');
  const tile = list(page, 'To do').getByTestId('card-tile');
  await tile.click();
  const drawer = page.getByRole('dialog', { name: 'Card details' });
  await expect(drawer.getByTestId('card-title')).toBeVisible();
  await expect(page.locator('#board-view')).toBeHidden();
  await expect(drawer.getByRole('button', { name: 'Focus board' })).toBeHidden();
  await expect(drawer.getByRole('link', { name: 'Open card as full page' })).toBeHidden();
  // Full screen: over the app bar too, edge to edge.
  await expect.poll(async () => { const box = await drawer.boundingBox(); return box && [box.x, box.y, box.width, box.height].map(Math.round).join(','); }).toBe('0,0,375,812');
  expect(await drawer.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('card-drawer-mobile.png'), fullPage: true, style: 'nextjs-portal { visibility: hidden; }' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.locator('#board-view')).toBeVisible();
  await expect(drawer.getByRole('button', { name: 'Focus board' })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('#board-view')).toBeHidden();
  await drawer.getByRole('button', { name: 'Close card' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(page.locator('#board-view')).toBeVisible();
  await expect(tile).toBeFocused();
  await page.context().close();
});

test('card links support history, full-page reloads and a recoverable unavailable card', async ({ browser }) => {
  const { page, account } = await signupToBoard(browser);
  await addCard(page, 'Check the project brief');
  const tile = list(page, 'To do').getByRole('button', { name: /Check the project brief/ });
  await tile.click();
  const drawer = page.getByRole('dialog', { name: 'Card details' });
  await expect(drawer.getByTestId('card-title')).toBeVisible();
  const cardUrl = page.url();
  // Clicking the card that is already open neither navigates nor stacks history.
  const depth = await page.evaluate(() => history.length);
  await tile.click();
  await tile.click();
  await expect(drawer.getByTestId('card-title')).toHaveText('Check the project brief');
  await expect(page).toHaveURL(cardUrl);
  expect(await page.evaluate(() => history.length)).toBe(depth);
  await expect(page.getByTestId('board-lists')).toBeVisible();
  // Reload and explicit full=false both retain the non-modal board presentation.
  await page.goto(`${cardUrl}?full=false`);
  await expect(drawer.getByTestId('card-title')).toHaveText('Check the project brief');
  await expect(page.getByTestId('board-lists')).toBeVisible();
  await page.reload();
  await expect(drawer.getByTestId('card-title')).toHaveText('Check the project brief');
  await drawer.getByRole('button', { name: 'Close card' }).click();
  await expect(page).toHaveURL(account.boardUrl);
  await expect(drawer).toHaveCount(0);
  await tile.click();
  await expect(drawer.getByTestId('card-title')).toHaveText('Check the project brief');
  await expect(page).toHaveURL(cardUrl);
  await page.goBack();
  await expect(drawer).toHaveCount(0);
  await expect(page).toHaveURL(account.boardUrl);
  await page.goForward();
  await expect(drawer.getByTestId('card-title')).toHaveText('Check the project brief');
  await expect(page).toHaveURL(cardUrl);
  await drawer.getByRole('link', { name: 'Open card as full page' }).click();
  await expect(page.getByRole('link', { name: /Back to board/ })).toBeVisible();
  await expect(drawer).toHaveCount(0);
  await expect(page).toHaveURL(`${cardUrl}?full=true`);
  await page.reload();
  await expect(page.getByTestId('card-title')).toHaveText('Check the project brief');
  await expect(drawer).toHaveCount(0);
  await page.getByRole('link', { name: /Back to board/ }).click();

  // Use a card whose detail has never been fetched, so a fresh cached value
  // cannot mask the unavailable-card response.
  await addCard(page, 'Unavailable card');
  const unavailable = list(page, 'To do').getByRole('button', { name: /Unavailable card/ });
  const cardId = await unavailable.getAttribute('data-card-id');
  await page.route(new RegExp(`/api/v1/cards/${cardId}(\\?|$)`), (route) => route.fulfill({ status: 404, json: { error: { code: 'not_found', message: 'Card not found.' } } }));
  await unavailable.click();
  await expect(drawer).toContainText("You don't have access to this project");
  await page.getByRole('searchbox', { name: 'Search by card name' }).fill('brief');
  await expect(drawer).toBeVisible();
  await drawer.getByRole('button', { name: 'Close card' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(tile).toBeVisible();
  await page.context().close();
});

test('a legacy slug link opens the same page at its workspace id', async ({ browser }) => {
  const { page, account } = await signupToBoard(browser);
  const workspaceId = new URL(account.boardUrl).pathname.split('/')[2]!;
  // The audience cookie lists each member workspace's id, then its slug alias.
  const raw = (await page.context().cookies()).find((c) => c.name === 'agency_aud')?.value ?? '';
  const audience = JSON.parse(Buffer.from(raw, 'base64url').toString()) as { m: string[] };
  expect(audience.m[0]).toBe(workspaceId);
  const slug = audience.m[1]!;
  expect(slug).not.toBe(workspaceId);

  await page.goto(account.boardUrl.replace(`/w/${workspaceId}/`, `/w/${slug}/`) + '?q=brief');
  await expect(page).toHaveURL(`${account.boardUrl}?q=brief`);
  await expect(list(page, 'To do')).toBeVisible();
  await page.context().close();
});


test('selected card links are inert in List and grouped board presentations', async ({ browser }) => {
  const { page, account } = await signupToBoard(browser, { viewport: { width: 1440, height: 900 } });
  await addCard(page, 'Check repeated row clicks');
  for (const query of ['view=list', 'group=due', 'view=list&group=due']) {
    await page.goto(`${account.boardUrl}?${query}`);
    const link = page.locator('a[data-card-id]').first();
    await link.click();
    const drawer = page.getByRole('dialog', { name: 'Card details' });
    await expect(drawer.getByTestId('card-title')).toHaveText('Check repeated row clicks');
    const url = page.url();
    const depth = await page.evaluate(() => history.length);
    await link.click();
    await link.press('Enter');
    await expect(page).toHaveURL(url);
    expect(await page.evaluate(() => history.length)).toBe(depth);
    await expect(drawer.getByTestId('card-title')).toHaveText('Check repeated row clicks');
    await expect(page.locator('#board-view')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Board view' })).toBeVisible();
  }
  await page.context().close();
});

test('opening and closing a card on a slow network never draws a second board skeleton', async ({ browser, request }) => {
  const { page, account } = await signupToBoard(browser, { viewport: { width: 1440, height: 900 } });
  const call = await ownerApi(request, account);
  const board = await call<Board>('GET', `/boards/${account.boardId}`);
  await call('POST', `/lists/${board.lists[0]!.id}/cards`, { title: 'Homepage copy' });
  await page.reload();
  await expect(page.getByTestId('card-tile')).toHaveCount(1);

  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
  const boardSkeletons = page.getByTestId('loading-skeleton').filter({ hasText: 'Loading board' });
  let seen = 0;
  const watch = async (until: () => Promise<boolean>) => {
    for (let i = 0; i < 40 && !(await until()); i++) { seen = Math.max(seen, await boardSkeletons.count()); await page.waitForTimeout(100); }
  };

  await page.getByTestId('card-tile').click();
  await watch(async () => (await page.getByTestId('card-drawer').count()) > 0 && /\/c\//.test(page.url()));
  await page.getByRole('button', { name: 'Close card' }).click();
  await watch(() => Promise.resolve(!/\/c\//.test(page.url())));
  expect(seen).toBe(0);
  await expect(page.getByTestId('card-tile')).toBeVisible();
  await page.context().close();
});

test('editing the title or the description moves nothing below it', async ({ browser }) => {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const { page } = await signupToBoard(browser, { viewport });
    await addCard(page, 'A title long enough to wrap onto a second line inside the card drawer on a phone');
    await list(page, 'To do').getByRole('button', { name: /A title long enough/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Card details' });
    const description = drawer.getByRole('region', { name: 'Description' });
    const text = drawer.getByRole('textbox', { name: 'Description', exact: true });
    await expect(text).toBeVisible();
    const top = async () => (await description.boundingBox())!.y;
    const textTop = async () => (await text.boundingBox())!.y;

    const before = await top();
    await drawer.getByTestId('card-title').click();
    await expect(drawer.getByLabel('Card title')).toBeFocused();
    expect(Math.abs((await top()) - before)).toBeLessThan(1);
    await page.keyboard.press('Escape');

    const textBefore = await textTop();
    await text.click();
    await expect(drawer.getByRole('toolbar', { name: 'Formatting' })).toBeVisible();
    await expect(description.getByRole('heading', { name: 'Description' })).toHaveClass(/sr-only/);
    expect(Math.abs((await textTop()) - textBefore)).toBeLessThan(1);
    await page.context().close();
  }
});
