import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { adminDb } from '@/lib/firebase-admin';
import { statutActif } from '@/lib/abonnement';
import { stripe, enregistrerAbonnement, lireAbonnementStripe } from '@/lib/stripe-server';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    console.error('❌ Missing stripe-signature header');
    return NextResponse.json(
      { error: 'Missing stripe-signature header' },
      { status: 400 }
    );
  }

  // Vérifier que le webhook secret est configuré
  if (!webhookSecret) {
    console.error('❌ STRIPE_WEBHOOK_SECRET manquant dans .env.local');
    return NextResponse.json(
      { error: 'Webhook secret not configured' },
      { status: 500 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    console.log(`📥 Webhook reçu: ${event.type} [${event.id}]`);
  } catch (err: any) {
    console.error(`⚠️ Webhook signature verification failed:`, err.message);
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  // Gérer les événements Stripe
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await synchroniser((event.data.object as Stripe.Subscription).id);
        break;

      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed':
        await synchroniser(abonnementDeLaFacture(event.data.object as Stripe.Invoice));
        break;

      // Événements non critiques - on les ignore mais on retourne 200
      case 'customer.created':
      case 'customer.updated':
      case 'payment_method.attached':
      case 'setup_intent.created':
      case 'setup_intent.succeeded':
      case 'invoice.created':
      case 'invoice.finalized':
      case 'invoice.paid':
        console.log(`ℹ️  Événement ignoré (non critique): ${event.type}`);
        return NextResponse.json({ received: true, ignored: true });

      default:
        console.log(`ℹ️  Événement non géré: ${event.type}`);
        return NextResponse.json({ received: true, unhandled: true });
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error(`❌ Erreur traitement webhook [${event.type}]:`, err);
    console.error('Stack:', err.stack);
    return NextResponse.json(
      { error: `Webhook handler failed: ${err.message}`, type: event.type },
      { status: 500 }
    );
  }
}

// Fin du paiement : active l'abonnement et arrête celui qu'il remplace
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const subscriptionId = idDe(session.subscription);
  if (!userId || !subscriptionId) {
    throw new Error('userId ou subscriptionId manquant dans la session');
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const profile = (await adminDb.collection('profiles').doc(userId).get()).data();
  const ancienId = profile?.subscription?.stripeSubscriptionId;

  if (ancienId && ancienId !== subscription.id) {
    // Événement rejoué après coup : ne pas revenir à un abonnement terminé
    if (!statutActif(subscription.status)) return;

    // Arrêter l'ancien abonnement d'abord : en cas d'échec, Stripe renverra l'événement.
    // Le temps déjà payé devient un avoir sur la prochaine facture.
    const ancien = await lireAbonnementStripe(ancienId);
    if (ancien && !['canceled', 'incomplete_expired'].includes(ancien.status)) {
      await stripe.subscriptions.cancel(ancienId, { prorate: true, invoice_now: true });
      console.log(`✅ Ancien abonnement arrêté pour ${userId}`);
    }
  }

  await enregistrerAbonnement(userId, subscription, { remplacer: true });
  console.log(`✅ Abonnement activé pour ${userId}`);
}

// Relit l'abonnement chez Stripe : les événements peuvent arriver dans le désordre
async function synchroniser(subscriptionId?: string) {
  if (!subscriptionId) return;

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const userId = subscription.metadata?.userId;
  if (!userId) return;

  await enregistrerAbonnement(userId, subscription);
  console.log(`✅ Abonnement synchronisé pour ${userId}: ${subscription.status}`);
}

const idDe = (ref?: string | { id: string } | null) => (typeof ref === 'string' ? ref : ref?.id);

// L'emplacement dépend de la version d'API choisie pour le webhook dans Stripe
const abonnementDeLaFacture = (invoice: Stripe.Invoice) =>
  idDe(invoice.parent?.subscription_details?.subscription ?? (invoice as any).subscription);
