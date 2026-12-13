import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

function sha256(val?: string) {
  if (!val) return undefined;
  return crypto.createHash("sha256").update(val.trim().toLowerCase()).digest("hex");
}

export async function POST(req: NextRequest) {
  try {
    const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
    const accessToken = process.env.META_CAPI_ACCESS_TOKEN;

    if (!pixelId || !accessToken) {
      return NextResponse.json(
        { ok: false, skipped: true, reason: "META_CAPI_ACCESS_TOKEN ou NEXT_PUBLIC_META_PIXEL_ID não configurado." },
        { status: 200 }
      );
    }

    const body = await req.json();
    const payload = {
      data: [
        {
          event_name: body.eventName || "PageView",
          event_time: Math.floor(Date.now() / 1000),
          action_source: "website",
          event_source_url: body.sourceUrl || process.env.NEXT_PUBLIC_SITE_URL,
          user_data: {
            em: body.email ? [sha256(body.email)] : undefined,
            ph: body.phone ? [sha256(body.phone.replace(/\D/g, ""))] : undefined,
          },
          custom_data: body.customData || {},
        },
      ],
    };

    const res = await fetch(`https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${accessToken}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    return NextResponse.json({ ok: res.ok, data }, { status: res.ok ? 200 : 500 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao enviar evento Meta CAPI" },
      { status: 500 }
    );
  }
}
