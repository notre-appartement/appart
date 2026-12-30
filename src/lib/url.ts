/**
 * Vérifie qu'une valeur est une URL https d'un de ces domaines (ou d'un sous-domaine).
 * Compare le nom d'hôte, pas l'URL entière : « https://interne/?leboncoin.fr » est refusé.
 */
export function estUrlHttpsSur(valeur: unknown, domaines: string[]): valeur is string {
  if (typeof valeur !== 'string') return false;
  try {
    const { protocol, hostname, port, username } = new URL(valeur);
    return protocol === 'https:' && !port && !username &&
      domaines.some(d => hostname === d || hostname.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

/** Sites dont on accepte de télécharger les photos d'annonces */
export const SITES_PHOTOS = ['leboncoin.fr', 'seloger.com', 'pap.fr', 'bienici.com', 'logic-immo.com'];

export const MAX_PHOTOS_ANNONCE = 10;
