import { EDITEUR } from '@/config/editeur';
import { SITE_NOM } from '@/config/site';

/** L'envoi d'emails est facultatif : il faut une clé Brevo et l'email de l'éditeur, validé chez Brevo */
export const emailConfigure = () => !!(process.env.BREVO_API_KEY && EDITEUR.email);

/** Envoie un email, avec copie à l'éditeur. Renvoie false s'il n'est pas parti. */
export async function envoyerEmail(destinataire: string, sujet: string, texte: string): Promise<boolean> {
  if (!emailConfigure()) return false;
  try {
    const reponse = await fetch(`${process.env.BREVO_API_URL || 'https://api.brevo.com'}/v3/smtp/email`, {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender: { name: SITE_NOM, email: EDITEUR.email },
        to: [{ email: destinataire }],
        ...(destinataire !== EDITEUR.email && { bcc: [{ email: EDITEUR.email }] }),
        subject: sujet,
        textContent: texte,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!reponse.ok) console.error('Email refusé par Brevo:', reponse.status);
    return reponse.ok;
  } catch (error) {
    console.error('Email non envoyé:', error instanceof Error ? error.message : error);
    return false;
  }
}
