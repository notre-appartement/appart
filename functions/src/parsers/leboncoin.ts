export interface ParsedAppartement {
  titre: string;
  prix: number;
  charges?: number;
  surface: number;
  pieces: number;
  chambres?: number;
  adresse: string;
  ville: string;
  codePostal: string;
  description: string;
  photos: string[] | Array<{url: string; base64: string; mimeType: string}>;
  etage?: number;
  ascenseur?: boolean;
  meuble?: boolean;
  lienAnnonce: string;
}

/**
 * Extrait un prix depuis un texte (ex: "850 €" -> 850)
 * @param {string} text - Le texte contenant le prix
 * @return {number} Le prix extrait ou 0 si non trouvé
 */
function extractPrice(text: string): number {
  if (!text) return 0;
  const match = text.match(/(\d+[\s,.]?\d*)/);
  if (match) {
    return parseInt(match[1].replace(/[\s,.]/g, ""), 10);
  }
  return 0;
}

/**
 * Extrait un nombre depuis un texte
 * @param {string} text - Le texte contenant le nombre
 * @return {number | undefined} Le nombre extrait ou undefined si non trouvé
 */
function extractNumber(text: string): number | undefined {
  if (!text) return undefined;
  const match = text.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : undefined;
}

/**
 * Parse une adresse pour extraire ville, code postal et adresse
 * @param {string} addressText - Le texte de l'adresse à parser
 * @return {{ ville: string; codePostal: string; adresse: string }} Un objet avec ville, code postal et adresse
 */
function parseAddress(addressText: string): { ville: string; codePostal: string; adresse: string } {
  if (!addressText) {
    return {ville: "", codePostal: "", adresse: ""};
  }

  // Chercher un code postal (5 chiffres)
  const cpMatch = addressText.match(/\b(\d{5})\b/);
  const codePostal = cpMatch ? cpMatch[1] : "";

  // Extraire la ville (généralement après le code postal ou à la fin)
  let ville = "";
  if (cpMatch && cpMatch.index !== undefined) {
    const afterCp = addressText.substring(cpMatch.index + cpMatch[0].length).trim();
    ville = afterCp.split(/[,\n]/)[0].trim();
  } else {
    // Si pas de code postal, prendre le dernier mot (probablement la ville)
    const parts = addressText.split(/[,\n]/);
    ville = parts[parts.length - 1].trim();
  }

  // L'adresse complète
  const adresse = addressText.trim();

  return {ville, codePostal, adresse};
}

interface DOMDataInput {
  titre?: string;
  prixText?: string;
  surfaceText?: string;
  piecesText?: string;
  adresseFull?: string;
  description?: string;
  photos?: string[] | Array<{url: string; base64?: string; mimeType?: string}>;
}

/**
 * Parse les données extraites depuis le DOM JavaScript
 * @param {DOMDataInput} domData - Les données extraites depuis le DOM
 * @param {string} url - L'URL de la page
 * @return {ParsedAppartement | null}
 */
export function parseLeBonCoinFromDOM(domData: DOMDataInput, url: string): ParsedAppartement | null {
  try {
    // Titre
    const titre = domData.titre || "Appartement à louer";

    // Prix
    const prix = extractPrice(domData.prixText || "");

    // Surface
    const surface = extractNumber(domData.surfaceText || "") || 0;

    // Pièces
    const pieces = extractNumber(domData.piecesText || "") || 0;

    // Adresse - Essayer d'abord depuis adresseFull, sinon depuis la description
    const adresseData = parseAddress(domData.adresseFull || "");

    // Si l'adresse n'est pas trouvée, essayer de l'extraire depuis la description
    if (!adresseData.ville && !adresseData.codePostal && domData.description) {
      // Chercher des patterns comme "VILLE - Quartier" ou "VILLE (Code Postal)"
      const villeMatch = domData.description.match(/([A-Z][A-Z\s-]+)\s*-\s*([A-Z][a-z\s]+)/);
      if (villeMatch) {
        adresseData.ville = villeMatch[1].trim();
        adresseData.adresse = villeMatch[2].trim();
      } else {
        // Chercher juste une ville en majuscules au début de la description
        const villeMatch2 = domData.description.match(/^([A-Z][A-Z\s-]{2,})\s/);
        if (villeMatch2) {
          adresseData.ville = villeMatch2[1].trim();
        }
      }

      // Chercher un code postal dans la description
      const cpMatch = domData.description.match(/\b(\d{5})\b/);
      if (cpMatch) {
        adresseData.codePostal = cpMatch[1];
      }
    }

    // Description
    const description = domData.description || "";

    // Photos - Extraire les URLs ou les données base64
    let photos: string[] = [];
    if (Array.isArray(domData.photos)) {
      if (domData.photos.length > 0 && typeof domData.photos[0] === "object" && "base64" in domData.photos[0]) {
        // Si on a des données base64, extraire les URLs (on utilisera base64 côté serveur)
        photos = (domData.photos as Array<{url: string; base64: string; mimeType: string}>)
          .map((p) => p.url)
          .filter(Boolean);
      } else {
        // Sinon, ce sont juste des URLs
        photos = domData.photos.filter((p: string | {url: string}) => typeof p === "string");
      }
    }

    return {
      titre,
      prix,
      surface,
      pieces,
      adresse: adresseData.adresse || adresseData.ville || "",
      ville: adresseData.ville || "",
      codePostal: adresseData.codePostal || "",
      description,
      photos: photos.slice(0, 10), // Limiter à 10 photos
      lienAnnonce: url,
    };
  } catch (error) {
    console.error("Erreur lors du parsing DOM:", error);
    return null;
  }
}
