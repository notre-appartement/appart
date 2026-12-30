'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { FaCheck, FaCrown, FaRocket, FaArrowLeft, FaSpinner, FaTimes } from 'react-icons/fa';
import AuthGuard from '@/components/AuthGuard';
import { Retractation } from '@/components/Retractation';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api-client';
import { useSubscription } from '@/hooks/useSubscription';
import { SUBSCRIPTION_PLANS, SubscriptionPlan } from '@/config/subscription-plans';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';

export default function AbonnementPage() {
  const searchParams = useSearchParams();
  const { user, profile } = useAuth();
  const { currentPlan, isOnTrial, trialDaysRemaining, canStartTrial } = useSubscription();
  const abonnement = profile?.subscription;
  // En essai, la fin de la période est la date du premier prélèvement
  const echeance = currentPlan !== 'free' ? abonnement?.currentPeriodEnd : undefined;
  const { confirm, Dialog } = useConfirmDialog();
  const [loading, setLoading] = useState<SubscriptionPlan | null>(null);
  const [showCanceledAlert, setShowCanceledAlert] = useState(false);

  useEffect(() => {
    // Afficher un message si l'utilisateur a annulé le paiement
    if (searchParams.get('canceled') === 'true') {
      setShowCanceledAlert(true);
    }
  }, [searchParams]);

  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    if (plan === 'free') {
      // Rétrograder vers le plan gratuit
      if (currentPlan === 'free') {
        toast.error('Vous êtes déjà sur le plan gratuit !');
        return;
      }

      if (!user) {
        toast.error('Vous devez être connecté');
        return;
      }

      // Demander confirmation avant d'annuler
      const confirmed = await confirm({
        title: 'Annuler l\'abonnement',
        message: 'Êtes-vous sûr de vouloir annuler votre abonnement et rétrograder vers le plan gratuit ? Cette action est immédiate et vous perdrez immédiatement l\'accès aux fonctionnalités premium.',
        confirmText: 'Oui, annuler',
        cancelText: 'Non, garder mon abonnement',
        type: 'danger',
      });

      if (!confirmed) {
        return;
      }

      setLoading('free');

      try {
        await apiFetch('/api/stripe/cancel-subscription', 'POST');

        toast.success('✅ Abonnement annulé avec succès ! Vous êtes maintenant sur le plan gratuit.');

        // Recharger la page pour mettre à jour l'état
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (error: any) {
        console.error('Erreur:', error);
        toast.error(`Erreur lors de l'annulation: ${error.message}`);
        setLoading(null);
      }
      return;
    }

    if (!user) {
      toast.error('Vous devez être connecté pour souscrire à un abonnement');
      return;
    }

    setLoading(plan);

    try {
      // Déterminer le Price ID en fonction du plan
      const priceId = plan === 'premium'
        ? process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM_MONTHLY
        : process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY;

      if (!priceId) {
        throw new Error('Price ID Stripe manquant dans la configuration');
      }

      // Créer une session Checkout Stripe
      const { url } = await apiFetch<{ url: string | null }>(
        '/api/stripe/create-checkout-session', 'POST', { priceId }
      );

      if (!url) {
        throw new Error('URL de checkout manquante');
      }

      // Rediriger vers Stripe Checkout (nouvelle méthode)
      window.location.href = url;
    } catch (error: any) {
      console.error('Erreur:', error);
      toast.error(`Erreur lors de la création de la session de paiement: ${error.message}`);
      setLoading(null);
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 py-12 px-4 transition-colors duration-300">
        <div className="container mx-auto max-w-7xl">
          {/* Header */}
          <div className="text-center mb-12">
            <Link
              href="/"
              className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mb-6"
            >
              <FaArrowLeft className="mr-2" />
              Retour au tableau de bord
            </Link>

            <h1 className="text-5xl font-bold text-gray-800 dark:text-white mb-4">
              Choisissez votre plan
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">
              Trouvez l'appartement parfait avec les bons outils
            </p>

            {/* Badge plan actuel */}
            <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 rounded-full px-6 py-3 shadow-lg">
              <span className="text-sm text-gray-600 dark:text-gray-300">Plan actuel :</span>
              <span className="font-bold text-gray-800 dark:text-white">{SUBSCRIPTION_PLANS[currentPlan].name}</span>
              {isOnTrial() && (
                <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full dark:bg-green-900/40 dark:text-green-300">
                  Essai : {trialDaysRemaining()}j restants
                </span>
              )}
            </div>
          </div>

          {echeance && (
            <p className="text-center text-sm text-gray-600 dark:text-gray-300 -mt-8 mb-12">
              {abonnement?.cancelAtPeriodEnd ? 'Votre abonnement se termine le' : 'Prochain prélèvement le'}{' '}
              <strong>{echeance.toLocaleDateString('fr-FR')}</strong>
            </p>
          )}

          {/* Alerte d'annulation */}
          {showCanceledAlert && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-8 rounded-lg max-w-2xl mx-auto dark:bg-yellow-900/30">
              <div className="flex items-start gap-3">
                <FaTimes className="text-yellow-600 mt-1 dark:text-yellow-400" />
                <div className="flex-1">
                  <h3 className="font-bold text-yellow-800 mb-1 dark:text-yellow-200">Paiement annulé</h3>
                  <p className="text-sm text-yellow-700 mb-2 dark:text-yellow-300">
                    Vous avez annulé le processus de paiement. Aucun montant n'a été débité.
                  </p>
                  <button
                    onClick={() => setShowCanceledAlert(false)}
                    className="text-sm text-yellow-800 underline hover:no-underline dark:text-yellow-200"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          )}

          <Retractation />

          {/* Grille des plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {/* Plan Free */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 border-2 border-gray-200 dark:border-gray-700 hover:shadow-xl transition-shadow">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Gratuit</h2>
                <div className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
                  0€
                </div>
                <p className="text-gray-500 dark:text-gray-400 text-sm">Pour toujours</p>
              </div>

              <p className="text-gray-600 dark:text-gray-300 text-center mb-6">
                {SUBSCRIPTION_PLANS.free.description}
              </p>

              <ul className="space-y-3 mb-8">
                {SUBSCRIPTION_PLANS.free.featuresList.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <FaCheck className="text-green-500 mt-1 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-200 text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSelectPlan('free')}
                disabled={currentPlan === 'free' || loading !== null}
                className={`w-full py-3 rounded-lg font-bold transition-all ${
                  currentPlan === 'free'
                    ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                    : loading === 'free'
                    ? 'bg-gray-400 dark:bg-gray-500 text-white cursor-not-allowed'
                    : 'bg-gray-700 dark:bg-gray-600 text-white hover:bg-gray-800 dark:hover:bg-gray-500'
                }`}
              >
                {loading === 'free' ? (
                  <span className="flex items-center justify-center gap-2">
                    <FaSpinner className="animate-spin" />
                    Annulation...
                  </span>
                ) : currentPlan === 'free' ? (
                  'Plan actuel'
                ) : (
                  'Rétrograder vers Gratuit'
                )}
              </button>
            </div>

            {/* Plan Premium */}
            <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-2xl shadow-xl p-8 border-2 border-orange-300 dark:border-orange-600 hover:shadow-2xl transition-shadow relative transform md:scale-105">
              {/* Badge populaire */}
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <span className="bg-gradient-to-r from-yellow-500 to-orange-500 whitespace-nowrap text-white px-6 py-2 rounded-full text-sm font-bold shadow-lg">
                  ⭐ Recommandé
                </span>
              </div>

              <div className="text-center mb-6 mt-2">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full mb-4">
                  <FaCrown className="text-3xl text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Premium</h2>
                <div className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
                  9,99€
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm">par mois</p>
              </div>

              <p className="text-gray-700 dark:text-gray-200 text-center mb-6 font-medium">
                {SUBSCRIPTION_PLANS.premium.description}
              </p>

              <ul className="space-y-3 mb-8">
                {SUBSCRIPTION_PLANS.premium.featuresList.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <FaCheck className="text-orange-500 mt-1 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-200 text-sm font-medium">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSelectPlan('premium')}
                disabled={currentPlan === 'premium' || currentPlan === 'pro' || loading !== null}
                className={`w-full py-4 rounded-lg font-bold transition-all shadow-lg ${
                  currentPlan === 'premium'
                    ? 'bg-gray-300 text-gray-600 dark:text-gray-300 cursor-not-allowed dark:bg-gray-600'
                    : currentPlan === 'pro'
                    ? 'bg-gray-300 text-gray-600 dark:text-gray-300 cursor-not-allowed dark:bg-gray-600'
                    : 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white hover:from-yellow-600 hover:to-orange-600 hover:shadow-xl transform hover:scale-105'
                }`}
              >
                {loading === 'premium' ? (
                  <span className="flex items-center justify-center gap-2">
                    <FaSpinner className="animate-spin" />
                    Chargement...
                  </span>
                ) : currentPlan === 'premium' ? (
                  'Plan actuel'
                ) : currentPlan === 'pro' ? (
                  'Vous avez mieux !'
                ) : (
                  canStartTrial ? 'Commencer l\'essai gratuit' : 'Choisir ce plan'
                )}
              </button>
            </div>

            {/* Plan Pro */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl shadow-lg p-8 border-2 border-purple-300 dark:border-purple-600 hover:shadow-xl transition-shadow">
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4">
                  <FaRocket className="text-3xl text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Pro</h2>
                <div className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
                  19,99€
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm">par mois</p>
              </div>

              <p className="text-gray-700 dark:text-gray-200 text-center mb-6 font-medium">
                {SUBSCRIPTION_PLANS.pro.description}
              </p>

              <ul className="space-y-3 mb-8">
                {SUBSCRIPTION_PLANS.pro.featuresList.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <FaCheck className="text-purple-500 mt-1 flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-200 text-sm font-medium">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSelectPlan('pro')}
                disabled={currentPlan === 'pro' || loading !== null}
                className={`w-full py-4 rounded-lg font-bold transition-all shadow-lg ${
                  currentPlan === 'pro'
                    ? 'bg-gray-300 text-gray-600 dark:text-gray-300 cursor-not-allowed dark:bg-gray-600'
                    : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 hover:shadow-xl transform hover:scale-105'
                }`}
              >
                {loading === 'pro' ? (
                  <span className="flex items-center justify-center gap-2">
                    <FaSpinner className="animate-spin" />
                    Chargement...
                  </span>
                ) : currentPlan === 'pro' ? (
                  'Plan actuel'
                ) : (
                  canStartTrial ? 'Commencer l\'essai gratuit' : 'Choisir ce plan'
                )}
              </button>
            </div>
          </div>

          {/* FAQ / Informations */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-8 max-w-4xl mx-auto">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 text-center">
              Questions fréquentes
            </h3>
            <div className="space-y-6">
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white mb-2">🎁 Comment fonctionne l'essai gratuit ?</h4>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Votre premier abonnement Premium ou Pro commence par 14 jours d'essai gratuit, une seule fois par compte. Une carte bancaire est demandée à l'inscription, mais rien n'est débité pendant l'essai. Sans résiliation avant la fin des 14 jours, l'abonnement démarre automatiquement.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white mb-2">↩️ Puis-je être remboursé si je change d'avis ?</h4>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Oui, pendant 14 jours après la souscription : le bouton « Renoncer au contrat ici », sur cette page, arrête l'abonnement et lance le remboursement complet.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white mb-2">🔄 Puis-je changer de plan ou résilier ?</h4>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Oui, à tout moment depuis cette page. En passant de Premium à Pro, l'ancien abonnement s'arrête et le temps déjà payé est déduit d'une prochaine facture. La résiliation est immédiate : vous repassez aussitôt au plan gratuit.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white mb-2">💳 Quels moyens de paiement acceptez-vous ?</h4>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Nous acceptons toutes les cartes bancaires (Visa, Mastercard, American Express) via notre plateforme de paiement sécurisée Stripe.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-gray-800 dark:text-white mb-2">🔒 Mes données sont-elles sécurisées ?</h4>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Absolument ! Nous utilisons le chiffrement SSL et stockons vos données sur Firebase avec les meilleures pratiques de sécurité. Vos informations de paiement sont gérées par Stripe et ne sont jamais stockées sur nos serveurs.
                </p>
              </div>
            </div>
          </div>

          {/* Note essai gratuit */}
          {canStartTrial && <div className="mt-8 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-200 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-lg p-4 inline-block">
              🎁 <strong>14 jours d'essai gratuit</strong> sur les plans Premium et Pro !
              <br />
              Carte bancaire demandée, aucun débit avant la fin de l'essai.
            </p>
          </div>}
        </div>
        {Dialog}
      </div>
    </AuthGuard>
  );
}
