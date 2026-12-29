import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enEssai, essaiDisponible, lireAbonnement, planActif } from '../../src/lib/abonnement.ts';

const maintenant = new Date(2026, 1, 15);
const hier = new Date(2026, 1, 14);
const demain = new Date(2026, 1, 16);

test('plan actif selon le statut', () => {
  assert.equal(planActif(undefined), 'free');
  for (const status of ['active', 'trialing', 'past_due']) assert.equal(planActif({ plan: 'pro', status }), 'pro', status);
  for (const status of ['canceled', 'cancelled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused', 'inactive']) {
    assert.equal(planActif({ plan: 'pro', status }), 'free', status);
  }
});

test('ancien statut "trial" : expire à sa date de fin', () => {
  assert.equal(planActif({ plan: 'premium', status: 'trial', trialEndDate: demain }, maintenant), 'premium');
  assert.equal(planActif({ plan: 'premium', status: 'trial', trialEndDate: hier }, maintenant), 'free');
});

test('période d\'essai en cours', () => {
  assert.equal(enEssai({ plan: 'pro', status: 'trialing', trialEndDate: demain }, maintenant), true);
  assert.equal(enEssai({ plan: 'pro', status: 'trialing', trialEndDate: hier }, maintenant), false);
  assert.equal(enEssai({ plan: 'pro', status: 'active', trialEndDate: demain }, maintenant), false);
});

test('essai proposé une seule fois', () => {
  assert.equal(essaiDisponible(undefined), true);
  assert.equal(essaiDisponible({ plan: 'free', status: 'active' }), true);
  assert.equal(essaiDisponible({ plan: 'free', status: 'canceled', stripeSubscriptionId: 'sub_1' }), false);
});

test('conversion des dates Firestore', () => {
  const lu = lireAbonnement({ plan: 'pro', status: 'active', currentPeriodEnd: { toDate: () => demain }, trialEndDate: null });
  assert.equal(lu.currentPeriodEnd, demain);
  assert.equal(lu.trialEndDate, undefined);
  assert.equal(lireAbonnement(undefined), undefined);
});
