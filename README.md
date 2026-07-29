# Personal portfolio

A public, static portfolio for Folaranmi Adedamola Bill, built for software and game-development opportunities. The site combines selected work, project case studies, an accessible HTML resume, professional experience, biography, and contact details in a fast GitHub Pages build.

Verified identity, contact, employment, education, publication, project, and resume information is kept in shared data and content records. Supplied project imagery, the approved portrait, and verified case-study evidence are integrated. Stack Trace provides an optional browser-native puzzle, while clearly labelled placeholders remain only for the hidden future-project route and social card.

## Stack

- Astro with static output
- TypeScript with strict checking
- Semantic HTML
- Vanilla CSS
- Browser-native JavaScript for the theme, mobile navigation, and Stack Trace
- Playwright and axe-core for browser and accessibility coverage
- npm with a committed lockfile
- GitHub Actions and GitHub Pages

No site-wide frontend runtime, component library, analytics, client-side router, game library, or contact-form service is included. Stack Trace uses strict TypeScript, semantic DOM controls, and CSS-rendered wires without Canvas or external assets.

## Local setup

Requirements:

- Node.js 24 is recommended. The package supports Node.js 22.12 or newer.
- npm

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Astro serves the local site at the URL printed in the terminal, normally `http://localhost:4321`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Astro in development mode |
| `npm run check` | Run Astro validation and fail on warnings |
| `npm run typecheck` | Run strict Astro and TypeScript checks |
| `npm run build` | Generate the static site in `dist/` |
| `npm run preview` | Serve the current production build locally |
| `npm run test` | Run game logic tests, build the site, and run Playwright |
| `npm run test:logic` | Run deterministic Stack Trace logic tests |
| `npm run test:e2e` | Run Playwright against an existing production build |

For a fresh browser-test environment, install Chromium once:

```bash
npx playwright install chromium
```

## Routes

The static build includes:

- `/`
- `/projects/`
- `/projects/duel-breaker/`
- `/projects/aether-krafte/`
- `/projects/geocalculator/`
- `/projects/future-project/`
- `/about/`
- `/resume/`
- `/contact/`
- `/stack-trace/`
- `/404.html`

## Content replacement

Content is separated from page composition so verified information can be maintained without duplicating copy.

- Maintain the public name, title, location, summary, canonical URL, contact details, and resume paths in `src/data/site.ts`.
- Maintain GitHub, LinkedIn, and email destinations in `src/data/social-links.ts`.
- Maintain the verified Ayo Interactive and Trade Synergy records in `src/data/experience.ts`.
- Maintain degree, publication, and computational research details in `src/data/education.ts`.
- Refine the provisional technical inventory in `src/data/skills.ts` as further skills are verified.
- Update project records in `src/content/projects/`. Homepage previews, the project index, and case-study routes consume the same type-checked records.
- Omit unavailable project facts rather than publishing “not provided” copy. Keep the deliberately reserved future-project record clearly labelled as a placeholder.

Do not duplicate a project summary inside a page component. Update its project record instead.

## Placeholder assets

Approved project screenshots are imported from `src/assets/project-media/<project-slug>/`. Their type-checked metadata and alt text live in the corresponding records under `src/content/projects/`, while `src/data/project-media.ts` provides Astro with static image imports for responsive optimization.

The approved portrait is imported from `src/assets/images/folaranmi-adedamola-bill.png` and displayed inside the documented 4:5 hero frame.

The remaining documented visual placeholder is the approved social preview at `public/social-card.webp`.

The revised resume documents are public files rather than placeholders:

- Software Developer CV: `public/documents/Folaranmi_Adedamola_Bill_Software_Developer_CV_Revised.pdf`
- Applied Geophysics CV: `public/documents/Folaranmi_Adedamola_Bill_Applied_Geophysics_CV_Revised.pdf`

The Software Developer CV is the primary resume download. The Applied Geophysics CV is a secondary download on the resume page. Both current PDFs are tagged and contain selectable text.

After adding the approved social preview, update the default image path in `src/layouts/BaseLayout.astro`. Future PDF revisions should preserve selectable text, a logical reading order, tagged headings, and meaningful link text.

Do not commit unlicensed font files or unapproved generated imagery. Current font packages provide documented, locally served assets until final sourcing is approved.

## Testing

The browser suite verifies:

- Every required route responds and has one `h1`
- GeoCalculator and the preserved future-project route receive route and overflow coverage
- Automated WCAG checks with axe-core
- Mobile-menu Escape behavior, focus restoration, and body-scroll restoration
- Stored manual theme preference
- Horizontal overflow at 320px, tablet, and desktop widths
- Visible replacement requirements for the remaining placeholders at 320px
- Responsive supplied project images, including alt text, `srcset`, and `sizes`
- Verified identity, contact destinations, project names, roles, statuses, and public links
- Both revised resume PDFs respond with the correct content type
- Retired identity and contact placeholders do not appear in public pages
- Stack Trace difficulty selection, pointer and keyboard movement, restart, new-puzzle state, accessible status, and responsive 3×3 and 5×5 layouts

The rendering-independent Stack Trace suite additionally verifies direction masks, compatible wire edges, dual-color signal propagation, loop safety, legal movement, deterministic Standard and Hard generation, solved-board validation, legal shuffling, and exact reverse-shuffle restoration.

Playwright starts `astro preview`, so `npm run test:e2e` expects an existing `dist/` build. Use `npm run test` for the complete local sequence.

## GitHub Pages deployment

`astro.config.ts` targets `https://wyndar.github.io` with static output and no repository base path. This is the correct root configuration for the `wyndar.github.io` user-site repository.

The deployment workflow runs on pushes to `main` and can also be started manually. It builds and uploads the site with Astro's official Pages action, then publishes it through the protected `github-pages` environment. In the repository settings, set Pages source to **GitHub Actions**.

The quality workflow runs strict checks, validation, a production build, and browser tests for pull requests and pushes to `main`. Generated `dist/` output is not committed.

## Design authority

Implementation decisions follow this order:

1. `docs/design.md`
2. `AGENTS.md`, when present
3. `docs/design-decisions.md`
4. Files under `docs/design-references/`
5. External references and concepts

`docs/design.md` is the sole visual and interaction authority. Reference systems are inspiration only. Their branding, colors, spacing, frameworks, components, and product assumptions do not override this project's design rules.
