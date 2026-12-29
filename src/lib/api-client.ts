import { auth } from '@/lib/firebase';

/** Appelle une route API avec le token de l'utilisateur ; lève une erreur si elle échoue. */
export async function apiFetch<T>(path: string, method: 'GET' | 'POST' = 'GET', body?: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Vous devez être connecté');

  const response = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `Erreur HTTP ${response.status}`);
  return data as T;
}
