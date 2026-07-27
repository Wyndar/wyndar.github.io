import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 800 } });

test('the homepage no longer exposes unfinished asset placeholders', async ({ page }) => {
  await page.goto('/');

  const placeholders = page.locator('.asset-placeholder');
  await expect(placeholders).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Play Stack Trace' })).toHaveAttribute(
    'href',
    '/stack-trace/',
  );
  await expect(page.locator('[data-stack-trace-game]')).toHaveCount(0);
});

test('the homepage uses the approved portrait in a four-by-five frame', async ({ page }) => {
  await page.goto('/');

  const portrait = page.locator('.hero__portrait');
  const image = portrait.locator('img');

  await expect(portrait).toBeVisible();
  await expect(image).toHaveAttribute('alt', 'Portrait of Folaranmi Adedamola Bill.');
  await expect(page.locator('body')).not.toContainText('Portrait placeholder');

  const frame = await portrait.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return box.width / box.height;
  });

  expect(frame).toBeCloseTo(4 / 5, 2);
  await expect
    .poll(() =>
      image.evaluate((element) => {
        const renderedImage = element as HTMLImageElement;
        return renderedImage.complete && renderedImage.naturalWidth > 0;
      }),
    )
    .toBe(true);
});

test('supplied project media replaces project placeholders with responsive images', async ({
  page,
}) => {
  for (const route of [
    '/',
    '/projects/',
    '/projects/duel-breaker/',
    '/projects/aether-krafte/',
    '/projects/geocalculator/',
  ]) {
    await page.goto(route);

    const images = page.locator('.project-media img');
    expect(await images.count(), `${route} should render supplied project media`).toBeGreaterThan(0);

    for (let index = 0; index < (await images.count()); index += 1) {
      const image = images.nth(index);
      await expect(image).toHaveAttribute('alt', /.+/);
      await expect(image).toHaveAttribute('srcset', /.+/);
      await expect(image).toHaveAttribute('sizes', /.+/);
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          image.evaluate((element) => {
            const renderedImage = element as HTMLImageElement;
            return renderedImage.complete && renderedImage.naturalWidth > 0;
          }),
        )
        .toBe(true);
    }
  }
});
