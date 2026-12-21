import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { sendResendEmail } from "@/lib/email/resend";
import {
  orderConfirmationTemplate,
  orderStatusUpdateTemplate,
  reviewRequestTemplate,
  OrderRouteStatus,
} from "@/lib/email/templates";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
    const orders = await prisma.order.findMany({
      where: email ? { customerEmail: { equals: email, mode: "insensitive" } } : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ ok: true, orders });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao consultar pedidos" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const customerEmail = String(body.customerEmail || "").trim().toLowerCase();
    const customerName = String(body.customerName || "Cliente");

    const order = await prisma.order.create({
      data: {
        externalOrderId: body.externalOrderId ? String(body.externalOrderId) : null,
        customerName,
        customerEmail,
        customerPhone: String(body.customerPhone || ""),
        customerCpfCnpj: String(body.customerCpfCnpj || ""),
        shippingAddressJson: body.shippingAddress || {},
        subtotalAmount: Number(body.subtotalAmount || body.totalAmount || 0),
        discountAmount: Number(body.discountAmount || 0),
        shippingAmount: Number(body.shippingAmount || 0),
        totalAmount: Number(body.totalAmount || 0),
        paymentGateway: String(body.paymentGateway || "ASAAS"),
        paymentMethod: String(body.paymentMethod || "PIX"),
        paymentStatus: String(body.paymentStatus || "PENDING"),
        pixCopyPaste: body.pixCopyPaste || null,
      },
    });

    // Dispara e-mail de confirmação de pedido (sem bloquear resposta)
    if (customerEmail && customerEmail.includes("@")) {
      const addr = body.shippingAddress;
      const addrText =
        typeof addr === "string"
          ? addr
          : addr?.street
          ? `${addr.street}, ${addr.number || "S/N"} — ${addr.city || ""}/${addr.state || ""} (${addr.cep || ""})`
          : undefined;

      const emailData = orderConfirmationTemplate({
        customerName,
        orderNumber: order.orderNumber,
        items: Array.isArray(body.items) ? body.items : undefined,
        subtotal: Number(order.subtotalAmount),
        shippingAmount: Number(order.shippingAmount),
        discountAmount: Number(order.discountAmount),
        totalAmount: Number(order.totalAmount),
        paymentMethod: order.paymentMethod,
        pixCopyPaste: order.pixCopyPaste,
        shippingAddress: addrText,
      });

      sendResendEmail({
        to: customerEmail,
        fromMailbox: "pedidos",
        subject: emailData.subject,
        html: emailData.html,
      }).catch(() => {});
    }

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao criar pedido" },
      { status: 500 }
    );
  }
}

/**
 * Atualiza status / código de rastreio do pedido e dispara automaticamente
 * o e-mail de atualização de rota (e opcionalmente avaliação quando DELIVERED).
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    const status = String(body.status || "").toUpperCase() as OrderRouteStatus;
    const trackingCode = body.trackingCode ? String(body.trackingCode).trim().toUpperCase() : undefined;

    if (!id) {
      return NextResponse.json({ ok: false, error: "Informe o id do pedido." }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (status) {
      if (status === "PAID" || status === "CANCELED") {
        updateData.paymentStatus = status;
      } else {
        updateData.fulfillmentStatus = status;
      }
    }
    if (trackingCode) {
      updateData.trackingCode = trackingCode;
    }

    const order = await prisma.order.update({
      where: { id },
      data: updateData,
    });

    if (order.customerEmail && order.customerEmail.includes("@") && status) {
      const routeEmail = orderStatusUpdateTemplate({
        customerName: order.customerName,
        orderNumber: order.orderNumber,
        status,
        trackingCode: trackingCode || (order as any).trackingCode || undefined,
        note: body.note,
      });

      await sendResendEmail({
        to: order.customerEmail,
        fromMailbox: "pedidos",
        subject: routeEmail.subject,
        html: routeEmail.html,
      }).catch(() => {});

      // Se foi entregue e sendReview !== false, dispara convite de avaliação
      if (status === "DELIVERED" && body.sendReview !== false) {
        const rev = reviewRequestTemplate({
          customerName: order.customerName,
          orderNumber: order.orderNumber,
          productName: body.productName,
        });
        await sendResendEmail({
          to: order.customerEmail,
          fromMailbox: "atendimento",
          subject: rev.subject,
          html: rev.html,
        }).catch(() => {});
      }
    }

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao atualizar pedido" },
      { status: 500 }
    );
  }
}
