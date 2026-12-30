import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireAnnonce, lirePhotos } from '../../src/lib/annonce.ts';

const verifier = (texte, attendu) => {
  const lue = lireAnnonce(texte);
  assert.deepEqual(Object.fromEntries(Object.keys(attendu).map(cle => [cle, lue[cle]])), attendu);
};

test('valeurs à la ligne sous leur intitulé', () => {
  verifier(`Accueil > Locations > Rhône
Appartement T3 lumineux avec balcon
3 pièces
65 m²
Lyon 69003
850 €
Charges comprises
Critères
Surface habitable
65 m²
Nombre de pièces
3
Nombre de chambres
2
Étage de votre bien
4
Ascenseur
Oui
Ce bien est
Non meublé
Charges locatives
50 €
Dépôt de garantie
800 €
Description
Bel appartement au calme, proche du métro.
Cuisine équipée.
Voir plus
Prix au m² : 13 €`, {
    titre: 'Appartement T3 lumineux avec balcon',
    prix: 800, charges: 50, depotGarantie: 800, surface: 65, pieces: 3, chambres: 2, etage: 4,
    ascenseur: true, meuble: false, ville: 'Lyon', codePostal: '69003',
    description: 'Bel appartement au calme, proche du métro.\nCuisine équipée.',
  });
});

test('texte sur une ligne, espaces insécables et milliers', () => {
  verifier(`Location appartement 2 pièces 41,5 m²
Paris 11e (75011)
1\u202f250\u00a0€/mois charges comprises (dont 120 € de charges)
Honoraires charge locataire : 540,50 €
Dépôt de garantie : 1 130 €
12 bis rue de la Roquette
Meublé, 2ème étage sans ascenseur, 1 chambre`, {
    prix: 1130, charges: 120, depotGarantie: 1130, fraisAgence: 540.5, surface: 41.5, pieces: 2, chambres: 1,
    etage: 2, ascenseur: false, meuble: true, ville: 'Paris', codePostal: '75011', adresse: '12 bis rue de la Roquette',
  });
});

test('loyer hors charges : rien n\'est déduit', () => {
  verifier('Studio 20 m² à Villeurbanne\nLoyer hors charges : 480 €\nProvision sur charges : 40 €', {
    prix: 480, charges: 40, pieces: 1, surface: 20,
  });
});

test('le loyer n\'est pas confondu avec les autres montants', () => {
  verifier(`Dépôt de garantie 900 €
Loyer de référence majoré 28 €/m²
Coût annuel d'énergie entre 540 € et 780 € par an
État des lieux : 195 €
Loyer mensuel 900 € CC`, { prix: 900 });
});

test('le code postal n\'est pas collé au prix ni pris dans une référence', () => {
  verifier('Référence 69123\n14 avenue Jean Jaurès, 69007 Lyon 850 €', {
    prix: 850, ville: 'Lyon', codePostal: '69007', adresse: '14 avenue Jean Jaurès',
  });
  verifier('Boulogne-Billancourt 92100', { ville: 'Boulogne-Billancourt', codePostal: '92100' });
  verifier('Appartement à Neuilly-sur-Marne (93330)', { ville: 'Neuilly-sur-Marne' });
  verifier('93330 La Plaine Saint Denis', { ville: 'La Plaine Saint Denis' });
});

test('la surface d\'un balcon et « immeuble » ne trompent pas', () => {
  verifier('Balcon de 8 m², immeuble de 5 étages, appartement de 52 m²', {
    surface: 52, meuble: undefined, etage: undefined,
  });
});

test('texte sans rapport, vide ou énorme : aucun champ inventé, réponse rapide', () => {
  assert.deepEqual(lireAnnonce(''), {});
  assert.deepEqual(lireAnnonce('Bonjour, à demain !'), {});
  const debut = Date.now();
  lireAnnonce('1 234 '.repeat(20000));
  lireAnnonce('A'.repeat(100000));
  lireAnnonce('Aa '.repeat(30000));
  assert.ok(Date.now() - debut < 2000, `${Date.now() - debut} ms`);
});

test('autres présentations courantes', () => {
  verifier(`À louer - Maison T4 de 90 m²
Aix-en-Provence 13100
1 450 € par mois
+ 80 € de charges
Caution : 1 450 €
Rez-de-chaussée`, {
    prix: 1450, charges: 80, depotGarantie: 1450, surface: 90, pieces: 4, etage: 0,
    ville: 'Aix-en-Provence', codePostal: '13100',
  });
  verifier('750 € CC\nSéjour de 20 m²\nT2 45m2\nPièces\n2\nChambre\n1\nÉtage\n3/5', {
    prix: 750, surface: 45, pieces: 2, chambres: 1, etage: 3,
  });
});

test('annonce de vente : aucun loyer inventé', () => {
  verifier('Appartement 3 pièces 65 m²\n250 000 €\nLyon 69003', { prix: undefined, surface: 65 });
});

test('rue sans numéro : seulement une vraie adresse', () => {
  verifier('Studio 20 m²\nRue Paul Bert\nLyon 69003', { adresse: 'Rue Paul Bert', ville: 'Lyon' });
  verifier('Appartement situé avenue de la République, au 2e étage', { adresse: 'avenue de la République' });
  verifier('Place de parking\nProche de la rue Garibaldi\nCours particuliers', { adresse: undefined });
});

test('photos : tailles regroupées, icônes et autres sites ignorés', () => {
  assert.deepEqual(lirePhotos(`
    <img src="https://img.leboncoin.fr/images/a.jpg?rule=ad-thumb&amp;x=1">
    <img alt="b > c" src='https://img.leboncoin.fr/images/a.jpg?rule=ad-large'>
    <source srcset="https://v.seloger.com/s/200/b.jpg 200w, https://v.seloger.com/s/800/b.jpg 800w">
    <img src="data:image/gif;base64,AA" data-src="https://cdn.pap.fr/c.jpg">
    <img src="https://img.leboncoin.fr/d.jpg" width="32" height="32">
    <img src="https://www.leboncoin.fr/logo.png"><img src="https://img.leboncoin.fr/e.svg">
    <img src="http://img.leboncoin.fr/f.jpg"><img src="https://ailleurs.test/?leboncoin.fr/g.jpg">
    <img src="https://leboncoin.fr.ailleurs.test/h.jpg"><img src="https://img.leboncoin.fr:8443/i.jpg">`), [
    'https://img.leboncoin.fr/images/a.jpg?rule=ad-large',
    'https://v.seloger.com/s/800/b.jpg',
    'https://cdn.pap.fr/c.jpg',
  ]);
  assert.deepEqual(lirePhotos(''), []);
});
