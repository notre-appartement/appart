import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api-client';
import { useProject } from '@/contexts/ProjectContext';
import { useAuth } from '@/contexts/AuthContext';

export function useSharedBudget() {
  const [loading, setLoading] = useState(true);
  const [totalSalaire, setTotalSalaire] = useState(0);
  const { currentProject } = useProject();
  const { profile } = useAuth();

  const projectId = currentProject?.id;
  const membersKey = currentProject?.membresUids?.join(',');

  useEffect(() => {
    setTotalSalaire(0);
    if (!projectId) {
      setLoading(false);
      return;
    }

    let ignore = false;
    setLoading(true);
    // Les salaires des autres membres sont privés : le serveur ne renvoie que le total
    apiFetch<{ totalSalaire: number }>(`/api/projets/${projectId}/synthese`)
      .then(data => { if (!ignore) setTotalSalaire(data.totalSalaire); })
      .catch(err => console.error('Erreur lors du calcul du budget partagé:', err))
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, [projectId, membersKey, profile?.salaireMensuel]);

  // Catégorie "Loyer" du profil de l'utilisateur courant, 33 % par défaut
  const loyerMaxPourcentage = profile?.categoriesBudget
    ?.find(c => c.nom.toLowerCase().includes('loyer'))?.pourcentage ?? 33;

  return {
    totalSalaire,
    loyerMaxPourcentage,
    budgetLoyerMax: totalSalaire * (loyerMaxPourcentage / 100),
    loading,
  };
}
