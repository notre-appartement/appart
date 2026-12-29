import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messageErreurAuth } from '../../src/lib/auth-erreurs.ts';

test('même message pour un compte inconnu et un mauvais mot de passe', () => {
  const messages = ['auth/invalid-credential', 'auth/user-not-found', 'auth/wrong-password'].map(code => messageErreurAuth({ code }));
  assert.equal(new Set(messages).size, 1);
});

test('fenêtre Google fermée : rien à afficher', () => {
  assert.equal(messageErreurAuth({ code: 'auth/popup-closed-by-user' }), '');
});

test('erreur inconnue : message générique, sans détail technique', () => {
  for (const erreur of [{ code: 'auth/internal-error' }, new Error('Firebase: détail'), null]) {
    assert.equal(messageErreurAuth(erreur), 'Une erreur est survenue. Réessayez.');
  }
});
