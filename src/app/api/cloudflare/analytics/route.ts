import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface CfDayGroup {
  dimensions: { date: string };
  sum: {
    requests: number;
    cachedRequests: number;
    bytes: number;
    cachedBytes: number;
    pageViews: number;
    threats: number;
  };
  uniq: {
    uniques: number;
  };
}

/**
 * Consulta métricas de desempenho e tráfego da Cloudflare via GraphQL Analytics API.
 * Requer:
 *   CLOUDFLARE_ZONE_ID (ID da zona de playtechbr.com.br no painel da Cloudflare)
 *   CLOUDFLARE_API_TOKEN (Token com permissão Zone -> Analytics -> Read e Zone -> Zone -> Read)
 */
export async function GET(req: NextRequest) {
  const daysParam = Number(req.nextUrl.searchParams.get("days") || "7");
  const days = Math.min(30, Math.max(1, Number.isFinite(daysParam) ? daysParam : 7));

  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID || "";
  const zoneId = process.env.CLOUDFLARE_ZONE_ID || "";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN || "";
  const dashboardUrl = accountId
    ? `https://dash.cloudflare.com/${accountId}`
    : "https://dash.cloudflare.com";

  if (!zoneId || !apiToken) {
    return NextResponse.json({
      ok: false,
      configured: false,
      dashboardUrl,
      accountId,
      r2Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME || "playtech",
      missing: [
        ...(!zoneId ? ["CLOUDFLARE_ZONE_ID"] : []),
        ...(!apiToken ? ["CLOUDFLARE_API_TOKEN"] : []),
      ],
      message:
        "Configure CLOUDFLARE_ZONE_ID e CLOUDFLARE_API_TOKEN (permissão Zone:Analytics:Read) para puxar os dados ao vivo.",
    });
  }

  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
  const dateStart = start.toISOString().slice(0, 10);
  const dateEnd = end.toISOString().slice(0, 10);

  const query = `
    query ($zoneTag: String!, $dateStart: Date!, $dateEnd: Date!) {
      viewer {
        zones(filter: { zoneTag: $zoneTag }) {
          httpRequests1dGroups(
            limit: 31
            filter: { date_geq: $dateStart, date_leq: $dateEnd }
            orderBy: [date_ASC]
          ) {
            dimensions { date }
            sum {
              requests
              cachedRequests
              bytes
              cachedBytes
              pageViews
              threats
            }
            uniq {
              uniques
            }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: { zoneTag: zoneId, dateStart, dateEnd },
      }),
      cache: "no-store",
    });

    const json = await res.json();

    if (!res.ok || (Array.isArray(json.errors) && json.errors.length > 0)) {
      const errMsg =
        json?.errors?.[0]?.message || `Cloudflare GraphQL HTTP ${res.status}`;
      return NextResponse.json(
        { ok: false, configured: true, dashboardUrl, error: errMsg },
        { status: 502 }
      );
    }

    const groups: CfDayGroup[] =
      json?.data?.viewer?.zones?.[0]?.httpRequests1dGroups || [];

    const totals = groups.reduce(
      (acc, g) => ({
        requests: acc.requests + (g.sum?.requests || 0),
        cachedRequests: acc.cachedRequests + (g.sum?.cachedRequests || 0),
        bytes: acc.bytes + (g.sum?.bytes || 0),
        cachedBytes: acc.cachedBytes + (g.sum?.cachedBytes || 0),
        pageViews: acc.pageViews + (g.sum?.pageViews || 0),
        threats: acc.threats + (g.sum?.threats || 0),
        uniqueVisitors: acc.uniqueVisitors + (g.uniq?.uniques || 0),
      }),
      {
        requests: 0,
        cachedRequests: 0,
        bytes: 0,
        cachedBytes: 0,
        pageViews: 0,
        threats: 0,
        uniqueVisitors: 0,
      }
    );

    const cacheHitRate =
      totals.requests > 0
        ? Number(((totals.cachedRequests / totals.requests) * 100).toFixed(1))
        : 0;

    return NextResponse.json({
      ok: true,
      configured: true,
      dashboardUrl,
      period: { days, start: dateStart, end: dateEnd },
      totals: {
        ...totals,
        cacheHitRate,
      },
      daily: groups.map((g) => ({
        date: g.dimensions.date,
        requests: g.sum?.requests || 0,
        cachedRequests: g.sum?.cachedRequests || 0,
        bytes: g.sum?.bytes || 0,
        pageViews: g.sum?.pageViews || 0,
        threats: g.sum?.threats || 0,
        uniques: g.uniq?.uniques || 0,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        dashboardUrl,
        error:
          err instanceof Error
            ? err.message
            : "Erro ao consultar Cloudflare GraphQL API.",
      },
      { status: 500 }
    );
  }
}
