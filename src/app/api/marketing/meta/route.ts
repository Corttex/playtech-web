import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const GRAPH_VERSION = "v21.0";

function normalizeAdAccountId(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "";
  return clean.startsWith("act_") ? clean : `act_${clean}`;
}

export async function GET(req: NextRequest) {
  const adAccountId = normalizeAdAccountId(process.env.META_AD_ACCOUNT_ID || "");
  const accessToken = (process.env.META_ACCESS_TOKEN || process.env.META_CAPI_ACCESS_TOKEN || "").trim();

  if (!adAccountId || !accessToken) {
    return NextResponse.json({
      ok: false,
      configured: false,
      missing: [
        ...(!adAccountId ? ["META_AD_ACCOUNT_ID"] : []),
        ...(!accessToken ? ["META_ACCESS_TOKEN"] : []),
      ],
      message: "Configure META_AD_ACCOUNT_ID (ex: act_123456789) e META_ACCESS_TOKEN (permissões ads_read, ads_management) para ler métricas e subir campanhas direto na Meta.",
    });
  }

  const datePreset = req.nextUrl.searchParams.get("datePreset") || "last_30d";

  try {
    const insightsUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/${adAccountId}/insights` +
      `?date_preset=${encodeURIComponent(datePreset)}` +
      `&fields=spend,impressions,clicks,ctr,cpc,actions` +
      `&access_token=${encodeURIComponent(accessToken)}`;

    const campaignsUrl =
      `https://graph.facebook.com/${GRAPH_VERSION}/${adAccountId}/campaigns` +
      `?fields=id,name,status,objective,daily_budget,lifetime_budget` +
      `&limit=25` +
      `&access_token=${encodeURIComponent(accessToken)}`;

    const [insRes, campRes] = await Promise.all([
      fetch(insightsUrl, { cache: "no-store" }),
      fetch(campaignsUrl, { cache: "no-store" }),
    ]);

    const insJson = await insRes.json();
    const campJson = await campRes.json();

    if (!insRes.ok || insJson.error) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          error: insJson?.error?.message || `Meta Graph API HTTP ${insRes.status}`,
        },
        { status: 502 }
      );
    }

    const row = Array.isArray(insJson.data) && insJson.data[0] ? insJson.data[0] : {};
    const actions: { action_type: string; value: string }[] = Array.isArray(row.actions) ? row.actions : [];
    const conversions = actions
      .filter((a) =>
        ["purchase", "offsite_conversion.fb_pixel_purchase", "onsite_conversion.messaging_conversation_started_7d"].includes(
          a.action_type
        )
      )
      .reduce((acc, a) => acc + Number(a.value || 0), 0);

    return NextResponse.json({
      ok: true,
      configured: true,
      adAccountId,
      insights: {
        spend: Number(row.spend || 0),
        impressions: Number(row.impressions || 0),
        clicks: Number(row.clicks || 0),
        ctr: Number(row.ctr || 0),
        cpc: Number(row.cpc || 0),
        conversions,
      },
      campaigns: Array.isArray(campJson.data) ? campJson.data : [],
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, configured: true, error: err instanceof Error ? err.message : "Erro ao consultar Meta Graph API." },
      { status: 500 }
    );
  }
}

/**
 * Cria uma campanha diretamente na Meta Graph API com status PAUSED (seguro por padrão).
 */
export async function POST(req: NextRequest) {
  const adAccountId = normalizeAdAccountId(process.env.META_AD_ACCOUNT_ID || "");
  const accessToken = (process.env.META_ACCESS_TOKEN || process.env.META_CAPI_ACCESS_TOKEN || "").trim();

  if (!adAccountId || !accessToken) {
    return NextResponse.json(
      { ok: false, error: "Configure META_AD_ACCOUNT_ID e META_ACCESS_TOKEN no .env.local antes de publicar." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const objective = String(body.objective || "OUTCOME_SALES").trim();
    const status = body.status === "ACTIVE" ? "ACTIVE" : "PAUSED";
    const dailyBudgetBrl = Number(body.dailyBudget || 0);

    if (!name) {
      return NextResponse.json({ ok: false, error: "Informe o nome da campanha." }, { status: 400 });
    }

    const params = new URLSearchParams({
      name,
      objective,
      status,
      special_ad_categories: JSON.stringify([]),
      access_token: accessToken,
    });

    if (dailyBudgetBrl >= 6) {
      params.set("daily_budget", String(Math.round(dailyBudgetBrl * 100)));
    }

    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${adAccountId}/campaigns`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      return NextResponse.json(
        { ok: false, error: data?.error?.message || `Meta Graph API HTTP ${res.status}` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      campaignId: data.id,
      status,
      message: `Campanha "${name}" criada na Meta com sucesso (status: ${status})!`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao publicar campanha na Meta." },
      { status: 500 }
    );
  }
}
