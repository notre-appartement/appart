import { NextRequest, NextResponse } from 'next/server';
import { getAuth } from 'firebase-admin/auth';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { stripe, lireAbonnementStripe } from '@/lib/stripe-server';
import { supprimerDonnees } from '@/lib/suppression-server';

export const maxDuration = 60;

// Supprime le compte et ses données. Chaque étape peut être rejouée : le compte de
// connexion part en dernier, pour que la personne puisse relancer après un échec.
export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    // L'abonnement d'abord : personne ne doit être débité pour un compte supprimé
    const profil = (await adminDb.collection('profiles').doc(user.uid).get()).data();
    const abonnement = await lireAbonnementStripe(profil?.subscription?.stripeSubscriptionId);
    if (abonnement && !['canceled', 'incomplete_expired'].includes(abonnement.status)) {
      await stripe.subscriptions.cancel(abonnement.id);
    }

    await supprimerDonnees(user.uid);
    await getAuth().deleteUser(user.uid).catch((error) => {
      if (error.code !== 'auth/user-not-found') throw error;
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur lors de la suppression d\'un compte:', error);
    return NextResponse.json(
      { error: 'La suppression n\'a pas pu se terminer. Réessayez dans quelques minutes.' },
      { status: 500 }
    );
  }
}
