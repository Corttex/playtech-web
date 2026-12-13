import { NextRequest, NextResponse } from "next/server";
import { calculateCorreiosShipping } from "@/lib/shipping/correios";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cepDestino = String(body.cepDestino || "").replace(/\D/g, "");

    if (cepDestino.length !== 8) {
      return NextResponse.json(
        { ok: false, error: "Informe um CEP de destino válido com 8 dígitos." },
        { status: 400 }
      );
    }

    const result = await calculateCorreiosShipping({
      cepDestino,
      pesoGramas: body.pesoGramas,
      comprimento: body.comprimento,
      largura: body.largura,
      altura: body.altura,
      creds: body.credentials,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao calcular frete" },
      { status: 500 }
    );
  }
}
