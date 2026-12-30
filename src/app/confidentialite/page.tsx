import type { Metadata } from 'next';
import { Info, Liste, PageLegale, Section } from '@/components/PageLegale';
import { EDITEUR_COMPLET } from '@/config/editeur';
import { emailConfigure } from '@/lib/email-server';

export const metadata: Metadata = {
  title: 'Confidentialité',
  alternates: { canonical: '/confidentialite' },
  robots: { index: EDITEUR_COMPLET },
};

// À tenir à jour dès que l'application enregistre une nouvelle donnée ou utilise un nouveau service
export default function Confidentialite() {
  return (
    <PageLegale titre="Confidentialité" miseAJour="30 décembre 2026">
      <p>
        Vos données servent uniquement à faire fonctionner Notre Appart. Il n&apos;y a ni publicité ni suivi publicitaire,
        et nous ne vendons pas vos données. Le responsable de leur traitement est <Info champ="nom" />,
        joignable à <Info champ="email" />.
      </p>

      <Section titre="Ce que nous enregistrons">
        <Liste>
          <li><strong>Votre compte :</strong> adresse email, nom affiché, dates de création et de dernière connexion et, avec Google, l&apos;adresse de votre photo de profil. Votre mot de passe est géré par Firebase : nous ne pouvons pas le lire.</li>
          <li><strong>Votre profil, si vous le remplissez :</strong> prénom, nom, téléphone, salaire mensuel et répartition du budget.</li>
          <li><strong>Vos projets :</strong> membres, envies, lieux importants, appartements, photos, visites, listes de contrôle, notes et avis.</li>
          <li><strong>Votre abonnement :</strong> formule, dates et numéros de référence et, si vous vous rétractez, vos prénom, nom et email. Votre carte bancaire est saisie chez Stripe et ne passe jamais par nous.</li>
          <li><strong>Des journaux techniques :</strong> nos hébergeurs enregistrent les connexions, dont l&apos;adresse IP, pour la sécurité et le dépannage.</li>
        </Liste>
      </Section>

      <Section titre="Qui voit vos données">
        <Liste>
          <li><strong>Les membres de vos projets</strong> voient votre nom, votre email et tout ce que vous ajoutez au projet.</li>
          <li><strong>Votre salaire</strong> n&apos;est jamais montré directement, mais le budget du projet utilise le total des salaires. Dans un projet à deux, chacun peut donc déduire celui de l&apos;autre.</li>
          <li><strong>La personne qui gère le site</strong> peut accéder aux données pour le dépannage.</li>
          <li><strong>Une photo</strong> s&apos;ouvre avec son adresse complète, impossible à deviner : ne partagez pas cette adresse.</li>
        </Liste>
      </Section>

      <Section titre="Les services que nous utilisons">
        <Liste>
          <li><strong>Google Firebase</strong> : base de données en Europe, connexion aux comptes traitée aux États-Unis, photos et import d&apos;annonces.</li>
          <li><strong>Vercel</strong> (États-Unis) : hébergement du site.</li>
          <li><strong>Stripe</strong> : paiement des abonnements, demandes de rétractation et remboursements.</li>
          {emailConfigure() && <li><strong>Brevo</strong> (France) : envoi des accusés de réception par email.</li>}
          <li><strong>OpenStreetMap</strong> : votre navigateur lui demande les cartes et lui envoie les adresses à placer dessus. Ce service voit donc votre adresse IP.</li>
        </Liste>
        <p>
          Des données peuvent ainsi être traitées aux États-Unis. Ces transferts sont encadrés par les engagements
          contractuels de ces entreprises en matière de protection des données.
        </p>
      </Section>

      <Section titre="Pourquoi nous avons le droit de les utiliser">
        <Liste>
          <li>Pour vous fournir le service que vous avez demandé (contrat).</li>
          <li>Pour garder les factures (obligation légale).</li>
          <li>Pour protéger le site contre les abus (intérêt légitime).</li>
        </Liste>
        <p>Les informations facultatives de votre profil peuvent être effacées à tout moment.</p>
      </Section>

      <Section titre="Combien de temps">
        <Liste>
          <li>Vos données sont gardées tant que votre compte existe.</li>
          <li>Vous pouvez supprimer votre compte vous-même, en bas de la page « Profil ». L&apos;effacement est immédiat dans l&apos;application ; les copies de sauvegarde de Google peuvent rester jusqu&apos;à 180 jours.</li>
          <li>Dans les projets partagés, les appartements, les lieux et les envies communes que vous avez ajoutés restent pour les autres membres, sans votre nom.</li>
          <li>Les factures et les demandes de rétractation sont conservées 10 ans chez Stripe, comme preuve et pour la comptabilité.</li>
          <li>Si l&apos;admin d&apos;un projet choisit de l&apos;« anonymiser » en le supprimant, l&apos;adresse, le prix et la taille des appartements sont gardés pour des statistiques, sans lien avec les membres.</li>
        </Liste>
      </Section>

      <Section titre="Sur votre appareil">
        <p>
          Nous n&apos;utilisons aucun cookie publicitaire ni outil de mesure d&apos;audience. Votre navigateur garde seulement ce qui
          est nécessaire : votre connexion, le projet ouvert, le thème clair ou sombre et l&apos;annonce en cours d&apos;import.
        </p>
      </Section>

      <Section titre="Vos droits">
        <p>
          Vous pouvez demander à consulter, corriger, effacer ou récupérer vos données, à limiter leur utilisation ou vous y
          opposer, en écrivant à <Info champ="email" />. Nous répondons sous un mois. Si la réponse ne vous convient pas, vous pouvez vous
          adresser à la <a href="https://www.cnil.fr/fr/plaintes" className="underline">CNIL</a>.
        </p>
      </Section>
    </PageLegale>
  );
}
