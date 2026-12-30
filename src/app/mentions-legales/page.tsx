import type { Metadata } from 'next';
import { Info, PageLegale, Section } from '@/components/PageLegale';
import { EDITEUR_COMPLET } from '@/config/editeur';

export const metadata: Metadata = {
  title: 'Mentions légales',
  alternates: { canonical: '/mentions-legales' },
  robots: { index: EDITEUR_COMPLET },
};

export default function MentionsLegales() {
  return (
    <PageLegale titre="Mentions légales" miseAJour="30 décembre 2026">
      <Section titre="Éditeur du site">
        <p>
          Nom : <Info champ="nom" /><br />
          Statut : <Info champ="statut" /><br />
          SIREN : <Info champ="siren" /><br />
          Adresse : <Info champ="adresse" /><br />
          Email : <Info champ="email" /><br />
          Téléphone : <Info champ="telephone" />
        </p>
        <p>Responsable de la publication : <Info champ="nom" />.</p>
      </Section>
      <Section titre="Hébergeur du site">
        <p>
          Vercel Inc.<br />
          440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis<br />
          Téléphone : +1 559 288 7060 — <a href="https://vercel.com" className="underline">vercel.com</a>
        </p>
        <p>Les données de l&apos;application sont hébergées par Google, avec son service Firebase.</p>
      </Section>
      <Section titre="Contenus">
        <p>
          Les annonces et les photos ajoutées par les membres restent la propriété de leurs auteurs. Elles ne sont
          montrées qu&apos;aux membres du projet concerné. Pour signaler un contenu, écrivez à <Info champ="email" />.
        </p>
        <p>
          Les cartes viennent d&apos;<a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a> et
          de ses contributeurs. Notre Appart n&apos;est lié à aucun site d&apos;annonces.
        </p>
      </Section>
    </PageLegale>
  );
}
