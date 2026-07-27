import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  '/',
  '/projects/',
  '/projects/duel-breaker/',
  '/projects/aether-krafte/',
  '/projects/geocalculator/',
  '/projects/future-project/',
  '/about/',
  '/resume/',
  '/contact/',
  '/stack-trace/',
  '/404.html',
] as const;

test.describe('required routes', () => {
  for (const route of routes) {
    test(`${route} has one page heading and no detectable WCAG violations`, async ({ page }) => {
      const response = await page.goto(route);

      expect(response, `Expected a document response for ${route}`).not.toBeNull();
      if (route === '/404.html') {
        expect([200, 404]).toContain(response?.status());
      } else {
        expect(response?.status()).toBe(200);
      }

      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});

test.describe('required routes in the light theme', () => {
  test.use({ colorScheme: 'light' });

  for (const route of routes) {
    test(`${route} has no detectable WCAG violations in light mode`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();

      expect(results.violations).toEqual([]);
    });
  }
});
