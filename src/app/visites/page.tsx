'use client';

import Link from 'next/link';
import { FaCalendarAlt, FaMapMarkerAlt } from 'react-icons/fa';
import { useAppartements } from '@/hooks/useAppartements';
import { useProject } from '@/contexts/ProjectContext';
import { BoutonsCalendrier } from '@/components/BoutonsCalendrier';
import { SkeletonList } from '@/components/SkeletonLoader';
import { libelleHeure, libelleJour, trierVisites } from '@/lib/visites';
import type { Appartement } from '@/types';

const carte = 'bg-white dark:bg-gray-800 rounded-lg shadow-lg p-5';
const lien = 'text-blue-600 dark:text-blue-400 hover:underline';

function Lieu({ appart }: { appart: Appartement }) {
  return (
    <p className="text-sm text-gray-600 dark:text-gray-300 flex items-center gap-1">
      <FaMapMarkerAlt className="flex-shrink-0" />
      {[appart.adresse, `${appart.codePostal} ${appart.ville}`].filter(Boolean).join(', ')}
    </p>
  );
}

export default function VisitesPage() {
  const { currentProject, loading: projectLoading } = useProject();
  const { appartements, loading } = useAppartements();

  if (projectLoading || (currentProject && loading)) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <SkeletonList count={3} />
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl text-center">
        <p className="text-gray-700 dark:text-gray-200">Aucun projet actif</p>
        <Link href="/projets" className={`${lien} mt-4 inline-block`}>Choisir un projet</Link>
      </div>
    );
  }

  const { aVenir, aConfirmer, aPlanifier } = trierVisites(appartements);

  // Déjà triées : les visites d'un même jour se suivent
  const jours: { libelle: string; visites: typeof aVenir }[] = [];
  for (const visite of aVenir) {
    const libelle = libelleJour(visite.rendezVous);
    const dernier = jours.at(-1);
    if (dernier?.libelle === libelle) dernier.visites.push(visite);
    else jours.push({ libelle, visites: [visite] });
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-3">
        <FaCalendarAlt className="text-blue-600 dark:text-blue-400" /> Agenda des visites
      </h1>

      {aConfirmer.length > 0 && (
        <section className="mb-8 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-5">
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-3">Ces visites ont-elles eu lieu ?</h2>
          <ul className="space-y-2">
            {aConfirmer.map(appart => (
              <li key={appart.id} className="text-gray-700 dark:text-gray-200">
                <Link href={`/appartements/${appart.id}#rendez-vous`} className={lien}>{appart.titre}</Link>
                {' '}: {libelleJour(appart.rendezVous).toLowerCase()} à {libelleHeure(appart.rendezVous)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {jours.length === 0 ? (
        <p className={`${carte} mb-8 text-gray-600 dark:text-gray-300`}>
          Aucune visite prévue. Planifiez-en une depuis la fiche d&apos;un appartement.
        </p>
      ) : (
        jours.map(({ libelle, visites }) => (
          <section key={libelle} className="mb-8">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-3">{libelle}</h2>
            <ul className="space-y-3">
              {visites.map(appart => (
                <li key={appart.id} className={`${carte} flex gap-4`}>
                  <span className="text-xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                    {libelleHeure(appart.rendezVous)}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1">
                    <Link href={`/appartements/${appart.id}`} className="font-bold text-gray-800 dark:text-white hover:underline break-words">
                      {appart.titre}
                    </Link>
                    <Lieu appart={appart} />
                    {appart.contactAgence && (
                      <p className="text-sm text-gray-600 dark:text-gray-300">Contact : {appart.contactAgence}</p>
                    )}
                    {appart.rendezVousNote && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line break-words">{appart.rendezVousNote}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <BoutonsCalendrier appartement={appart} />
                      <Link href={`/appartements/${appart.id}/checklist`} className={`${lien} text-sm px-2 py-2`}>Checklist</Link>
                      <Link href={`/appartements/${appart.id}#rendez-vous`} className={`${lien} text-sm px-2 py-2`}>Modifier</Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {aPlanifier.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-3">À planifier ({aPlanifier.length})</h2>
          <ul className="space-y-2">
            {aPlanifier.map(appart => (
              <li key={appart.id} className={`${carte} flex flex-wrap items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="font-medium text-gray-800 dark:text-white break-words">{appart.titre}</p>
                  <Lieu appart={appart} />
                </div>
                <Link href={`/appartements/${appart.id}#rendez-vous`} className={`${lien} text-sm`}>Planifier</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
