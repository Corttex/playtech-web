import { NextRequest, NextResponse } from "next/server";
import { sendResendEmail } from "@/lib/email/resend";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { to, subject, html } = body;

    if (!to || !subject || !html) {
      return NextResponse.json(
        { ok: false, error: "Informe to, subject e html." },
        { status: 400 }
      );
    }

    const result = await sendResendEmail({ to, subject, html });
    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro interno" },
      { status: 500 }
    );
  }
}
