import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { sendResendEmail } from "@/lib/email/resend";
import { orderStatusUpdateTemplate } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

const PAID_EVENTS = new Set(["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"]);
const REFUNDED_EVENTS = new Set(["PAYMENT_REFUNDED"]);
const CANCELED_EVENTS = new Set(["PAYMENT_OVERDUE", "PAYMENT_DELETED"]);

/**
 * Webhook oficial do Asaas.
 * Configure no painel Asaas:
 *   Configurações -> Integrações -> Webhooks
 *   URL: https://playtechbr.com.br/api/webhooks/asaas
 *   Eventos: PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_REFUNDED, PAYMENT_OVERDUE, PAYMENT_DELETED
 */
export async function POST(req: NextRequest) {
  try {
    // Validação opcional do token de segurança configurado no painel do Asaas
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
    if (expectedToken) {
      const receivedToken = req.headers.get("asaas-access-token") || "";
      if (receivedToken !== expectedToken) {
        return NextResponse.json({ ok: false, error: "Token de webhook inválido." }, { status: 401 });
      }
    }

    const payload = await req.json();
    const event = String(payload?.event || "").toUpperCase();
    const payment = payload?.payment;

    if (!event || !payment) {
      return NextResponse.json({ ok: true, ignored: true, reason: "Payload sem event/payment." });
    }

    const paymentId = String(payment.id || "").trim();
    const externalRef = String(payment.externalReference || "").trim();

    if (!paymentId && !externalRef) {
      return NextResponse.json({ ok: true, ignored: true, reason: "Sem id ou externalReference." });
    }

    // Localiza o pedido pelo ID da cobrança Asaas ou referência externa
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          ...(paymentId ? [{ externalOrderId: paymentId }] : []),
          ...(externalRef ? [{ id: externalRef }] : []),
          ...(/^\d+$/.test(externalRef) ? [{ orderNumber: Number(externalRef) }] : []),
        ],
      },
    });

    if (!order) {
      return NextResponse.json({
        ok: true,
        matched: false,
        event,
        paymentId,
        note: "Pedido não encontrado no banco (evento registrado).",
      });
    }

    if (PAID_EVENTS.has(event)) {
      const alreadyPaid = order.paymentStatus === "PAID";

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "PAID",
          externalOrderId: order.externalOrderId || paymentId || null,
          ...(order.fulfillmentStatus === "AWAITING_PAYMENT"
            ? { fulfillmentStatus: "PICKING" }
            : {}),
        },
      });

      if (!alreadyPaid && updated.customerEmail && updated.customerEmail.includes("@")) {
        const email = orderStatusUpdateTemplate({
          customerName: updated.customerName,
          orderNumber: updated.orderNumber,
          status: "PAID",
          note: "Seu pagamento via Asaas foi confirmado com sucesso! Já encaminhamos seu pedido para separação e emissão da NF-e.",
        });
        await sendResendEmail({
          to: updated.customerEmail,
          fromMailbox: "pedidos",
          subject: email.subject,
          html: email.html,
          tags: [
            { name: "event", value: "payment_paid" },
            { name: "order", value: String(updated.orderNumber) },
          ],
        }).catch(() => {});
      }

      return NextResponse.json({
        ok: true,
        matched: true,
        orderId: updated.id,
        orderNumber: updated.orderNumber,
        paymentStatus: "PAID",
        emailSent: !alreadyPaid,
      });
    }

    if (REFUNDED_EVENTS.has(event)) {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "REFUNDED" },
      });
      return NextResponse.json({ ok: true, matched: true, orderId: order.id, paymentStatus: "REFUNDED" });
    }

    if (CANCELED_EVENTS.has(event) && order.paymentStatus === "PENDING") {
      await prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "CANCELED" },
      });

      if (order.customerEmail && order.customerEmail.includes("@")) {
        const email = orderStatusUpdateTemplate({
          customerName: order.customerName,
          orderNumber: order.orderNumber,
          status: "CANCELED",
          note: "A cobrança do seu pedido expirou ou foi cancelada. Caso ainda deseje o produto, você pode fazer um novo pedido na loja.",
        });
        await sendResendEmail({
          to: order.customerEmail,
          fromMailbox: "pedidos",
          subject: email.subject,
          html: email.html,
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, matched: true, orderId: order.id, paymentStatus: "CANCELED" });
    }

    return NextResponse.json({ ok: true, matched: true, ignored: true, event, orderId: order.id });
  } catch (err) {
    console.error("[Asaas Webhook Error]:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao processar webhook Asaas" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "PlayTech Asaas Webhook",
    endpoint: "/api/webhooks/asaas",
    tokenConfigured: Boolean(process.env.ASAAS_WEBHOOK_TOKEN),
  });
}
