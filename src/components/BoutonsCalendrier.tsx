'use client';

import { FaApple, FaGoogle } from 'react-icons/fa';
import type { Appartement } from '@/types';
import { fichierIcs, lienGoogleAgenda } from '@/lib/visites';

export function BoutonsCalendrier({ appartement }: { appartement: Appartement & { rendezVous: Date } }) {
  const telecharger = () => {
    const url = URL.createObjectURL(
      new Blob([fichierIcs(appartement, window.location.origin)], { type: 'text/calendar;charset=utf-8' })
    );
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'visite.ics';
    lien.click();
    // Laisser au navigateur le temps de lire le fichier
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const style = 'inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';

  return (
    <>
      <button
        type="button"
        className={style}
        onClick={() => window.open(lienGoogleAgenda(appartement, window.location.origin), '_blank', 'noopener,noreferrer')}
      >
        <FaGoogle /> Google Agenda
      </button>
      <button type="button" className={style} onClick={telecharger}>
        <FaApple /> iPhone, Outlook
      </button>
    </>
  );
}
