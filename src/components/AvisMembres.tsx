'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useProject } from '@/contexts/ProjectContext';
import { useAvis } from '@/hooks/useAvis';
import { CHOIX_AVIS, COMMENTAIRE_MAX, resumerAvis } from '@/lib/avis';
import type { ChoixAvis } from '@/types';

export function AvisMembres({ appartementId }: { appartementId: string }) {
  const { user } = useAuth();
  const { currentProject } = useProject();
  const { avis, donnerAvis, retirerAvis } = useAvis();
  const [commentaire, setCommentaire] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const membres = currentProject?.membres ?? [];
  const bilan = resumerAvis(avis, appartementId, currentProject?.membresUids ?? []);
  const monAvis = bilan.avis.find(a => a.uid === user?.uid);
  const commentaireEnregistre = monAvis?.commentaire ?? '';

  // Reprendre le commentaire enregistré à l'arrivée des données
  useEffect(() => setCommentaire(commentaireEnregistre), [commentaireEnregistre]);

  const executer = async (action: () => Promise<void>, message?: string) => {
    setEnvoi(true);
    try {
      await action();
      if (message) toast.success(message);
    } catch (err) {
      console.error('Avis non enregistré:', err);
      toast.error('Votre avis n\'a pas pu être enregistré');
    } finally {
      setEnvoi(false);
    }
  };

  const autres = membres.filter(m => m.uid !== user?.uid);
  const modifie = commentaire.trim() !== commentaireEnregistre;

  return (
    <section className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4">💬 Avis de chacun</h2>

      {bilan.unanime && (
        <p className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/30 text-green-800 dark:text-green-200 font-medium">
          💚 Il plaît à tout le monde !
        </p>
      )}

      <p id="mon-avis" className="text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">Votre avis</p>
      <div role="group" aria-labelledby="mon-avis" className="flex flex-wrap gap-2">
        {(Object.keys(CHOIX_AVIS) as ChoixAvis[]).map(choix => {
          const choisi = monAvis?.choix === choix;
          return (
            <button
              key={choix}
              type="button"
              aria-pressed={choisi}
              disabled={envoi}
              onClick={() => executer(() => donnerAvis(appartementId, choix, commentaire.trim()))}
              className={`px-4 py-2 rounded-lg border-2 transition-colors disabled:opacity-50 text-gray-800 dark:text-white ${
                choisi
                  ? 'border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/40 font-semibold'
                  : 'border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {CHOIX_AVIS[choix].emoji} {CHOIX_AVIS[choix].label}
            </button>
          );
        })}
      </div>

      {monAvis && (
        <div className="mt-4">
          <label htmlFor="mon-commentaire" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
            Votre commentaire (facultatif)
          </label>
          <textarea
            id="mon-commentaire"
            value={commentaire}
            onChange={(e) => setCommentaire(e.target.value)}
            rows={2}
            maxLength={COMMENTAIRE_MAX}
            placeholder="Ce qui vous plaît ou vous gêne..."
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="flex flex-wrap gap-2 mt-2">
            <button
              type="button"
              disabled={envoi || !modifie}
              onClick={() => executer(() => donnerAvis(appartementId, monAvis.choix, commentaire.trim()), 'Commentaire enregistré')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              Enregistrer le commentaire
            </button>
            <button
              type="button"
              disabled={envoi}
              onClick={() => executer(() => retirerAvis(appartementId), 'Avis retiré')}
              className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Retirer mon avis
            </button>
          </div>
        </div>
      )}

      {autres.length > 0 ? (
        <ul className="mt-6 space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
          {autres.map(membre => {
            const sien = bilan.avis.find(a => a.uid === membre.uid);
            return (
              <li key={membre.uid} className="text-gray-700 dark:text-gray-200">
                <span className="font-medium">{membre.name}</span>
                {' : '}
                {sien ? `${CHOIX_AVIS[sien.choix].emoji} ${CHOIX_AVIS[sien.choix].label}` : (
                  <span className="text-gray-500 dark:text-gray-400">pas encore d&apos;avis</span>
                )}
                {sien?.commentaire && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-line break-words">{sien.commentaire}</p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">
          Invitez les autres membres de votre recherche pour comparer vos avis.
        </p>
      )}
    </section>
  );
}
