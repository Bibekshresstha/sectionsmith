import type { MetadataRoute } from 'next';
import { SECTIONS } from '@/lib/sections-meta';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/shim`, changeFrequency: 'monthly', priority: 0.6 },
    ...SECTIONS.map((section) => ({
      url: `${SITE_URL}/sections/${section.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
