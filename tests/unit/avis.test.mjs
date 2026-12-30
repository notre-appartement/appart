import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idAvis, resumerAvis } from '../../src/lib/avis.ts';

const avis = (uid, choix, appartementId = 'a') => ({
  id: idAvis(appartementId, uid), projectId: 'p', appartementId, uid, choix, commentaire: '', updatedAt: new Date(),
});
const bilan = (liste, membres) => {
  const { avis: _, ...reste } = resumerAvis(liste, 'a', membres);
  return reste;
};

test('compte les avis de cet appartement seulement', () => {
  assert.deepEqual(
    bilan([avis('x', 'oui'), avis('y', 'non'), avis('z', 'peut_etre'), avis('x', 'non', 'b')], ['x', 'y', 'z']),
    { total: 3, oui: 1, peut_etre: 1, non: 1, unanime: false },
  );
  assert.deepEqual(bilan([], ['x', 'y']), { total: 0, oui: 0, peut_etre: 0, non: 0, unanime: false });
});

test('unanime seulement si tous les membres aiment', () => {
  assert.equal(bilan([avis('x', 'oui'), avis('y', 'oui')], ['x', 'y']).unanime, true);
  assert.equal(bilan([avis('x', 'oui')], ['x', 'y']).unanime, false);
  assert.equal(bilan([avis('x', 'oui'), avis('y', 'peut_etre')], ['x', 'y']).unanime, false);
  assert.equal(bilan([avis('x', 'oui')], ['x']).unanime, false);
});

test('ignore les avis des anciens membres', () => {
  assert.deepEqual(
    bilan([avis('x', 'oui'), avis('y', 'oui'), avis('parti', 'non')], ['x', 'y']),
    { total: 2, oui: 2, peut_etre: 0, non: 0, unanime: true },
  );
});
