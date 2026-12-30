'use client';

import Link from 'next/link';
import { useAppartements } from '@/hooks/useAppartements';
import { libelleHeure, libelleJour, trierVisites } from '@/lib/visites';

export function ProchainesVisites() {
  const { appartements } = useAppartements();
  const { aVenir, aConfirmer } = trierVisites(appartements);
  if (aVenir.length === 0 && aConfirmer.length === 0) return null;

  const lien = 'text-blue-600 dark:text-blue-400 hover:underline';

  return (
    <section className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 mb-8 transition-colors duration-300">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">📅 Prochaines visites</h2>
        <Link href="/visites" className={`${lien} text-sm`}>Voir l&apos;agenda</Link>
      </div>
      <ul className="space-y-2">
        {aVenir.slice(0, 3).map(appart => (
          <li key={appart.id} className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
            <span className="font-bold text-gray-800 dark:text-white">
              {libelleJour(appart.rendezVous)} à {libelleHeure(appart.rendezVous)}
            </span>
            <br />
            <Link href={`/appartements/${appart.id}`} className={lien}>{appart.titre}</Link>
            <span className="text-gray-600 dark:text-gray-300">, {appart.ville}</span>
          </li>
        ))}
      </ul>
      {aConfirmer.length > 0 && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
          <Link href="/visites" className={lien}>Visites passées à confirmer : {aConfirmer.length}</Link>
        </p>
      )}
    </section>
  );
}
