import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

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
    const order = await prisma.order.create({
      data: {
        customerName: String(body.customerName || "Cliente"),
        customerEmail: String(body.customerEmail || "").toLowerCase(),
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
    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao criar pedido" },
      { status: 500 }
    );
  }
}
