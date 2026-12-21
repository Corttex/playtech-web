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
): Promise<{ ok: boolean; id?: string; provider?: "aurionmail" | "resend"; error?: string }> {
  const from =
    params.from ||
    (params.fromMailbox ? formatFromAddress(params.fromMailbox) : undefined) ||
    process.env.RESEND_FROM_EMAIL ||
    formatFromAddress("pedidos");

  const replyTo = params.replyTo || EMAIL_BOXES.atendimento;
  const toList = Array.isArray(params.to) ? params.to : [params.to];

  // 1. Provedor principal: AurionMail (Stalwart MailHub próprio)
  const aurionKey = process.env.AURIONMAIL_API_KEY;
  const aurionUrl = process.env.AURIONMAIL_API_URL || "https://mail.gestaocomercial360.com.br/api/v1/send";

  if (aurionKey) {
    try {
      const res = await fetch(aurionUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${aurionKey}`,
          "x-api-key": aurionKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: toList.length === 1 ? toList[0] : toList,
          subject: params.subject,
          html: params.html,
          replyTo,
          reply_to: replyTo,
          ...(params.tags ? { tags: params.tags } : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.sentViaStalwart !== false) {
        return {
          ok: true,
          provider: "aurionmail",
          id: data?.id || data?.jobId || data?.messageId || "queued",
        };
      }
      // Se falhar no AurionMail (ou Stalwart recusar o remetente), tenta fallback no Resend se disponível
      console.warn(`[AurionMail HTTP ${res.status}]:`, data?.error || data?.message || data);
      if (!process.env.RESEND_API_KEY) {
        return {
          ok: false,
          provider: "aurionmail",
          error: data?.error || data?.message || `AurionMail HTTP ${res.status}`,
        };
      }
    } catch (err) {
      console.warn("[AurionMail Error]:", err);
      if (!process.env.RESEND_API_KEY) {
        return {
          ok: false,
          provider: "aurionmail",
          error: err instanceof Error ? err.message : "Erro ao enviar e-mail via AurionMail",
        };
      }
    }
  }

  // 2. Fallback: Resend API
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "AURIONMAIL_API_KEY / RESEND_API_KEY não configuradas." };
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
        to: toList,
        subject: params.subject,
        html: params.html,
        reply_to: replyTo,
        ...(params.tags ? { tags: params.tags } : {}),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return { ok: false, provider: "resend", error: data?.message || `Resend HTTP ${res.status}` };
    }
    return { ok: true, provider: "resend", id: data.id };
  } catch (err) {
    return {
      ok: false,
      provider: "resend",
      error: err instanceof Error ? err.message : "Erro ao enviar e-mail via Resend",
    };
  }
}
