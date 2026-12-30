import type { Metadata } from 'next';
import { Info, Liste, PageLegale, Section } from '@/components/PageLegale';
import { EDITEUR_COMPLET } from '@/config/editeur';
import { getPaidPlans, SUBSCRIPTION_PLANS } from '@/config/subscription-plans';

export const metadata: Metadata = {
  title: 'Conditions d\'utilisation et de vente',
  alternates: { canonical: '/conditions' },
  robots: { index: EDITEUR_COMPLET },
};

const prix = (montant: number) => montant.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export default function Conditions() {
  return (
    <PageLegale titre="Conditions d'utilisation et de vente" miseAJour="30 décembre 2026">
      <p>
        Ces conditions s&apos;appliquent entre vous et l&apos;éditeur de Notre Appart : <Info champ="nom" />,
        {' '}<Info champ="adresse" />, <Info champ="email" />, <Info champ="telephone" />.
        En créant un compte, vous les acceptez.
      </p>

      <Section titre="Le service">
        <p>
          Notre Appart aide à organiser une recherche d&apos;appartement à plusieurs. Ce n&apos;est ni une agence immobilière ni
          un site d&apos;annonces : nous ne vérifions pas les annonces que vous ajoutez. Vérifiez toujours un logement et son
          propriétaire avant de vous engager ou de payer.
        </p>
      </Section>

      <Section titre="Votre compte">
        <Liste>
          <li>Donnez une adresse email valide et gardez votre mot de passe pour vous.</li>
          <li>N&apos;ajoutez que des contenus que vous avez le droit d&apos;utiliser, et rien d&apos;illégal ou de blessant.</li>
          <li>N&apos;essayez pas de perturber le service ou d&apos;accéder aux données des autres.</li>
          <li>Un compte qui ne respecte pas ces règles peut être suspendu, après vous avoir prévenu sauf urgence.</li>
        </Liste>
      </Section>

      <Section titre="Prix">
        <Liste>
          <li>{SUBSCRIPTION_PLANS.free.name} : {prix(0)}, sans limite de durée.</li>
          {getPaidPlans().map(plan => <li key={plan.id}>{plan.name} : {prix(plan.price)} par mois, toutes taxes comprises.</li>)}
        </Liste>
        <p>
          Le contenu de chaque formule est décrit sur la page « Abonnement ». Le paiement se fait par carte bancaire, avec
          Stripe. L&apos;abonnement est renouvelé et prélevé chaque mois jusqu&apos;à sa résiliation. Si le prix change, vous êtes
          prévenu par email au moins un mois avant et vous pouvez résilier.
        </p>
      </Section>

      <Section titre="Essai gratuit">
        <p>
          Le premier abonnement d&apos;un compte commence par 14 jours gratuits. Une carte bancaire est demandée. Sans résiliation
          avant la fin de l&apos;essai, le premier mois est prélevé automatiquement.
        </p>
      </Section>

      <Section titre="Résilier">
        <p>
          Vous pouvez résilier à tout moment depuis la page « Abonnement ». La résiliation est immédiate : vous repassez au plan
          gratuit et plus rien n&apos;est prélevé. Le mois en cours n&apos;est pas remboursé, sauf en cas de rétractation.
        </p>
      </Section>

      <Section titre="Droit de rétractation : 14 jours">
        <p>
          Vous pouvez changer d&apos;avis sans donner de raison pendant 14 jours après la souscription. Si le dernier jour
          tombe un week-end ou un jour férié, le délai va jusqu&apos;au jour ouvrable suivant.
        </p>
        <p>
          Sur la page « Abonnement », utilisez le bouton « Renoncer au contrat ici », puis « Confirmer la rétractation ».
          L&apos;abonnement s&apos;arrête et le remboursement est lancé aussitôt. Vous pouvez aussi écrire à{' '}
          <Info champ="email" /> en indiquant votre nom, l&apos;email de votre compte et la phrase « Je me rétracte de mon
          abonnement Notre Appart ».
        </p>
        <p>
          Nous vous remboursons tout ce que vous avez payé pour cet abonnement sous 14 jours au plus, avec le même moyen de
          paiement. Aucune somme n&apos;est retenue pour les jours déjà utilisés.
        </p>
      </Section>

      <Section titre="Garanties et responsabilité">
        <p>
          Vous bénéficiez de la garantie légale de conformité des services numériques, pendant toute la durée de
          l&apos;abonnement. Si le service ne fonctionne pas comme prévu, écrivez-nous : nous le corrigeons ou, si ce n&apos;est pas
          possible, vous pouvez obtenir une réduction du prix ou mettre fin au contrat.
        </p>
        <p>
          Nous faisons de notre mieux pour garder le service disponible, sans pouvoir l&apos;assurer en permanence. Rien dans ces
          conditions ne limite les droits que la loi vous donne.
        </p>
      </Section>

      <Section titre="En cas de désaccord">
        <p>
          Écrivez d&apos;abord à <Info champ="email" />. Si nous ne trouvons pas de solution, vous pouvez vous adresser
          gratuitement au médiateur de la consommation : <Info champ="mediateur" />. Le droit français s&apos;applique, et vous pouvez
          toujours saisir le tribunal compétent.
        </p>
      </Section>
    </PageLegale>
  );
}
