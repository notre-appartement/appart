import Stripe from 'stripe';
import { adminDb } from '@/lib/firebase-admin';
import { statutActif } from '@/lib/abonnement';
import type { SubscriptionPlan } from '@/config/subscription-plans';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
});

const PRIX: [string | undefined, SubscriptionPlan][] = [
  [process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM_MONTHLY, 'premium'],
  [process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY, 'pro'],
];

/** Plan vendu à ce tarif, ou undefined si l'application ne le propose pas */
export const planDuPrix = (priceId?: string) => PRIX.find(([prix]) => prix && prix === priceId)?.[1];

const date = (secondes?: number | null) => (secondes ? new Date(secondes * 1000) : null);

/** Abonnement Stripe, ou null s'il n'existe pas (ou plus) */
export async function lireAbonnementStripe(id?: string): Promise<Stripe.Subscription | null> {
  if (!id) return null;
  try {
    return await stripe.subscriptions.retrieve(id);
  } catch (error: any) {
    if (error.code === 'resource_missing') return null;
    throw error;
  }
}

/**
 * Recopie un abonnement Stripe dans le profil de son propriétaire.
 * Sans `remplacer`, un abonnement qui n'est pas celui du profil est ignoré : la fin
 * d'un ancien abonnement ne doit pas couper celui qui l'a remplacé.
 */
export async function enregistrerAbonnement(
  userId: string,
  subscription: Stripe.Subscription,
  { remplacer = false } = {}
) {
  const item = subscription.items.data[0];
  const plan = planDuPrix(item?.price.id);
  const actif = statutActif(subscription.status);
  if (actif && !plan) console.error(`❌ Tarif Stripe inconnu pour ${userId}: ${item?.price.id}`);

  const ref = adminDb.collection('profiles').doc(userId);
  await adminDb.runTransaction(async (tx) => {
    const profil = await tx.get(ref);
    // Compte supprimé : rien à mettre à jour, et Stripe ne doit pas renvoyer l'événement
    if (!profil.exists && !remplacer) return;
    const actuel = profil.data()?.subscription?.stripeSubscriptionId;
    if (actuel && actuel !== subscription.id && !remplacer) return;

    tx.update(ref, {
      'subscription.plan': (actif && plan) || 'free',
      'subscription.status': subscription.status,
      'subscription.stripeSubscriptionId': subscription.id,
      'subscription.stripeCustomerId':
        typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id,
      'subscription.startDate': date(subscription.start_date),
      'subscription.trialEndDate': date(subscription.trial_end),
      // Depuis l'API 2025-03-31, la période est portée par la ligne d'abonnement
      'subscription.currentPeriodEnd': actif ? date(item?.current_period_end) : null,
      'subscription.cancelAtPeriodEnd': subscription.cancel_at_period_end,
      updatedAt: new Date(),
    });
  });
}
