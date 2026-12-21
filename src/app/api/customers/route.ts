import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { sendResendEmail } from "@/lib/email/resend";
import { welcomeEmailTemplate } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

function hashPassword(pwd: string): string {
  return crypto.createHash("sha256").update(pwd).digest("hex");
}

export async function GET() {
  try {
    const customers = await prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        document: true,
        phone: true,
        personType: true,
        addressJson: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ ok: true, customers });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao consultar PostgreSQL" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as "register" | "login" | "update";

    if (action === "register") {
      const email = String(body.email || "").trim().toLowerCase();
      const name = String(body.name || "").trim();
      const password = String(body.password || "").trim();
      if (!email || !name || !password) {
        return NextResponse.json({ ok: false, error: "Preencha nome, e-mail e senha." }, { status: 400 });
      }

      const customer = await prisma.customer.upsert({
        where: { email },
        update: {
          name,
          document: body.document || null,
          phone: body.phone || null,
          passwordHash: hashPassword(password),
        },
        create: {
          name,
          email,
          document: body.document || null,
          phone: body.phone || null,
          passwordHash: hashPassword(password),
          addressJson: body.address || {},
        },
      });

      // Dispara e-mail de boas-vindas HTML via Resend (sem bloquear resposta)
      const welcome = welcomeEmailTemplate({ name, email });
      sendResendEmail({
        to: email,
        fromMailbox: "noreply",
        subject: welcome.subject,
        html: welcome.html,
      }).catch(() => {});

      return NextResponse.json({ ok: true, customer });
    }

    if (action === "login") {
      const identifier = String(body.identifier || "").trim().toLowerCase();
      const password = String(body.password || "").trim();
      const customer = await prisma.customer.findFirst({
        where: {
          OR: [{ email: identifier }, { document: body.identifier }],
        },
      });
      if (!customer) {
        return NextResponse.json({ ok: false, error: "Conta não encontrada." }, { status: 404 });
      }
      if (customer.passwordHash && password && customer.passwordHash !== hashPassword(password)) {
        return NextResponse.json({ ok: false, error: "Senha incorreta." }, { status: 401 });
      }
      return NextResponse.json({ ok: true, customer });
    }

    if (action === "update" && body.id) {
      const customer = await prisma.customer.update({
        where: { id: body.id },
        data: {
          name: body.name,
          email: body.email,
          document: body.document,
          phone: body.phone,
          addressJson: body.address,
          wishlistJson: body.wishlist,
        },
      });
      return NextResponse.json({ ok: true, customer });
    }

    return NextResponse.json({ ok: false, error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro no PostgreSQL" },
      { status: 500 }
    );
  }
}
