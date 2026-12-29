import { NextRequest, NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { getBestPlan, memberProfileRefs } from '@/lib/project-server';
import { SUBSCRIPTION_PLANS } from '@/config/subscription-plans';

// Rejoindre un projet : le code et la limite de membres sont vérifiés ici,
// car les règles Firestore interdisent de lire un projet dont on n'est pas membre.
export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const inviteCode = body?.inviteCode;
  if (typeof inviteCode !== 'string' || !/^[A-Z0-9]{8}$/i.test(inviteCode)) {
    return NextResponse.json({ error: 'Code d\'invitation invalide' }, { status: 400 });
  }

  try {
    const result = await adminDb.runTransaction(async (tx) => {
      const found = await tx.get(
        adminDb.collection('projets').where('inviteCode', '==', inviteCode.toUpperCase()).limit(1)
      );
      if (found.empty) return { error: 'Code d\'invitation invalide', status: 404 };

      const projetDoc = found.docs[0];
      const projet = projetDoc.data();
      const membresUids: string[] = projet.membresUids || [];
      if (projet.archived) return { error: 'Ce projet est archivé', status: 403 };
      if (membresUids.includes(user.uid)) return { projetId: projetDoc.id };

      const profiles = (await tx.getAll(...memberProfileRefs([...membresUids, user.uid]))).map(p => p.data());
      const max = SUBSCRIPTION_PLANS[getBestPlan(profiles)].features.maxMembersPerProject;
      if (max !== -1 && membresUids.length >= max) {
        return { error: `Ce projet a atteint sa limite de ${max} membres`, status: 403 };
      }

      const ownProfile = profiles[profiles.length - 1];
      tx.update(projetDoc.ref, {
        membres: [...(projet.membres || []), {
          uid: user.uid,
          name: ownProfile?.displayName || user.name || user.email || 'Utilisateur',
          email: user.email || '',
          isAdmin: false,
          joinedAt: Timestamp.now(),
        }],
        membresUids: [...membresUids, user.uid],
        updatedAt: Timestamp.now(),
      });
      return { projetId: projetDoc.id };
    });

    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Erreur pour rejoindre un projet:', error);
    return NextResponse.json({ error: 'Impossible de rejoindre le projet' }, { status: 500 });
  }
}
