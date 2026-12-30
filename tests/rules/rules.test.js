// Tests des règles Firestore et Storage. À lancer depuis la racine : npm run test:rules
const { test, before, beforeEach, after } = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const {
  initializeTestEnvironment, assertFails, assertSucceeds,
} = require('@firebase/rules-unit-testing');
const {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, orderBy,
  writeBatch, deleteField, serverTimestamp, setLogLevel, Timestamp,
} = require('firebase/firestore');
const { ref, uploadBytes } = require('firebase/storage');

setLogLevel('silent'); // Les refus attendus ne doivent pas polluer la sortie

const rules = name => readFileSync(join(__dirname, '../..', name), 'utf8');
const T = Timestamp.now();
const NB_APPARTS = 25; // Assez pour dépasser les limites de lecture des règles par batch

// alice : admin du projet "p" ; bob : membre ; carol et eve : extérieures
let env, alice, bob, carol, eve;

const membre = (uid, isAdmin) => ({ uid, name: uid, email: `${uid}@example.com`, isAdmin, joinedAt: T });
const projet = (overrides = {}) => ({
  nom: 'P', description: '', createurId: 'alice', createurName: 'alice',
  membres: [membre('alice', true), membre('bob', false)],
  membresUids: ['alice', 'bob'], adminsUids: ['alice'],
  inviteCode: 'ABCDEFGH', createdAt: T, updatedAt: T, ...overrides,
});
const projetSolo = () => projet({ membres: [membre('alice', true)], membresUids: ['alice'] });
const appart = (createdBy = 'bob') => ({
  titre: 'A', prix: 900, photos: [], projectId: 'p', createdBy, createdByName: createdBy, createdAt: T, updatedAt: T,
});
const profil = (uid, subscription) => ({
  uid, email: `${uid}@example.com`, displayName: uid, createdAt: T, updatedAt: T, ...(subscription && { subscription }),
});
const checklist = appartementId => ({ appartementId, items: [], notesGenerales: '', createdAt: T, updatedAt: T });
const avis = (uid, extra = {}) => ({
  projectId: 'p', appartementId: 'a0', uid, choix: 'oui', commentaire: '', updatedAt: T, ...extra,
});
const anonymise = {
  titre: 'Appartement anonymisé', projectId: 'anonymous', createdBy: 'anonymous', anonymized: true, checklistId: null,
};
const indices = Array.from({ length: NB_APPARTS }, (_, i) => i);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-appart', // Le préfixe "demo-" interdit tout accès à un vrai projet
    firestore: { rules: rules('firestore.rules') },
    storage: { rules: rules('storage.rules') },
  });
  [alice, bob, carol, eve] = ['alice', 'bob', 'carol', 'eve'].map(uid => env.authenticatedContext(uid).firestore());
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const batch = writeBatch(db);
    batch.set(doc(db, 'profiles/alice'), profil('alice', { plan: 'free', status: 'active' }));
    batch.set(doc(db, 'profiles/bob'), profil('bob', { plan: 'free', status: 'active', startDate: T }));
    batch.set(doc(db, 'profiles/carol'), profil('carol')); // Ancien profil sans abonnement
    batch.set(doc(db, 'projets/p'), projet());
    batch.set(doc(db, 'projets/autre'), projetSolo());
    batch.set(doc(db, 'envies/e'), { projectId: 'p', createdBy: 'bob', createdAt: T });
    batch.set(doc(db, 'emplacements/m'), { projectId: 'p', createdBy: 'bob', createdAt: T });
    batch.set(doc(db, 'avis/a0_alice'), avis('alice'));
    batch.set(doc(db, 'appartements/b0'), appart('alice'));
    batch.set(doc(db, 'avis/b0_alice'), avis('alice', { appartementId: 'b0' }));
    indices.forEach((i) => {
      batch.set(doc(db, `appartements/a${i}`), { ...appart(), checklistId: `c${i}` });
      batch.set(doc(db, `checklists/c${i}`), checklist(`a${i}`));
    });
    await batch.commit();
  });
});

after(() => env?.cleanup());

const refuse = (name, action) => test(`refuse : ${name}`, () => assertFails(action()));
const autorise = (name, action) => test(`autorise : ${name}`, () => assertSucceeds(action()));

// ---- Profils ----
refuse('se donner le plan Premium', () => updateDoc(doc(bob, 'profiles/bob'), { 'subscription.plan': 'premium' }));
refuse('remplacer son abonnement', () => updateDoc(doc(bob, 'profiles/bob'), { subscription: { plan: 'pro', status: 'active' } }));
refuse('effacer son abonnement', () => updateDoc(doc(bob, 'profiles/bob'), { subscription: deleteField() }));
refuse('créer un profil Pro', () => setDoc(doc(eve, 'profiles/eve'), profil('eve', { plan: 'pro', status: 'active' })));
refuse('créer un profil avec un abonnement Stripe', () => setDoc(doc(eve, 'profiles/eve'),
  profil('eve', { plan: 'free', status: 'active', stripeSubscriptionId: 'sub_x' })));
refuse('lire le profil d\'un autre membre', () => getDoc(doc(bob, 'profiles/alice')));
autorise('créer un profil gratuit', () => setDoc(doc(eve, 'profiles/eve'), profil('eve', { plan: 'free', status: 'active' })));
autorise('modifier son salaire', () => updateDoc(doc(bob, 'profiles/bob'), { salaireMensuel: 2000, lastLoginAt: serverTimestamp() }));
autorise('modifier un profil sans abonnement', () => updateDoc(doc(carol, 'profiles/carol'), { prenom: 'C' }));

// ---- Projets ----
refuse('lire un projet sans en être membre', () => getDoc(doc(eve, 'projets/p')));
refuse('chercher un projet par code', () => getDocs(query(collection(eve, 'projets'), where('inviteCode', '==', 'ABCDEFGH'))));
refuse('lister tous les projets', () => getDocs(collection(eve, 'projets')));
refuse('s\'ajouter comme admin d\'un projet inconnu', () => updateDoc(doc(eve, 'projets/p'),
  { membresUids: ['alice', 'bob', 'eve'], adminsUids: ['eve'] }));
refuse('un membre se nomme admin', () => updateDoc(doc(bob, 'projets/p'), { adminsUids: ['alice', 'bob'] }));
refuse('un admin ajoute un membre sans passer par le serveur', () => updateDoc(doc(alice, 'projets/p'),
  { membresUids: ['alice', 'bob', 'eve'] }));
refuse('changer le code d\'invitation', () => updateDoc(doc(alice, 'projets/p'), { inviteCode: 'ZZZZZZZZ' }));
refuse('créer un projet avec d\'autres membres', () => setDoc(doc(alice, 'projets/n'), projet()));
refuse('créer le projet réservé "anonymous"', () => setDoc(doc(alice, 'projets/anonymous'), projetSolo()));
refuse('un simple membre supprime le projet', () => deleteDoc(doc(bob, 'projets/p')));
autorise('lister ses projets', () => getDocs(query(collection(bob, 'projets'),
  where('membresUids', 'array-contains', 'bob'), orderBy('createdAt', 'desc'))));
autorise('créer un projet', () => addDoc(collection(alice, 'projets'), projetSolo()));
autorise('un admin renomme le projet', () => updateDoc(doc(alice, 'projets/p'), { nom: 'N', updatedAt: T }));
autorise('un admin retire un membre', () => updateDoc(doc(alice, 'projets/p'),
  { membres: [membre('alice', true)], membresUids: ['alice'], adminsUids: ['alice'], updatedAt: T }));
autorise('un admin promeut un membre', () => updateDoc(doc(alice, 'projets/p'),
  { membres: [membre('alice', true), membre('bob', true)], adminsUids: ['alice', 'bob'] }));
autorise('un admin archive le projet', () => updateDoc(doc(alice, 'projets/p'),
  { archived: true, archivedAt: serverTimestamp(), archivedBy: 'alice' }));
autorise('un admin restaure le projet', () => updateDoc(doc(alice, 'projets/p'),
  { archived: false, archivedAt: null, archivedBy: null, deleteAfter: null, updatedAt: serverTimestamp() }));
refuse('un simple membre archive ou restaure le projet', () => updateDoc(doc(bob, 'projets/p'), { archived: false }));

// ---- Appartements ----
refuse('lire un appartement sans être membre', () => getDoc(doc(eve, 'appartements/a0')));
refuse('créer un appartement sans être membre', () => addDoc(collection(eve, 'appartements'), appart('eve')));
refuse('déplacer un appartement vers un autre projet', () => updateDoc(doc(bob, 'appartements/a0'), { projectId: 'autre' }));
refuse('un simple membre anonymise', () => updateDoc(doc(bob, 'appartements/a0'), anonymise));
autorise('lister les appartements du projet', () => getDocs(query(collection(bob, 'appartements'),
  where('projectId', '==', 'p'), orderBy('createdAt', 'desc'))));
autorise('créer un appartement puis ajouter ses photos', async () => {
  const created = await addDoc(collection(bob, 'appartements'), appart());
  await updateDoc(created, { photos: ['https://example.com/a.png'], updatedAt: T });
});

// ---- Checklists ----
refuse('créer une checklist sans être membre', () => addDoc(collection(eve, 'checklists'), checklist('a0')));
refuse('lire une checklist sans être membre', () => getDoc(doc(eve, 'checklists/c0')));
autorise('créer une checklist', () => addDoc(collection(bob, 'checklists'), checklist('a0')));
autorise('lire et modifier une checklist', async () => {
  await getDoc(doc(bob, 'checklists/c0'));
  await updateDoc(doc(bob, 'checklists/c0'), { items: [], updatedAt: serverTimestamp() });
});

// ---- Avis ----
const donner = (db, id, data) => setDoc(doc(db, `avis/${id}`), data);
autorise('donner son avis, puis le changer', async () => {
  await setDoc(doc(bob, 'avis/a0_bob'), avis('bob'));
  await setDoc(doc(bob, 'avis/a0_bob'), avis('bob', { choix: 'non', commentaire: 'Trop sombre' }));
});
autorise('lister les avis du projet', () => getDocs(query(collection(bob, 'avis'), where('projectId', '==', 'p'))));
autorise('retirer son avis', () => deleteDoc(doc(alice, 'avis/a0_alice')));
autorise('supprimer un appartement qu\'on a créé, avec ses avis', async () => {
  const lies = await getDocs(query(collection(bob, 'avis'), where('projectId', '==', 'p'), where('appartementId', '==', 'a0')));
  const batch = writeBatch(bob);
  lies.docs.forEach(d => batch.delete(d.ref));
  batch.delete(doc(bob, 'appartements/a0'));
  await batch.commit();
});
autorise('un admin supprime tous les avis d\'un projet en un lot', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const batch = writeBatch(ctx.firestore());
    indices.forEach(i => batch.set(doc(ctx.firestore(), `avis/a${i}_bob`), avis('bob', { appartementId: `a${i}` })));
    await batch.commit();
  });
  const batch = writeBatch(alice);
  indices.forEach(i => batch.delete(doc(alice, `avis/a${i}_bob`)));
  await batch.commit();
});
autorise('un admin supprime l\'avis d\'un membre retiré', async () => {
  await env.withSecurityRulesDisabled(ctx => setDoc(doc(ctx.firestore(), 'avis/a0_carol'), avis('carol')));
  await deleteDoc(doc(alice, 'avis/a0_carol'));
});
refuse('lister les avis sans être membre', () => getDocs(query(collection(eve, 'avis'), where('projectId', '==', 'p'))));
refuse('donner un avis sans être membre', () => donner(eve, 'a0_eve', avis('eve')));
refuse('donner un avis au nom d\'un autre', () => donner(bob, 'a0_carol', avis('carol')));
refuse('modifier l\'avis d\'un autre, même en étant membre', () => updateDoc(doc(bob, 'avis/a0_alice'), { choix: 'non' }));
refuse('s\'approprier l\'avis d\'un autre', () => donner(bob, 'a0_alice', avis('bob')));
refuse('donner deux avis sur le même appartement', () => donner(bob, 'autre-id', avis('bob')));
refuse('rattacher l\'avis à un projet qui n\'est pas celui de l\'appartement', async () => {
  await deleteDoc(doc(alice, 'avis/a0_alice'));
  await setDoc(doc(alice, 'avis/a0_alice'), avis('alice', { projectId: 'autre' }));
});
refuse('donner un choix inconnu', () => donner(bob, 'a0_bob', avis('bob', { choix: 'super' })));
refuse('écrire un commentaire trop long', () => donner(bob, 'a0_bob', avis('bob', { commentaire: 'x'.repeat(501) })));
refuse('ajouter un champ imprévu', () => donner(bob, 'a0_bob', avis('bob', { admin: true })));
refuse('déplacer son avis vers un autre appartement', () => updateDoc(doc(alice, 'avis/a0_alice'), { appartementId: 'a1' }));
refuse('supprimer l\'avis d\'un autre sur un appartement qu\'on n\'a pas créé', () => deleteDoc(doc(bob, 'avis/b0_alice')));

// ---- Suppression de projet (mêmes étapes que useProjectDeletion) ----
async function supprimerChecklists() {
  for (let i = 0; i < NB_APPARTS; i += 10) {
    const batch = writeBatch(alice);
    indices.slice(i, i + 10).forEach(n => batch.delete(doc(alice, `checklists/c${n}`)));
    await batch.commit();
  }
}
autorise('anonymiser puis supprimer un projet', async () => {
  await supprimerChecklists();
  const update = writeBatch(alice);
  indices.forEach(i => update.update(doc(alice, `appartements/a${i}`), anonymise));
  await update.commit();
  const remove = writeBatch(alice);
  ['envies/e', 'emplacements/m', 'projets/p'].forEach(path => remove.delete(doc(alice, path)));
  await remove.commit();
});
autorise('supprimer définitivement un projet', async () => {
  await supprimerChecklists();
  const remove = writeBatch(alice);
  ['envies/e', 'emplacements/m', ...indices.map(i => `appartements/a${i}`), 'projets/p']
    .forEach(path => remove.delete(doc(alice, path)));
  await remove.commit();
});

// ---- Photos (Storage) ----
const upload = (uid, path, contentType = 'image/png') =>
  uploadBytes(ref(env.authenticatedContext(uid).storage(), path), new Uint8Array([1, 2, 3]), { contentType });
autorise('envoyer une photo pour un appartement existant', () => upload('bob', 'appartements/a0/x.png'));
refuse('envoyer une photo pour un appartement inexistant', () => upload('bob', 'appartements/temp_1/x.png'));
refuse('envoyer une photo sans être membre', () => upload('eve', 'appartements/a0/y.png'));
refuse('envoyer un fichier qui n\'est pas une image', () => upload('bob', 'appartements/a0/z.exe', 'application/x-msdownload'));
