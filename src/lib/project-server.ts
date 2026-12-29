import { DocumentData } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { SubscriptionPlan } from '@/config/subscription-plans';

const INACTIVE_STATUSES = ['inactive', 'cancelled', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired'];

/** Références des profils des membres d'un projet */
export function memberProfileRefs(membresUids: string[]) {
  return membresUids.map(uid => adminDb.collection('profiles').doc(uid));
}

/** Meilleur plan actif parmi les membres : tout le projet en bénéficie. */
export function getBestPlan(profiles: (DocumentData | undefined)[]): SubscriptionPlan {
  const plans = profiles
    .map(profile => profile?.subscription)
    .filter(sub => sub && !INACTIVE_STATUSES.includes(sub.status))
    .filter(sub => !(sub.status === 'trial' && sub.trialEndDate && sub.trialEndDate.toDate() < new Date()))
    .map(sub => sub.plan);

  if (plans.includes('pro')) return 'pro';
  if (plans.includes('premium')) return 'premium';
  return 'free';
}
