'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import MentionEssai from '@/components/MentionEssai';
import toast from 'react-hot-toast';
import { useProjects } from '@/hooks/useProjects';
import { useProject } from '@/contexts/ProjectContext';
import { useSubscription } from '@/hooks/useSubscription';
import { useProjectDeletion } from '@/hooks/useProjectDeletion';
import { useAuth } from '@/contexts/AuthContext';
import { Projet } from '@/types';
import DeleteProjectModal from '@/components/DeleteProjectModal';
import AuthGuard from '@/components/AuthGuard';
import { FaPlus, FaUsers, FaArrowRight, FaCalendar, FaUserPlus, FaCrown, FaLock, FaArchive, FaTrash, FaUndo } from 'react-icons/fa';
import { SkeletonList } from '@/components/SkeletonLoader';
import { AnimatedGrid, AnimatedGridItem, AnimatedPage } from '@/components/AnimatedCard';

export default function ProjetsPage() {
  const router = useRouter();
  const { projets, projetsArchives, loading, createProjet } = useProjects();
  const { user } = useAuth();
  const { restoreProject } = useProjectDeletion();
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [projetASupprimer, setProjetASupprimer] = useState<Projet | null>(null);
  const { setCurrentProject } = useProject();
  const { canCreateProject, getLimitMessage, planConfig, currentPlan } = useSubscription();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDescription, setNewProjectDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Vérifier si l'utilisateur peut créer un nouveau projet
  const canCreate = canCreateProject(projets.length);

  const handleSelectProject = (projet: any) => {
    setCurrentProject(projet);
    router.push('/');
  };

  const handleRestore = async (projet: Projet) => {
    // Un projet archivé ne compte pas dans la limite : la vérifier à la restauration
    if (!canCreate) {
      toast.error(getLimitMessage('projects'));
      return;
    }
    setRestoringId(projet.id);
    try {
      await restoreProject(projet.id);
      toast.success(`« ${projet.nom} » est restauré`);
    } catch {
      toast.error('Erreur lors de la restauration du projet');
    } finally {
      setRestoringId(null);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreating(true);
    try {
      const projetId = await createProjet(newProjectName, newProjectDescription);
      const newProjet = projets.find(p => p.id === projetId);
      if (newProjet) {
        setCurrentProject(newProjet);
      }
      toast.success('🎉 Projet créé avec succès !');
      router.push('/');
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la création du projet');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded w-96 mx-auto mb-3 animate-pulse"></div>
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-[32rem] mx-auto animate-pulse"></div>
            </div>
            <SkeletonList type="projet" count={3} className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" />
          </div>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <AnimatedPage className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4 md:p-8 transition-colors duration-300">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-800 dark:text-white mb-3">
              🏠 Mes Projets de Recherche
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Sélectionnez un projet existant ou créez-en un nouveau pour collaborer
            </p>
          </div>

          <AnimatedGrid className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {/* Carte Créer un nouveau projet */}
            {!showCreateForm ? (
              canCreate ? (
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="bg-white dark:bg-gray-800 border-2 border-dashed border-blue-300 dark:border-blue-600 rounded-xl p-8 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all group"
                >
                  <div className="text-center">
                    <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-200 dark:group-hover:bg-blue-900 transition-colors">
                      <FaPlus className="text-3xl text-blue-600 dark:text-blue-400" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
                      Nouveau Projet
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      Créez un projet et invitez vos collaborateurs
                    </p>
                  </div>
                </button>
              ) : (
                <div className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-2 border-orange-300 dark:border-orange-600 rounded-xl p-8 relative overflow-hidden">
                  {/* Badge limite */}
                  <div className="absolute top-3 right-3">
                    <FaLock className="text-orange-400 text-xl" />
                  </div>

                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <FaCrown className="text-3xl text-white" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">
                      Limite atteinte
                    </h3>
                    <p className="text-sm text-gray-700 dark:text-gray-200 mb-4">
                      {getLimitMessage('projects')}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mb-4">
                      Vous avez <strong>{projets.length}/{planConfig.features.maxProjects}</strong> projet{projets.length > 1 ? 's' : ''}
                    </p>
                    <Link
                      href="/abonnement"
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-3 rounded-lg font-bold hover:from-yellow-600 hover:to-orange-600 transition-all shadow-lg hover:shadow-xl"
                    >
                      <FaCrown />
                      Passer à {currentPlan === 'free' ? 'Premium' : 'Pro'}
                    </Link>
                    <MentionEssai className="text-xs text-gray-500 dark:text-gray-400 mt-3">
                      ✨ Essai gratuit de 14 jours
                    </MentionEssai>
                  </div>
                </div>
              )
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 border-2 border-blue-500 dark:border-blue-400">
                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Nom du projet *
                    </label>
                    <input
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      placeholder="Ex: Appart Lyon 2026"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-2">
                      Description
                    </label>
                    <textarea
                      value={newProjectDescription}
                      onChange={(e) => setNewProjectDescription(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      rows={3}
                      placeholder="Recherche d'appartement à Lyon..."
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={creating}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 font-medium"
                    >
                      {creating ? 'Création...' : 'Créer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateForm(false);
                        setNewProjectName('');
                        setNewProjectDescription('');
                      }}
                      className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Liste des projets existants */}
            {projets.map((projet) => (
              <AnimatedGridItem
                key={projet.id}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-all border border-gray-100 dark:border-gray-700 cursor-pointer group"
                onClick={() => handleSelectProject(projet)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2 group-hover:text-blue-600 transition-colors dark:group-hover:text-blue-400">
                      {projet.nom}
                    </h3>
                    {projet.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                        {projet.description}
                      </p>
                    )}
                  </div>
                  <FaArrowRight className="text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity dark:text-blue-400" />
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-2">
                    <FaUsers />
                    <span>{projet.membres.length} membre{projet.membres.length > 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FaCalendar />
                    <span>{projet.createdAt.toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    {projet.membres.map((membre, idx) => (
                      <div
                        key={idx}
                        className="px-2 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium"
                      >
                        {membre.name}
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedGridItem>
            ))}
          </AnimatedGrid>

          {/* Projets archivés */}
          {projetsArchives.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8 border border-gray-100 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1 flex items-center gap-2">
                <FaArchive className="text-gray-500 dark:text-gray-400" />
                Projets archivés
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                Ils sont masqués, mais leurs données sont conservées. Seul un admin peut les restaurer ou les supprimer.
              </p>
              <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                {projetsArchives.map((projet) => (
                  <li key={projet.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-800 dark:text-white break-words">{projet.nom}</p>
                      {projet.archivedAt && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Archivé le {projet.archivedAt.toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>
                    {user && projet.adminsUids?.includes(user.uid) && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRestore(projet)}
                          disabled={restoringId !== null}
                          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
                        >
                          <FaUndo />
                          {restoringId === projet.id ? 'Restauration...' : 'Restaurer'}
                        </button>
                        <button
                          onClick={() => setProjetASupprimer(projet)}
                          disabled={restoringId !== null}
                          className="inline-flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50"
                        >
                          <FaTrash />
                          Supprimer
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Rejoindre un projet avec un code */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 max-w-2xl mx-auto border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/50 rounded-full flex items-center justify-center">
                <FaUserPlus className="text-2xl text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                  Rejoindre un projet existant
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Entrez le code d'invitation que vous avez reçu
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push('/rejoindre')}
              className="w-full bg-purple-600 dark:bg-purple-700 text-white py-3 px-6 rounded-lg hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors font-medium"
            >
              Entrer un code d'invitation
            </button>
          </div>
        </div>
      </AnimatedPage>
      {projetASupprimer && (
        <DeleteProjectModal
          projet={projetASupprimer}
          isOpen
          onClose={() => setProjetASupprimer(null)}
          onSuccess={() => {}}
        />
      )}
    </AuthGuard>
  );
}
