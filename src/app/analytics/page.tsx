'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import AuthGuard from '@/components/AuthGuard';
import PremiumGuard from '@/components/PremiumGuard';
import { useAppartements } from '@/hooks/useAppartements';
import { useSharedBudget } from '@/hooks/useSharedBudget';
import { useProject } from '@/contexts/ProjectContext';
import { calculerStatistiques } from '@/lib/statistiques';
import { FaChartBar, FaChartLine, FaChartPie, FaTrophy } from 'react-icons/fa';

const MAX_VILLES = 6;

const nombre = (valeur: number, decimales = 0) =>
  valeur.toLocaleString('fr-FR', { maximumFractionDigits: decimales });

export default function AnalyticsPage() {
  return (
    <AuthGuard>
      <PremiumGuard feature="analytics">
        <StatistiquesProjet />
      </PremiumGuard>
    </AuthGuard>
  );
}

function StatistiquesProjet() {
  const { currentProject } = useProject();
  const { appartements, loading } = useAppartements();
  const { budgetLoyerMax } = useSharedBudget();
  const stats = useMemo(
    () => calculerStatistiques(appartements, budgetLoyerMax),
    [appartements, budgetLoyerMax]
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-3">
            <FaChartBar className="analytics-accent-blue" />
            Statistiques du projet
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">
            {currentProject
              ? <>Calculées à partir des appartements enregistrés dans « {currentProject.nom} »</>
              : 'Aucun projet actif'}
          </p>
        </div>

        {loading ? (
          <p className="text-gray-600 dark:text-gray-300">Chargement...</p>
        ) : stats.total === 0 ? (
          <Bloc titre="Pas encore de statistiques">
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {currentProject
                ? 'Ajoutez un premier appartement pour voir apparaître les chiffres de votre recherche.'
                : 'Sélectionnez un projet pour voir ses statistiques.'}
            </p>
            <Link
              href={currentProject ? '/appartements/nouveau' : '/projets'}
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              {currentProject ? 'Ajouter un appartement' : 'Choisir un projet'}
            </Link>
          </Bloc>
        ) : (
          <Contenu stats={stats} budgetLoyerMax={budgetLoyerMax} />
        )}
      </div>
    </div>
  );
}

function Contenu({ stats, budgetLoyerMax }: {
  stats: ReturnType<typeof calculerStatistiques>;
  budgetLoyerMax: number;
}) {
  const villes = stats.villes.slice(0, MAX_VILLES);
  const autresVilles = stats.villes.length - villes.length;
  const maxVille = Math.max(...villes.map(v => v.nb));
  const maxMois = Math.max(1, ...stats.mois.map(m => m.nb));

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Carte
          surface="analytics-surface-blue"
          titre="Appartements"
          icone={<FaChartLine className="text-3xl analytics-accent-blue" />}
          valeur={nombre(stats.total)}
          detail={`${stats.visites} visité${stats.visites > 1 ? 's' : ''} • ${stats.ajoutesCeMois} ajouté${stats.ajoutesCeMois > 1 ? 's' : ''} ce mois-ci`}
        />
        <Carte
          surface="analytics-surface-green"
          titre="Loyer moyen"
          icone={<FaChartPie className="text-3xl analytics-accent-green" />}
          valeur={stats.loyerMoyen === null ? '—' : `${nombre(stats.loyerMoyen)} €`}
          detail={stats.surfaceMoyenne === null
            ? 'Charges comprises'
            : `Charges comprises • ${nombre(stats.surfaceMoyenne)} m² en moyenne`}
        />
        <Carte
          surface="analytics-surface-purple"
          titre="Prix moyen au m²"
          icone={<FaTrophy className="text-3xl analytics-accent-purple" />}
          valeur={stats.prixM2Moyen === null ? '—' : `${nombre(stats.prixM2Moyen, 1)} €/m²`}
          detail="Par mois, charges comprises"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Bloc titre="Appartements ajoutés par mois">
          <ul className="flex items-end gap-3 h-56">
            {stats.mois.map((m, i) => (
              <li key={i} className="flex-1 h-full flex flex-col items-center justify-end">
                <span className="text-sm font-semibold text-gray-800 dark:text-white mb-1">{m.nb}</span>
                <span
                  aria-hidden="true"
                  className="block w-full max-w-10 rounded-t bg-blue-600 dark:bg-blue-500"
                  style={{ height: `${(m.nb / maxMois) * 75}%` }}
                />
                <span className="w-full text-center text-xs text-gray-600 dark:text-gray-300 border-t border-gray-300 dark:border-gray-600 pt-2">
                  {m.label}
                </span>
              </li>
            ))}
          </ul>
        </Bloc>

        <Bloc titre="Répartition par ville">
          <ul className="space-y-4">
            {villes.map(v => (
              <li key={v.ville}>
                <div className="flex justify-between gap-4 text-sm mb-1">
                  <span className="font-medium text-gray-800 dark:text-white truncate">{v.ville}</span>
                  <span className="text-gray-600 dark:text-gray-300 whitespace-nowrap">
                    {v.nb} appart{v.nb > 1 ? 's' : ''}{v.prixM2 !== null && ` • ${nombre(v.prixM2, 1)} €/m²`}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-3 rounded-r bg-blue-600 dark:bg-blue-500"
                  style={{ width: `${(v.nb / maxVille) * 100}%` }}
                />
              </li>
            ))}
          </ul>
          {autresVilles > 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-4">
              et {autresVilles} autre{autresVilles > 1 ? 's' : ''} ville{autresVilles > 1 ? 's' : ''}
            </p>
          )}
        </Bloc>
      </div>

      <div className="mt-8 analytics-surface-insight rounded-xl p-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">À retenir</h2>
        <ul className="space-y-3 text-gray-700 dark:text-gray-200">
          {stats.dansBudget ? (
            <li>
              🎯 <strong>{stats.dansBudget.nb} sur {stats.dansBudget.total}</strong> dans votre budget
              de {nombre(budgetLoyerMax)} € par mois
            </li>
          ) : (
            <li>
              🎯 <Link href="/profil" className="underline">Renseignez votre salaire</Link> pour
              savoir combien d'appartements entrent dans votre budget
            </li>
          )}
          {stats.meilleurPrixM2 && (
            <li>
              💶 Prix au m² le plus bas :{' '}
              <Link href={`/appartements/${stats.meilleurPrixM2.id}`} className="font-semibold underline">
                {stats.meilleurPrixM2.titre}
              </Link>{' '}
              ({nombre(stats.meilleurPrixM2.prixM2, 1)} €/m²)
            </li>
          )}
          {stats.mieuxNote && (
            <li>
              ⭐ Le mieux noté :{' '}
              <Link href={`/appartements/${stats.mieuxNote.id}`} className="font-semibold underline">
                {stats.mieuxNote.titre}
              </Link>{' '}
              ({nombre(stats.mieuxNote.note, 1)}/5)
            </li>
          )}
        </ul>
      </div>
    </>
  );
}

function Carte({ surface, titre, icone, valeur, detail }: {
  surface: string;
  titre: string;
  icone: React.ReactNode;
  valeur: string;
  detail: string;
}) {
  return (
    <div className={`${surface} rounded-xl p-6`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{titre}</h2>
        {icone}
      </div>
      <p className="text-4xl font-bold text-gray-800 dark:text-white mb-2">{valeur}</p>
      <p className="text-sm text-gray-600 dark:text-gray-300">{detail}</p>
    </div>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">{titre}</h2>
      {children}
    </div>
  );
}
