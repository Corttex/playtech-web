import { NextRequest, NextResponse } from "next/server";
import { sendResendEmail } from "@/lib/email/resend";
import { EmailMailboxKey } from "@/lib/email/config";
import { EmailTemplateName, renderTemplateByName } from "@/lib/email/templates";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { to, template, data, fromMailbox, replyTo } = body;

    if (!to) {
      return NextResponse.json({ ok: false, error: "Informe o destinatário (to)." }, { status: 400 });
    }

    let subject = body.subject as string | undefined;
    let html = body.html as string | undefined;
    let mailbox = fromMailbox as EmailMailboxKey | undefined;

    if (template) {
      const rendered = renderTemplateByName(template as EmailTemplateName, data || {});
      subject = subject || rendered.subject;
      html = rendered.html;
      mailbox = mailbox || rendered.defaultMailbox;
    }

    if (!subject || !html) {
      return NextResponse.json(
        { ok: false, error: "Informe template + data, ou subject + html." },
        { status: 400 }
      );
    }

    const result = await sendResendEmail({
      to,
      subject,
      html,
      fromMailbox: mailbox,
      replyTo,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro interno" },
      { status: 500 }
    );
  }
}
