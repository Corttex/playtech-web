/**
 * Configuração centralizada das caixas de e-mail do ecossistema PlayTech Brasil.
 *
 * Domínio verificado no Resend: playtechbr.com.br
 * Todas as caixas podem ser sobrescritas via variáveis de ambiente.
 */

export const EMAIL_DOMAIN = process.env.EMAIL_DOMAIN || "playtechbr.com.br";

export const EMAIL_BOXES = {
  noreply: process.env.EMAIL_NOREPLY || `noreply@${EMAIL_DOMAIN}`,
  pedidos: process.env.EMAIL_PEDIDOS || `pedidos@${EMAIL_DOMAIN}`,
  atendimento: process.env.EMAIL_ATENDIMENTO || `atendimento@${EMAIL_DOMAIN}`,
  empresas: process.env.EMAIL_EMPRESAS || `empresas@${EMAIL_DOMAIN}`,
  comercial: process.env.EMAIL_COMERCIAL || `comercial@${EMAIL_DOMAIN}`,
} as const;

export type EmailMailboxKey = keyof typeof EMAIL_BOXES;

export const EMAIL_DISPLAY_NAMES: Record<EmailMailboxKey, string> = {
  noreply: "PlayTech Brasil",
  pedidos: "PlayTech Pedidos",
  atendimento: "PlayTech Atendimento",
  empresas: "PlayTech Empresas (B2B)",
  comercial: "PlayTech Comercial",
};

export function formatFromAddress(mailbox: EmailMailboxKey): string {
  return `${EMAIL_DISPLAY_NAMES[mailbox]} <${EMAIL_BOXES[mailbox]}>`;
}

/**
 * URL pública usada em assets de e-mail (logos, links, CTAs).
 * Evita localhost para que imagens carreguem corretamente em Gmail/Outlook.
 */
export const EMAIL_SITE_URL =
  process.env.EMAIL_PUBLIC_URL ||
  (process.env.NEXT_PUBLIC_STORE_URL && !process.env.NEXT_PUBLIC_STORE_URL.includes("localhost")
    ? process.env.NEXT_PUBLIC_STORE_URL
    : "https://playtechbr.com.br");

export const EMAIL_ASSETS = {
  logoLight: `${EMAIL_SITE_URL}/logo-playtech-light.png`,
  logoDark: `${EMAIL_SITE_URL}/logo-playtech-dark.png`,
  whatsappUrl: "https://wa.me/5561996613292",
  whatsappLabel: "(61) 99661-3292",
  instagramUrl: "https://instagram.com/playtechbr",
} as const;
