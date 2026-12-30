import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getStorage } from 'firebase-admin/storage';
import { adminDb } from '@/lib/firebase-admin';
import { authenticate } from '@/lib/api-auth';
import { estUrlHttpsSur, MAX_PHOTOS_ANNONCE, SITES_PHOTOS } from '@/lib/url';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
const TAILLE_MAX = 5 * 1024 * 1024; // Comme dans storage.rules

async function copierPhoto(url: string, appartementId: string): Promise<string | null> {
  try {
    // redirect: 'error' : une redirection pourrait mener hors des sites autorisés
    const reponse = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    const type = reponse.headers.get('content-type')?.split(';')[0].trim() ?? '';
    if (!reponse.ok || !EXTENSIONS[type] || Number(reponse.headers.get('content-length')) > TAILLE_MAX) {
      await reponse.body?.cancel();
      console.warn('Photo refusée:', reponse.status, type);
      return null;
    }

    const contenu = Buffer.from(await reponse.arrayBuffer());
    if (contenu.length === 0 || contenu.length > TAILLE_MAX) return null;

    const jeton = randomUUID();
    const chemin = `appartements/${appartementId}/${Date.now()}-${randomUUID().slice(0, 8)}.${EXTENSIONS[type]}`;
    const bucket = getStorage().bucket(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET);
    await bucket.file(chemin).save(contenu, {
      contentType: type,
      metadata: { metadata: { firebaseStorageDownloadTokens: jeton } },
    });
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(chemin)}?alt=media&token=${jeton}`;
  } catch (erreur) {
    console.warn('Photo non récupérée:', erreur instanceof Error ? erreur.message : erreur);
    return null;
  }
}

// Copie dans notre stockage les photos choisies dans une annonce : le navigateur
// n'a pas le droit de les lire lui-même sur le site d'origine.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  const urls = (await req.json().catch(() => null))?.urls;
  if (
    !Array.isArray(urls) || urls.length === 0 || urls.length > MAX_PHOTOS_ANNONCE ||
    !urls.every(url => estUrlHttpsSur(url, SITES_PHOTOS))
  ) {
    return NextResponse.json({ error: 'Photos invalides' }, { status: 400 });
  }

  try {
    const projectId = (await adminDb.collection('appartements').doc(id).get()).data()?.projectId;
    const projet = projectId && (await adminDb.collection('projets').doc(projectId).get()).data();
    if (!projet?.membresUids?.includes(user.uid)) {
      return NextResponse.json({ error: 'Appartement introuvable' }, { status: 404 });
    }

    const photos = (await Promise.all(urls.map(url => copierPhoto(url, id)))).filter(Boolean);
    return NextResponse.json({ photos });
  } catch (erreur) {
    console.error('Erreur lors de la copie des photos:', erreur);
    return NextResponse.json({ error: 'Impossible de récupérer les photos' }, { status: 500 });
  }
}
