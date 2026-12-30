import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finRetractation, texteRecu } from '../../src/lib/retractation.ts';

const fin = iso => finRetractation(new Date(iso));

test('dernier jour : 14 jours après la souscription', () => {
  assert.equal(fin('2026-09-01T10:00:00Z'), '2026-09-15');
  assert.equal(fin('2026-09-01T22:30:00Z'), '2026-09-16'); // Déjà le 2 à Paris
});

test('reporté si le dernier jour est un week-end ou férié', () => {
  assert.equal(fin('2026-09-05T10:00:00Z'), '2026-09-21'); // Samedi → lundi
  assert.equal(fin('2026-12-11T10:00:00Z'), '2026-12-28'); // Noël un vendredi → lundi
  assert.equal(fin('2026-03-22T10:00:00Z'), '2026-04-07'); // Dimanche de Pâques → mardi
  assert.equal(fin('2026-04-30T10:00:00Z'), '2026-05-15'); // Ascension
});

const recu = { reference: 'sub_1', formule: 'Premium', nom: 'Camille Test', email: 'c@example.com', demandeLe: '2026-09-01T10:00:00Z', rembourse: 999, reste: 0, editeur: 'Vendeur' };

test('le reçu reprend la déclaration, la date, l\'heure et le montant', () => {
  const texte = texteRecu(recu);
  for (const attendu of ['1 septembre 2026', '12:00:00', 'Je me rétracte', 'Premium', 'Camille Test', 'sub_1', '9,99']) {
    assert.ok(texte.includes(attendu), attendu);
  }
  assert.ok(!texte.includes('Reste à vous rembourser'));
});

test('le reçu distingue rien à rembourser et un reste dû', () => {
  assert.ok(texteRecu({ ...recu, rembourse: 0 }).includes('rien à rembourser'));
  const reste = texteRecu({ ...recu, rembourse: 0, reste: 500 });
  assert.ok(reste.includes('5,00') && !reste.includes('rien à rembourser'));
});
