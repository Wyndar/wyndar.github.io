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

const viewports = [
  { name: 'narrow', width: 320, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 1000 },
] as const;

for (const viewport of viewports) {
  test.describe(`${viewport.name} layout`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of routes) {
      test(`${route} has no horizontal page overflow`, async ({ page }) => {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);

        const dimensions = await page.evaluate(() => ({
          bodyClientWidth: document.body.clientWidth,
          bodyScrollWidth: document.body.scrollWidth,
          rootClientWidth: document.documentElement.clientWidth,
          rootScrollWidth: document.documentElement.scrollWidth,
        }));

        expect(dimensions.rootScrollWidth).toBeLessThanOrEqual(dimensions.rootClientWidth + 1);
        expect(dimensions.bodyScrollWidth).toBeLessThanOrEqual(dimensions.bodyClientWidth + 1);
      });
    }
  });
}
