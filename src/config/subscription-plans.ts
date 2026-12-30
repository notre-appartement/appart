/**
 * Configuration des plans d'abonnement
 *
 * Définit les fonctionnalités disponibles pour chaque plan.
 * N'annoncer dans featuresList que ce qui existe réellement dans l'application.
 */

export const SUBSCRIPTION_PLANS = {
  free: {
    id: 'free',
    name: 'Gratuit',
    price: 0,
    interval: null,
    description: 'Pour démarrer votre recherche d\'appartement',
    features: {
      maxProjects: 1,
      maxMembersPerProject: 2,
      maxAppartements: 20,
      maxEmplacements: 10,
      maxEnvies: -1, // Illimité
      analytics: false,
    },
    featuresList: [
      '1 projet actif',
      '2 membres par projet',
      'Maximum 20 appartements',
      'Maximum 10 emplacements',
      'Envies illimitées',
      'Agenda des visites',
      'Avis de chaque membre',
      'Checklist de visite',
      'Carte interactive',
      'Comparaison d\'appartements',
      'Import d\'annonces par copier-coller',
    ]
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    price: 9.99,
    interval: 'month',
    description: 'Pour une recherche à plusieurs, avec statistiques',
    stripeProductId: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRODUCT_ID || '',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID || '',
    features: {
      maxProjects: 3,
      maxMembersPerProject: 20,
      maxAppartements: -1, // Illimité
      maxEmplacements: -1, // Illimité
      maxEnvies: -1, // Illimité
      analytics: true,
    },
    featuresList: [
      '🎯 Tout du plan Gratuit',
      '✨ 3 projets simultanés',
      '👥 Jusqu\'à 20 membres par projet',
      '🏠 Appartements illimités',
      '📍 Emplacements illimités',
      '📊 Statistiques du projet',
      '🎁 Essai gratuit 14 jours',
    ]
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 19.99,
    interval: 'month',
    description: 'Pour mener plusieurs recherches sans limite',
    stripeProductId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRODUCT_ID || '',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID || '',
    features: {
      maxProjects: -1, // Illimité
      maxMembersPerProject: -1, // Illimité
      maxAppartements: -1, // Illimité
      maxEmplacements: -1, // Illimité
      maxEnvies: -1, // Illimité
      analytics: true,
    },
    featuresList: [
      '🚀 Tout du plan Premium',
      '♾️ Projets illimités',
      '👥 Membres illimités',
      '🎁 Essai gratuit 14 jours',
    ]
  }
} as const;

export type SubscriptionPlan = keyof typeof SUBSCRIPTION_PLANS;
export type PlanFeature = keyof typeof SUBSCRIPTION_PLANS.free.features;

/**
 * Obtenir la configuration d'un plan
 */
export function getPlanConfig(plan: SubscriptionPlan) {
  return SUBSCRIPTION_PLANS[plan];
}

/**
 * Obtenir tous les plans disponibles
 */
export function getAllPlans() {
  return Object.values(SUBSCRIPTION_PLANS);
}

/**
 * Obtenir les plans payants uniquement
 */
export function getPaidPlans() {
  return Object.values(SUBSCRIPTION_PLANS).filter(plan => plan.price > 0);
}
