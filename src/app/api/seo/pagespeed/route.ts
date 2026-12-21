import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const targetUrl = req.nextUrl.searchParams.get("url") || "https://playtechbr.com.br";
  const strategy = req.nextUrl.searchParams.get("strategy") === "desktop" ? "desktop" : "mobile";

  try {
    const apiUrl =
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed` +
      `?url=${encodeURIComponent(targetUrl)}` +
      `&strategy=${strategy}` +
      `&category=performance&category=seo&category=accessibility&category=best-practices`;

    const res = await fetch(apiUrl, { cache: "no-store" });
    const data = await res.json();

    if (!res.ok || data.error) {
      return NextResponse.json(
        {
          ok: false,
          url: targetUrl,
          strategy,
          error: data?.error?.message || `PageSpeed HTTP ${res.status}`,
          manualUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(targetUrl)}`,
        },
        { status: 502 }
      );
    }

    const cats = data?.lighthouseResult?.categories || {};
    const audits = data?.lighthouseResult?.audits || {};

    return NextResponse.json({
      ok: true,
      url: targetUrl,
      strategy,
      manualUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(targetUrl)}`,
      scores: {
        performance: Math.round((cats.performance?.score || 0) * 100),
        seo: Math.round((cats.seo?.score || 0) * 100),
        accessibility: Math.round((cats.accessibility?.score || 0) * 100),
        bestPractices: Math.round((cats["best-practices"]?.score || 0) * 100),
      },
      vitals: {
        lcp: audits["largest-contentful-paint"]?.displayValue || "—",
        cls: audits["cumulative-layout-shift"]?.displayValue || "—",
        fcp: audits["first-contentful-paint"]?.displayValue || "—",
        tbt: audits["total-blocking-time"]?.displayValue || "—",
        speedIndex: audits["speed-index"]?.displayValue || "—",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        url: targetUrl,
        strategy,
        error: err instanceof Error ? err.message : "Erro ao consultar PageSpeed Insights.",
        manualUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(targetUrl)}`,
      },
      { status: 500 }
    );
  }
}
