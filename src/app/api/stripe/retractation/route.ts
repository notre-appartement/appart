import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/lib/api-auth';
import { envoyerEmail } from '@/lib/email-server';
import { texteRecu } from '@/lib/retractation';
import { etatRetractation, retracter } from '@/lib/retractation-server';

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    return NextResponse.json({ etat: await etatRetractation(user.uid) });
  } catch (error) {
    console.error('Erreur de lecture du droit de rétractation:', error);
    return NextResponse.json({ error: 'Impossible de vérifier votre droit de rétractation' }, { status: 500 });
  }
}

const texte = (valeur: unknown, max: number) =>
  typeof valeur === 'string' ? valeur.replace(/\s+/g, ' ').trim().slice(0, max) : '';

export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const prenom = texte(body?.prenom, 100);
  const nom = texte(body?.nom, 100);
  const email = texte(body?.email, 254);
  if (!prenom || !nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Indiquez votre prénom, votre nom et une adresse email valide' }, { status: 400 });
  }

  try {
    const recu = await retracter(user.uid, `${prenom} ${nom}`, email);
    if (!recu) return NextResponse.json({ error: 'Le délai de rétractation est terminé' }, { status: 400 });

    const emailEnvoye = await envoyerEmail(recu.email, 'Accusé de réception de votre rétractation', texteRecu(recu));
    return NextResponse.json({ recu, emailEnvoye });
  } catch (error) {
    console.error('Erreur lors d\'une rétractation:', error);
    return NextResponse.json(
      { error: 'Le remboursement n\'a pas pu se terminer. Réessayez dans quelques minutes, ou écrivez-nous.' },
      { status: 500 }
    );
  }
}
