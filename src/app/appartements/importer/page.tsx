'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useProject } from '@/contexts/ProjectContext';
import { auth } from '@/lib/firebase';
import { FaArrowLeft, FaLink, FaPaste, FaSpinner } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { AnimatedPage } from '@/components/AnimatedCard';
import { CLE_ANNONCE, lireAnnonce, lirePhotos } from '@/lib/annonce';

function lireLien(valeur: string): URL | null {
  try {
    const lien = new URL(valeur.trim());
    return lien.protocol === 'https:' || lien.protocol === 'http:' ? lien : null;
  } catch {
    return null;
  }
}

export default function ImporterAppartementPage() {
  const router = useRouter();
  const { user, displayName } = useAuth();
  const { currentProject } = useProject();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [texte, setTexte] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [bloque, setBloque] = useState(false);
  const zoneTexte = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (bloque) zoneTexte.current?.focus();
  }, [bloque]);

  if (!currentProject) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-gray-600 dark:text-gray-300">Aucun projet actif</p>
          <Link href="/projets" className="text-blue-600 hover:underline mt-4 inline-block dark:text-blue-400">
            Sélectionner un projet
          </Link>
        </div>
      </div>
    );
  }

  const handleCollage = (e: React.FormEvent) => {
    e.preventDefault();

    const lien = url.trim() ? lireLien(url) : null;
    if (url.trim() && !lien) {
      toast.error('Lien de l\'annonce invalide');
      return;
    }

    const annonce = lireAnnonce(texte);
    if (Object.keys(annonce).length === 0) {
      toast.error('Aucune information reconnue. Copiez toute la page de l\'annonce.');
      return;
    }

    sessionStorage.setItem(CLE_ANNONCE, JSON.stringify({
      champs: { ...annonce, ...(lien && { lienAnnonce: lien.href }) },
      photos,
    }));
    router.push('/appartements/nouveau');
  };

  const handleImport = async () => {
    const lien = lireLien(url);
    if (!lien || !/(^|\.)leboncoin\.fr$/.test(lien.hostname)) {
      toast.error('L\'import par lien ne marche qu\'avec LeBonCoin. Pour les autres sites, collez le texte de l\'annonce.');
      return;
    }

    setLoading(true);
    setBloque(false);

    try {
      // Récupérer le token d'authentification
      const token = await user?.getIdToken();
      if (!token) {
        toast.error('Vous devez être connecté pour importer un appartement');
        return;
      }

      let response: Response;
      try {
        response = await fetch('/api/import-appartement', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            url: url.trim(),
            projectId: currentProject.id,
            userId: user?.uid,
            userName: displayName,
          }),
        });
      } catch (fetchError: unknown) {
        const msg = fetchError instanceof Error ? fetchError.message : String(fetchError);
        console.error('Erreur fetch:', msg, fetchError);
        throw new Error(`Erreur réseau: ${msg}. Vérifiez que le serveur Next.js est bien lancé.`);
      }

      let data: any;
      try {
        data = await response.json();
      } catch (jsonError) {
        const text = await response.text();
        console.error('Réponse non-JSON:', response.status, text.slice(0, 200));
        throw new Error(`Erreur serveur (${response.status}): ${text.slice(0, 100)}`);
      }

      if (!response.ok) {
        // LeBonCoin refuse les visites automatisées : passer au copier-coller
        if (data.requiresManualInput) {
          setBloque(true);
          setLoading(false);
          return;
        }
        throw new Error(data.error || `Erreur HTTP ${response.status}`);
      }

      toast.success('✅ Appartement importé avec succès !');

      // Rediriger vers la page de détails de l'appartement
      setTimeout(() => {
        router.push(`/appartements/${data.appartementId}`);
      }, 1500);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Erreur lors de l\'import:', error);
      toast.error(msg || 'Erreur lors de l\'import de l\'appartement');
      setLoading(false);
    }
  };

  return (
    <AnimatedPage className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/appartements"
            className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 mb-6"
          >
            <FaArrowLeft className="mr-2" />
            Retour aux appartements
          </Link>

          <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-3">
            <FaPaste className="text-blue-600 dark:text-blue-400" />
            Importer une annonce
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Collez le texte d'une annonce, quel que soit le site : le formulaire se remplit tout seul
          </p>
        </div>

        {bloque && (
          <div role="alert" className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 text-sm text-yellow-800 dark:text-yellow-200">
            <strong>LeBonCoin a refusé l'import par lien.</strong> Ouvrez l'annonce, copiez son texte et collez-le ci-dessous.
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-700">
          <form onSubmit={handleCollage} className="space-y-4">
            <div>
              <label htmlFor="lien" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Lien de l'annonce (facultatif)
              </label>
              <input
                id="lien"
                type="text"
                inputMode="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="texte" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Texte de l'annonce
              </label>
              <textarea
                id="texte"
                ref={zoneTexte}
                value={texte}
                onChange={(e) => {
                  setTexte(e.target.value);
                  if (!e.target.value) setPhotos([]);
                }}
                onPaste={(e) => setPhotos(lirePhotos(e.clipboardData.getData('text/html')))}
                rows={10}
                aria-describedby="aide-texte"
                placeholder="Collez ici le texte de l'annonce"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              />
              <p id="aide-texte" className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Sur la page de l'annonce, faites Ctrl+A puis Ctrl+C (Cmd sur Mac). Sur téléphone, appuyez longuement
                sur le texte, puis « Tout sélectionner » et « Copier ».
              </p>
              {texte && (
                <p role="status" className="text-sm font-medium text-gray-700 dark:text-gray-200 mt-2">
                  {photos.length > 0
                    ? `Photos trouvées : ${photos.length}. Vous choisirez à l'étape suivante.`
                    : 'Aucune photo trouvée : vous pourrez les ajouter à l\'étape suivante.'}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !texte.trim()}
              className="w-full bg-blue-600 dark:bg-blue-700 text-white py-3 px-6 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <FaPaste />
              Remplir le formulaire
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h2 className="font-semibold text-gray-800 dark:text-white mb-1">Ou essayer avec le lien seul</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
              LeBonCoin uniquement, photos comprises. Compter une vingtaine de secondes. LeBonCoin refuse souvent.
            </p>
            <button
              type="button"
              onClick={handleImport}
              disabled={loading || !url.trim()}
              className="w-full border border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400 py-3 px-6 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <FaSpinner className="animate-spin" />
                  Import en cours...
                </>
              ) : (
                <>
                  <FaLink />
                  Importer depuis LeBonCoin
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
}
