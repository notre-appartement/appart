'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api-client';
import { euros, texteRecu, type RecuRetractation } from '@/lib/retractation';
import type { EtatRetractation } from '@/lib/retractation-server';

const ROUTE = '/api/stripe/retractation';
const CHAMP = 'w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent';

function telecharger(recu: RecuRetractation) {
  const url = URL.createObjectURL(new Blob(['\ufeff', texteRecu(recu)], { type: 'text/plain;charset=utf-8' }));
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `retractation-${recu.demandeLe.slice(0, 10)}.txt`;
  lien.click();
  URL.revokeObjectURL(url);
}

/** Droit de rétractation (article D221-5 du Code de la consommation) : les deux libellés de boutons viennent du texte */
export function Retractation() {
  const { user, profile } = useAuth();
  const abonnementId = profile?.subscription?.stripeSubscriptionId;
  const [etat, setEtat] = useState<EtatRetractation | null>(null);
  const [erreur, setErreur] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [emailEnvoye, setEmailEnvoye] = useState<boolean | null>(null);
  const [champs, setChamps] = useState({ prenom: '', nom: '', email: '' });

  useEffect(() => {
    if (!abonnementId) return;
    apiFetch<{ etat: EtatRetractation | null }>(ROUTE)
      .then(({ etat }) => setEtat(etat))
      .catch(() => setErreur(true));
  }, [abonnementId]);

  const ouvrir = () => {
    setChamps({ prenom: profile?.prenom ?? '', nom: profile?.nom ?? '', email: user?.email ?? '' });
    setOuvert(true);
  };

  const confirmer = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    try {
      const { recu, emailEnvoye } = await apiFetch<{ recu: RecuRetractation; emailEnvoye: boolean }>(ROUTE, 'POST', champs);
      setEmailEnvoye(emailEnvoye);
      setEtat(actuel => actuel && { ...actuel, possible: false, enCours: false, recu });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'La rétractation a échoué');
    } finally {
      setEnvoi(false);
    }
  };

  if (erreur) {
    return (
      <p role="alert" className="max-w-2xl mx-auto mb-12 text-center text-sm text-gray-700 dark:text-gray-200">
        Votre droit de rétractation n&apos;a pas pu être vérifié. Rechargez la page pour réessayer.
      </p>
    );
  }
  if (!etat || (!etat.possible && !etat.recu)) return null;

  return (
    <section className="max-w-2xl mx-auto mb-12 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-gray-700 dark:text-gray-200">
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Droit de rétractation</h2>

      {etat.recu ? (
        <div role="status" className="space-y-3">
          <p className="font-medium text-green-700 dark:text-green-300">Votre rétractation est enregistrée.</p>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm p-4 rounded-lg bg-gray-50 dark:bg-gray-700">{texteRecu(etat.recu)}</pre>
          {emailEnvoye && <p className="text-sm">Une copie vient d&apos;être envoyée à {etat.recu.email}.</p>}
          {emailEnvoye === false && (
            <p className="text-sm font-medium">L&apos;email n&apos;a pas pu partir : téléchargez ce reçu et gardez-le.</p>
          )}
          <button
            type="button"
            onClick={() => telecharger(etat.recu!)}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
          >
            Télécharger le reçu
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4">
            {etat.enCours
              ? 'Votre demande est enregistrée, mais le remboursement n\'a pas abouti. Confirmez à nouveau pour le terminer.'
              : <>Vous pouvez changer d&apos;avis sur la formule {etat.formule} jusqu&apos;au{' '}
                  <strong>{new Date(etat.jusquau).toLocaleDateString('fr-FR', { dateStyle: 'long', timeZone: 'UTC' })}</strong> inclus, sans donner de raison.</>}
            {' '}
            {etat.montant > 0
              ? <>Vous serez remboursé de <strong>{euros(etat.montant)}</strong>.</>
              : 'Vous n\'avez encore rien payé.'}
          </p>
          {!ouvert ? (
            <button
              type="button"
              onClick={ouvrir}
              className="px-4 py-2 rounded-lg border border-gray-400 dark:border-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              Renoncer au contrat ici
            </button>
          ) : (
            <form onSubmit={confirmer} className="space-y-4">
              <p className="text-sm">
                Contrat : abonnement {etat.formule}, référence <span className="break-all">{etat.reference}</span>.
                Il s&apos;arrête dès la confirmation et vous repassez au plan gratuit.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="text-sm font-medium">
                  Prénom
                  <input required maxLength={100} autoComplete="given-name" value={champs.prenom} disabled={envoi}
                    onChange={(e) => setChamps({ ...champs, prenom: e.target.value })} className={`${CHAMP} mt-1`} />
                </label>
                <label className="text-sm font-medium">
                  Nom
                  <input required maxLength={100} autoComplete="family-name" value={champs.nom} disabled={envoi}
                    onChange={(e) => setChamps({ ...champs, nom: e.target.value })} className={`${CHAMP} mt-1`} />
                </label>
              </div>
              <label className="block text-sm font-medium">
                Email pour l&apos;accusé de réception
                <input required type="email" maxLength={254} autoComplete="email" value={champs.email} disabled={envoi}
                  onChange={(e) => setChamps({ ...champs, email: e.target.value })} className={`${CHAMP} mt-1`} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={envoi}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50">
                  {envoi ? 'Traitement...' : 'Confirmer la rétractation'}
                </button>
                <button type="button" disabled={envoi} onClick={() => setOuvert(false)}
                  className="px-4 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50">
                  Retour
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
