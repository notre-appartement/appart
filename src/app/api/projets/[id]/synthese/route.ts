import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { getBestPlan, memberProfileRefs } from '@/lib/project-server';

// Plan et salaire total du projet. Les profils sont privés : seuls ces agrégats
// sont renvoyés, jamais les profils des autres membres.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    const projet = (await adminDb.collection('projets').doc(id).get()).data();
    if (!projet?.membresUids?.includes(user.uid)) {
      return NextResponse.json({ error: 'Projet introuvable' }, { status: 404 });
    }

    const profiles = (await adminDb.getAll(...memberProfileRefs(projet.membresUids))).map(p => p.data());
    return NextResponse.json({
      plan: getBestPlan(profiles),
      totalSalaire: profiles.reduce((sum, p) => sum + (Number(p?.salaireMensuel) || 0), 0),
    });
  } catch (error) {
    console.error('Erreur de synthèse du projet:', error);
    return NextResponse.json({ error: 'Impossible de charger le projet' }, { status: 500 });
  }
}
