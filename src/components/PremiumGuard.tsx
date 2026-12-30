'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaCrown, FaSpinner } from 'react-icons/fa';
import Link from 'next/link';
import MentionEssai from '@/components/MentionEssai';
import { useSubscription } from '@/hooks/useSubscription';
import { useProjectLimits } from '@/hooks/useProjectLimits';
import { useProject } from '@/contexts/ProjectContext';
import { PlanFeature } from '@/config/subscription-plans';

interface PremiumGuardProps {
  feature: PlanFeature;
  children: React.ReactNode;
  redirectTo?: string;
  showMessage?: boolean;
}

/**
 * HOC pour protéger une page entière
 * Redirige vers la page d'abonnement si l'utilisateur n'a pas accès
 */
export default function PremiumGuard({
  feature,
  children,
  redirectTo = '/abonnement',
  showMessage = true
}: PremiumGuardProps) {
  const router = useRouter();
  const { hasFeature, getPlanLabel } = useSubscription();

  const { currentProject, loading: projectLoading } = useProject();
  const { hasFeature: projectHasFeature, loading: limitsLoading } = useProjectLimits(currentProject);

  // L'abonnement d'un membre profite à tout le projet
  const hasAccess = hasFeature(feature) || projectHasFeature(feature);
  const checking = !hasAccess && (projectLoading || limitsLoading);

  useEffect(() => {
    // Rediriger si pas d'accès et showMessage est false
    if (!checking && !hasAccess && !showMessage) {
      router.push(redirectTo);
    }
  }, [checking, hasAccess, showMessage, redirectTo, router]);

  // Afficher un loader pendant la vérification
  if (checking || (!hasAccess && !showMessage)) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FaSpinner className="inline-block animate-spin text-4xl text-blue-600 mb-4 dark:text-blue-400" />
          <p className="text-gray-600 dark:text-gray-300">Vérification de l'abonnement...</p>
        </div>
      </div>
    );
  }

  // Afficher un message d'erreur si pas d'accès
  if (!hasAccess && showMessage) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="premium-guard-surface rounded-2xl p-12 text-center shadow-xl">
            {/* Icône */}
            <div className="premium-guard-icon inline-flex items-center justify-center w-24 h-24 rounded-full mb-6 shadow-xl">
              <FaCrown className="text-5xl text-white" />
            </div>

            {/* Titre */}
            <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-4">
              Accès Premium Requis
            </h1>

            {/* Description */}
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
              Cette page est réservée aux projets dont un membre est Premium ou Pro.
              <br />
              Votre plan actuel : <strong>{getPlanLabel()}</strong>
            </p>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/abonnement"
                className="premium-guard-cta text-white px-8 py-4 rounded-lg font-bold hover:shadow-xl transition-all transform hover:scale-105 shadow-lg"
              >
                Voir les plans Premium
              </Link>
              <button
                onClick={() => router.back()}
                className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 px-8 py-4 rounded-lg font-bold hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Retour
              </button>
            </div>

            {/* Avantages */}
            <div className="premium-guard-divider mt-12 pt-8 border-t">
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Avec Premium, vous débloquez :
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                <div className="premium-guard-card rounded-lg p-4 shadow-sm">
                  <p className="font-semibold text-gray-800 dark:text-white mb-1">📊 Statistiques</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">Loyers, prix au m² et budget de votre projet</p>
                </div>
                <div className="premium-guard-card rounded-lg p-4 shadow-sm">
                  <p className="font-semibold text-gray-800 dark:text-white mb-1">🏠 Sans limite</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">Appartements et emplacements illimités</p>
                </div>
                <div className="premium-guard-card rounded-lg p-4 shadow-sm">
                  <p className="font-semibold text-gray-800 dark:text-white mb-1">👥 À plusieurs</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">3 projets et 20 membres par projet</p>
                </div>
              </div>
            </div>

            {/* Essai gratuit */}
            <MentionEssai className="premium-guard-note text-xs mt-6">
              ✨ Essai gratuit de 14 jours • Sans engagement • Annulation en 1 clic
            </MentionEssai>
          </div>
        </div>
      </div>
    );
  }

  // L'utilisateur a accès, afficher le contenu
  return <>{children}</>;
}
