const JOURS = 14;
const FERIES_FIXES = ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'];

/** Jour du calendrier à Paris, au format AAAA-MM-JJ */
export const jourParis = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });

const enTexte = (jour: Date) => jour.toISOString().slice(0, 10);
const plusJours = (jour: Date, n: number) => new Date(jour.getTime() + n * 86400000);

// Dimanche de Pâques (algorithme de Meeus)
function paques(annee: number) {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return new Date(Date.UTC(annee, Math.floor(f / 31) - 1, (f % 31) + 1));
}

function estOuvrable(jour: Date) {
  if ([0, 6].includes(jour.getUTCDay())) return false;
  const texte = enTexte(jour);
  // Lundi de Pâques, Ascension, lundi de Pentecôte
  const mobiles = [1, 39, 50].map(n => enTexte(plusJours(paques(jour.getUTCFullYear()), n)));
  return !FERIES_FIXES.includes(texte.slice(5)) && !mobiles.includes(texte);
}

/**
 * Dernier jour pour se rétracter, inclus (AAAA-MM-JJ) : 14 jours après la souscription,
 * reporté au premier jour ouvrable s'il tombe un week-end ou un jour férié.
 */
export function finRetractation(souscription: Date): string {
  let jour = plusJours(new Date(`${jourParis(souscription)}T00:00:00Z`), JOURS);
  while (!estOuvrable(jour)) jour = plusJours(jour, 1);
  return enTexte(jour);
}

export const euros = (centimes: number) =>
  (centimes / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export interface RecuRetractation {
  reference: string;
  formule: string;
  nom: string;
  email: string;
  demandeLe: string; // Date ISO
  rembourse: number; // Centimes
  reste: number; // Centimes payés avec un avoir, à rembourser par l'éditeur
  editeur: string;
}

export function texteRecu(r: RecuRetractation): string {
  const date = new Date(r.demandeLe);
  const le = date.toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' });
  const heure = date.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris' });
  return [
    'ACCUSÉ DE RÉCEPTION DE RÉTRACTATION',
    '',
    `Déclaration reçue le ${le} à ${heure} (heure de Paris) :`,
    `« Je me rétracte de mon abonnement Notre Appart, formule ${r.formule}. »`,
    '',
    `Nom : ${r.nom}`,
    `Email : ${r.email}`,
    `Référence du contrat : ${r.reference}`,
    `Vendeur : ${r.editeur}`,
    '',
    'L\'abonnement est arrêté : plus rien ne sera prélevé.',
    r.rembourse > 0
      ? `Remboursement demandé sur votre moyen de paiement : ${euros(r.rembourse)}. Il apparaît en général sous 5 à 10 jours.`
      : r.reste > 0 ? '' : 'Aucun paiement n\'avait été effectué : il n\'y a rien à rembourser.',
    r.reste > 0 ? `Reste à vous rembourser par le vendeur, sous 14 jours : ${euros(r.reste)}.` : '',
  ].filter((ligne, i, lignes) => ligne || lignes[i - 1]).join('\n').trimEnd() + '\n';
}
