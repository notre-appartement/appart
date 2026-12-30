import { NextRequest, NextResponse } from 'next/server';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    const left = await adminDb.runTransaction(async (tx) => {
      const ref = adminDb.collection('projets').doc(id);
      const projet = (await tx.get(ref)).data();
      if (!projet?.membresUids?.includes(user.uid)) return false;

      const without = (uids: string[] = []) => uids.filter(uid => uid !== user.uid);
      const membresUids = without(projet.membresUids);

      if (membresUids.length === 0) {
        // Dernier membre : supprimer le projet
        tx.delete(ref);
      } else {
        tx.update(ref, {
          membres: (projet.membres || []).filter((m: { uid: string }) => m.uid !== user.uid),
          membresUids,
          adminsUids: without(projet.adminsUids),
          updatedAt: Timestamp.now(),
        });
      }
      return true;
    });

    if (!left) return NextResponse.json({ error: 'Projet introuvable' }, { status: 404 });

    // Le départ est fait : un échec ici laisse seulement des avis qui ne s'affichent plus
    try {
      const avis = await adminDb.collection('avis').where('projectId', '==', id).where('uid', '==', user.uid).get();
      await Promise.all(avis.docs.map(d => d.ref.delete()));
    } catch (error) {
      console.error('Avis non supprimés après un départ:', error);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur pour quitter un projet:', error);
    return NextResponse.json({ error: 'Impossible de quitter le projet' }, { status: 500 });
  }
}
