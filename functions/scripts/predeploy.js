#!/usr/bin/env node

/**
 * Script predeploy pour compiler TypeScript avant le déploiement
 * Compatible Windows/Linux/Mac
 */

const {execSync} = require("child_process");
const path = require("path");

// Le répertoire des functions est passé comme argument ou on utilise le répertoire courant
const functionsDir = process.env.RESOURCE_DIR || path.join(__dirname, "..");

console.log(`🔨 Compilation TypeScript dans ${functionsDir}...`);

try {
  // Éviter l'exécution de `npm` sur Windows (policies / ENOENT).
  // Lance directement `tsc` depuis node_modules.
  const tscPath = path.join(functionsDir, "node_modules", "typescript", "bin", "tsc");
  execSync(`node "${tscPath}" -p tsconfig.json`, {
    cwd: functionsDir,
    stdio: "inherit",
    shell: true,
  });
  console.log("✅ Compilation réussie !");
} catch (error) {
  console.error("❌ Erreur lors de la compilation:", error.message);
  process.exit(1);
}
