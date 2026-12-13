import { NextRequest, NextResponse } from "next/server";
import { checkSefazStatus, buildNfe400Xml, SefazAmbiente } from "@/lib/nfe/sefazNfe";

export const dynamic = "force-dynamic";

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

    if (action === "emit") {
      const payloadRaw = String(formData.get("payload") ?? "{}");
      const payload = JSON.parse(payloadRaw);
      const { chave, xml } = buildNfe400Xml({
        uf,
        ambiente,
        serie: String(payload.serie || "1"),
        nNF: String(payload.nNF || Date.now().toString().slice(-6)),
        emitente: payload.emitente || {
          cnpj: "00000000000191",
          razaoSocial: "PLAYTECH BRASIL LTDA",
          ie: "000000000",
          cep: "70070010",
          uf,
        },
        destinatario: payload.destinatario || {
          nome: "CONSUMIDOR FINAL",
          cpfCnpj: "00000000000",
          uf,
        },
        itens: Array.isArray(payload.itens) && payload.itens.length > 0
          ? payload.itens
          : [{ codigo: "SKU-1", descricao: "Produto PlayTech", ncm: "85176299", cfop: "5102", qtd: 1, valorUnit: 99.9 }],
      });

      // Valida conexão mTLS com SEFAZ usando o Certificado A1 antes de retornar o XML NF-e 4.00
      const sefazCheck = await checkSefazStatus({ uf, ambiente, pfxBuffer, passphrase: password });
      return NextResponse.json({
        ok: sefazCheck.cStat === "107",
        chave,
        xml,
        sefazStatus: sefazCheck.cStat,
        sefazMotivo: sefazCheck.xMotivo,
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
