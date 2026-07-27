import { expect, test } from '@playwright/test';

test('system preference is used while no manual preference exists', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBeNull();

  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBeNull();
});

test('manual theme preference persists and overrides later system changes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');

  const toggle = page.locator('[data-theme-toggle]').first();
  await expect(toggle).toBeVisible();

  const initialTheme = await page.locator('html').getAttribute('data-theme');
  expect(['dark', 'light']).toContain(initialTheme);

  await toggle.click();

  const selectedTheme = initialTheme === 'dark' ? 'light' : 'dark';
  await expect(page.locator('html')).toHaveAttribute('data-theme', selectedTheme);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('portfolio-theme')))
    .toBe(selectedTheme);

  await page.emulateMedia({ colorScheme: selectedTheme === 'dark' ? 'light' : 'dark' });
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', selectedTheme);
  expect(await page.evaluate(() => localStorage.getItem('portfolio-theme'))).toBe(selectedTheme);
});

for (const viewport of [
  { name: 'narrow', width: 320, height: 800 },
  { name: 'medium', width: 768, height: 1024 },
  { name: 'wide', width: 1440, height: 1000 },
] as const) {
  test(`shared theme controls remain identical and square at ${viewport.name} width`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');

    if (viewport.width < 1024) {
      await page.locator('[data-nav-toggle]').click();
    }

    const dimensions = await page.locator('[data-theme-toggle]').evaluateAll((controls) =>
      controls.map((control) => {
        const box = control.getBoundingClientRect();
        const style = getComputedStyle(control);

        return {
          width: box.width,
          height: box.height,
          padding: style.padding,
          borderWidth: style.borderWidth,
          overflow: style.overflow,
          scrollWidth: control.scrollWidth,
          clientWidth: control.clientWidth,
        };
      }).filter(({ width, height }) => width > 0 && height > 0),
    );

    expect(dimensions).toHaveLength(2);
    expect(new Set(dimensions.map(({ width }) => width))).toEqual(new Set([44]));
    expect(new Set(dimensions.map(({ height }) => height))).toEqual(new Set([44]));
    expect(new Set(dimensions.map(({ padding }) => padding))).toEqual(new Set(['0px']));
    expect(new Set(dimensions.map(({ borderWidth }) => borderWidth))).toEqual(new Set(['1px']));
    expect(dimensions.every(({ scrollWidth, clientWidth }) => scrollWidth <= clientWidth)).toBe(true);

    const interactiveToggle =
      viewport.width < 1024
        ? page.locator('[data-mobile-nav] [data-theme-toggle]')
        : page.locator('.desktop-nav [data-theme-toggle]');
    await interactiveToggle.click();
    await expect(page.locator('[data-theme-toggle]').first()).toHaveAttribute(
      'aria-label',
      /Theme: (Dark|Light)\. Switch to (dark|light) theme/,
    );

    const toggledDimensions = await page.locator('[data-theme-toggle]').evaluateAll((controls) =>
      controls
        .map((control) => {
          const box = control.getBoundingClientRect();
          return {
            width: box.width,
            height: box.height,
            scrollWidth: control.scrollWidth,
            clientWidth: control.clientWidth,
          };
        })
        .filter(({ width, height }) => width > 0 && height > 0),
    );

    expect(toggledDimensions).toHaveLength(2);
    expect(
      toggledDimensions.every(
        ({ width, height, scrollWidth, clientWidth }) =>
          width === 44 && height === 44 && scrollWidth <= clientWidth,
      ),
    ).toBe(true);
  });
}
