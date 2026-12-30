import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fichierIcs, libelleJour, lienGoogleAgenda, trierVisites, versChampDate } from '../../src/lib/visites.ts';

const maintenant = new Date(2027, 0, 14, 12, 0);
const appart = (id, extra = {}) => ({
  id, titre: id, adresse: '', ville: 'Lyon', codePostal: '69003', visite: false, ...extra,
});
const a = (h, m = 0, jour = 14) => new Date(2027, 0, jour, h, m);
const ids = liste => liste.map(x => x.id);

test('répartit et trie les visites', () => {
  const r = trierVisites([
    appart('demain', { rendezVous: a(9, 0, 15) }),
    appart('ce soir', { rendezVous: a(18) }),
    appart('en cours', { rendezVous: a(11, 45) }),
    appart('terminée', { rendezVous: a(11, 30) }),
    appart('sans date', { rendezVous: null }),
    appart('visité', { visite: true }),
    appart('contre-visite', { visite: true, rendezVous: a(10, 0, 20) }),
  ], maintenant);
  assert.deepEqual(ids(r.aVenir), ['en cours', 'ce soir', 'demain', 'contre-visite']);
  assert.deepEqual(ids(r.aConfirmer), ['terminée']);
  assert.deepEqual(ids(r.aPlanifier), ['sans date']);
});

test('nomme les jours', () => {
  assert.equal(libelleJour(a(23, 59), maintenant), "Aujourd'hui");
  assert.equal(libelleJour(a(0, 0, 15), maintenant), 'Demain');
  assert.equal(libelleJour(a(9, 0, 16), maintenant), 'Samedi 16 janvier');
  assert.equal(libelleJour(new Date(2028, 0, 1), maintenant), 'Samedi 1 janvier 2028');
  // Passage à l'heure d'été : la journée ne dure que 23 h
  assert.equal(libelleJour(new Date(2027, 2, 29, 0, 0), new Date(2027, 2, 28, 0, 0)), 'Demain');
});

test('le champ date garde l\'heure locale', () => {
  const date = new Date(2027, 0, 5, 8, 7);
  assert.equal(versChampDate(date), '2027-01-05T08:07');
  assert.equal(new Date(versChampDate(date)).getTime(), date.getTime());
});

const visite = appart('x1', {
  titre: 'T2, calme ; "vue"',
  adresse: '1 rue A',
  rendezVous: new Date('2027-01-14T17:00:00Z'),
  rendezVousNote: 'Code 12B\nSonner & attendre',
  agence: 'Agence Été',
});

test('lien Google Agenda', () => {
  const url = new URL(lienGoogleAgenda(visite, 'https://exemple.test'));
  assert.equal(url.origin, 'https://calendar.google.com');
  assert.equal(url.searchParams.get('dates'), '20270114T170000Z/20270114T173000Z');
  assert.equal(url.searchParams.get('text'), 'Visite : T2, calme ; "vue"');
  assert.equal(url.searchParams.get('location'), '1 rue A, 69003 Lyon');
  assert.equal(url.searchParams.get('details'), 'Code 12B\nSonner & attendre\nAgence Été\nhttps://exemple.test/appartements/x1');
});

test('fichier de calendrier conforme', () => {
  const ics = fichierIcs(visite, 'https://exemple.test', maintenant);
  const lignes = ics.split('\r\n');
  assert.ok(!/[^\r]\n/.test(ics));
  assert.ok(lignes.every(l => Buffer.byteLength(l) <= 75));
  const deplie = ics.replace(/\r\n /g, '');
  assert.match(deplie, /\r\nDTSTART:20270114T170000Z\r\nDTEND:20270114T173000Z\r\n/);
  assert.ok(deplie.includes('SUMMARY:Visite : T2\\, calme \\; "vue"\r\n'));
  assert.ok(deplie.includes('DESCRIPTION:Code 12B\\nSonner & attendre\\nAgence Été\\nhttps://exemple.test/appartements/x1\r\n'));
});
