import type { Appartement } from '@/types';

const NB_MOIS = 6;

export interface Statistiques {
  total: number;
  visites: number;
  ajoutesCeMois: number;
  loyerMoyen: number | null;
  surfaceMoyenne: number | null;
  prixM2Moyen: number | null;
  meilleurPrixM2: { id: string; titre: string; prixM2: number } | null;
  mieuxNote: { id: string; titre: string; note: number } | null;
  dansBudget: { nb: number; total: number } | null;
  villes: { ville: string; nb: number; prixM2: number | null }[];
  mois: { label: string; nb: number }[];
}

const moyenne = (valeurs: number[]): number | null =>
  valeurs.length ? valeurs.reduce((a, b) => a + b, 0) / valeurs.length : null;

/** Loyer charges comprises, ou null s'il n'est pas renseigné (cas des imports incomplets) */
const loyerCC = (a: Appartement) => (a.prix > 0 ? a.prix + (a.charges || 0) : null);

const prixM2 = (a: Appartement) => {
  const loyer = loyerCC(a);
  return loyer !== null && a.surface > 0 ? loyer / a.surface : null;
};

const renseignes = (valeurs: (number | null)[]) => valeurs.filter((v): v is number => v !== null);

/**
 * Statistiques d'un projet, calculées uniquement à partir de ses appartements.
 * Une valeur impossible à calculer vaut null : elle ne doit jamais être inventée.
 */
export function calculerStatistiques(
  appartements: Appartement[],
  budgetMax: number,
  maintenant: Date = new Date()
): Statistiques {
  const loyers = renseignes(appartements.map(loyerCC));

  let meilleurPrixM2: Statistiques['meilleurPrixM2'] = null;
  let mieuxNote: Statistiques['mieuxNote'] = null;
  const parVille = new Map<string, { ville: string; appartements: Appartement[] }>();

  for (const a of appartements) {
    const prix = prixM2(a);
    if (prix !== null && (!meilleurPrixM2 || prix < meilleurPrixM2.prixM2)) {
      meilleurPrixM2 = { id: a.id, titre: a.titre, prixM2: prix };
    }
    if (a.noteGlobale && (!mieuxNote || a.noteGlobale > mieuxNote.note)) {
      mieuxNote = { id: a.id, titre: a.titre, note: a.noteGlobale };
    }

    const ville = a.ville?.trim() || 'Non renseignée';
    const cle = ville.toLocaleLowerCase('fr');
    const groupe = parVille.get(cle) ?? { ville, appartements: [] };
    groupe.appartements.push(a);
    parVille.set(cle, groupe);
  }

  const mois = Array.from({ length: NB_MOIS }, (_, i) => {
    const debut = new Date(maintenant.getFullYear(), maintenant.getMonth() - (NB_MOIS - 1 - i), 1);
    return {
      label: debut.toLocaleDateString('fr-FR', { month: 'short' }),
      nb: appartements.filter(a =>
        a.createdAt.getFullYear() === debut.getFullYear() && a.createdAt.getMonth() === debut.getMonth()
      ).length,
    };
  });

  return {
    total: appartements.length,
    visites: appartements.filter(a => a.visite).length,
    ajoutesCeMois: mois[NB_MOIS - 1].nb,
    loyerMoyen: moyenne(loyers),
    surfaceMoyenne: moyenne(appartements.map(a => a.surface).filter(s => s > 0)),
    prixM2Moyen: moyenne(renseignes(appartements.map(prixM2))),
    meilleurPrixM2,
    mieuxNote,
    dansBudget: budgetMax > 0 && loyers.length > 0
      ? { nb: loyers.filter(l => l <= budgetMax).length, total: loyers.length }
      : null,
    villes: Array.from(parVille.values(), g => ({
      ville: g.ville,
      nb: g.appartements.length,
      prixM2: moyenne(renseignes(g.appartements.map(prixM2))),
    })).sort((a, b) => b.nb - a.nb || a.ville.localeCompare(b.ville, 'fr')),
    mois,
  };
}
