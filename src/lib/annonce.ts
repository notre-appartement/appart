import { estUrlHttpsSur, SITES_PHOTOS } from './url.ts';

/** Champs du formulaire d'ajout reconnus dans le texte d'une annonce. Un champ absent n'a pas été trouvé. */
export interface AnnonceLue {
  titre?: string;
  prix?: number;
  charges?: number;
  depotGarantie?: number;
  fraisAgence?: number;
  surface?: number;
  pieces?: number;
  chambres?: number;
  etage?: number;
  ascenseur?: boolean;
  meuble?: boolean;
  adresse?: string;
  ville?: string;
  codePostal?: string;
  description?: string;
  lienAnnonce?: string;
}

/** Où la page d'import dépose l'annonce lue, pour préremplir le formulaire d'ajout */
export const CLE_ANNONCE = 'annonce-collee';

// « 1 250,50 » : le chiffre précédent est exclu pour ne pas lire « 69003 850 € » comme 3 850 €
const NOMBRE = '(?<![\\d.,])(\\d{1,3}(?: \\d{3})+|\\d+)([.,]\\d{1,2})?(?!\\d)';
const MONTANT = `${NOMBRE} ?(?:€|euros?\\b|eur\\b)`;
// Entre un intitulé et sa valeur : « Charges : 50 € », ou la valeur à la ligne suivante
const SEPARATEUR = '(?: ?\\([^)\\n]*\\))?(?: de| d\'un montant de)? ?:? ?\\n? ?';

const VOIES = 'rue|avenue|av\\.|boulevard|bd|place|chemin|all[ée]e|impasse|quai|cours|route|square|passage';
const TITRES_SECTIONS =
  /^(voir (plus|moins)|(les )?crit[èe]res|caract[ée]ristiques|localisation|[ée]nergie|bilan|dpe|diagnostic|contacter|signaler|informations|prix|honoraires|loyer|r[ée]f[ée]rence)/i;

const sansAccents = (texte: string) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const versNombre = (entier: string, decimales = '') =>
  Number(entier.replace(/ /g, '') + decimales.replace(',', '.'));

function montantApres(texte: string, intitule: string): number | undefined {
  const trouve = texte.match(new RegExp(`(?:${intitule})${SEPARATEUR}${MONTANT}`));
  return trouve ? versNombre(trouve[1], trouve[2]) : undefined;
}

function montantAvant(texte: string, intitule: string): number | undefined {
  const trouve = texte.match(new RegExp(`${MONTANT} ?(?:${intitule})`));
  return trouve ? versNombre(trouve[1], trouve[2]) : undefined;
}

function lireLoyer(texte: string): { montant: number; chargesComprises: boolean } | undefined {
  const autreMontant = /(charges?|garantie|caution|honoraires|frais|etat des lieux|assurance|taxe|de reference|complement|majore)[^\n€]*(\n ?)?$/;
  let premier: { montant: number; chargesComprises: boolean } | undefined;

  for (const trouve of texte.matchAll(new RegExp(MONTANT, 'g'))) {
    const montant = versNombre(trouve[1], trouve[2]);
    if (montant < 100 || montant > 20000) continue;

    const avant = texte.slice(Math.max(0, trouve.index - 60), trouve.index);
    const apres = texte.slice(trouve.index + trouve[0].length, trouve.index + trouve[0].length + 40);
    if (autreMontant.test(avant.replace(/charges comprises|hors charges/g, ''))) continue;
    if (/^ ?(\/|par) ?(m²|m2|an\b)/.test(apres) || /^ ?(et|a) \d/.test(apres)) continue;
    if (/^ ?(\/ ?mois )?(de |d')?(provisions?|charges(?! comprises)|honoraires|frais|depot|caution|garantie)/.test(apres)) continue;
    if (/(entre [^\n]* et|energie[^\n]*) ?$/.test(avant)) continue;

    const loyer = { montant, chargesComprises: /^[^\n€]{0,20}\n?[^\n€]{0,10}(\bcc\b|c\.c|charges comprises)/.test(apres) };
    if (/loyer[^\n€]*\n? ?$/.test(avant)) return loyer;
    premier ??= loyer;
  }
  return premier;
}

function lireSurface(texte: string): number | undefined {
  for (const trouve of texte.matchAll(/(?<![\d.,])(\d{1,4})([.,]\d{1,2})? ?m(?:²|2)(?![a-z0-9])/g)) {
    const avant = texte.slice(Math.max(0, trouve.index - 25), trouve.index);
    if (/(balcon|terrasse|terrain|jardin|cave|loggia|sejour|salon|chambre|cuisine|parking)[^\n]*$/.test(avant)) continue;
    const surface = versNombre(trouve[1], trouve[2]);
    if (surface >= 5) return surface;
  }
  return undefined;
}

/** « 3 pièces », ou « Pièces » suivi de la valeur à la ligne */
function lireCompte(texte: string, mot: string): number | undefined {
  const trouve =
    texte.match(new RegExp(`(?<!\\d)(\\d{1,2}) ?${mot}s?(?![a-z])`)) ??
    texte.match(new RegExp(`${mot}s? ?:? ?\\n? ?(\\d{1,2})(?![\\d ]*(?:€|m²|m2|\\d))`));
  return trouve ? Number(trouve[1]) : undefined;
}

function lirePieces(texte: string): number | undefined {
  const type = texte.match(/(?<![a-z0-9])[tf]([1-9])(?:bis)?(?![a-z0-9])/);
  return lireCompte(texte, 'piece') ?? (type ? Number(type[1]) : /(?<![a-z])studio(?![a-z])/.test(texte) ? 1 : undefined);
}

function lireEtage(texte: string): number | undefined {
  const trouve =
    texte.match(/(?<!\d)(\d{1,2}) ?(?:er|e|eme|ieme|nd) etage(?!s)/) ??
    texte.match(/(?<![a-z])etage(?: de votre bien| du bien)? ?:? ?\n? ?(\d{1,2})(?!\d)/);
  if (trouve) return Number(trouve[1]);
  return /rez[- ]de[- ]chaussee/.test(texte) ? 0 : undefined;
}

const PREFIXES_VILLE = /^(?:(?:location|louer|appartement|studio|maison|ville|localisation|secteur|quartier|adresse)(?: |$))+/i;

function lireVille(texte: string): { ville?: string; codePostal?: string } {
  let codeSeul: string | undefined;
  for (const ligne of texte.split('\n')) {
    for (const trouve of ligne.matchAll(/(?<![\d.,])(0[1-9]|[1-8]\d|9[0-8])\d{3}(?!\d| ?€| ?euros?| ?m²)/g)) {
      const avant = ligne.slice(0, trouve.index);
      if (/r[ée]f\.?[^,]*$|r[ée]f[ée]rence[^,]*$/i.test(avant)) continue;

      const mots = '(\\p{Lu}[\\p{L}\'’-]*(?: (?:\\p{Lu}[\\p{L}\'’-]*|sur|sous|la|le|les|lès|de|du|des|en|et|aux?))*)';
      const villeAvant = avant.match(new RegExp(`${mots}(?: \\d{1,2} ?(?:er|e|[èe]me))? ?\\(?$`, 'u'))?.[1].replace(PREFIXES_VILLE, '');
      const villeApres = ligne.slice(trouve.index + 5).match(new RegExp(`^\\)? ?-? ?${mots}`, 'u'))?.[1];
      // « 12 rue Victor Hugo 69003 Lyon » : ne pas prendre la rue pour la ville
      const apresUneVoie = new RegExp(`(?:${VOIES}) `, 'i').test(avant);
      const ville = apresUneVoie ? villeApres : villeAvant || villeApres;
      if (ville) return { ville, codePostal: trouve[0] };
      codeSeul ??= trouve[0];
    }
  }
  return { codePostal: codeSeul };
}

function lireTitre(lignes: string[]): string | undefined {
  return lignes.find(l =>
    l.length >= 8 && l.length <= 120 &&
    /(?<!\p{L})(appartement|studio|duplex|loft|[TF][1-9])(?!\p{L})/iu.test(l) &&
    !/[>›|]|€|^(accueil|voir|retour|description|d'autres|annonces?)(?!\p{L})/iu.test(l)
  );
}

function lireDescription(lignes: string[]): string | undefined {
  const debut = lignes.findIndex(l => /^description ?:?$/i.test(l));
  if (debut !== -1) {
    const suite = lignes.slice(debut + 1);
    const fin = suite.findIndex((l, i) => i > 0 && l.length < 60 && TITRES_SECTIONS.test(l));
    const texte = (fin === -1 ? suite : suite.slice(0, fin)).join('\n').slice(0, 5000);
    if (texte) return texte;
  }
  // Sans intitulé, le paragraphe le plus long est presque toujours la description
  const plusLong = lignes.reduce((a, b) => (b.length > a.length ? b : a), '');
  return plusLong.length >= 80 ? plusLong.slice(0, 5000) : undefined;
}

function lireRue(texte: string): string | undefined {
  const avecNumero = texte.match(
    new RegExp(`(?<!\\d)\\d{1,4}(?: ?(?:bis|ter))?,? (?:${VOIES}) [^\\n,\\d(]{2,60}`, 'i')
  )?.[0];
  if (avecNumero) return avecNumero.trim();

  // Sans numéro, seulement en début de ligne ou après « situé », et suivi d'un nom propre
  // (pas « proche de la rue… » ni « place de parking »)
  const voies = VOIES.split('|').map(v => `[${v[0]}${v[0].toUpperCase()}]${v.slice(1)}`).join('|');
  return texte.match(
    new RegExp(`(?:^|[Ss]itué(?:e)? )((?:${voies}) (?:de la |de l'|de |du |des |d'|la |le )?\\p{Lu}[^\\n,.\\d(]{1,50})`, 'mu')
  )?.[1].trim();
}

/** Photos d'une page copiée : le navigateur joint au texte le HTML, donc l'adresse des images. */
export function lirePhotos(html: string): string[] {
  const photos = new Map<string, string>();
  for (const [balise] of html.slice(0, 3_000_000).matchAll(/<(?:img|source)\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi)) {
    const attribut = (nom: string) =>
      balise.match(new RegExp(`\\s${nom}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'))?.slice(1).find(Boolean)?.replace(/&amp;/g, '&');

    // Icônes et avatars
    if ([attribut('width'), attribut('height')].some(taille => taille && Number(taille) < 80)) continue;

    // Dans srcset, la plus grande image est la dernière
    const plusGrande = attribut('srcset')?.trim().split(/,\s+/).at(-1)?.split(/\s+/)[0];
    for (const url of [plusGrande, attribut('src'), attribut('data-src')]) {
      if (!estUrlHttpsSur(url, SITES_PHOTOS) || /\.(svg|gif)(\?|$)|logo|icon|avatar|profile/i.test(url)) continue;
      // La même photo existe en plusieurs tailles, qui ne diffèrent que par les paramètres
      const cle = url.split('?')[0];
      if (!photos.has(cle) || (/large/i.test(url) && !/large/i.test(photos.get(cle)!))) photos.set(cle, url);
      break;
    }
  }
  return [...photos.values()].slice(0, 40);
}

/**
 * Lit le texte copié depuis la page d'une annonce de location, quel que soit le site.
 * Le résultat est une aide à la saisie : il doit toujours être relu avant l'enregistrement.
 */
export function lireAnnonce(texteColle: string): AnnonceLue {
  const lignes = texteColle
    .slice(0, 50000)
    .split(/\r?\n/)
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const original = lignes.join('\n');
  const texte = sansAccents(original);

  const charges =
    montantAvant(texte, '(?:\\/ ?mois )?(?:de |d\'|pour )?(?:les )?(?:provisions? (?:pour|sur) )?charges(?! comprises)') ??
    montantApres(texte, '(?<!hors |\\+ |et )(?:provisions? (?:pour|sur) (?:les )?)?charges(?: locatives| mensuelles| forfaitaires)?');
  const loyer = lireLoyer(texte);
  // Le formulaire sépare le loyer des charges
  const prix = loyer && loyer.chargesComprises && charges && charges < loyer.montant
    ? Math.round((loyer.montant - charges) * 100) / 100
    : loyer?.montant;

  const adresse = lireRue(original);

  const lue: AnnonceLue = {
    titre: lireTitre(lignes),
    prix,
    charges,
    depotGarantie: montantApres(texte, 'depot de garantie|caution'),
    fraisAgence: montantApres(texte, 'honoraires(?: d\'agence| (?:a la )?charge(?: du)? locataire| ttc)?|frais d\'agence'),
    surface: lireSurface(texte),
    pieces: lirePieces(texte),
    chambres: lireCompte(texte, 'chambre'),
    etage: lireEtage(texte),
    ascenseur: /ascenseur/.test(texte)
      ? !/(sans|pas d'|pas de|aucun) ?ascenseur|ascenseur ?:? ?\n? ?non/.test(texte)
      : undefined,
    meuble: /(?<!\p{L})meubl[ée]e?s?(?!\p{L})/iu.test(original) && /(?<!\p{L})meublé/iu.test(original)
      ? !/non[- ]meuble|meublee? ?:? ?\n? ?non(?![a-z])/.test(texte)
      : undefined,
    adresse,
    ...lireVille(original),
    description: lireDescription(lignes),
  };

  return Object.fromEntries(Object.entries(lue).filter(([, valeur]) => valeur !== undefined));
}
