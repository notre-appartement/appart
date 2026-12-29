// Teste la fonction compilée avec un vrai Chromium et de fausses pages : aucun site réel n'est contacté.
// Sous Linux, le Chromium utilisé est celui de la production (@sparticuz/chromium).
const {test, before, after} = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);
const PAGES = {
  "/annonce": {
    contentType: "text/html; charset=utf-8",
    body: `<title>Annonce</title><h1 data-qa-id="adview_title">Appartement T3 lumineux</h1>
      <div data-qa-id="adview_price">850 €</div>
      <div data-qa-id="criteria_item_square">65 m²</div>
      <div data-qa-id="criteria_item_rooms">3 pièces</div>
      <div data-qa-id="adview_location_informations">Lyon 69003</div>
      <div data-qa-id="adview_description_container">Bel appartement avec balcon.</div>
      <img data-qa-id="slideshow_image" src="https://img.leboncoin.fr/photo.png">`,
  },
  "/bloquee": {contentType: "text/html", body: "<title>Captcha</title><h1>Verification required</h1>"},
  "/redirige": {status: 302, headers: {location: "https://ailleurs.test/"}},
  "/photo.png": {contentType: "image/png", headers: {"access-control-allow-origin": "*"}, body: PNG},
  "/": {contentType: "text/html", body: "<h1>Autre site</h1>"},
};

const SECRET = "secret-de-test";
let stockage;
let serveur;
let base;

const ecouter = (app) => new Promise((resolve) => {
  const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s));
});

before(async () => {
  // Faux Cloud Storage : refuse les captures d'écran, ce que la fonction tolère
  stockage = await ecouter((req, res) => res.writeHead(400).end());
  Object.assign(process.env, {
    FUNCTION_TARGET: "importAppartement", // Même chemin de code qu'en production
    GCLOUD_PROJECT: "demo-test",
    FIREBASE_CONFIG: JSON.stringify({projectId: "demo-test", storageBucket: "demo-test"}),
    FIREBASE_STORAGE_EMULATOR_HOST: `127.0.0.1:${stockage.address().port}`,
    IMPORT_APPARTEMENT_SECRET: SECRET,
  });

  // Répondre à toutes les requêtes du navigateur avec les fausses pages
  const puppeteer = require("puppeteer").default;
  const lancer = puppeteer.launch.bind(puppeteer);
  puppeteer.launch = async (options) => {
    const browser = await lancer(options);
    const nouvellePage = browser.newPage.bind(browser);
    browser.newPage = async () => {
      const page = await nouvellePage();
      await page.setRequestInterception(true);
      page.on("request", (requete) => {
        requete.respond(PAGES[new URL(requete.url()).pathname] || {status: 404});
      });
      return page;
    };
    return browser;
  };

  if (process.platform === "linux") {
    // La machine de test peut déclarer son propre Chrome, que la fonction utiliserait en priorité
    delete process.env.PUPPETEER_EXECUTABLE_PATH;
    delete process.env.CHROME_BIN;
    // Décompresser Chromium une seule fois avant les tests simultanés
    await require("@sparticuz/chromium").default.executablePath();
  }

  const {importAppartement} = require("../lib/index.js");
  serveur = await ecouter(express().use(express.json(), importAppartement));
  base = `http://127.0.0.1:${serveur.address().port}`;
});

after(() => {
  serveur?.close();
  stockage?.close();
});

const importer = async (url, headers = {"x-import-secret": SECRET}) => {
  const res = await fetch(base, {
    method: "POST",
    headers: {"content-type": "application/json", ...headers},
    body: JSON.stringify({url}),
  });
  return {status: res.status, corps: await res.json()};
};

test("importe une annonce", {concurrency: true}, async (t) => {
  await Promise.all([
    t.test("sans jeton ou avec un faux jeton : refusé", async () => {
      assert.equal((await importer("https://www.leboncoin.fr/annonce", {})).status, 401);
      assert.equal((await importer("https://www.leboncoin.fr/annonce", {authorization: "Bearer faux"})).status, 401);
    }),
    t.test("autre domaine : refusé", async () => {
      assert.equal((await importer("https://ailleurs.test/?leboncoin.fr")).status, 400);
    }),
    t.test("annonce : données et photos extraites", async () => {
      const {status, corps} = await importer("https://www.leboncoin.fr/annonce");
      assert.equal(status, 200, JSON.stringify(corps));
      const {titre, prix, surface, pieces, photos} = corps.data;
      assert.deepEqual({titre, prix, surface, pieces}, {titre: "Appartement T3 lumineux", prix: 850, surface: 65, pieces: 3});
      // L'app télécharge ensuite les photos depuis ces adresses
      assert.deepEqual(photos, ["https://img.leboncoin.fr/photo.png"]);
    }),
    t.test("page de blocage : saisie manuelle demandée", async () => {
      const {status, corps} = await importer("https://www.leboncoin.fr/bloquee");
      assert.equal(status, 400);
      assert.equal(corps.captchaDetected, true, JSON.stringify(corps));
    }),
    t.test("redirection vers un autre site : rien n'est lu", async () => {
      const {status, corps} = await importer("https://www.leboncoin.fr/redirige");
      assert.equal(status, 400);
      assert.match(corps.error, /autre site/);
    }),
  ]);
});
