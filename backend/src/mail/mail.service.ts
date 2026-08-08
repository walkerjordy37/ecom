import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

/** Données nécessaires à l'e-mail de confirmation d'annulation */
export interface CancellationMailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  boutiqueName: string;
  boutiqueEmail?: string | null;
  /** Motif d'annulation saisi par le client (optionnel) */
  cancellationReason?: string;
  items: { name: string; variantLabel?: string; quantity: number; unitPrice: number }[];
  deliveryPrice: number;
  total: number;
  /** Formaté FCFA, ex. "20 000 FCFA" */
  formatPrice: (value: number) => string;
}

/** Données de l'alerte d'annulation envoyée au VENDEUR */
export interface SellerCancellationMailData {
  orderNumber: string;
  /** Nom de la boutique (en-tête) */
  boutiqueName: string;
  /** Adresse du vendeur (destinataire) */
  sellerEmail: string;
  customerName: string;
  customerPhone: string;
  /** Motif d'annulation saisi par le client (optionnel) */
  cancellationReason?: string;
  items: { name: string; variantLabel?: string; quantity: number; unitPrice: number }[];
  deliveryPrice: number;
  total: number;
  /** Formaté FCFA, ex. "20 000 FCFA" */
  formatPrice: (value: number) => string;
}

/** Données de la confirmation de commande envoyée au CLIENT quand le vendeur confirme */
export interface OrderConfirmationMailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  boutiqueName: string;
  /** E-mail de la boutique (répondre-à, optionnel) */
  boutiqueEmail?: string | null;
  items: { name: string; variantLabel?: string; quantity: number; unitPrice: number }[];
  deliveryPrice: number;
  total: number;
  /** Formaté FCFA, ex. "20 000 FCFA" */
  formatPrice: (value: number) => string;
}

/**
 * E-mails transactionnels via Resend (https://resend.com).
 *
 * - Sans `RESEND_API_KEY` (dev / CI / tests) : mode DRY-RUN — l'e-mail est
 *   loggé en console mais RIEN n'est envoyé, et aucune erreur n'est levée :
 *   le reste de l'application fonctionne normalement.
 * - `MAIL_FROM` doit être une adresse d'un domaine vérifié chez Resend
 *   (repli sur `onboarding@resend.dev` : Resend l'autorise pour tester vers
 *   sa propre boîte mail uniquement).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;

  constructor(config: ConfigService) {
    const apiKey = config.get<string>('RESEND_API_KEY')?.trim();
    this.resend = apiKey ? new Resend(apiKey) : null;
    this.from = this.buildFrom(config);
    if (this.resend && config.get<string>('MAIL_FROM')?.trim() === 'onboarding@resend.dev') {
      // Piège courant : onboarding@resend.dev (mode test) ne délivre que vers
      // la propre boîte du compte Resend — jamais vers les clients.
      this.logger.warn(
        '[mail] RESEND_API_KEY configurée mais MAIL_FROM=onboarding@resend.dev (mode test) — ' +
          'configurez un domaine VÉRIFIÉ (ex. noreply@votre-domaine.com) pour livrer les e-mails clients.',
      );
    }
  }

  /** Adresse d'expédition : MAIL_FROM_NAME <MAIL_FROM> */
  private readonly from: string;

  /** Vrai si une clé API Resend est configurée */
  get isConfigured(): boolean {
    return this.resend !== null;
  }

  private buildFrom(config: ConfigService): string {
    const name = config.get<string>('MAIL_FROM_NAME')?.trim() ?? '';
    const email =
      config.get<string>('MAIL_FROM')?.trim() ?? 'onboarding@resend.dev';
    return name ? `${name} <${email}>` : email;
  }

  /**
   * Confirmation d'annulation de commande — envoyée au client.
   * Ne jette JAMAIS : un échec d'envoi ne doit pas faire échouer l'annulation.
   */
  async sendOrderCancellation(data: CancellationMailData): Promise<void> {
    const { subject, html } = this.buildCancellationEmail(data);
    if (!this.resend) {
      this.logger.warn(
        `[mail] DRY-RUN (aucune RESEND_API_KEY) — e-mail annulation non envoyé.\n` +
          `  À : ${data.customerEmail}\n  Sujet : ${subject}\n  Boutique : ${data.boutiqueName}`,
      );
      return;
    }
    try {
      const { error } = await this.resend.emails.send({
        from: this.from,
        to: data.customerEmail,
        replyTo: data.boutiqueEmail || undefined,
        subject,
        html,
      });
      if (error) {
        this.logger.error(
          `[mail] échec Resend pour ${data.orderNumber} : ${error.message}`,
        );
      } else {
        this.logger.log(
          `[mail] confirmation d'annulation envoyée pour ${data.orderNumber} → ${data.customerEmail}`,
        );
      }
    } catch (err) {
      this.logger.error(
        `[mail] exception Resend pour ${data.orderNumber} : ${(err as Error).message}`,
      );
    }
  }

  /**
   * Confirmation de commande — envoyée au CLIENT quand le vendeur confirme.
   * Ne jette JAMAIS : un échec d'envoi ne doit pas faire échouer la mise à jour de statut.
   */
  async sendOrderConfirmation(data: OrderConfirmationMailData): Promise<void> {
    const { subject, html } = this.buildOrderConfirmationEmail(data);
    if (!this.resend) {
      this.logger.warn(
        `[mail] DRY-RUN (aucune RESEND_API_KEY) — confirmation de commande non envoyée.\n` +
          `  À : ${data.customerEmail}\n  Sujet : ${subject}\n  Boutique : ${data.boutiqueName}`,
      );
      return;
    }
    try {
      const { error } = await this.resend.emails.send({
        from: this.from,
        to: data.customerEmail,
        replyTo: data.boutiqueEmail || undefined,
        subject,
        html,
      });
      if (error) {
        this.logger.error(
          `[mail] échec Resend confirmation ${data.orderNumber} : ${error.message}`,
        );
      } else {
        this.logger.log(
          `[mail] confirmation envoyée pour ${data.orderNumber} → ${data.customerEmail}`,
        );
      }
    } catch (err) {
      this.logger.error(
        `[mail] exception Resend confirmation ${data.orderNumber} : ${(err as Error).message}`,
      );
    }
  }

  /**
   * Alerte d'annulation — envoyée au VENDEUR quand un client annule.
   * Ne jette JAMAIS : un échec d'envoi ne doit pas faire échouer l'annulation.
   */
  async sendSellerCancellationNotice(data: SellerCancellationMailData): Promise<void> {
    const { subject, html } = this.buildSellerCancellationEmail(data);
    if (!this.resend) {
      this.logger.warn(
        `[mail] DRY-RUN (aucune RESEND_API_KEY) — alerte annulation vendeur non envoyée.\n` +
          `  À : ${data.sellerEmail}\n  Sujet : ${subject}\n  Boutique : ${data.boutiqueName}`,
      );
      return;
    }
    try {
      const { error } = await this.resend.emails.send({
        from: this.from,
        to: data.sellerEmail,
        subject,
        html,
      });
      if (error) {
        this.logger.error(
          `[mail] échec Resend alerte vendeur ${data.orderNumber} : ${error.message}`,
        );
      } else {
        this.logger.log(
          `[mail] alerte annulation envoyée au vendeur pour ${data.orderNumber} → ${data.sellerEmail}`,
        );
      }
    } catch (err) {
      this.logger.error(
        `[mail] exception Resend alerte vendeur ${data.orderNumber} : ${(err as Error).message}`,
      );
    }
  }

  /** Contenu (sujet + HTML) de la confirmation de commande au CLIENT — pur, testable */
  buildOrderConfirmationEmail(data: OrderConfirmationMailData): {
    subject: string;
    html: string;
  } {
    const subject = `Votre commande ${data.orderNumber} est confirmée`;
    const itemsHtml = data.items
      .map(
        (i) => `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee;color:#333">
              <strong>${escapeHtml(i.name)}</strong>
              ${i.variantLabel ? `<br/><span style="color:#888;font-size:12px">${escapeHtml(i.variantLabel)}</span>` : ''}
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:center;color:#333">× ${i.quantity}</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;color:#333">${data.formatPrice(i.unitPrice * i.quantity)}</td>
          </tr>`,
      )
      .join('');
    const deliveryHtml = `<tr><td style="padding:8px 0;color:#666">Livraison</td><td></td><td style="padding:8px 0;text-align:right;color:#666">${data.deliveryPrice === 0 ? 'Gratuite' : data.formatPrice(data.deliveryPrice)}</td></tr>`;

    const html = `
<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <div style="background:#0f5132;padding:22px 28px;color:#a7e0bf">
      <div style="font-size:18px;font-weight:bold;color:#ffffff">${escapeHtml(data.boutiqueName)}</div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-top:2px">Commande confirmée ✓</div>
    </div>
    <div style="padding:28px">
      <p style="color:#333;font-size:15px">Bonjour <strong>${escapeHtml(data.customerName)}</strong>,</p>
      <p style="color:#555;font-size:14px;line-height:1.6">
        Bonne nouvelle : votre commande <strong>${data.orderNumber}</strong> a été
        <strong style="color:#0f5132">confirmée</strong> par ${escapeHtml(data.boutiqueName)}.
        La boutique va vous contacter sur WhatsApp pour convenir du paiement et de la livraison.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px">
        <thead>
          <tr><th style="text-align:left;padding-bottom:8px;color:#888;font-size:12px;text-transform:uppercase">Article</th>
          <th style="text-align:center;color:#888;font-size:12px;text-transform:uppercase">Qté</th>
          <th style="text-align:right;color:#888;font-size:12px;text-transform:uppercase">Montant</th></tr>
        </thead>
        <tbody>
          ${itemsHtml}
          ${deliveryHtml}
          <tr>
            <td style="padding:12px 0;font-weight:bold;color:#0d1117">Total de la commande</td>
            <td></td>
            <td style="padding:12px 0;text-align:right;font-weight:bold;color:#0d1117">${data.formatPrice(data.total)}</td>
          </tr>
        </tbody>
      </table>
      <p style="color:#777;font-size:12px;line-height:1.6">
        Vous pouvez suivre l'évolution de votre commande depuis l'espace client de ${escapeHtml(data.boutiqueName)}.
        Une question ? Répondez à cet e-mail ou contactez directement la boutique.
      </p>
    </div>
    <div style="background:#faf8f4;padding:14px 28px;color:#999;font-size:11px;text-align:center">
      ${escapeHtml(data.boutiqueName)} — e-mail automatique, merci de ne pas y répondre.
    </div>
  </div>
</body>
</html>`;

    return { subject, html };
  }

  /** Contenu (sujet + HTML) de l'alerte d'annulation au VENDEUR — pur, testable */
  buildSellerCancellationEmail(data: SellerCancellationMailData): {
    subject: string;
    html: string;
  } {
    const subject = `Commande ${data.orderNumber} annulée par ${data.customerName}`;
    const itemsHtml = data.items
      .map(
        (i) => `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee;color:#333">
              <strong>${escapeHtml(i.name)}</strong>
              ${i.variantLabel ? `<br/><span style="color:#888;font-size:12px">${escapeHtml(i.variantLabel)}</span>` : ''}
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:center;color:#333">× ${i.quantity}</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;color:#333">${data.formatPrice(i.unitPrice * i.quantity)}</td>
          </tr>`,
      )
      .join('');
    const deliveryHtml = `<tr><td style="padding:8px 0;color:#666">Livraison</td><td></td><td style="padding:8px 0;text-align:right;color:#666">${data.deliveryPrice === 0 ? 'Gratuite' : data.formatPrice(data.deliveryPrice)}</td></tr>`;

    const html = `
<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <div style="background:#7a1f1f;padding:22px 28px;color:#e8c9a8">
      <div style="font-size:18px;font-weight:bold;color:#ffffff">${escapeHtml(data.boutiqueName)}</div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-top:2px">Alerte — commande annulée</div>
    </div>
    <div style="padding:28px">
      <p style="color:#333;font-size:15px">Bonjour,</p>
      <p style="color:#555;font-size:14px;line-height:1.6">
        La commande <strong>${data.orderNumber}</strong> a été <strong style="color:#c0392b">annulée par ${escapeHtml(data.customerName)}</strong>.
        Les articles ont été remis en stock.
      </p>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px">
        <tr>
          <td style="padding:8px 0;color:#666">Client</td>
          <td style="padding:8px 0;text-align:right;color:#333"><strong>${escapeHtml(data.customerName)}</strong></td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:#666">Téléphone</td>
          <td style="padding:8px 0;text-align:right;color:#333">${escapeHtml(data.customerPhone)}</td>
        </tr>
        ${data.cancellationReason ? `<tr><td style="padding:8px 0;color:#666">Motif indiqué</td><td style="padding:8px 0;text-align:right;color:#333"><em>${escapeHtml(data.cancellationReason)}</em></td></tr>` : ''}
      </table>
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px">
        <thead>
          <tr><th style="text-align:left;padding-bottom:8px;color:#888;font-size:12px;text-transform:uppercase">Article</th>
          <th style="text-align:center;color:#888;font-size:12px;text-transform:uppercase">Qté</th>
          <th style="text-align:right;color:#888;font-size:12px;text-transform:uppercase">Montant</th></tr>
        </thead>
        <tbody>
          ${itemsHtml}
          ${deliveryHtml}
          <tr>
            <td style="padding:12px 0;font-weight:bold;color:#0d1117">Total de la commande</td>
            <td></td>
            <td style="padding:12px 0;text-align:right;font-weight:bold;color:#0d1117">${data.formatPrice(data.total)}</td>
          </tr>
        </tbody>
      </table>
      <p style="color:#777;font-size:12px;line-height:1.6">
        Contactez le client si nécessaire pour comprendre son annulation. Les
        articles de cette commande sont de nouveau disponibles à la vente.
      </p>
    </div>
    <div style="background:#faf8f4;padding:14px 28px;color:#999;font-size:11px;text-align:center">
      ${escapeHtml(data.boutiqueName)} — e-mail automatique, merci de ne pas y répondre.
    </div>
  </div>
</body>
</html>`;

    return { subject, html };
  }

  /** Contenu (sujet + HTML) de la confirmation d'annulation — pur, testable */
  buildCancellationEmail(data: CancellationMailData): {
    subject: string;
    html: string;
  } {
    const subject = `Votre commande ${data.orderNumber} a été annulée`;
    const itemsHtml = data.items
      .map(
        (i) => `
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #eee;color:#333">
              <strong>${escapeHtml(i.name)}</strong>
              ${i.variantLabel ? `<br/><span style="color:#888;font-size:12px">${escapeHtml(i.variantLabel)}</span>` : ''}
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:center;color:#333">× ${i.quantity}</td>
            <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;color:#333">${data.formatPrice(i.unitPrice * i.quantity)}</td>
          </tr>`,
      )
      .join('');
    const deliveryHtml = `<tr><td style="padding:8px 0;color:#666">Livraison</td><td></td><td style="padding:8px 0;text-align:right;color:#666">${data.deliveryPrice === 0 ? 'Gratuite' : data.formatPrice(data.deliveryPrice)}</td></tr>`;

    const html = `
<!DOCTYPE html>
<html lang="fr">
<body style="margin:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;padding:24px">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
    <div style="background:#0d1117;padding:22px 28px;color:#d9c488">
      <div style="font-size:18px;font-weight:bold;color:#ffffff">${escapeHtml(data.boutiqueName)}</div>
      <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-top:2px">Confirmation d'annulation</div>
    </div>
    <div style="padding:28px">
      <p style="color:#333;font-size:15px">Bonjour <strong>${escapeHtml(data.customerName)}</strong>,</p>
      <p style="color:#555;font-size:14px;line-height:1.6">
        Votre commande <strong>${data.orderNumber}</strong> a bien été <strong style="color:#c0392b">annulée</strong>.
        Les articles concernés ont été remis en stock. Aucun paiement n'a été débité.
      </p>
      ${data.cancellationReason ? `<p style="color:#555;font-size:14px;line-height:1.6">Motif indiqué : <em>${escapeHtml(data.cancellationReason)}</em></p>` : ''}
      <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px">
        <thead>
          <tr><th style="text-align:left;padding-bottom:8px;color:#888;font-size:12px;text-transform:uppercase">Article</th>
          <th style="text-align:center;color:#888;font-size:12px;text-transform:uppercase">Qté</th>
          <th style="text-align:right;color:#888;font-size:12px;text-transform:uppercase">Montant</th></tr>
        </thead>
        <tbody>
          ${itemsHtml}
          ${deliveryHtml}
          <tr>
            <td style="padding:12px 0;font-weight:bold;color:#0d1117">Total de la commande</td>
            <td></td>
            <td style="padding:12px 0;text-align:right;font-weight:bold;color:#0d1117">${data.formatPrice(data.total)}</td>
          </tr>
        </tbody>
      </table>
      <p style="color:#777;font-size:12px;line-height:1.6">
        Vous pouvez suivre vos autres commandes depuis l'espace client de ${escapeHtml(data.boutiqueName)}.
        Une question ? Répondez à cet e-mail ou contactez directement la boutique.
      </p>
    </div>
    <div style="background:#faf8f4;padding:14px 28px;color:#999;font-size:11px;text-align:center">
      ${escapeHtml(data.boutiqueName)} — e-mail automatique, merci de ne pas y répondre.
    </div>
  </div>
</body>
</html>`;

    return { subject, html };
  }
}

/** Échappe le HTML pour éviter toute injection dans le corps du mail */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
