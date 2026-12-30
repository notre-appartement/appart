import type { Avis, ChoixAvis } from '@/types';

export const COMMENTAIRE_MAX = 500; // Comme dans firestore.rules

export const CHOIX_AVIS: Record<ChoixAvis, { emoji: string; label: string }> = {
  oui: { emoji: '👍', label: "J'aime" },
  peut_etre: { emoji: '🤔', label: "J'hésite" },
  non: { emoji: '👎', label: "J'aime pas" },
};

export const idAvis = (appartementId: string, uid: string) => `${appartementId}_${uid}`;

/** Bilan des avis d'un appartement. Ceux des anciens membres du projet sont ignorés. */
export function resumerAvis(avis: Avis[], appartementId: string, membresUids: string[]) {
  const actuels = avis.filter(a => a.appartementId === appartementId && membresUids.includes(a.uid));
  const compter = (choix: ChoixAvis) => actuels.filter(a => a.choix === choix).length;
  const oui = compter('oui');

  return {
    avis: actuels,
    total: actuels.length,
    oui,
    peut_etre: compter('peut_etre'),
    non: compter('non'),
    /** Tout le monde s'est prononcé et aime. Seul, il n'y a pas d'accord à trouver. */
    unanime: membresUids.length > 1 && oui === membresUids.length,
  };
}
