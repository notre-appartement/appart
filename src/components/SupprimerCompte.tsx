'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useProjects } from '@/hooks/useProjects';
import { apiFetch } from '@/lib/api-client';

const MOT = 'SUPPRIMER';

export function SupprimerCompte() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { projets } = useProjects();
  const [ouvert, setOuvert] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const effaces = projets.filter(p => p.membresUids.every(uid => uid === user?.uid));

  const supprimer = async () => {
    setEnvoi(true);
    try {
      await apiFetch('/api/compte/supprimer', 'POST');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'La suppression a échoué');
      setEnvoi(false);
      return;
    }
    // Le compte n'existe plus : même si la déconnexion échoue, il faut quitter la page
    await signOut().catch(() => {});
    toast.success('Votre compte et vos données ont été supprimés', { duration: 8000 });
    router.push('/');
  };

  return (
    <section className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 border border-red-200 dark:border-red-800">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Supprimer mon compte</h2>
      <p className="text-gray-600 dark:text-gray-300 mb-4">
        Efface votre compte et vos données. C&apos;est immédiat et définitif.
      </p>

      {!ouvert ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="px-4 py-2 rounded-lg border border-red-600 text-red-700 hover:bg-red-50 dark:border-red-500 dark:text-red-300 dark:hover:bg-red-900/30 transition-colors"
        >
          Supprimer mon compte...
        </button>
      ) : (
        <div className="space-y-4 text-gray-700 dark:text-gray-200">
          <ul className="list-disc pl-5 space-y-1">
            <li>Votre profil, vos avis et vos envies personnelles sont effacés.</li>
            {effaces.length > 0 && (
              <li>
                Vous êtes seul membre de ces projets, ils seront effacés avec tous leurs appartements :{' '}
                <strong>{effaces.map(p => p.nom).join(', ')}</strong>.
              </li>
            )}
            <li>Dans les projets partagés, les appartements et les lieux que vous avez ajoutés restent, sans votre nom.</li>
            <li>
              Un abonnement en cours est arrêté tout de suite, sans remboursement automatique. Si vous avez souscrit il y a
              moins de 14 jours, rétractez-vous d&apos;abord depuis la page{' '}
              <Link href="/abonnement" className="underline">Abonnement</Link>.
            </li>
          </ul>
          <div>
            <label htmlFor="confirmer-suppression" className="block text-sm font-medium mb-2">
              Pour confirmer, tapez <strong>{MOT}</strong>
            </label>
            <input
              id="confirmer-suppression"
              type="text"
              autoComplete="off"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              disabled={envoi}
              className="w-full max-w-xs px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={supprimer}
              disabled={envoi || saisie.trim() !== MOT}
              className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {envoi ? 'Suppression...' : 'Supprimer définitivement'}
            </button>
            <button
              type="button"
              onClick={() => { setOuvert(false); setSaisie(''); }}
              disabled={envoi}
              className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
