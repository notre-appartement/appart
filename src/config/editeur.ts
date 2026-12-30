/**
 * Identité de l'éditeur, affichée sur les pages légales.
 * À renseigner dans les variables d'environnement (Vercel), jamais ici : le dépôt est public.
 * N'importer ce fichier que depuis des composants serveur.
 */
export const EDITEUR = {
  nom: process.env.EDITEUR_NOM,
  statut: process.env.EDITEUR_STATUT, // Ex : Entrepreneur individuel (EI)
  siren: process.env.EDITEUR_SIREN,
  adresse: process.env.EDITEUR_ADRESSE,
  email: process.env.EDITEUR_EMAIL,
  telephone: process.env.EDITEUR_TELEPHONE,
  mediateur: process.env.EDITEUR_MEDIATEUR, // Nom, adresse et site du médiateur de la consommation
};

export const EDITEUR_COMPLET = Object.values(EDITEUR).every(Boolean);
