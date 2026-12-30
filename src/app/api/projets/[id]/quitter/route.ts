import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/api-auth';
import { quitterProjet } from '@/lib/suppression-server';

export const maxDuration = 60; // Le départ du dernier membre efface tout le projet

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    if (!(await quitterProjet(id, user.uid))) {
      return NextResponse.json({ error: 'Projet introuvable' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur pour quitter un projet:', error);
    return NextResponse.json({ error: 'Impossible de quitter le projet' }, { status: 500 });
  }
}
