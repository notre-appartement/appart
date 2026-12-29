import type { SubscriptionPlan } from '@/config/subscription-plans';

export interface Abonnement {
  plan: SubscriptionPlan;
  /** Statut Stripe. 'trial' et 'cancelled' sont d'anciennes valeurs encore présentes en base. */
  status: string;
  startDate?: Date;
  endDate?: Date;
  trialEndDate?: Date;
  currentPeriodEnd?: Date;
  cancelAtPeriodEnd?: boolean;
  /** Conservé après la résiliation : il indique que l'essai gratuit a déjà servi */
  stripeSubscriptionId?: string;
}

const STATUTS_INACTIFS = ['inactive', 'cancelled', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused'];
const STATUTS_ESSAI = ['trialing', 'trial'];

export const statutActif = (status: string) => !STATUTS_INACTIFS.includes(status);

/** Abonnement tel qu'enregistré dans Firestore (SDK client ou Admin), dates converties */
export function lireAbonnement(data: any): Abonnement | undefined {
  if (!data) return undefined;
  return {
    plan: data.plan,
    status: data.status,
    startDate: data.startDate?.toDate(),
    endDate: data.endDate?.toDate(),
    trialEndDate: data.trialEndDate?.toDate(),
    currentPeriodEnd: data.currentPeriodEnd?.toDate(),
    cancelAtPeriodEnd: data.cancelAtPeriodEnd,
    stripeSubscriptionId: data.stripeSubscriptionId,
  };
}

/** Plan dont l'utilisateur profite réellement, selon le statut de son abonnement */
export function planActif(abonnement?: Abonnement, maintenant = new Date()): SubscriptionPlan {
  if (!abonnement || !statutActif(abonnement.status)) return 'free';
  // 'trial' n'est pas suivi par Stripe : il expire à sa date de fin
  if (abonnement.status === 'trial' && abonnement.trialEndDate && abonnement.trialEndDate < maintenant) return 'free';
  return abonnement.plan || 'free';
}

export function enEssai(abonnement?: Abonnement, maintenant = new Date()): boolean {
  return !!abonnement?.trialEndDate
    && STATUTS_ESSAI.includes(abonnement.status)
    && maintenant < abonnement.trialEndDate;
}

/** L'essai gratuit n'est offert qu'une fois, au premier abonnement du compte */
export const essaiDisponible = (abonnement?: Abonnement) =>
  !abonnement?.stripeSubscriptionId && !abonnement?.trialEndDate;
