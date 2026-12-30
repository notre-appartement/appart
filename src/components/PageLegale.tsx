import Link from 'next/link';
import { EDITEUR, EDITEUR_COMPLET } from '@/config/editeur';
import { LiensLegaux } from '@/components/LiensLegaux';

export function PageLegale({ titre, miseAJour, children }: { titre: string; miseAJour: string; children: React.ReactNode }) {
  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link href="/" className="text-blue-600 dark:text-blue-400 hover:underline">← Retour à l&apos;accueil</Link>
      <article className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 md:p-10 text-gray-700 dark:text-gray-200 leading-relaxed break-words">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">{titre}</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Dernière mise à jour : {miseAJour}</p>
        {!EDITEUR_COMPLET && (
          <p className="mb-6 p-4 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-900 dark:bg-yellow-900/30 dark:border-yellow-800 dark:text-yellow-100">
            Page provisoire : les informations sur l&apos;éditeur du site sont en cours d&apos;ajout.
          </p>
        )}
        {children}
      </article>
      <LiensLegaux className="mt-8 text-gray-700 dark:text-gray-300" />
    </div>
  );
}

export function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 space-y-3">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white">{titre}</h2>
      {children}
    </section>
  );
}

export function Liste({ children }: { children: React.ReactNode }) {
  return <ul className="list-disc pl-5 space-y-2">{children}</ul>;
}

/** Information sur l'éditeur, ou une mention visible si elle manque */
export function Info({ champ }: { champ: keyof typeof EDITEUR }) {
  return EDITEUR[champ] ? <>{EDITEUR[champ]}</> : <em>[à compléter]</em>;
}
