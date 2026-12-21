import { EMAIL_ASSETS, EMAIL_BOXES, EMAIL_SITE_URL } from "./config";

function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function brl(value: number): string {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Layout base responsivo e compatível com Gmail, Outlook e Apple Mail.
 */
function renderBaseLayout(params: {
  preheader: string;
  badgeText?: string;
  badgeColor?: string;
  title: string;
  subtitle?: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const badgeBg = params.badgeColor || "#1d4ed8";
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px auto 8px;">
          <tr>
            <td align="center" bgcolor="#2563eb" style="border-radius:10px;background:linear-gradient(135deg,#2563eb 0%,#1d4ed8 100%);">
              <a href="${esc(params.ctaUrl)}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:Inter,Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.2px;border-radius:10px;">
                ${esc(params.ctaLabel)}
              </a>
            </td>
          </tr>
        </table>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${esc(params.title)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; border-radius: 0 !important; }
      .content-pad { padding: 24px 18px !important; }
      .hero-title { font-size: 21px !important; }
      .product-col { display: block !important; width: 100% !important; padding: 0 0 12px 0 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#eef2f7;font-family:Inter,Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(params.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2f7;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 8px 30px rgba(15,23,42,0.08);">
          <!-- HEADER COM LOGO -->
          <tr>
            <td align="center" style="background:linear-gradient(135deg,#0b1220 0%,#111e38 100%);padding:28px 32px 24px;border-bottom:3px solid #2563eb;">
              <a href="${EMAIL_SITE_URL}" target="_blank" style="text-decoration:none;display:inline-block;">
                <img src="${EMAIL_ASSETS.logoLight}" alt="PlayTech Brasil" width="180" style="display:block;border:0;outline:none;max-width:180px;height:auto;" />
              </a>
              ${
                params.badgeText
                  ? `<div style="margin-top:16px;">
                      <span style="display:inline-block;padding:5px 14px;background-color:${badgeBg};color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;border-radius:999px;">
                        ${esc(params.badgeText)}
                      </span>
                    </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- TÍTULO PRINCIPAL -->
          <tr>
            <td class="content-pad" style="padding:32px 36px 8px;text-align:center;">
              <h1 class="hero-title" style="margin:0;color:#0f172a;font-size:24px;line-height:1.25;font-weight:800;letter-spacing:-0.3px;">
                ${esc(params.title)}
              </h1>
              ${
                params.subtitle
                  ? `<p style="margin:10px 0 0;color:#475569;font-size:14px;line-height:1.55;">${esc(params.subtitle)}</p>`
                  : ""
              }
            </td>
          </tr>

          <!-- CONTEÚDO -->
          <tr>
            <td class="content-pad" style="padding:16px 36px 28px;color:#334155;font-size:14px;line-height:1.65;">
              ${params.bodyHtml}
              ${ctaHtml}
            </td>
          </tr>

          <!-- SUPORTE -->
          <tr>
            <td style="padding:0 36px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:16px 20px;font-size:12px;color:#475569;line-height:1.6;text-align:center;">
                    <strong style="color:#0f172a;">Precisa de ajuda?</strong> Nossa equipe responde rápido:<br />
                    <a href="mailto:${EMAIL_BOXES.atendimento}" style="color:#2563eb;text-decoration:none;font-weight:600;">${EMAIL_BOXES.atendimento}</a>
                    &nbsp;•&nbsp;
                    <a href="${EMAIL_ASSETS.whatsappUrl}" style="color:#16a34a;text-decoration:none;font-weight:600;">WhatsApp ${EMAIL_ASSETS.whatsappLabel}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:#0b1220;padding:22px 32px;text-align:center;color:#94a3b8;font-size:11px;line-height:1.65;">
              <div style="color:#e2e8f0;font-weight:700;font-size:12px;margin-bottom:4px;">PlayTech Brasil</div>
              Vendas corporativas (B2B): <a href="mailto:${EMAIL_BOXES.empresas}" style="color:#60a5fa;text-decoration:none;">${EMAIL_BOXES.empresas}</a>
              &nbsp;|&nbsp;
              Comercial: <a href="mailto:${EMAIL_BOXES.comercial}" style="color:#60a5fa;text-decoration:none;">${EMAIL_BOXES.comercial}</a>
              <div style="margin-top:8px;color:#64748b;">
                ${params.footerNote || "Você recebeu este e-mail por possuir cadastro ou pedido em playtechbr.com.br."}
              </div>
              <div style="margin-top:6px;color:#475569;">
                © ${new Date().getFullYear()} PlayTech Brasil • Todos os direitos reservados
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ============================================================
// 1. BOAS-VINDAS (Cadastro)
// ============================================================
export function welcomeEmailTemplate(data: { name: string; email?: string }): {
  subject: string;
  html: string;
} {
  const firstName = (data.name || "Cliente").split(" ")[0];
  return {
    subject: `Bem-vindo à PlayTech Brasil, ${firstName}!`,
    html: renderBaseLayout({
      preheader: "Sua conta na PlayTech Brasil foi criada com sucesso.",
      badgeText: "Cadastro Confirmado",
      badgeColor: "#16a34a",
      title: `Olá, ${firstName}! Bem-vindo à PlayTech`,
      subtitle: "Sua conta está pronta para acompanhar pedidos, rastreio Correios e notas fiscais.",
      bodyHtml: `
        <p style="margin:0 0 16px;">Ficamos felizes em ter você por aqui! Com a sua conta criada${data.email ? ` (<strong>${esc(data.email)}</strong>)` : ""}, você tem acesso a:</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 16px;">
          <tr>
            <td style="padding:10px 14px;background:#f1f5f9;border-radius:10px;font-size:13px;color:#0f172a;">
              <strong>✓ Acompanhamento em tempo real</strong> — status do pedido e código de rastreio.<br />
              <strong>✓ Checkout mais rápido</strong> — seus dados e endereços salvos com segurança.<br />
              <strong>✓ Ofertas exclusivas</strong> — acesso antecipado a promoções e lançamentos.
            </td>
          </tr>
        </table>
        <p style="margin:0;color:#475569;font-size:13px;">Se você não reconhece este cadastro, basta responder este e-mail que nossa equipe cuida disso.</p>
      `,
      ctaLabel: "Explorar a Loja",
      ctaUrl: EMAIL_SITE_URL,
    }),
  };
}

// ============================================================
// 2. CONFIRMAÇÃO DE PEDIDO
// ============================================================
export interface OrderEmailItem {
  title: string;
  qty: number;
  price: number;
}

export function orderConfirmationTemplate(data: {
  customerName: string;
  orderNumber: string | number;
  items?: OrderEmailItem[];
  subtotal?: number;
  shippingAmount?: number;
  discountAmount?: number;
  totalAmount: number;
  paymentMethod?: string;
  pixCopyPaste?: string | null;
  shippingAddress?: string;
}): { subject: string; html: string } {
  const firstName = (data.customerName || "Cliente").split(" ")[0];
  const rows =
    data.items && data.items.length > 0
      ? data.items
          .map(
            (it) => `<tr>
              <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${esc(it.title)} <span style="color:#64748b;">× ${it.qty}</span></td>
              <td align="right" style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${brl(it.price * it.qty)}</td>
            </tr>`
          )
          .join("")
      : `<tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">Pedido PlayTech #${esc(data.orderNumber)}</td>
          <td align="right" style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${brl(data.totalAmount)}</td>
        </tr>`;

  const pixBlock = data.pixCopyPaste
    ? `<div style="margin:20px 0;padding:16px;background:#eff6ff;border:1px dashed #2563eb;border-radius:12px;">
        <div style="font-size:12px;font-weight:700;color:#1e40af;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.4px;">Pague com PIX Copia e Cola</div>
        <div style="font-family:monospace;font-size:11px;word-break:break-all;color:#0f172a;background:#ffffff;padding:10px;border-radius:8px;border:1px solid #bfdbfe;">${esc(data.pixCopyPaste)}</div>
      </div>`
    : "";

  return {
    subject: `Pedido #${data.orderNumber} recebido! | PlayTech Brasil`,
    html: renderBaseLayout({
      preheader: `Recebemos seu pedido #${data.orderNumber} no valor de ${brl(data.totalAmount)}.`,
      badgeText: `Pedido #${data.orderNumber}`,
      badgeColor: "#2563eb",
      title: `Recebemos seu pedido, ${firstName}!`,
      subtitle: `Forma de pagamento: ${data.paymentMethod || "PIX"}. Assim que confirmado, iniciaremos a separação.`,
      bodyHtml: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin:8px 0 18px;">
          <thead>
            <tr style="background:#f8fafc;">
              <th align="left" style="padding:10px 8px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Produto</th>
              <th align="right" style="padding:10px 8px;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
            ${
              typeof data.shippingAmount === "number"
                ? `<tr>
                    <td style="padding:8px;font-size:13px;color:#475569;">Frete</td>
                    <td align="right" style="padding:8px;font-size:13px;color:#475569;">${data.shippingAmount === 0 ? "Grátis" : brl(data.shippingAmount)}</td>
                  </tr>`
                : ""
            }
            ${
              data.discountAmount && data.discountAmount > 0
                ? `<tr>
                    <td style="padding:8px;font-size:13px;color:#16a34a;">Desconto</td>
                    <td align="right" style="padding:8px;font-size:13px;color:#16a34a;">-${brl(data.discountAmount)}</td>
                  </tr>`
                : ""
            }
            <tr style="background:#f1f5f9;">
              <td style="padding:12px 8px;font-size:15px;font-weight:800;color:#0f172a;">Total</td>
              <td align="right" style="padding:12px 8px;font-size:15px;font-weight:800;color:#2563eb;">${brl(data.totalAmount)}</td>
            </tr>
          </tbody>
        </table>
        ${pixBlock}
        ${
          data.shippingAddress
            ? `<p style="margin:12px 0 0;font-size:13px;color:#475569;"><strong>Endereço de entrega:</strong> ${esc(data.shippingAddress)}</p>`
            : ""
        }
      `,
      ctaLabel: "Acompanhar Meu Pedido",
      ctaUrl: `${EMAIL_SITE_URL}/?conta=pedidos`,
    }),
  };
}

// ============================================================
// 3. ATUALIZAÇÃO DE ROTA / STATUS DE ENTREGA
// ============================================================
export type OrderRouteStatus =
  | "PAID"
  | "PREPARING"
  | "SHIPPED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELED";

const STATUS_META: Record<
  OrderRouteStatus,
  { label: string; color: string; step: number; msg: string }
> = {
  PAID: {
    label: "Pagamento Aprovado",
    color: "#16a34a",
    step: 1,
    msg: "Seu pagamento foi confirmado! Já encaminhamos seu pedido para separação.",
  },
  PREPARING: {
    label: "Em Separação",
    color: "#f59e0b",
    step: 2,
    msg: "Nossa equipe está conferindo e embalando seus produtos com todo cuidado.",
  },
  SHIPPED: {
    label: "Postado / Enviado",
    color: "#2563eb",
    step: 3,
    msg: "Seu pedido foi despachado e já está a caminho do endereço informado!",
  },
  IN_TRANSIT: {
    label: "Em Trânsito",
    color: "#2563eb",
    step: 3,
    msg: "Seu pacote avançou na rota de entrega. Fique atento às atualizações dos Correios.",
  },
  DELIVERED: {
    label: "Entregue",
    color: "#16a34a",
    step: 4,
    msg: "Seu pedido foi entregue! Esperamos que você aproveite sua compra.",
  },
  CANCELED: {
    label: "Cancelado",
    color: "#dc2626",
    step: 0,
    msg: "Este pedido foi cancelado. Em caso de dúvidas, fale com nosso atendimento.",
  },
};

export function orderStatusUpdateTemplate(data: {
  customerName: string;
  orderNumber: string | number;
  status: OrderRouteStatus;
  trackingCode?: string | null;
  note?: string;
}): { subject: string; html: string } {
  const meta = STATUS_META[data.status] || STATUS_META.SHIPPED;
  const firstName = (data.customerName || "Cliente").split(" ")[0];
  const steps = ["Pago", "Separando", "Em rota", "Entregue"];

  const timelineHtml =
    meta.step > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 22px;">
          <tr>
            ${steps
              .map((label, idx) => {
                const active = idx + 1 <= meta.step;
                return `<td width="25%" align="center" style="vertical-align:top;padding:0 4px;">
                  <div style="height:6px;border-radius:999px;background:${active ? meta.color : "#e2e8f0"};margin-bottom:8px;"></div>
                  <div style="font-size:11px;font-weight:${active ? "700" : "500"};color:${active ? "#0f172a" : "#94a3b8"};">${label}</div>
                </td>`;
              })
              .join("")}
          </tr>
        </table>`
      : "";

  const trackingUrl = data.trackingCode
    ? `https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(data.trackingCode)}`
    : `${EMAIL_SITE_URL}/?conta=pedidos`;

  const trackingBlock = data.trackingCode
    ? `<div style="margin:16px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;text-align:center;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.6px;font-weight:700;">Código de Rastreio Correios</div>
        <div style="font-family:monospace;font-size:20px;font-weight:800;color:#0f172a;letter-spacing:1.5px;margin-top:4px;">${esc(data.trackingCode)}</div>
      </div>`
    : "";

  return {
    subject: `Pedido #${data.orderNumber}: ${meta.label} | PlayTech Brasil`,
    html: renderBaseLayout({
      preheader: `Atualização do pedido #${data.orderNumber}: ${meta.label}.`,
      badgeText: meta.label,
      badgeColor: meta.color,
      title: `${firstName}, seu pedido avançou!`,
      subtitle: `Pedido #${data.orderNumber} — ${meta.label}`,
      bodyHtml: `
        ${timelineHtml}
        <p style="margin:0 0 12px;font-size:14px;color:#334155;">${esc(data.note || meta.msg)}</p>
        ${trackingBlock}
      `,
      ctaLabel: data.trackingCode ? "Rastrear nos Correios" : "Ver Detalhes do Pedido",
      ctaUrl: trackingUrl,
    }),
  };
}

// ============================================================
// 4. SOLICITAÇÃO DE AVALIAÇÃO (Pós-Entrega)
// ============================================================
export function reviewRequestTemplate(data: {
  customerName: string;
  orderNumber: string | number;
  productName?: string;
  reviewUrl?: string;
}): { subject: string; html: string } {
  const firstName = (data.customerName || "Cliente").split(" ")[0];
  const url = data.reviewUrl || `${EMAIL_SITE_URL}/?avaliar=${encodeURIComponent(String(data.orderNumber))}`;
  return {
    subject: `O que achou do seu pedido #${data.orderNumber}, ${firstName}?`,
    html: renderBaseLayout({
      preheader: "Sua opinião leva 30 segundos e ajuda outros clientes.",
      badgeText: "Avalie sua compra",
      badgeColor: "#f59e0b",
      title: `Conta pra gente o que achou!`,
      subtitle: data.productName
        ? `Esperamos que você esteja curtindo seu ${data.productName}.`
        : `Seu pedido #${data.orderNumber} foi entregue.`,
      bodyHtml: `
        <p style="margin:0 0 14px;text-align:center;color:#334155;">Clique em uma nota abaixo para deixar sua avaliação rápida:</p>
        <div style="text-align:center;margin:18px 0;">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) => `<a href="${esc(url)}&nota=${n}" target="_blank" style="display:inline-block;margin:0 4px;padding:10px 14px;background:#fef3c7;border:1px solid #fcd34d;border-radius:10px;font-size:20px;text-decoration:none;color:#d97706;">★</a>`
            )
            .join("")}
        </div>
        <p style="margin:12px 0 0;font-size:12px;color:#64748b;text-align:center;">Sua avaliação ajuda a PlayTech a trazer sempre os melhores produtos e atendimento.</p>
      `,
      ctaLabel: "Deixar Minha Avaliação",
      ctaUrl: url,
    }),
  };
}

// ============================================================
// 5. E-MAIL MARKETING (Campanha / Cupom / Produtos)
// ============================================================
export function marketingCampaignTemplate(data: {
  title: string;
  subtitle: string;
  couponCode?: string;
  couponDiscount?: string;
  messageHtml?: string;
  products?: { title: string; price: number; oldPrice?: number; imageUrl?: string; url: string }[];
  ctaLabel?: string;
  ctaUrl?: string;
  unsubscribeUrl?: string;
}): { subject: string; html: string } {
  const couponHtml = data.couponCode
    ? `<div style="margin:16px 0 22px;padding:18px;background:linear-gradient(135deg,#0b1220 0%,#1e3a8a 100%);border-radius:14px;text-align:center;color:#ffffff;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#93c5fd;font-weight:700;">Cupom Exclusivo</div>
        <div style="font-size:26px;font-weight:900;letter-spacing:2px;margin:6px 0;color:#ffffff;">${esc(data.couponCode)}</div>
        ${data.couponDiscount ? `<div style="font-size:13px;color:#bfdbfe;">${esc(data.couponDiscount)}</div>` : ""}
      </div>`
    : "";

  const productsHtml =
    data.products && data.products.length > 0
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0;">
          <tr>
            ${data.products
              .slice(0, 2)
              .map(
                (p) => `<td class="product-col" width="50%" style="padding:0 6px;vertical-align:top;">
                  <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:center;background:#ffffff;">
                    ${p.imageUrl ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" width="180" style="max-width:100%;height:auto;border-radius:8px;margin-bottom:8px;" />` : ""}
                    <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:4px;">${esc(p.title)}</div>
                    ${p.oldPrice ? `<div style="font-size:11px;color:#94a3b8;text-decoration:line-through;">${brl(p.oldPrice)}</div>` : ""}
                    <div style="font-size:16px;font-weight:800;color:#2563eb;margin-bottom:10px;">${brl(p.price)}</div>
                    <a href="${esc(p.url)}" target="_blank" style="display:inline-block;padding:8px 16px;background:#0f172a;color:#ffffff;font-size:12px;font-weight:700;text-decoration:none;border-radius:8px;">Ver Oferta</a>
                  </div>
                </td>`
              )
              .join("")}
          </tr>
        </table>`
      : "";

  return {
    subject: data.title,
    html: renderBaseLayout({
      preheader: data.subtitle,
      badgeText: "Oferta Especial",
      badgeColor: "#e11d48",
      title: data.title,
      subtitle: data.subtitle,
      bodyHtml: `
        ${data.messageHtml || ""}
        ${couponHtml}
        ${productsHtml}
      `,
      ctaLabel: data.ctaLabel || "Ver Todas as Ofertas",
      ctaUrl: data.ctaUrl || `${EMAIL_SITE_URL}/ofertas`,
      footerNote: `Não quer mais receber promoções? <a href="${esc(data.unsubscribeUrl || `${EMAIL_SITE_URL}/descadastrar`)}" style="color:#94a3b8;text-decoration:underline;">Descadastrar</a>`,
    }),
  };
}

// ============================================================
// 6. EXTRA SUGERIDO: CARRINHO ABANDONADO
// ============================================================
export function abandonedCartTemplate(data: {
  customerName?: string;
  items?: OrderEmailItem[];
  couponCode?: string;
  checkoutUrl?: string;
}): { subject: string; html: string } {
  const firstName = (data.customerName || "Olá").split(" ")[0];
  const itemsList =
    data.items && data.items.length > 0
      ? data.items
          .map(
            (it) => `<li style="margin:6px 0;font-size:13px;color:#0f172a;"><strong>${esc(it.title)}</strong> (${it.qty}×) — ${brl(it.price)}</li>`
          )
          .join("")
      : `<li style="margin:6px 0;font-size:13px;color:#0f172a;">Seus produtos favoritos ainda estão reservados no carrinho.</li>`;

  return {
    subject: `${firstName}, você esqueceu itens no carrinho!`,
    html: renderBaseLayout({
      preheader: "Finalize sua compra antes que o estoque acabe.",
      badgeText: "Carrinho Reservado",
      badgeColor: "#7c3aed",
      title: "Seus itens ainda estão te esperando!",
      subtitle: "Finalize seu pedido em menos de 1 minuto com PIX ou cartão.",
      bodyHtml: `
        <ul style="margin:8px 0 16px;padding-left:20px;">${itemsList}</ul>
        ${
          data.couponCode
            ? `<p style="margin:0;padding:12px 16px;background:#f5f3ff;border:1px dashed #7c3aed;border-radius:10px;font-size:13px;color:#5b21b6;text-align:center;">Use o cupom <strong>${esc(data.couponCode)}</strong> ao finalizar!</p>`
            : ""
        }
      `,
      ctaLabel: "Finalizar Minha Compra",
      ctaUrl: data.checkoutUrl || `${EMAIL_SITE_URL}/checkout`,
    }),
  };
}

// ============================================================
// 7. EXTRA SUGERIDO: NOTA FISCAL (NF-e) EMITIDA
// ============================================================
export function nfeIssuedTemplate(data: {
  customerName: string;
  orderNumber: string | number;
  nfeNumber: string;
  nfeKey: string;
  danfeUrl?: string;
}): { subject: string; html: string } {
  return {
    subject: `Nota Fiscal emitida — Pedido #${data.orderNumber} | PlayTech Brasil`,
    html: renderBaseLayout({
      preheader: `Sua NF-e nº ${data.nfeNumber} foi autorizada pela SEFAZ.`,
      badgeText: "NF-e Autorizada",
      badgeColor: "#0f766e",
      title: `Sua Nota Fiscal foi emitida!`,
      subtitle: `Pedido #${data.orderNumber} • NF-e nº ${data.nfeNumber}`,
      bodyHtml: `
        <p style="margin:0 0 14px;">Olá, <strong>${esc(data.customerName)}</strong>. A nota fiscal do seu pedido foi autorizada pela SEFAZ.</p>
        <div style="padding:14px 16px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;font-size:12px;color:#115e59;">
          <strong>Chave de Acesso (44 dígitos):</strong><br />
          <span style="font-family:monospace;word-break:break-all;font-size:13px;color:#0f172a;">${esc(data.nfeKey)}</span>
        </div>
      `,
      ctaLabel: "Visualizar Nota Fiscal",
      ctaUrl: data.danfeUrl || `${EMAIL_SITE_URL}/?conta=pedidos`,
    }),
  };
}

// ============================================================
// 8. EXTRA SUGERIDO: RECUPERAÇÃO DE SENHA
// ============================================================
export function passwordResetTemplate(data: {
  name?: string;
  resetUrl: string;
  expiresMinutes?: number;
}): { subject: string; html: string } {
  return {
    subject: "Redefinição de senha — PlayTech Brasil",
    html: renderBaseLayout({
      preheader: "Recebemos uma solicitação para redefinir sua senha.",
      badgeText: "Segurança da Conta",
      badgeColor: "#334155",
      title: "Redefina sua senha",
      subtitle: `Link válido por ${data.expiresMinutes || 30} minutos.`,
      bodyHtml: `
        <p style="margin:0 0 12px;">Olá${data.name ? `, <strong>${esc(data.name)}</strong>` : ""}. Recebemos uma solicitação para criar uma nova senha para sua conta na PlayTech Brasil.</p>
        <p style="margin:0;color:#64748b;font-size:13px;">Se você não fez esta solicitação, ignore este e-mail — sua conta permanece segura.</p>
      `,
      ctaLabel: "Criar Nova Senha",
      ctaUrl: data.resetUrl,
    }),
  };
}

export type EmailTemplateName =
  | "welcome"
  | "order_confirmation"
  | "order_status"
  | "review"
  | "marketing"
  | "abandoned_cart"
  | "nfe"
  | "password_reset";

export function renderTemplateByName(
  template: EmailTemplateName,
  data: Record<string, any>
): { subject: string; html: string; defaultMailbox: "noreply" | "pedidos" | "atendimento" | "comercial" } {
  switch (template) {
    case "welcome":
      return {
        ...welcomeEmailTemplate(data as any),
        defaultMailbox: "noreply",
      };
    case "order_confirmation":
      return {
        ...orderConfirmationTemplate(data as any),
        defaultMailbox: "pedidos",
      };
    case "order_status":
      return {
        ...orderStatusUpdateTemplate(data as any),
        defaultMailbox: "pedidos",
      };
    case "review":
      return {
        ...reviewRequestTemplate(data as any),
        defaultMailbox: "atendimento",
      };
    case "marketing":
      return {
        ...marketingCampaignTemplate(data as any),
        defaultMailbox: "comercial",
      };
    case "abandoned_cart":
      return {
        ...abandonedCartTemplate(data as any),
        defaultMailbox: "comercial",
      };
    case "nfe":
      return {
        ...nfeIssuedTemplate(data as any),
        defaultMailbox: "pedidos",
      };
    case "password_reset":
      return {
        ...passwordResetTemplate(data as any),
        defaultMailbox: "noreply",
      };
  }
}
