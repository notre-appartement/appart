import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { authenticate } from '@/lib/api-auth';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover',
});

export async function POST(req: NextRequest) {
  try {
    const user = await authenticate(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    const userId = user.uid;

    // N'accepter que les tarifs proposés par l'application
    const { priceId } = await req.json();
    const allowedPrices = [
      process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM_MONTHLY,
      process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY,
    ];
    if (!priceId || !allowedPrices.includes(priceId)) {
      return NextResponse.json({ error: 'Tarif invalide' }, { status: 400 });
    }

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
      customer_email: user.email,
      metadata: {
        userId,
      },
      subscription_data: {
        metadata: {
          userId,
        },
        trial_period_days: 14, // 14 jours d'essai gratuit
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
