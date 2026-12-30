import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, Timestamp, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useProject } from '@/contexts/ProjectContext';
import { idAvis } from '@/lib/avis';
import type { Avis, ChoixAvis } from '@/types';

/** Avis de tous les membres sur les appartements du projet actif, en temps réel */
export function useAvis() {
  const { user } = useAuth();
  const { currentProject } = useProject();
  const projectId = currentProject?.id;
  const [avis, setAvis] = useState<Avis[]>([]);

  useEffect(() => {
    if (!projectId) {
      setAvis([]);
      return;
    }
    return onSnapshot(
      query(collection(db, 'avis'), where('projectId', '==', projectId)),
      (snapshot) => setAvis(snapshot.docs.map(d => ({
        ...d.data(),
        id: d.id,
        updatedAt: d.data().updatedAt?.toDate() || new Date(),
      }) as Avis)),
      (err) => console.error('Erreur lors de la récupération des avis:', err)
    );
  }, [projectId]);

  const donnerAvis = async (appartementId: string, choix: ChoixAvis, commentaire: string) => {
    if (!user || !projectId) throw new Error('Aucun projet actif');
    await setDoc(doc(db, 'avis', idAvis(appartementId, user.uid)), {
      projectId,
      appartementId,
      uid: user.uid,
      choix,
      commentaire,
      updatedAt: Timestamp.now(),
    });
  };

  const retirerAvis = async (appartementId: string) => {
    if (!user) throw new Error('Vous devez être connecté');
    await deleteDoc(doc(db, 'avis', idAvis(appartementId, user.uid)));
  };

  return { avis, donnerAvis, retirerAvis };
}
