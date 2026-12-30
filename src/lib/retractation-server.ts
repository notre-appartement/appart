import Stripe from 'stripe';
import { adminDb } from '@/lib/firebase-admin';
import { EDITEUR } from '@/config/editeur';
import { SUBSCRIPTION_PLANS } from '@/config/subscription-plans';
import { stripe, enregistrerAbonnement, lireAbonnementStripe, planDuPrix } from '@/lib/stripe-server';
import { finRetractation, jourParis, RecuRetractation } from '@/lib/retractation';

export interface EtatRetractation {
  possible: boolean;
  /** Demande enregistrée, mais dont le remboursement n'a pas abouti */
  enCours: boolean;
  jusquau: string;
  montant: number;
  formule: string;
  reference: string;
  recu: RecuRetractation | null;
}

// La demande est notée dans les métadonnées de l'abonnement, chez Stripe : elle y reste
// après la suppression du compte, et l'éditeur la voit à côté du paiement.
const recuDe = (abonnement: Stripe.Subscription): RecuRetractation => {
  const m = abonnement.metadata;
  return {
    reference: abonnement.id,
    formule: formuleDe(abonnement),
    nom: m.retractation_nom,
    email: m.retractation_email,
    demandeLe: m.retractation_le,
    rembourse: Number(m.retractation_rembourse || 0),
    reste: Number(m.retractation_reste || 0),
    editeur: [EDITEUR.nom, EDITEUR.adresse, EDITEUR.email].filter(Boolean).join(', '),
  };
};

const formuleDe = (abonnement: Stripe.Subscription) => {
  const plan = planDuPrix(abonnement.items.data[0]?.price.id);
  return plan ? SUBSCRIPTION_PLANS[plan].name : 'payante';
};

const facturesPayees = async (id: string) =>
  (await stripe.invoices.list({ subscription: id, status: 'paid', limit: 100, expand: ['data.payments'] })).data;

const totalDe = (factures: Stripe.Invoice[]) => factures.reduce((somme, f) => somme + Math.max(0, f.total), 0);

async function abonnementDe(uid: string) {
  const profil = (await adminDb.collection('profiles').doc(uid).get()).data();
  const abonnement = await lireAbonnementStripe(profil?.subscription?.stripeSubscriptionId);
  return abonnement?.metadata.userId === uid ? abonnement : null;
}

async function decrire(abonnement: Stripe.Subscription): Promise<EtatRetractation> {
  const { retractation_le: demande, retractation_finie: finie } = abonnement.metadata;
  const jusquau = finRetractation(new Date(abonnement.created * 1000));
  return {
    // Une demande faite à temps peut être relancée après la date limite
    possible: !finie && (!!demande || jourParis(new Date()) <= jusquau),
    enCours: !!demande && !finie,
    jusquau,
    montant: finie ? 0 : totalDe(await facturesPayees(abonnement.id)),
    formule: formuleDe(abonnement),
    reference: abonnement.id,
    recu: finie ? recuDe(abonnement) : null,
  };
}

/** Droit de rétractation sur le dernier abonnement, même déjà résilié ; null s'il n'y en a pas */
export async function etatRetractation(uid: string): Promise<EtatRetractation | null> {
  const abonnement = await abonnementDe(uid);
  return abonnement && decrire(abonnement);
}

/** Rembourse ce qui a été payé par carte. Peut être relancé sans rembourser deux fois. */
async function rembourser(factures: Stripe.Invoice[]) {
  let rembourse = 0;
  for (const paiement of factures.flatMap(f => f.payments?.data ?? [])) {
    const ref = paiement.payment.payment_intent;
    const id = typeof ref === 'string' ? ref : ref?.id;
    if (!id || paiement.status !== 'paid') continue;
    try {
      // Sans clé d'idempotence fixe : Stripe rejouerait une erreur pendant 24 h.
      // Sans montant, Stripe rembourse ce qui reste et refuse de dépasser le paiement.
      await stripe.refunds.create({ payment_intent: id, reason: 'requested_by_customer' });
    } catch (error: any) {
      if (error.code !== 'charge_already_refunded') throw error;
    }
    const faits = await stripe.refunds.list({ payment_intent: id, limit: 100 });
    rembourse += faits.data
      .filter(r => !['failed', 'canceled'].includes(r.status ?? ''))
      .reduce((somme, r) => somme + r.amount, 0);
  }
  return rembourse;
}

/** Enregistre la rétractation, arrête l'abonnement et rembourse. Renvoie null si le délai est passé. */
export async function retracter(uid: string, nom: string, email: string): Promise<RecuRetractation | null> {
  let abonnement = await abonnementDe(uid);
  if (!abonnement) return null;
  const etat = await decrire(abonnement);
  if (etat.recu) return etat.recu;
  if (!etat.possible) return null;

  // La date de la demande d'abord : elle compte même si la suite échoue
  if (!etat.enCours) {
    await stripe.subscriptions.update(abonnement.id, {
      metadata: { retractation_le: new Date().toISOString(), retractation_nom: nom, retractation_email: email },
    });
  }
  if (!['canceled', 'incomplete_expired'].includes(abonnement.status)) {
    await stripe.subscriptions.cancel(abonnement.id);
  }
  const impayees = await stripe.invoices.list({ subscription: abonnement.id, status: 'open', limit: 100 });
  for (const facture of impayees.data) await stripe.invoices.voidInvoice(facture.id!);

  const factures = await facturesPayees(abonnement.id);
  const rembourse = await rembourser(factures);
  abonnement = await stripe.subscriptions.update(abonnement.id, {
    metadata: {
      retractation_finie: '1',
      retractation_rembourse: String(rembourse),
      retractation_reste: String(Math.max(0, totalDe(factures) - rembourse)),
    },
  });
  await enregistrerAbonnement(uid, abonnement);
  return recuDe(abonnement);
}
