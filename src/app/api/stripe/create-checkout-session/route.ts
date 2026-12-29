import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/api-auth';
import { adminDb } from '@/lib/firebase-admin';
import { essaiDisponible, lireAbonnement, statutActif } from '@/lib/abonnement';
import { stripe, lireAbonnementStripe, planDuPrix } from '@/lib/stripe-server';

const JOURS_ESSAI = 14;

export async function POST(req: NextRequest) {
  try {
    const user = await authenticate(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    const userId = user.uid;

    // N'accepter que les tarifs proposés par l'application
    const { priceId } = await req.json();
    if (!planDuPrix(priceId)) {
      return NextResponse.json({ error: 'Tarif invalide' }, { status: 400 });
    }

    const profile = (await adminDb.collection('profiles').doc(userId).get()).data();
    const abonnement = lireAbonnement(profile?.subscription);
    const actuel = await lireAbonnementStripe(abonnement?.stripeSubscriptionId);

    if (actuel && statutActif(actuel.status) && actuel.items.data[0]?.price.id === priceId) {
      return NextResponse.json({ error: 'Vous avez déjà cet abonnement' }, { status: 400 });
    }

    // Un seul essai par compte. Changer de plan pendant l'essai en garde la date de fin,
    // que Stripe n'accepte qu'à plus de 48 h.
    const finEssai = actuel?.status === 'trialing' ? actuel.trial_end : null;
    const dans49h = Date.now() / 1000 + 49 * 3600;
    const essai = essaiDisponible(abonnement)
      ? { trial_period_days: JOURS_ESSAI }
      : finEssai && finEssai > dans49h ? { trial_end: finEssai } : {};

    // Créer une session Checkout Stripe
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/abonnement/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/abonnement?canceled=true`,
      // Garder le même client Stripe, pour que ses avoirs s'appliquent
      ...(actuel
        ? { customer: typeof actuel.customer === 'string' ? actuel.customer : actuel.customer.id }
        : { customer_email: user.email }),
      metadata: {
        userId,
      },
      subscription_data: {
        metadata: {
          userId,
        },
        ...essai,
      },
    });

    // Retourner l'URL de checkout au lieu du sessionId
    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Erreur création session Stripe:', err);
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
