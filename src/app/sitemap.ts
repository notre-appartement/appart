import type { MetadataRoute } from 'next';
import { PAGES_PUBLIQUES, SITE_URL } from '@/config/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES_PUBLIQUES.map(page => ({ url: `${SITE_URL}${page}`, priority: page === '/' ? 1 : 0.3 }));
}
