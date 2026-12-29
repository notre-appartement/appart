import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { stripe, lireAbonnementStripe } from '@/lib/stripe-server';

export async function POST(req: NextRequest) {
  try {
    const user = await authenticate(req);
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
    }
    const userId = user.uid;

    // Récupérer le profil utilisateur pour obtenir l'ID de l'abonnement Stripe
    const profileDoc = await adminDb.collection('profiles').doc(userId).get();

    if (!profileDoc.exists) {
      return NextResponse.json(
        { error: 'Profil utilisateur introuvable' },
        { status: 404 }
      );
    }

    const profileData = profileDoc.data();
    const stripeSubscriptionId = profileData?.subscription?.stripeSubscriptionId;

    if (!stripeSubscriptionId) {
      return NextResponse.json(
        { error: 'Aucun abonnement actif trouvé' },
        { status: 400 }
      );
    }

    // Annuler l'abonnement Stripe (immédiatement), s'il ne l'est pas déjà
    const abonnement = await lireAbonnementStripe(stripeSubscriptionId);
    if (abonnement && !['canceled', 'incomplete_expired'].includes(abonnement.status)) {
      await stripe.subscriptions.cancel(stripeSubscriptionId);
    }

    // Mettre à jour le profil utilisateur
    await adminDb.collection('profiles').doc(userId).update({
      'subscription.plan': 'free',
      'subscription.status': 'canceled',
      'subscription.cancelAtPeriodEnd': false,
      'subscription.currentPeriodEnd': null,
      updatedAt: new Date(),
    });

    console.log(`✅ Abonnement annulé immédiatement pour ${userId}`);

    return NextResponse.json({
      success: true,
      message: 'Abonnement annulé avec succès'
    });
  } catch (error: any) {
    console.error('Erreur lors de l\'annulation de l\'abonnement:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'annulation de l\'abonnement' },
      { status: 500 }
    );
  }
}
