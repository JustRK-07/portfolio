import { defineCollection, z } from 'astro:content';

const projects = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    year: z.number().int(),
    /** Last real change to the page, YYYY-MM-DD. Also dates it in the sitemap. */
    updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    category: z.enum(['Multi-Agent', 'Fintech', 'Edge-AI', 'Full-Stack', 'RAG', 'Robotics']),
    stack: z.array(z.string()).min(1),
    githubUrl: z.string().url().nullable(),
    demoUrl: z.string().url().optional(),
    thumbnail: z.string(),
    featured: z.boolean().default(true),
    summary: z.string(),
    problem: z.string(),
    approach: z.string(),
    results: z.array(z.string()).min(1),
    tech: z.array(z.string()).min(1),
    status: z.enum(['Public', 'Private', 'Coming Soon']).default('Public'),
    coverImage: z.string().optional(),
    architectureDiagram: z.string().optional(),
    images: z.array(z.string()).optional(),
    video: z
      .object({
        src: z.string(),
        poster: z.string().optional(),
        caption: z.string().optional(),
      })
      .optional(),
    metrics: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
        })
      )
      .optional(),
    role: z.string().optional(),
    publication: z
      .object({
        title: z.string(),
        venue: z.string(),
        datePublished: z.string(),
        pages: z.string().optional(),
        doi: z.string(),
        url: z.string().url(),
        authors: z.array(z.string()).min(1),
        affiliation: z.string().optional(),
      })
      .optional(),
    model: z.enum(['agv']).optional(), // full-width 3D scene on the home page
    caseStudy: z.boolean().default(false),
    sortOrder: z.number().int().optional(),
    partner: z
      .object({
        name: z.string(),
        // The words before the company name at the top of the project page.
        label: z.string().default('Industry project sponsored by'),
        location: z.string().optional(),
        founded: z.number().int().optional(),
        tagline: z.string().optional(),
        url: z.string().url().optional(),
        description: z.string().optional(),
      })
      .optional(),
  }),
});

const experience = defineCollection({
  type: 'content',
  schema: z.object({
    company: z.string(),
    website: z.string().url().optional(),
    role: z.string(),
    period: z.string(),
    location: z.string().optional(),
    summary: z.string(),
    bullets: z.array(z.string()).min(1),
    technologies: z.array(z.string()).min(1),
    sortOrder: z.number().int(),
  }),
});

const patents = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string(),
    venue: z.string(),
    status: z.enum(['Filed', 'Accepted', 'Published', 'Granted']),
    year: z.number().int(),
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        })
      )
      .optional(),
    description: z.string(),
    sortOrder: z.number().int().optional(),
  }),
});

const achievements = defineCollection({
  type: 'data',
  schema: z.object({
    title: z.string(),
    detail: z.string(),
    year: z.string(),
    rank: z.string().optional(),
    sortOrder: z.number().int().optional(),
  }),
});

const writing = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedAt: z.date(),
    readingTime: z.string().optional(),
    tags: z.array(z.string()),
    draft: z.boolean().default(true),
  }),
});

export const collections = {
  projects,
  experience,
  patents,
  achievements,
  writing,
};
