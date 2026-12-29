const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Email ou mot de passe incorrect',
  'auth/user-not-found': 'Email ou mot de passe incorrect',
  'auth/wrong-password': 'Email ou mot de passe incorrect',
  'auth/invalid-email': 'Adresse email invalide',
  'auth/user-disabled': 'Ce compte a été désactivé',
  'auth/email-already-in-use':
    'Un compte existe déjà avec cette adresse. Connectez-vous, avec Google si vous l\'aviez utilisé.',
  'auth/account-exists-with-different-credential':
    'Un compte existe déjà avec cette adresse. Connectez-vous avec votre mot de passe.',
  'auth/weak-password': 'Mot de passe trop faible : choisissez-en un plus long',
  'auth/password-does-not-meet-requirements': 'Mot de passe trop faible : mélangez lettres, chiffres et symboles',
  'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
  'auth/network-request-failed': 'Connexion internet indisponible. Réessayez.',
  'auth/popup-blocked': 'Votre navigateur a bloqué la fenêtre Google. Autorisez-la puis réessayez.',
  'auth/operation-not-allowed': 'Ce mode de connexion n\'est pas disponible pour le moment',
  // L'utilisateur a fermé la fenêtre Google : ce n'est pas une erreur à afficher
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
};

/** Message en français pour une erreur Firebase Auth. Vide s'il n'y a rien à signaler. */
export function messageErreurAuth(erreur: unknown): string {
  const code = (erreur as { code?: string } | null)?.code ?? '';
  return MESSAGES[code] ?? 'Une erreur est survenue. Réessayez.';
}
