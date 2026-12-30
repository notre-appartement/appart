'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { FaGoogle, FaEnvelope, FaLock, FaHome, FaUser } from 'react-icons/fa';
import { useAuth } from '@/contexts/AuthContext';
import { LiensLegaux } from '@/components/LiensLegaux';

type Mode = 'connexion' | 'inscription' | 'oubli';

const TEXTES: Record<Mode, { intro: string; bouton: string; attente: string }> = {
  connexion: { intro: 'Connectez-vous pour accéder à votre espace', bouton: 'Se connecter', attente: 'Connexion...' },
  inscription: { intro: 'Créez votre compte gratuit', bouton: 'Créer mon compte', attente: 'Création...' },
  oubli: { intro: 'Recevez un lien pour choisir un nouveau mot de passe', bouton: 'Envoyer le lien', attente: 'Envoi...' },
};
const LONGUEUR_MIN = 8;

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, user } = useAuth();
  const [mode, setMode] = useState<Mode>('connexion');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const changerMode = (nouveau: Mode) => {
    setMode(nouveau);
    setPassword('');
    setError(null);
    setInfo(null);
  };

  // Rediriger vers "/" après une connexion réussie
  useEffect(() => {
    if (user) {
      router.push('/');
    }
  }, [user, router]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      // La redirection se fera automatiquement via useEffect quand user sera défini
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const adresse = email.trim();
    if (!adresse || (mode !== 'oubli' && !password) || (mode === 'inscription' && !nom.trim())) {
      setError('Veuillez remplir tous les champs');
      return;
    }
    if (mode === 'inscription' && password.length < LONGUEUR_MIN) {
      setError(`Le mot de passe doit contenir au moins ${LONGUEUR_MIN} caractères`);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'oubli') {
        await resetPassword(adresse);
        setInfo(`Si un compte existe pour ${adresse}, un email vient de lui être envoyé. Pensez à vérifier vos spams.`);
        setLoading(false);
      } else if (mode === 'inscription') {
        await signUpWithEmail(nom.trim(), adresse, password);
        toast.success('Compte créé ! Ouvrez l\'email reçu pour vérifier votre adresse.', { duration: 8000 });
      } else {
        await signInWithEmail(adresse, password);
      }
      // La redirection se fera automatiquement via useEffect quand user sera défini
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4 transition-colors duration-300">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 dark:bg-blue-500 rounded-full mb-4">
            <FaHome className="text-3xl text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
            Notre Appart
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {TEXTES[mode].intro}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 transition-colors duration-300">
          {/* Error Message */}
          {error && (
            <div role="alert" className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 dark:border-red-600 rounded">
              <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
            </div>
          )}
          {info && (
            <div role="status" className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border-l-4 border-green-500 dark:border-green-600 rounded">
              <p className="text-green-800 dark:text-green-200 text-sm">{info}</p>
            </div>
          )}

          {/* Google Sign In */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 py-3 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center justify-center space-x-3 font-medium mb-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaGoogle className="text-xl text-red-500 dark:text-red-400" />
            <span>Continuer avec Google</span>
          </button>

          {/* Divider */}
          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">ou</span>
            </div>
          </div>

          {/* Email Sign In Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'inscription' && (
              <div>
                <label htmlFor="nom" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                  Votre nom, visible par les membres de vos projets
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaUser className="text-gray-400" />
                  </div>
                  <input
                    id="nom"
                    type="text"
                    autoComplete="name"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100"
                    placeholder="Camille"
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                Adresse email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaEnvelope className="text-gray-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100"
                  placeholder="votre.email@example.com"
                  disabled={loading}
                />
              </div>
            </div>

            {mode !== 'oubli' && (
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                  Mot de passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FaLock className="text-gray-400" />
                  </div>
                  <input
                    id="password"
                    type="password"
                    autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'}
                    aria-describedby={mode === 'inscription' ? 'aide-mot-de-passe' : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 dark:text-gray-100"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                </div>
                {mode === 'inscription' && (
                  <p id="aide-mot-de-passe" className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Au moins {LONGUEUR_MIN} caractères
                  </p>
                )}
                {mode === 'connexion' && (
                  <button
                    type="button"
                    onClick={() => changerMode('oubli')}
                    className="mt-2 text-sm text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Mot de passe oublié ?
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 dark:bg-blue-500 text-white py-3 px-4 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? TEXTES[mode].attente : TEXTES[mode].bouton}
            </button>
          </form>

          {/* Changer de mode */}
          <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-300">
            {mode === 'connexion' ? 'Pas encore de compte ?' : mode === 'inscription' ? 'Déjà un compte ?' : 'Mot de passe retrouvé ?'}{' '}
            <button
              type="button"
              onClick={() => changerMode(mode === 'connexion' ? 'inscription' : 'connexion')}
              disabled={loading}
              className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {mode === 'connexion' ? 'Créer un compte' : 'Se connecter'}
            </button>
          </p>
        </div>

        <p className="mt-6 mb-2 text-center text-sm text-gray-700 dark:text-gray-300">
          En créant un compte, vous acceptez nos conditions d&apos;utilisation.
        </p>
        <LiensLegaux className="text-gray-700 dark:text-gray-300" />
      </div>
    </div>
  );
}
