'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FaHome, FaHeart, FaMapMarkerAlt, FaBuilding, FaUsers, FaChartLine, FaCheck, FaArrowRight } from 'react-icons/fa';
import Link from 'next/link';
import { useProject } from '@/contexts/ProjectContext';
import { useAuth } from '@/contexts/AuthContext';
import { ProchainesVisites } from '@/components/ProchainesVisites';
import { LiensLegaux } from '@/components/LiensLegaux';

export default function Home() {
  const router = useRouter();
  const { currentProject, loading } = useProject();
  const { user, loading: authLoading } = useAuth();

  useEffect(() => {
    // Si pas de projet actif après le chargement, rediriger vers la sélection
    if (!authLoading && user && !loading && !currentProject) {
      router.push('/projets');
    }
  }, [currentProject, loading, router, user, authLoading]);

  // Session terminée : ne plus masquer l'accueil public (voir layout.tsx)
  useEffect(() => {
    if (!authLoading && !user) document.documentElement.classList.remove('deja-connecte');
  }, [authLoading, user]);

  // Sans utilisateur, même en attente de réponse : la page doit être lisible sans JavaScript
  if (!user) {
    return <LandingPage />;
  }

  if (loading || authLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 dark:border-blue-400 mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return null; // La redirection se fait via useEffect
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <ProchainesVisites />

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 mb-8 transition-colors duration-300">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-2">
                🏠 {currentProject.nom}
              </h1>
              {currentProject.description && (
                <p className="text-gray-600 dark:text-gray-300">{currentProject.description}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/parametres-projet"
                className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white text-sm flex items-center gap-2 bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title="Paramètres du projet"
              >
                ⚙️ Paramètres
              </Link>
              <Link
                href="/projets"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm flex items-center gap-2 bg-blue-50 dark:bg-blue-900/30 px-4 py-2 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
              >
                <FaUsers />
                Changer de projet
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
            {currentProject.membres.map((membre, idx) => (
              <div
                key={idx}
                className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium"
              >
                {membre.name}
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Link
              href="/appartements"
              className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 block"
            >
              <FaBuilding className="text-4xl mb-3 mx-auto" />
              <h2 className="text-xl font-bold mb-2">Appartements</h2>
              <p className="text-sm opacity-90">
                Gérer les appartements à visiter et visités
              </p>
            </Link>

            <Link
              href="/envies"
              className="bg-gradient-to-r from-pink-500 to-pink-600 text-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 block"
            >
              <FaHeart className="text-4xl mb-3 mx-auto" />
              <h2 className="text-xl font-bold mb-2">Nos Envies</h2>
              <p className="text-sm opacity-90">
                Définir ce qui est important pour nous
              </p>
            </Link>

            <Link
              href="/emplacements"
              className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 block"
            >
              <FaMapMarkerAlt className="text-4xl mb-3 mx-auto" />
              <h2 className="text-xl font-bold mb-2">Emplacements</h2>
              <p className="text-sm opacity-90">
                Nos lieux préférés et importants
              </p>
            </Link>

            <Link
              href="/carte"
              className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 block"
            >
              <FaHome className="text-4xl mb-3 mx-auto" />
              <h2 className="text-xl font-bold mb-2">Carte Interactive</h2>
              <p className="text-sm opacity-90">
                Visualiser tous les emplacements
              </p>
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 transition-colors duration-300">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <FaChartLine className="text-green-600 dark:text-green-400" />
              Projet Collaboratif
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                <span className="text-gray-700 dark:text-gray-300">👥 Membres actifs</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{currentProject.membres.length}</span>
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300 mt-4">
                <p className="font-medium mb-2">Membres du projet :</p>
                <div className="flex flex-wrap gap-2">
                  {currentProject.membres.map((membre, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-xs"
                    >
                      {membre.name}
                      {membre.isAdmin && ' 👑'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 transition-colors duration-300">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">
              📋 Actions Rapides
            </h3>
            <ul className="space-y-2 text-gray-700 dark:text-gray-300">
              <li className="flex items-start">
                <span className="text-blue-500 dark:text-blue-400 mr-2">→</span>
                <Link href="/appartements/nouveau" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Ajouter un nouvel appartement
                </Link>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 dark:text-blue-400 mr-2">→</span>
                <Link href="/envies" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Définir vos envies et critères
                </Link>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 dark:text-blue-400 mr-2">→</span>
                <Link href="/emplacements/nouveau" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Ajouter un emplacement important
                </Link>
              </li>
              <li className="flex items-start">
                <span className="text-blue-500 dark:text-blue-400 mr-2">→</span>
                <Link href="/parametres-projet" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Gérer le projet et les membres
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// Landing Page pour les utilisateurs non connectés
function LandingPage() {
  const features = [
    {
      icon: FaBuilding,
      title: 'Gestion des Appartements',
      description: 'Organisez vos visites, comparez les appartements et gardez une trace de vos favoris.',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: FaHeart,
      title: 'Vos Envies',
      description: 'Définissez vos critères importants et partagez vos envies avec votre partenaire.',
      color: 'from-pink-500 to-pink-600',
    },
    {
      icon: FaMapMarkerAlt,
      title: 'Emplacements',
      description: 'Marquez vos lieux préférés et visualisez-les sur une carte interactive.',
      color: 'from-green-500 to-green-600',
    },
    {
      icon: FaUsers,
      title: 'Collaboration',
      description: 'Travaillez ensemble sur votre recherche d\'appartement en temps réel.',
      color: 'from-purple-500 to-purple-600',
    },
  ];

  return (
    <div className="accueil-public min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 text-white">
        <div className="container mx-auto px-4 py-20 md:py-32 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-6">
              <FaHome className="text-4xl" />
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6">
              Notre Appart
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100 dark:text-gray-300">
              L'application collaborative pour trouver votre appartement idéal ensemble
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/connexion"
                className="bg-white text-blue-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-blue-50 transition-all transform hover:scale-105 shadow-xl flex items-center gap-2"
              >
                Commencer maintenant
                <FaArrowRight />
              </Link>
              <Link
                href="#fonctionnalites"
                className="bg-white/10 backdrop-blur-sm text-white px-8 py-4 rounded-lg font-bold text-lg hover:bg-white/20 transition-all border-2 border-white/30"
              >
                Découvrir les fonctionnalités
              </Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white dark:from-gray-900 to-transparent"></div>
      </section>

      {/* Features Section */}
      <section id="fonctionnalites" className="py-20 bg-white dark:bg-gray-900">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-white mb-4">
              Tout ce dont vous avez besoin
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Une application complète pour organiser votre recherche d'appartement en duo
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-2 border border-gray-200 dark:border-gray-700"
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon className="text-3xl text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Additional Features */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 rounded-2xl p-8 md:p-12">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">
                  ✨ Fonctionnalités principales
                </h3>
                <ul className="space-y-3">
                  {[
                    'Import d\'une annonce par copier-coller',
                    'Avis de chacun sur chaque appartement',
                    'Comparaison côte à côte',
                    'Carte interactive avec géolocalisation',
                    'Agenda et checklist de visite',
                    'Gestion du budget partagé',
                    'Système de projets multiples',
                  ].map((item, index) => (
                    <li key={index} className="flex items-start text-gray-700 dark:text-gray-300">
                      <FaCheck className="text-green-500 dark:text-green-400 mt-1 mr-3 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">
                  🎯 Pourquoi Notre Appart ?
                </h3>
                <ul className="space-y-3">
                  {[
                    'Travaillez ensemble en temps réel',
                    'Synchronisation automatique',
                    'Interface intuitive et moderne',
                    'Accessible sur tous vos appareils',
                    'Sécurisé et privé',
                    'Gratuit pour commencer, sans carte bancaire',
                  ].map((item, index) => (
                    <li key={index} className="flex items-start text-gray-700 dark:text-gray-300">
                      <FaCheck className="text-blue-500 dark:text-blue-400 mt-1 mr-3 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="py-20 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 dark:from-gray-800 dark:via-gray-700 dark:to-gray-900 text-white">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Prêt à commencer ?
            </h2>
            <p className="text-xl mb-8 text-blue-100 dark:text-gray-300">
              Connectez-vous pour accéder à votre espace collaboratif et commencer votre recherche d'appartement
            </p>
            <Link
              href="/connexion"
              className="inline-flex items-center gap-2 bg-white text-blue-600 px-8 py-4 rounded-lg font-bold text-lg hover:bg-blue-50 transition-all transform hover:scale-105 shadow-xl"
            >
              Se connecter
              <FaArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 dark:bg-black text-gray-300 py-12">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <FaHome className="text-2xl text-blue-400" />
            <span className="text-2xl font-bold text-white">Notre Appart</span>
          </div>
          <p className="text-gray-400 mb-4">
            L'application collaborative pour trouver votre appartement idéal
          </p>
          <LiensLegaux className="mb-4" />
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} Notre Appart. Tous droits réservés.
          </p>
        </div>
      </footer>
    </div>
  );
}
