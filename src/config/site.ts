export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://appart.vercel.app').replace(/\/$/, '');
export const SITE_NOM = 'Notre Appart';
export const SITE_DESCRIPTION =
  'Cherchez votre appartement à plusieurs : annonces, visites, avis de chacun et comparaison au même endroit. Gratuit pour commencer.';

/** Pages visibles sans compte */
export const PAGES_LEGALES = [
  { href: '/mentions-legales', titre: 'Mentions légales' },
  { href: '/confidentialite', titre: 'Confidentialité' },
  { href: '/conditions', titre: 'Conditions d\'utilisation et de vente' },
];
export const PAGES_PUBLIQUES = ['/', '/connexion', ...PAGES_LEGALES.map(p => p.href)];
