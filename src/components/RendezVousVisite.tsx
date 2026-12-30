'use client';

import { useEffect, useRef, useState } from 'react';
import { FaCalendarAlt } from 'react-icons/fa';
import toast from 'react-hot-toast';
import type { Appartement } from '@/types';
import { libelleHeure, libelleJour, trierVisites, versChampDate } from '@/lib/visites';
import { BoutonsCalendrier } from '@/components/BoutonsCalendrier';

interface Props {
  appartement: Appartement;
  /** Enregistre les changements ; rejette en cas d'échec */
  enregistrer: (changements: Partial<Appartement>) => Promise<void>;
}

export function RendezVousVisite({ appartement, enregistrer }: Props) {
  const { rendezVous, rendezVousNote } = appartement;
  const [edition, setEdition] = useState(false);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const section = useRef<HTMLElement>(null);

  // La fiche se charge après la navigation : le navigateur ne trouve pas l'ancre tout seul
  useEffect(() => {
    if (window.location.hash !== '#rendez-vous') return;
    section.current?.scrollIntoView({ block: 'center' });
    if (!rendezVous) setEdition(true);
    // Seulement à l'ouverture de la fiche
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const passe = trierVisites([appartement]).aConfirmer.length > 0;

  const ouvrir = () => {
    setDate(rendezVous ? versChampDate(rendezVous) : '');
    setNote(rendezVousNote || '');
    setEdition(true);
  };

  const sauver = async (changements: Partial<Appartement>, message: string) => {
    setEnvoi(true);
    try {
      await enregistrer(changements);
      setEdition(false);
      toast.success(message);
    } catch {
      toast.error('Le rendez-vous n\'a pas pu être enregistré');
    } finally {
      setEnvoi(false);
    }
  };

  const valider = (e: React.FormEvent) => {
    e.preventDefault();
    const choisie = new Date(date);
    if (Number.isNaN(choisie.getTime())) {
      toast.error('Choisissez une date et une heure');
      return;
    }
    if (choisie < new Date() && choisie.getTime() !== rendezVous?.getTime()) {
      toast.error('Cette date est déjà passée');
      return;
    }
    sauver({ rendezVous: choisie, rendezVousNote: note.trim() }, 'Rendez-vous enregistré');
  };

  const champ = 'w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent';
  const principal = 'bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50';
  const secondaire = 'px-4 py-2 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50';

  return (
    <section ref={section} id="rendez-vous" className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
        <FaCalendarAlt className="text-blue-600 dark:text-blue-400" /> Rendez-vous de visite
      </h2>

      {edition ? (
        <form onSubmit={valider} className="space-y-4">
          <div>
            <label htmlFor="rdv-date" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
              Date et heure
            </label>
            <input id="rdv-date" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} className={champ} required />
          </div>
          <div>
            <label htmlFor="rdv-note" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
              Infos pratiques (facultatif)
            </label>
            <textarea
              id="rdv-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={500}
              className={champ}
              placeholder="Personne à voir, code d'entrée, étage..."
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={envoi} className={principal}>Enregistrer</button>
            <button type="button" disabled={envoi} onClick={() => setEdition(false)} className={secondaire}>Annuler</button>
          </div>
        </form>
      ) : rendezVous ? (
        <>
          <p className="text-lg font-semibold text-gray-800 dark:text-white">
            {libelleJour(rendezVous)} à {libelleHeure(rendezVous)}
          </p>
          {rendezVousNote && (
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line mt-1">{rendezVousNote}</p>
          )}
          {passe && (
            <p className="mt-3 text-sm text-yellow-800 dark:text-yellow-200">Ce rendez-vous est passé. La visite a-t-elle eu lieu ?</p>
          )}
          <div className="flex flex-wrap gap-2 mt-4">
            {passe ? (
              <button
                type="button"
                disabled={envoi}
                className={principal}
                onClick={() => sauver(
                  { visite: true, dateVisite: rendezVous, rendezVous: null, rendezVousNote: '' },
                  'Visite enregistrée. Vous pouvez la noter avec « Modifier ».'
                )}
              >
                Oui, visite faite
              </button>
            ) : (
              <BoutonsCalendrier appartement={{ ...appartement, rendezVous }} />
            )}
            <button type="button" disabled={envoi} onClick={ouvrir} className={secondaire}>
              {passe ? 'Reporter' : 'Modifier'}
            </button>
            <button
              type="button"
              disabled={envoi}
              onClick={() => sauver({ rendezVous: null, rendezVousNote: '' }, 'Rendez-vous annulé')}
              className={secondaire}
            >
              Annuler le rendez-vous
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-gray-600 dark:text-gray-300">Aucun rendez-vous prévu.</p>
          <button type="button" onClick={ouvrir} className={principal}>Planifier une visite</button>
        </div>
      )}
    </section>
  );
}
