import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { sendResendEmail } from "@/lib/email/resend";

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

      // Dispara e-mail de boas-vindas via Resend (sem bloquear resposta)
      sendResendEmail({
        to: email,
        subject: "Bem-vindo à PlayTech Brasil! 🎉",
        html: `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0a0f1f;color:#fff;border-radius:16px">
          <h2 style="margin:0 0 12px;color:#38bdf8">Olá, ${name}!</h2>
          <p style="color:#cbd5e1;font-size:14px;line-height:1.6">Seu cadastro na <strong>PlayTech Brasil</strong> foi criado com sucesso. Agora você pode acompanhar pedidos, rastreios e notas fiscais direto pela sua conta.</p>
          <p style="margin-top:20px;font-size:12px;color:#94a3b8">PlayTech Brasil • playtechbr.com.br</p>
        </div>`,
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
