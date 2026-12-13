import { NextRequest, NextResponse } from "next/server";
import { checkSefazStatus, SefazAmbiente } from "@/lib/nfe/sefazNfe";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const action = String(formData.get("action") ?? "status");
    const password = String(formData.get("password") ?? "");
    const uf = String(formData.get("uf") ?? "DF");
    const ambiente = (String(formData.get("ambiente") ?? "homologacao") === "producao"
      ? "producao"
      : "homologacao") as SefazAmbiente;

    const file = formData.get("pfx") as File | null;
    if (!file) {
      return NextResponse.json(
        { ok: false, error: "Envie o arquivo do Certificado A1 (.pfx ou .p12)." },
        { status: 400 }
      );
    }
    if (!password) {
      return NextResponse.json(
        { ok: false, error: "Informe a senha do Certificado A1." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const pfxBuffer = Buffer.from(arrayBuffer);

    if (action === "status") {
      const result = await checkSefazStatus({
        uf,
        ambiente,
        pfxBuffer,
        passphrase: password,
      });

      return NextResponse.json({
        ok: result.cStat === "107",
        cStat: result.cStat,
        xMotivo: result.xMotivo,
        uf,
        ambiente,
      });
    }

    return NextResponse.json(
      { ok: false, error: `Ação não suportada: ${action}` },
      { status: 400 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao conectar na SEFAZ";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
