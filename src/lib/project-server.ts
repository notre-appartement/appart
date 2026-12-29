import { DocumentData } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { lireAbonnement, planActif } from '@/lib/abonnement';
import { SubscriptionPlan } from '@/config/subscription-plans';

/** Références des profils des membres d'un projet */
export function memberProfileRefs(membresUids: string[]) {
  return membresUids.map(uid => adminDb.collection('profiles').doc(uid));
}

/** Meilleur plan actif parmi les membres : tout le projet en bénéficie. */
export function getBestPlan(profiles: (DocumentData | undefined)[]): SubscriptionPlan {
  const plans = profiles.map(profile => planActif(lireAbonnement(profile?.subscription)));

  if (plans.includes('pro')) return 'pro';
  if (plans.includes('premium')) return 'premium';
  return 'free';
}
