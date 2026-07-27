import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const caseStudyKeys = [
  'introduction',
  'ownership',
  'problem',
  'constraints',
  'approach',
  'implementation',
  'outcomes',
  'reflection',
] as const;

const imagePlaceholderSchema = z.object({
  role: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  aspectRatio: z.string(),
  path: z.string(),
  altRequired: z.boolean(),
  altText: z.string(),
  fit: z.enum(['cover', 'contain']).default('cover'),
  caption: z.string().optional(),
});

const caseStudySectionSchema = z.object({
  key: z.enum(caseStudyKeys),
  heading: z.string(),
  paragraphs: z.array(z.string()).min(1),
  items: z.array(z.string()).min(1).optional(),
});

const projectLinkSchema = z
  .object({
    label: z.string(),
    href: z.string(),
    external: z.boolean().default(false),
    placeholder: z.boolean().default(false),
  })
  .superRefine((link, context) => {
    if (!link.placeholder && link.href.trim().length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['href'],
        message: 'Verified project links require a destination.',
      });
    }

    if (
      link.href &&
      !link.href.startsWith('/') &&
      !URL.canParse(link.href)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['href'],
        message: 'Project links must be absolute URLs or root-relative paths.',
      });
    }
  });

const projects = defineCollection({
  loader: glob({
    base: './src/content/projects',
    pattern: '**/*.json',
  }),
  schema: z.object({
    slug: z.string(),
    title: z.string().max(32),
    summary: z.string().min(120).max(200),
    role: z.string().max(40),
    status: z.string(),
    date: z.string().optional(),
    featured: z.boolean(),
    featuredOrder: z.number().int().positive().optional(),
    placeholder: z.boolean().default(false),
    technologies: z.array(z.string()).min(1),
    platforms: z.array(z.string()).min(1).optional(),
    technicalHighlight: z.string().max(140),
    featureImage: imagePlaceholderSchema,
    media: z.array(imagePlaceholderSchema),
    links: z.array(projectLinkSchema),
    caseStudyBody: z
      .array(caseStudySectionSchema)
      .length(caseStudyKeys.length)
      .superRefine((sections, context) => {
        const presentKeys = new Set(sections.map(({ key }) => key));

        caseStudyKeys.forEach((key) => {
          if (!presentKeys.has(key)) {
            context.addIssue({
              code: 'custom',
              message: `Missing required case-study section: ${key}`,
            });
          }
        });

        if (presentKeys.size !== sections.length) {
          context.addIssue({
            code: 'custom',
            message: 'Case-study section keys must be unique.',
          });
        }
      }),
  }).superRefine((project, context) => {
    if (project.featured && project.featuredOrder === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['featuredOrder'],
        message: 'Featured projects require a featuredOrder value.',
      });
    }
  }),
});

export const collections = { projects };
