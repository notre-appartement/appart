import { DocumentReference, FieldValue, Query, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { adminDb } from '@/lib/firebase-admin';

const TAILLE_LOT = 400; // Firestore accepte 500 écritures par lot
const ANCIEN_MEMBRE = 'Ancien membre';
const COMPTE_SUPPRIME = 'compte-supprime';

async function parLots(refs: DocumentReference[], modification?: Record<string, unknown>) {
  for (let i = 0; i < refs.length; i += TAILLE_LOT) {
    const lot = adminDb.batch();
    refs.slice(i, i + TAILLE_LOT).forEach(ref => (modification ? lot.update(ref, modification) : lot.delete(ref)));
    await lot.commit();
  }
}

const refsDe = async (requete: Query) => (await requete.select().get()).docs.map(d => d.ref);

const supprimerFichiers = (prefix: string) =>
  getStorage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET).deleteFiles({ prefix });

/** Efface un projet et tout son contenu. La fiche du projet part en dernier : un échec peut être relancé. */
async function supprimerProjet(projetId: string) {
  const duProjet = (nom: string) => refsDe(adminDb.collection(nom).where('projectId', '==', projetId));

  const appartements = await duProjet('appartements');
  for (const appartement of appartements) {
    await supprimerFichiers(`appartements/${appartement.id}/`);
    await parLots(await refsDe(adminDb.collection('checklists').where('appartementId', '==', appartement.id)));
  }
  for (const nom of ['avis', 'envies', 'emplacements']) await parLots(await duProjet(nom));
  await parLots(appartements);
  await adminDb.collection('projets').doc(projetId).delete();
}

/**
 * Retire un membre d'un projet, avec ses avis. Le projet est effacé s'il n'y a plus personne.
 * S'il n'y a plus d'admin, le plus ancien membre restant le devient.
 * Renvoie false si cette personne n'est pas membre du projet.
 */
export async function quitterProjet(projetId: string, uid: string): Promise<boolean> {
  const resultat = await adminDb.runTransaction(async (tx) => {
    const ref = adminDb.collection('projets').doc(projetId);
    const projet = (await tx.get(ref)).data();
    if (!projet?.membresUids?.includes(uid)) return 'absent';

    const sans = (uids: string[] = []) => uids.filter(u => u !== uid);
    const membresUids = sans(projet.membresUids);
    if (membresUids.length === 0) {
      // Plus personne ne doit pouvoir rejoindre le projet pendant son effacement
      tx.update(ref, { inviteCode: FieldValue.delete() });
      return 'dernier';
    }

    let membres = (projet.membres || []).filter((m: { uid: string }) => m.uid !== uid);
    let adminsUids = sans(projet.adminsUids);
    if (adminsUids.length === 0) {
      adminsUids = [membresUids[0]];
      membres = membres.map((m: { uid: string }) => (m.uid === membresUids[0] ? { ...m, isAdmin: true } : m));
    }
    tx.update(ref, { membres, membresUids, adminsUids, updatedAt: Timestamp.now() });
    return 'parti';
  });

  if (resultat === 'absent') return false;
  if (resultat === 'dernier') {
    await supprimerProjet(projetId);
  } else {
    // Le départ est fait : un échec ici laisse seulement des avis qui ne s'affichent plus
    try {
      await parLots(await refsDe(adminDb.collection('avis').where('projectId', '==', projetId).where('uid', '==', uid)));
    } catch (error) {
      console.error('Avis non supprimés après un départ:', error);
    }
  }
  return true;
}

/**
 * Efface toutes les données d'une personne, sauf son compte de connexion.
 * Ce qu'elle a ajouté aux projets des autres reste, mais sans son nom.
 */
export async function supprimerDonnees(uid: string) {
  const projets = (await adminDb.collection('projets').where('membresUids', 'array-contains', uid).get()).docs;
  for (const projet of projets) {
    // Envies écrites par d'autres à son nom, sauf si un autre membre porte le même
    const membres: { uid: string; name: string }[] = projet.data().membres || [];
    const nom = membres.find(m => m.uid === uid)?.name;
    if (nom && membres.filter(m => m.name === nom).length === 1) {
      await parLots(
        await refsDe(adminDb.collection('envies').where('projectId', '==', projet.id).where('auteur', '==', nom)),
        { auteur: ANCIEN_MEMBRE }
      );
    }
    await quitterProjet(projet.id, uid);
  }

  // Y compris dans les projets déjà quittés
  await parLots(await refsDe(adminDb.collection('avis').where('uid', '==', uid)));
  const envies = (await adminDb.collection('envies').where('createdBy', '==', uid).get()).docs;
  const commune = (auteur?: string) => auteur?.toLowerCase() === 'partagé';
  await parLots(envies.filter(d => !commune(d.data().auteur)).map(d => d.ref));
  await parLots(envies.filter(d => commune(d.data().auteur)).map(d => d.ref), {
    createdBy: COMPTE_SUPPRIME, auteurNom: ANCIEN_MEMBRE, auteurEmail: '',
  });
  for (const nom of ['appartements', 'emplacements']) {
    await parLots(await refsDe(adminDb.collection(nom).where('createdBy', '==', uid)), {
      createdBy: COMPTE_SUPPRIME, createdByName: ANCIEN_MEMBRE,
    });
  }
  await parLots(await refsDe(adminDb.collection('projets').where('createurId', '==', uid)), {
    createurId: COMPTE_SUPPRIME, createurName: ANCIEN_MEMBRE,
  });

  await supprimerFichiers(`profiles/${uid}/`);
  await adminDb.collection('profiles').doc(uid).delete();
}
