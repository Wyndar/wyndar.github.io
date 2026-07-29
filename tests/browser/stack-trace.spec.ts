import { expect, test } from '@playwright/test';

test('homepage provides a static preview without loading the playable board', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Stack Trace' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Play Stack Trace' })).toBeVisible();
  await expect(page.locator('[data-stack-trace-game]')).toHaveCount(0);
  await expect(page.locator('.signal-preview__board')).toBeVisible();
});

test('the game initialises with eight unique tiles, one blank, and legal controls', async ({
  page,
}) => {
  await page.goto('/stack-trace/');

  const game = page.locator('[data-stack-trace-game]');
  await expect(game).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('heading', { level: 1, name: 'Stack Trace' })).toBeVisible();
  await expect(page.locator('[data-game-board] .stack-tile')).toHaveCount(8);
  await expect(page.locator('[data-game-board] .stack-blank')).toHaveCount(1);

  const tileIds = await page
    .locator('[data-game-board] .stack-tile')
    .evaluateAll((tiles) => tiles.map((tile) => (tile as HTMLElement).dataset.tileId));
  expect(new Set(tileIds).size).toBe(8);

  const availableCount = await page.locator('.stack-tile:not(:disabled)').count();
  expect(availableCount).toBeGreaterThanOrEqual(2);
  expect(availableCount).toBeLessThanOrEqual(4);
  await expect(page.locator('[data-move-count]')).toHaveText('0');
  await expect(page.locator('[data-receiver-status]')).toHaveText('Receiver waiting');
});

test('pointer movement updates the board once and restart restores its initial arrangement', async ({
  page,
}) => {
  await page.goto('/stack-trace/');
  await expect(page.locator('[data-stack-trace-game]')).toHaveAttribute('data-ready', 'true');

  const arrangement = async () =>
    page.locator('[data-game-board] > *').evaluateAll((cells) =>
      cells.map(
        (cell) =>
          (cell as HTMLElement).dataset.tileId ??
          `blank-${(cell as HTMLElement).dataset.blankIndex}`,
      ),
    );

  const initial = await arrangement();
  const initialBlank = await page.locator('.stack-blank').getAttribute('data-blank-index');
  await page.locator('.stack-tile:not(:disabled)').first().click();

  await expect(page.locator('[data-move-count]')).toHaveText('1');
  await expect(page.locator('.stack-blank')).not.toHaveAttribute(
    'data-blank-index',
    initialBlank ?? '',
  );
  expect(await arrangement()).not.toEqual(initial);

  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.locator('[data-move-count]')).toHaveText('0');
  expect(await arrangement()).toEqual(initial);
  await expect(page.locator('[data-game-board]')).toBeFocused();
});

test('arrow keys move the blank according to the documented blank-movement rule', async ({
  page,
}) => {
  await page.goto('/stack-trace/');
  const board = page.locator('[data-game-board]');
  await expect(page.locator('[data-stack-trace-game]')).toHaveAttribute('data-ready', 'true');
  await board.focus();

  const blankIndex = Number(await page.locator('.stack-blank').getAttribute('data-blank-index'));
  const row = Math.floor(blankIndex / 3);
  const key = row > 0 ? 'ArrowUp' : 'ArrowDown';
  const expectedBlank = row > 0 ? blankIndex - 3 : blankIndex + 3;

  await page.keyboard.press(key);

  await expect(page.locator('[data-move-count]')).toHaveText('1');
  await expect(page.locator('.stack-blank')).toHaveAttribute(
    'data-blank-index',
    String(expectedBlank),
  );
});

test('new puzzle resets move state and keeps the portfolio exit available', async ({ page }) => {
  await page.goto('/stack-trace/');
  await expect(page.locator('[data-stack-trace-game]')).toHaveAttribute('data-ready', 'true');
  await page.locator('.stack-tile:not(:disabled)').first().click();
  await expect(page.locator('[data-move-count]')).toHaveText('1');

  await page.getByRole('button', { name: 'New puzzle' }).click();

  await expect(page.locator('[data-move-count]')).toHaveText('0');
  await expect(page.locator('[data-live-status]')).toContainText('New puzzle generated');
  await expect(page.getByRole('link', { name: 'Return to selected work' })).toHaveAttribute(
    'href',
    '/projects/',
  );
});

test('hard mode creates a 5 by 5 board with two color-coded source and receiver pairs', async ({
  page,
}) => {
  await page.goto('/stack-trace/');
  const game = page.locator('[data-stack-trace-game]');
  await expect(game).toHaveAttribute('data-ready', 'true');

  await page.getByRole('radio', { name: /Hard/ }).check();

  await expect(game).toHaveAttribute('data-difficulty', 'hard');
  await expect(page.locator('[data-mode-status]')).toHaveText('Hard, 5 by 5');
  await expect(page.locator('[data-game-board] .stack-tile')).toHaveCount(24);
  await expect(page.locator('[data-game-board] .stack-blank')).toHaveCount(1);
  await expect(page.locator('.stack-port--source')).toHaveCount(2);
  await expect(page.locator('.stack-port--receiver')).toHaveCount(2);
  await expect(page.locator('.stack-port[data-signal="signal-cyan"]')).toHaveCount(2);
  await expect(page.locator('.stack-port[data-signal="signal-amber"]')).toHaveCount(2);
  await expect(page.locator('[data-live-status]')).toContainText('Hard mode selected');

  const availableCount = await page.locator('.stack-tile:not(:disabled)').count();
  expect(availableCount).toBeGreaterThanOrEqual(2);
  expect(availableCount).toBeLessThanOrEqual(4);
});
