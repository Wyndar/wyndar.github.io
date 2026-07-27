import { expect, test } from '@playwright/test';

const publicRoutes = [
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
] as const;

const resumeDocuments = [
  {
    label: 'Software Developer CV',
    path: '/documents/Folaranmi_Adedamola_Bill_Software_Developer_CV_Revised.pdf',
  },
  {
    label: 'Applied Geophysics CV',
    path: '/documents/Folaranmi_Adedamola_Bill_Applied_Geophysics_CV_Revised.pdf',
  },
] as const;

const projects = [
  {
    route: '/projects/duel-breaker/',
    title: 'Duel Breaker',
    role: 'Lead Developer and Game Designer',
    status: 'In development; public beta available',
    links: [
      'https://ayopixels.com/games/duelbreaker',
      'https://ayo-pixels.itch.io/duel-breaker',
    ],
  },
  {
    route: '/projects/aether-krafte/',
    title: 'AetherKrafte',
    role: 'Lead Developer and Game Designer',
    status: 'In development',
    links: ['https://ayopixels.com/games/aetherkrafte'],
  },
  {
    route: '/projects/geocalculator/',
    title: 'GeoCalculator',
    role: 'Developer and Co-author',
    status: 'Published academic project',
    links: ['https://github.com/Wyndar/GeoCalculator'],
  },
] as const;

test('verified identity and contact destinations are public', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('body')).toContainText('Folaranmi Adedamola Bill');
  await expect(page.locator('body')).toContainText('Software Developer');
  await expect(page.locator('a[href="https://github.com/wyndar"]').first()).toBeVisible();
  await expect(
    page
      .locator('a[href="https://www.linkedin.com/in/adedamola-folaranmi-1aa91b292"]')
      .first(),
  ).toBeVisible();
  await expect(
    page.locator('a[href="mailto:folaranmiadedamolabill@gmail.com"]').first(),
  ).toBeVisible();
  await expect(page.locator('a[href="tel:+2348081066904"]')).toHaveCount(0);
});

test('company context, professional roles, and contact priority are accurate', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Ayo Interactive' })).toBeVisible();
  await expect(page.getByText('Technical Lead, Ayo Pixels', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Trade Synergy' })).toBeVisible();
  await expect(page.getByText('Freelance Website Developer', { exact: true })).toBeVisible();

  await page.goto('/contact/');

  await expect(page.getByText('Lagos, Nigeria')).toBeVisible();
  await expect(page.locator('a[href="tel:+2348081066904"]')).toBeVisible();

  const methods = page.locator('.contact-list__item h3');
  await expect(methods.nth(0)).toHaveText('Email');
  await expect(methods.nth(1)).toHaveText('LinkedIn');
});

test('the revised resume documents are linked and served as PDFs', async ({ page, request }) => {
  await page.goto('/resume/');

  for (const document of resumeDocuments) {
    await expect(
      page.locator(`a[href="${document.path}"]`).first(),
      `${document.label} should be linked from the resume page`,
    ).toBeVisible();

    const response = await request.get(document.path);
    expect(response.ok(), `${document.label} should return a successful response`).toBe(true);
    expect(response.headers()['content-type']).toMatch(/^application\/pdf(?:;|$)/i);
    expect((await response.body()).subarray(0, 4).toString()).toBe('%PDF');
  }
});

for (const project of projects) {
  test(`${project.title} exposes its verified role, status, and public links`, async ({ page }) => {
    await page.goto(project.route);

    await expect(page.getByRole('heading', { level: 1, name: project.title })).toBeVisible();
    await expect(page.getByText(project.role, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(project.status, { exact: true }).first()).toBeVisible();

    for (const href of project.links) {
      await expect(page.locator(`a[href="${href}"]`).first()).toBeVisible();
    }
  });
}

test('AetherKrafte is never displayed with a hyphen', async ({ page }) => {
  for (const route of ['/', '/projects/', '/projects/aether-krafte/']) {
    await page.goto(route);
    await expect(page.locator('body')).toContainText('AetherKrafte');
    await expect(page.locator('body')).not.toContainText('Aether-Krafte');
  }
});

test('retired identity and contact placeholders are absent from public markup', async ({ page }) => {
  for (const route of publicRoutes) {
    await page.goto(route);
    const markup = await page.content();

    expect(markup).not.toContain('Your Name');
    expect(markup).not.toContain('hello@example.com');
    expect(markup).not.toContain('profile-placeholder');
  }
});

test('verified project corrections replace obsolete public placeholders', async ({ page }) => {
  const expectations = [
    {
      route: '/projects/duel-breaker/',
      visible: ['25 July 2026', 'four simultaneous 1v1 matches', 'SQLite'],
    },
    {
      route: '/projects/aether-krafte/',
      visible: ['modular aircraft-part motion', 'no multiplayer or backend-service scope'],
    },
    {
      route: '/projects/geocalculator/',
      visible: ['Initial development: September 2024', 'CSV, TSV, XLSX, and JSON'],
    },
  ] as const;

  for (const project of expectations) {
    await page.goto(project.route);

    for (const text of project.visible) {
      await expect(page.locator('body')).toContainText(text);
    }

    await expect(page.locator('body')).not.toContainText('not yet been supplied');
    await expect(page.locator('body')).not.toContainText('have not been supplied');
    await expect(page.locator('body')).not.toContainText('not been provided');
  }
});

test('professional outcomes and corrected development tools are visible', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('body')).toContainText('Launched the Duel Breaker beta on 25 July 2026');
  await expect(page.locator('body')).toContainText('JetBrains Rider and WebStorm');
  await expect(page.locator('body')).toContainText('SQLite');
  await expect(page.locator('body')).not.toContainText('Company context');
  await expect(page.locator('body')).not.toContainText('Team scope');

  await page.goto('/resume/');
  await expect(page.locator('body')).toContainText('JetBrains Rider');
  await expect(page.locator('body')).toContainText('JetBrains WebStorm');
});

test('case studies present contribution boundaries before technical claims', async ({ page }) => {
  for (const route of [
    '/projects/duel-breaker/',
    '/projects/aether-krafte/',
    '/projects/geocalculator/',
  ]) {
    await page.goto(route);

    const headings = await page
      .locator('.case-study-section > .case-study-section__header h2')
      .allTextContents();

    expect(headings).toEqual([
      'Project introduction',
      'Role and ownership',
      'Problem',
      'Constraints',
      'Approach',
      'Implementation and system details',
      'Outcomes',
      'Reflection',
    ]);
  }
});

test('the future project placeholder is absent from the public site flow', async ({ page }) => {
  for (const route of [
    '/',
    '/projects/',
    '/projects/duel-breaker/',
    '/projects/aether-krafte/',
    '/projects/geocalculator/',
  ]) {
    await page.goto(route);
    await expect(page.locator('a[href="/projects/future-project/"]')).toHaveCount(0);
  }

  await page.goto('/projects/geocalculator/');
  await expect(page.locator('.case-study__related')).toContainText('Duel Breaker');
});
