"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Cloud,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  Users,
  Zap,
  HardDrive,
} from "lucide-react";

interface CfResponse {
  ok: boolean;
  configured: boolean;
  dashboardUrl?: string;
  accountId?: string;
  r2Bucket?: string;
  missing?: string[];
  message?: string;
  error?: string;
  period?: { days: number; start: string; end: string };
  totals?: {
    requests: number;
    cachedRequests: number;
    bytes: number;
    cachedBytes: number;
    pageViews: number;
    threats: number;
    uniqueVisitors: number;
    cacheHitRate: number;
  };
  daily?: {
    date: string;
    requests: number;
    cachedRequests: number;
    bytes: number;
    pageViews: number;
    threats: number;
    uniques: number;
  }[];
}

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export default function CloudflareAnalyticsPanel() {
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CfResponse | null>(null);

  const load = async (d: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cloudflare/analytics?days=${d}`, { cache: "no-store" });
      const json = await res.json();
      setData(json);
    } catch (err) {
      setData({
        ok: false,
        configured: false,
        error: err instanceof Error ? err.message : "Erro ao carregar Cloudflare.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(days);
  }, [days]);

  const maxReq = Math.max(1, ...(data?.daily || []).map((x) => x.requests));

  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-orange-500/10 via-black/40 to-amber-500/5 border border-orange-500/30 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Cloud className="w-4 h-4 text-orange-400" />
            Cloudflare — Desempenho, Cache CDN &amp; Segurança
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Métricas em tempo real via Cloudflare GraphQL Analytics API (requisições, cache hit, banda e ameaças).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="bg-zinc-900 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white"
          >
            <option value={1}>Últimas 24h</option>
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
          </select>
          <button
            onClick={() => load(days)}
            disabled={loading}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 transition disabled:opacity-50"
            title="Atualizar métricas"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <a
            href={data?.dashboardUrl || "https://dash.cloudflare.com"}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-bold flex items-center gap-1 transition"
          >
            Painel CF <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {loading && !data ? (
        <div className="text-xs text-zinc-400 py-4">Consultando métricas da Cloudflare...</div>
      ) : data && !data.configured ? (
        <div className="p-4 rounded-xl bg-black/50 border border-orange-500/20 text-xs space-y-2">
          <div className="font-bold text-orange-300">Falta vincular o Token de Analytics da Zona</div>
          <p className="text-zinc-300 leading-relaxed">
            O R2 (bucket <code className="text-white">{data.r2Bucket || "playtech"}</code>) já está conectado, mas o token atual não tem acesso à zona de DNS/Analytics.
            Adicione no <code className="text-white">.env.local</code> (e no Coolify):
          </p>
          <ul className="list-disc pl-5 text-zinc-400 space-y-0.5">
            <li><code className="text-white">CLOUDFLARE_ZONE_ID</code> — encontrado na aba Overview do domínio no painel Cloudflare.</li>
            <li><code className="text-white">CLOUDFLARE_API_TOKEN</code> — crie um token com permissão <strong>Zone → Analytics → Read</strong>.</li>
            <li><code className="text-white">NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN</code> — opcional, para Web Analytics (Core Web Vitals).</li>
          </ul>
        </div>
      ) : data && !data.ok ? (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          Erro Cloudflare: {data.error || "Não foi possível carregar os dados."}
        </div>
      ) : data?.totals ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-sky-400" /> Requisições
              </div>
              <div className="text-lg font-black text-white mt-1">
                {data.totals.requests.toLocaleString("pt-BR")}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-emerald-400" /> Cache Hit
              </div>
              <div className="text-lg font-black text-emerald-400 mt-1">
                {data.totals.cacheHitRate}%
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-amber-400" /> Banda Total
              </div>
              <div className="text-lg font-black text-white mt-1">
                {formatBytes(data.totals.bytes)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-violet-400" /> Visitantes
              </div>
              <div className="text-lg font-black text-white mt-1">
                {data.totals.uniqueVisitors.toLocaleString("pt-BR")}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Ameaças Bloq.
              </div>
              <div className="text-lg font-black text-rose-400 mt-1">
                {data.totals.threats.toLocaleString("pt-BR")}
              </div>
            </div>
          </div>

          {data.daily && data.daily.length > 0 && (
            <div className="p-3 rounded-xl bg-black/30 border border-white/5">
              <div className="text-[11px] text-zinc-400 mb-2">
                Requisições por dia ({data.period?.start} → {data.period?.end})
              </div>
              <div className="flex items-end gap-1 h-20">
                {data.daily.map((d) => {
                  const pct = Math.max(6, Math.round((d.requests / maxReq) * 100));
                  return (
                    <div
                      key={d.date}
                      title={`${d.date}: ${d.requests.toLocaleString("pt-BR")} req (${d.pageViews} views)`}
                      className="flex-1 bg-orange-500/70 hover:bg-orange-400 rounded-t transition-all"
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
