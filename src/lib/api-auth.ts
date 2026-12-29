import { NextRequest } from 'next/server';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import '@/lib/firebase-admin'; // Initialise l'app Admin

/**
 * Vérifie le token Firebase de la requête.
 * L'identité doit toujours venir d'ici, jamais du corps de la requête.
 * (Avec FIREBASE_AUTH_EMULATOR_HOST, le SDK accepte les tokens de l'émulateur.)
 */
export async function authenticate(req: NextRequest): Promise<DecodedIdToken | null> {
  const header = req.headers.get('Authorization');
  if (!header?.startsWith('Bearer ')) return null;

  try {
    return await getAuth().verifyIdToken(header.slice('Bearer '.length));
  } catch (error: any) {
    console.error('Token Firebase refusé:', error.code || error.message);
    return null;
  }
}
