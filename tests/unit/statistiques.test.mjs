// npm run test:unit (Node.js 22.18 ou plus, qui lit le TypeScript directement)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculerStatistiques } from '../../src/lib/statistiques.ts';

const maintenant = new Date(2026, 1, 15); // 15 février 2026
const appart = (id, champs = {}) => ({
  id, titre: id, ville: 'Lyon', prix: 900, charges: 100, surface: 50, visite: false,
  createdAt: new Date(2026, 1, 2), ...champs,
});

test('projet vide : aucune valeur inventée', () => {
  const s = calculerStatistiques([], 1000, maintenant);
  assert.equal(s.total, 0);
  for (const cle of ['loyerMoyen', 'surfaceMoyenne', 'prixM2Moyen', 'meilleurPrixM2', 'mieuxNote', 'dansBudget']) {
    assert.equal(s[cle], null, cle);
  }
  assert.deepEqual(s.villes, []);
});

test('moyennes charges comprises et meilleurs appartements', () => {
  const s = calculerStatistiques([
    appart('a', { noteGlobale: 3.5, visite: true }), // 1000 € / 50 m² = 20
    appart('b', { prix: 600, charges: undefined, surface: 20, noteGlobale: 4.2 }), // 600 / 20 = 30
  ], 0, maintenant);
  assert.equal(s.visites, 1);
  assert.equal(s.loyerMoyen, 800);
  assert.equal(s.surfaceMoyenne, 35);
  assert.equal(s.prixM2Moyen, 25);
  assert.equal(s.meilleurPrixM2.id, 'a');
  assert.equal(s.mieuxNote.id, 'b');
});

test('les annonces sans prix ou sans surface sont exclues des moyennes', () => {
  const s = calculerStatistiques([appart('a'), appart('b', { prix: 0 }), appart('c', { surface: 0 })], 0, maintenant);
  assert.equal(s.total, 3);
  assert.equal(s.loyerMoyen, 1000);
  assert.equal(s.surfaceMoyenne, 50);
  assert.equal(s.prixM2Moyen, 20);
});

test('budget : limite incluse, ignoré s\'il n\'est pas défini', () => {
  const liste = [appart('a'), appart('b', { prix: 901 }), appart('c', { prix: 0 })];
  assert.deepEqual(calculerStatistiques(liste, 1000, maintenant).dansBudget, { nb: 1, total: 2 });
  assert.equal(calculerStatistiques(liste, 0, maintenant).dansBudget, null);
});

test('villes regroupées sans tenir compte de la casse, triées par nombre', () => {
  const s = calculerStatistiques([
    appart('a', { ville: 'Paris' }), appart('b', { ville: 'Lyon' }), appart('c', { ville: ' lyon ' }), appart('d', { ville: '' }),
  ], 0, maintenant);
  assert.deepEqual(s.villes.map(v => [v.ville, v.nb]), [['Lyon', 2], ['Non renseignée', 1], ['Paris', 1]]);
});

test('six derniers mois, y compris au changement d\'année', () => {
  const s = calculerStatistiques([
    appart('a'), appart('b', { createdAt: new Date(2025, 11, 31) }), appart('trop vieux', { createdAt: new Date(2025, 1, 2) }),
  ], 0, maintenant);
  assert.deepEqual(s.mois.map(m => m.nb), [0, 0, 0, 1, 0, 1]); // sept. à févr.
  assert.equal(s.ajoutesCeMois, 1);
});
