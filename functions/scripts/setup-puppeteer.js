// Script pour configurer Puppeteer pour Firebase Functions
// Définit PUPPETEER_SKIP_DOWNLOAD pour éviter de télécharger Chromium pendant le build
// Firebase Functions fournit Chromium, donc on n'a pas besoin de le télécharger

if (process.env.FUNCTION_TARGET || process.env.K_SERVICE) {
  // En production Firebase Functions, sauter le téléchargement
  // Ne pas écraser si déjà défini manuellement (utile en fallback)
  if (process.env.PUPPETEER_SKIP_DOWNLOAD === undefined) {
    process.env.PUPPETEER_SKIP_DOWNLOAD = "true";
  }
  console.log("Firebase Functions détecté - PUPPETEER_SKIP_DOWNLOAD activé");
}
