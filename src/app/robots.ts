import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/admin/', '/profil', '/projets', '/parametres-projet', '/appartements', '/emplacements', '/envies', '/visites', '/carte', '/analytics', '/abonnement'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
