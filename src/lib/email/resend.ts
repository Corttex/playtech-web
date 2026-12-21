import { EmailMailboxKey, EMAIL_BOXES, formatFromAddress } from "./config";

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  /** Caixa remetente (padrão: pedidos) */
  fromMailbox?: EmailMailboxKey;
  /** Sobrescrita manual do remetente */
  from?: string;
  replyTo?: string;
  tags?: { name: string; value: string }[];
}

export async function sendResendEmail(
  params: SendEmailParams
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    params.from ||
    (params.fromMailbox ? formatFromAddress(params.fromMailbox) : undefined) ||
    process.env.RESEND_FROM_EMAIL ||
    formatFromAddress("pedidos");

  const replyTo = params.replyTo || EMAIL_BOXES.atendimento;

  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY não configurada." };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        reply_to: replyTo,
        ...(params.tags ? { tags: params.tags } : {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.message || `Resend HTTP ${res.status}` };
    }
    return { ok: true, id: data.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao enviar e-mail via Resend",
    };
  }
}
