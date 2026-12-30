import type { Appartement } from '@/types';

export const DUREE_VISITE_MIN = 30;

const finVisite = (debut: Date) => new Date(debut.getTime() + DUREE_VISITE_MIN * 60000);

type AvecRendezVous = Appartement & { rendezVous: Date };

/** Répartit les appartements : visites à venir, passées mais non confirmées, et à planifier */
export function trierVisites(appartements: Appartement[], maintenant = new Date()) {
  const prevues = appartements
    .filter((a): a is AvecRendezVous => !!a.rendezVous)
    .sort((a, b) => a.rendezVous.getTime() - b.rendezVous.getTime());

  return {
    aVenir: prevues.filter(a => finVisite(a.rendezVous) > maintenant),
    aConfirmer: prevues.filter(a => finVisite(a.rendezVous) <= maintenant),
    aPlanifier: appartements.filter(a => !a.rendezVous && !a.visite),
  };
}

/** « Aujourd'hui », « Demain » ou « Jeudi 14 janvier » */
export function libelleJour(date: Date, maintenant = new Date()): string {
  const jour = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const ecart = jour(date) - jour(maintenant);
  if (ecart === 0) return "Aujourd'hui";
  if (ecart === 1) return 'Demain';
  const libelle = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== maintenant.getFullYear() && { year: 'numeric' }),
  });
  return libelle[0].toUpperCase() + libelle.slice(1);
}

export const libelleHeure = (date: Date) =>
  date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Valeur d'un champ datetime-local, à l'heure de l'utilisateur */
export function versChampDate(date: Date): string {
  const n = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${n(date.getMonth() + 1)}-${n(date.getDate())}T${n(date.getHours())}:${n(date.getMinutes())}`;
}

// 20270114T170000Z
const dateCalendrier = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');

function evenement(appart: AvecRendezVous, origine: string) {
  return {
    titre: `Visite : ${appart.titre}`,
    lieu: [appart.adresse, `${appart.codePostal} ${appart.ville}`].filter(Boolean).join(', '),
    details: [
      appart.rendezVousNote,
      [appart.agence, appart.contactAgence].filter(Boolean).join(' - '),
      `${origine}/appartements/${appart.id}`,
    ].filter(Boolean).join('\n'),
    debut: dateCalendrier(appart.rendezVous),
    fin: dateCalendrier(finVisite(appart.rendezVous)),
  };
}

export function lienGoogleAgenda(appart: AvecRendezVous, origine: string): string {
  const { titre, lieu, details, debut, fin } = evenement(appart, origine);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: titre,
    dates: `${debut}/${fin}`,
    location: lieu,
    details,
  })}`;
}

const echapperIcs = (texte: string) =>
  texte.replace(/[\\;,]/g, c => `\\${c}`).replace(/\r?\n/g, '\\n');

/** La norme limite les lignes à 75 octets : la suite va à la ligne, après une espace */
function plierLigne(ligne: string): string {
  const encodeur = new TextEncoder();
  let resultat = '';
  let octets = 0;
  for (const caractere of ligne) {
    const taille = encodeur.encode(caractere).length;
    if (octets + taille > 74) {
      resultat += '\r\n ';
      octets = 1;
    }
    resultat += caractere;
    octets += taille;
  }
  return resultat;
}

/** Fichier de calendrier (iPhone, Outlook, Thunderbird...), avec un rappel une heure avant */
export function fichierIcs(appart: AvecRendezVous, origine: string, maintenant = new Date()): string {
  const { titre, lieu, details, debut, fin } = evenement(appart, origine);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Notre Appart//Visites//FR',
    'BEGIN:VEVENT',
    `UID:visite-${appart.id}@notre-appart`,
    `DTSTAMP:${dateCalendrier(maintenant)}`,
    `DTSTART:${debut}`,
    `DTEND:${fin}`,
    `SUMMARY:${echapperIcs(titre)}`,
    `LOCATION:${echapperIcs(lieu)}`,
    `DESCRIPTION:${echapperIcs(details)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${echapperIcs(titre)}`,
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(plierLigne).join('\r\n');
}
