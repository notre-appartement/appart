import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api-client';
import { useAuth } from '@/contexts/AuthContext';
import { Projet } from '@/types';
import { SUBSCRIPTION_PLANS, SubscriptionPlan } from '@/config/subscription-plans';

/**
 * Hook pour obtenir les limites d'un projet basées sur le meilleur plan des membres
 *
 * Logique : Si au moins un membre a Premium/Pro, tout le projet bénéficie de ces limites
 */
export const useProjectLimits = (projet: Projet | null) => {
  const [projectPlan, setProjectPlan] = useState<SubscriptionPlan>('free');
  const [loading, setLoading] = useState(true);
  const { profile } = useAuth();

  const projectId = projet?.id;
  const membersKey = projet?.membresUids?.join(',');

  useEffect(() => {
    if (!projectId) {
      setProjectPlan('free');
      setLoading(false);
      return;
    }

    let ignore = false;
    setLoading(true);
    // Les profils des autres membres sont privés : le plan est calculé par le serveur
    apiFetch<{ plan: SubscriptionPlan }>(`/api/projets/${projectId}/synthese`)
      .then(data => { if (!ignore) setProjectPlan(data.plan); })
      .catch(err => {
        console.error('Erreur lors du chargement du plan du projet:', err);
        if (!ignore) setProjectPlan('free'); // Par défaut en cas d'erreur
      })
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, [projectId, membersKey, profile?.subscription?.plan]);

  const planConfig = SUBSCRIPTION_PLANS[projectPlan];

  /**
   * Vérifications identiques à useSubscription mais basées sur le plan du projet
   */
  const canCreateProject = (currentProjectCount: number): boolean => {
    const maxProjects = planConfig.features.maxProjects;
    if (maxProjects === -1) return true;
    return currentProjectCount < maxProjects;
  };

  const canAddMember = (currentMemberCount: number): boolean => {
    const maxMembers = planConfig.features.maxMembersPerProject;
    if (maxMembers === -1) return true;
    return currentMemberCount < maxMembers;
  };

  const canAddAppartement = (currentAppartementCount: number): boolean => {
    const maxAppartements = planConfig.features.maxAppartements;
    if (maxAppartements === -1) return true;
    return currentAppartementCount < maxAppartements;
  };

  const canAddEmplacement = (currentEmplacementCount: number): boolean => {
    const maxEmplacements = planConfig.features.maxEmplacements;
    if (maxEmplacements === -1) return true;
    return currentEmplacementCount < maxEmplacements;
  };

  const canAddEnvie = (currentEnvieCount: number): boolean => {
    const maxEnvies = planConfig.features.maxEnvies;
    if (maxEnvies === -1) return true;
    return currentEnvieCount < maxEnvies;
  };

  const hasFeature = (feature: keyof typeof planConfig.features): boolean => {
    return planConfig.features[feature] as boolean;
  };

  const getLimitMessage = (limitType: 'projects' | 'members' | 'appartements' | 'emplacements' | 'envies'): string => {
    const upgradeMessage = projectPlan === 'free'
      ? 'Un membre du projet doit passer à Premium ou Pro pour augmenter les limites !'
      : projectPlan === 'premium'
      ? 'Un membre du projet doit passer à Pro pour des limites illimitées !'
      : 'Limite atteinte.';

    switch (limitType) {
      case 'members':
        return `Limite de ${planConfig.features.maxMembersPerProject} membres atteinte. ${upgradeMessage}`;
      case 'appartements':
        return `Limite de ${planConfig.features.maxAppartements} appartements atteinte. ${upgradeMessage}`;
      case 'emplacements':
        return `Limite de ${planConfig.features.maxEmplacements} emplacements atteinte. ${upgradeMessage}`;
      default:
        return `Limite atteinte. ${upgradeMessage}`;
    }
  };

  return {
    projectPlan,
    planConfig,
    loading,
    canCreateProject,
    canAddMember,
    canAddAppartement,
    canAddEmplacement,
    canAddEnvie,
    hasFeature,
    getLimitMessage,
  };
};
