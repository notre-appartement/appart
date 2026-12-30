// Démarre l'app compilée et vérifie que les routes serveur répondent.
// Vercel refuse require() sur un module ES, contrairement à Node 24 : on reproduit ce réglage.
import { spawn } from 'node:child_process';

const PORT = 3987;
const base = `http://localhost:${PORT}`;
const serveur = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
  env: { ...process.env, NODE_OPTIONS: '--no-experimental-require-module' },
  stdio: 'inherit',
});

const attendus = [
  ['GET', '/connexion', 200],
  ['GET', '/mentions-legales', 200],
  ['GET', '/confidentialite', 200],
  ['GET', '/conditions', 200],
  ['GET', '/robots.txt', 200],
  ['GET', '/sitemap.xml', 200],
  ['GET', '/opengraph-image', 200],
  ['POST', '/api/compte/supprimer', 401],
  ['GET', '/api/projets/abc/synthese', 401],
  ['POST', '/api/projets/abc/quitter', 401],
  ['POST', '/api/projets/rejoindre', 401],
  ['POST', '/api/import-appartement', 401],
  ['POST', '/api/appartements/abc/photos', 401],
  ['POST', '/api/stripe/create-checkout-session', 401],
  ['POST', '/api/stripe/cancel-subscription', 401],
  ['GET', '/api/stripe/retractation', 401],
  ['POST', '/api/stripe/retractation', 401],
  ['POST', '/api/stripe/webhook', 400],
];

try {
  for (let essai = 0; ; essai++) {
    try {
      await fetch(base);
      break;
    } catch (erreur) {
      if (essai === 60) throw erreur;
      await new Promise(suite => setTimeout(suite, 500));
    }
  }
  for (const [method, chemin, attendu] of attendus) {
    const { status } = await fetch(base + chemin, {
      method,
      ...(method === 'POST' && { body: '{}', headers: { 'content-type': 'application/json' } }),
    });
    console.log(status === attendu ? 'ok   ' : 'ÉCHEC', method, chemin, status);
    if (status !== attendu) process.exitCode = 1;
  }
} finally {
  serveur.kill();
}
