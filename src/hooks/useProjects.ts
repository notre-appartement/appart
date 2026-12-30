import { useState, useEffect, useMemo } from 'react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where,
  orderBy,
  Timestamp,
  getDoc,
  getDocs
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { apiFetch } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { Projet, ProjetMembre } from '@/types';

// Générer un code d'invitation unique
function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function useProjects() {
  const [tousLesProjets, setProjets] = useState<Projet[]>([]);
  const [chargePour, setChargePour] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { user, displayName, loading: authLoading } = useAuth();
  // Une liste vide ne veut rien dire tant que les projets de cette personne ne sont pas arrivés
  const loading = authLoading || (!!user && chargePour !== user.uid);

  // Un projet archivé est masqué partout, sauf dans la liste des archives
  const projets = useMemo(() => tousLesProjets.filter(p => !p.archived), [tousLesProjets]);
  const projetsArchives = useMemo(() => tousLesProjets.filter(p => p.archived), [tousLesProjets]);

  // Écouter tous les projets et filtrer côté client
  // (nécessaire car array-contains ne fonctionne pas avec des objets complexes)
  useEffect(() => {
    if (!user) {
      setProjets([]);
      setChargePour(null);
      return;
    }

    // Utiliser array-contains sur membresUids pour filtrer côté serveur
    const q = query(
      collection(db, 'projets'),
      where('membresUids', 'array-contains', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const allProjetsData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
            archivedAt: data.archivedAt?.toDate(),
            membres: data.membres?.map((m: any) => ({
              ...m,
              joinedAt: m.joinedAt?.toDate() || new Date(),
            })) || [],
          } as Projet;
        });

        // Le filtrage est maintenant fait côté serveur via membresUids
        setProjets(allProjetsData);
        setChargePour(user.uid);
      },
      (err) => {
        // Ignorer les erreurs "permission-denied" transitoires (causées par React StrictMode en dev)
        if (err.code !== 'permission-denied') {
          console.error('Erreur lors de la récupération des projets:', err);
          setError(err.message);
        }
        setChargePour(user.uid);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Créer un nouveau projet
  const createProjet = async (nom: string, description?: string): Promise<string> => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      const inviteCode = generateInviteCode();
      const membre: ProjetMembre = {
        uid: user.uid,
        name: displayName || user.email || 'Utilisateur',
        email: user.email || '',
        isAdmin: true, // Le créateur est toujours admin
        joinedAt: new Date(),
      };

      const docRef = await addDoc(collection(db, 'projets'), {
        nom,
        description: description || '',
        createurId: user.uid,
        createurName: displayName || user.email,
        membres: [membre],
        // Champs pour les règles Firestore (tableaux simples de UIDs)
        membresUids: [user.uid],
        adminsUids: [user.uid],
        inviteCode,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      return docRef.id;
    } catch (err: any) {
      console.error('Erreur lors de la création du projet:', err);
      throw err;
    }
  };

  // Rejoindre un projet avec un code d'invitation
  const joinProjet = async (inviteCode: string): Promise<string> => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      // Le serveur vérifie le code et la limite de membres
      const { projetId } = await apiFetch<{ projetId: string }>(
        '/api/projets/rejoindre', 'POST', { inviteCode }
      );
      return projetId;
    } catch (err: any) {
      console.error('Erreur lors de la jonction au projet:', err);
      throw err;
    }
  };

  // Récupérer un projet par ID
  const getProjet = async (projetId: string): Promise<Projet | null> => {
    try {
      const docRef = doc(db, 'projets', projetId);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) return null;

      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        membres: data.membres?.map((m: any) => ({
          ...m,
          joinedAt: m.joinedAt?.toDate() || new Date(),
        })) || [],
      } as Projet;
    } catch (err) {
      console.error('Erreur lors de la récupération du projet:', err);
      return null;
    }
  };

  // Mettre à jour un projet
  const updateProjet = async (projetId: string, data: Partial<Projet>) => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      await updateDoc(doc(db, 'projets', projetId), {
        ...data,
        updatedAt: Timestamp.now(),
      });
    } catch (err: any) {
      console.error('Erreur lors de la mise à jour du projet:', err);
      throw err;
    }
  };

  // Supprimer un projet
  const deleteProjet = async (projetId: string) => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      await deleteDoc(doc(db, 'projets', projetId));
    } catch (err: any) {
      console.error('Erreur lors de la suppression du projet:', err);
      throw err;
    }
  };

  // Quitter un projet
  const leaveProjet = async (projetId: string) => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      await apiFetch(`/api/projets/${projetId}/quitter`, 'POST');
    } catch (err: any) {
      console.error('Erreur lors de la sortie du projet:', err);
      throw err;
    }
  };

  // Supprimer un membre (admin uniquement)
  const removeMembre = async (projetId: string, membreUid: string) => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      const projet = await getProjet(projetId);
      if (!projet) throw new Error('Projet introuvable');

      // Vérifier que l'utilisateur est admin
      const currentMembre = projet.membres.find(m => m.uid === user.uid);
      if (!currentMembre?.isAdmin) {
        throw new Error('Seuls les administrateurs peuvent supprimer des membres');
      }

      const newMembres = projet.membres.filter(m => m.uid !== membreUid);
      const newMembresUids = newMembres.map(m => m.uid);
      const newAdminsUids = newMembres.filter(m => m.isAdmin).map(m => m.uid);

      await updateDoc(doc(db, 'projets', projetId), {
        membres: newMembres,
        membresUids: newMembresUids,
        adminsUids: newAdminsUids,
        updatedAt: Timestamp.now(),
      });

      // Le retrait est fait : un échec ici laisse seulement des avis qui ne s'affichent plus
      try {
        const avis = await getDocs(query(
          collection(db, 'avis'),
          where('projectId', '==', projetId),
          where('uid', '==', membreUid)
        ));
        await Promise.all(avis.docs.map(d => deleteDoc(d.ref)));
      } catch (err) {
        console.error('Avis du membre retiré non supprimés:', err);
      }
    } catch (err: any) {
      console.error('Erreur lors de la suppression du membre:', err);
      throw err;
    }
  };

  // Changer le statut admin d'un membre (admin uniquement)
  const toggleAdminStatus = async (projetId: string, membreUid: string) => {
    if (!user) throw new Error('Vous devez être connecté');

    try {
      const projet = await getProjet(projetId);
      if (!projet) throw new Error('Projet introuvable');

      // Vérifier que l'utilisateur est admin
      const currentMembre = projet.membres.find(m => m.uid === user.uid);
      if (!currentMembre?.isAdmin) {
        throw new Error('Seuls les administrateurs peuvent modifier les rôles');
      }

      const newMembres = projet.membres.map(m =>
        m.uid === membreUid ? { ...m, isAdmin: !m.isAdmin } : m
      );
      const newAdminsUids = newMembres.filter(m => m.isAdmin).map(m => m.uid);

      await updateDoc(doc(db, 'projets', projetId), {
        membres: newMembres,
        adminsUids: newAdminsUids,
        updatedAt: Timestamp.now(),
      });
    } catch (err: any) {
      console.error('Erreur lors du changement de rôle:', err);
      throw err;
    }
  };

  return {
    projets,
    projetsArchives,
    loading,
    error,
    createProjet,
    joinProjet,
    getProjet,
    updateProjet,
    deleteProjet,
    leaveProjet,
    removeMembre,
    toggleAdminStatus,
  };
}
