"use client";

import React, { useEffect, useState } from "react";
import {
  Megaphone,
  Sparkles,
  BarChart3,
  Rocket,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Send,
  KeyRound,
  Save,
  TrendingUp,
} from "lucide-react";

type Tab = "meta" | "google" | "analyze" | "builder";

interface MetaState {
  ok: boolean;
  configured: boolean;
  adAccountId?: string;
  error?: string;
  message?: string;
  insights?: {
    spend: number;
    impressions: number;
    clicks: number;
    ctr: number;
    cpc: number;
    conversions: number;
  };
  campaigns?: { id: string; name: string; status: string; objective: string; daily_budget?: string }[];
}

export default function MarketingAiCommandCenter() {
  const [tab, setTab] = useState<Tab>("meta");
  const [meta, setMeta] = useState<MetaState | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(false);

  const [cfTotals, setCfTotals] = useState<any>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [platform, setPlatform] = useState<"meta" | "google">("meta");
  const [goal, setGoal] = useState("vendas");
  const [budget, setBudget] = useState(50);
  const [focus, setFocus] = useState("");
  const [generated, setGenerated] = useState<any>(null);
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [envInputs, setEnvInputs] = useState<Record<string, string>>({});
  const [envMsg, setEnvMsg] = useState<string | null>(null);

  const fetchMeta = async () => {
    setLoadingMeta(true);
    try {
      const res = await fetch("/api/marketing/meta", { cache: "no-store" });
      setMeta(await res.json());
    } catch {
      setMeta({ ok: false, configured: false, error: "Erro ao consultar Meta Graph API." });
    } finally {
      setLoadingMeta(false);
    }
  };

  const fetchCf = async () => {
    try {
      const res = await fetch("/api/cloudflare/analytics?days=7", { cache: "no-store" });
      const data = await res.json();
      if (data?.ok) setCfTotals(data.totals);
    } catch {}
  };

  useEffect(() => {
    fetchMeta();
    fetchCf();
  }, []);

  const saveEnvKeys = async (keys: string[]) => {
    const values: Record<string, string> = {};
    for (const k of keys) {
      const v = (envInputs[k] || "").trim();
      if (v) values[k] = v;
    }
    if (!Object.keys(values).length) {
      setEnvMsg("Preencha ao menos uma chave para salvar.");
      return;
    }
    const res = await fetch("/api/admin/env", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ values }),
    });
    const data = await res.json();
    setEnvMsg(data.message || data.error || "Atualizado!");
    if (data.ok) {
      setTimeout(() => fetchMeta(), 400);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/marketing/ai-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "analyze",
          cloudflare: cfTotals || {},
          meta: meta?.insights || {},
        }),
      });
      const data = await res.json();
      if (data?.ok) setAnalysis(data.analysis);
    } finally {
      setAnalyzing(false);
    }
  };

  const generateCampaign = async () => {
    setGenerating(true);
    setPublishMsg(null);
    try {
      const res = await fetch("/api/marketing/ai-campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "campaign",
          platform,
          goal,
          dailyBudget: budget,
          focus,
        }),
      });
      const data = await res.json();
      if (data?.ok) setGenerated(data);
    } finally {
      setGenerating(false);
    }
  };

  const publishToMeta = async () => {
    if (!generated?.campaign) return;
    setPublishing(true);
    setPublishMsg(null);
    try {
      const res = await fetch("/api/marketing/meta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: generated.campaign.campaignName,
          objective: generated.campaign.objective,
          dailyBudget: generated.campaign.dailyBudget,
          status: "PAUSED",
        }),
      });
      const data = await res.json();
      setPublishMsg({ ok: Boolean(data.ok), text: data.message || data.error || "Resposta recebida." });
      if (data.ok) fetchMeta();
    } catch (err) {
      setPublishMsg({ ok: false, text: err instanceof Error ? err.message : "Erro ao publicar." });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-400" />
            Central de Patrocinados, Analytics &amp; Campanhas IA
          </h3>
          <p className="text-xs text-zinc-400">
            Meta Graph API ao vivo, Google Ads / GA4, diagnóstico de visitas (Cloudflare + IA) e criador de campanhas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            { id: "meta", label: "Meta Ads (Graph API)", icon: <TrendingUp className="w-3.5 h-3.5" /> },
            { id: "google", label: "Google Ads & GA4", icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: "analyze", label: "Análise & Melhorias IA", icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: "builder", label: "Criar Campanha IA", icon: <Rocket className="w-3.5 h-3.5" /> },
          ] as { id: Tab; label: string; icon: React.ReactNode }[]).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                tab === t.id
                  ? "bg-amber-500 text-black border-amber-400"
                  : "bg-black/40 text-zinc-300 border-white/10 hover:border-white/25"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: META ADS */}
      {tab === "meta" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[#12131A] border border-white/10">
              <div className="text-[11px] text-zinc-400">INVESTIMENTO (30D)</div>
              <div className="text-xl font-black text-white mt-1">
                R$ {(meta?.insights?.spend || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#12131A] border border-white/10">
              <div className="text-[11px] text-zinc-400">IMPRESSÕES</div>
              <div className="text-xl font-black text-white mt-1">
                {(meta?.insights?.impressions || 0).toLocaleString("pt-BR")}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#12131A] border border-white/10">
              <div className="text-[11px] text-zinc-400">CLIQUES / CTR</div>
              <div className="text-xl font-black text-amber-400 mt-1">
                {(meta?.insights?.clicks || 0).toLocaleString("pt-BR")} ({(meta?.insights?.ctr || 0).toFixed(2)}%)
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#12131A] border border-emerald-500/30">
              <div className="text-[11px] text-emerald-400">CONVERSÕES</div>
              <div className="text-xl font-black text-white mt-1">{meta?.insights?.conversions || 0}</div>
            </div>
          </div>

          {!meta?.configured ? (
            <div className="p-5 rounded-2xl bg-[#12131A] border border-blue-500/30 space-y-3 text-xs">
              <div className="font-bold text-blue-300 flex items-center gap-2">
                <KeyRound className="w-4 h-4" /> Conectar Meta Graph API (Ler métricas + Subir campanhas)
              </div>
              <p className="text-zinc-400">{meta?.message}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  placeholder="META_AD_ACCOUNT_ID (ex: act_123456789)"
                  value={envInputs.META_AD_ACCOUNT_ID || ""}
                  onChange={(e) => setEnvInputs({ ...envInputs, META_AD_ACCOUNT_ID: e.target.value })}
                  className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
                />
                <input
                  type="password"
                  placeholder="META_ACCESS_TOKEN (ads_read, ads_management)"
                  value={envInputs.META_ACCESS_TOKEN || ""}
                  onChange={(e) => setEnvInputs({ ...envInputs, META_ACCESS_TOKEN: e.target.value })}
                  className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => saveEnvKeys(["META_AD_ACCOUNT_ID", "META_ACCESS_TOKEN"])}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" /> Salvar no .env.local
                </button>
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sky-400 flex items-center gap-1"
                >
                  Graph API Explorer <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://business.facebook.com/events_manager2"
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sky-400 flex items-center gap-1"
                >
                  Events Manager <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {envMsg && <div className="text-emerald-300 font-semibold">{envMsg}</div>}
            </div>
          ) : meta.error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
              <span>Erro Meta Graph API: {meta.error}</span>
              <button onClick={fetchMeta} className="underline">Tentar novamente</button>
            </div>
          ) : (
            <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-white">Campanhas Ativas / Pausadas ({meta.campaigns?.length || 0})</div>
                <button onClick={fetchMeta} disabled={loadingMeta} className="text-xs text-sky-400 flex items-center gap-1">
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMeta ? "animate-spin" : ""}`} /> Atualizar
                </button>
              </div>
              <div className="divide-y divide-white/5 text-xs">
                {(meta.campaigns || []).map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">{c.name}</div>
                      <div className="text-[11px] text-zinc-400">{c.objective}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.status === "ACTIVE" ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-700/50 text-zinc-300"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                ))}
                {(meta.campaigns || []).length === 0 && (
                  <div className="py-4 text-zinc-400">Nenhuma campanha encontrada. Use a aba &quot;Criar Campanha IA&quot; para subir a primeira!</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: GOOGLE ADS & GA4 */}
      {tab === "google" && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-4 text-xs">
          <div className="font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-400" /> Conexão Google Ads, GA4 &amp; Merchant Center
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              placeholder="NEXT_PUBLIC_GA4_ID (G-XXXXXXXXXX)"
              value={envInputs.NEXT_PUBLIC_GA4_ID || ""}
              onChange={(e) => setEnvInputs({ ...envInputs, NEXT_PUBLIC_GA4_ID: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
            />
            <input
              placeholder="GA4_PROPERTY_ID (numérico)"
              value={envInputs.GA4_PROPERTY_ID || ""}
              onChange={(e) => setEnvInputs({ ...envInputs, GA4_PROPERTY_ID: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
            />
            <input
              placeholder="NEXT_PUBLIC_GOOGLE_ADS_ID (AW-XXXXXXXXXX)"
              value={envInputs.NEXT_PUBLIC_GOOGLE_ADS_ID || ""}
              onChange={(e) => setEnvInputs({ ...envInputs, NEXT_PUBLIC_GOOGLE_ADS_ID: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
            />
            <input
              placeholder="GOOGLE_ADS_CUSTOMER_ID (000-000-0000)"
              value={envInputs.GOOGLE_ADS_CUSTOMER_ID || ""}
              onChange={(e) => setEnvInputs({ ...envInputs, GOOGLE_ADS_CUSTOMER_ID: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white font-mono"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() =>
                saveEnvKeys([
                  "NEXT_PUBLIC_GA4_ID",
                  "GA4_PROPERTY_ID",
                  "NEXT_PUBLIC_GOOGLE_ADS_ID",
                  "GOOGLE_ADS_CUSTOMER_ID",
                ])
              }
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Salvar Google no .env.local
            </button>
            <a
              href="/api/feeds/google-merchant.xml"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-emerald-400 flex items-center gap-1"
            >
              Feed Merchant XML (317 prod.) <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://merchants.google.com"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sky-400 flex items-center gap-1"
            >
              Merchant Center <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://ads.google.com"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sky-400 flex items-center gap-1"
            >
              Google Ads <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          {envMsg && <div className="text-emerald-300 font-semibold">{envMsg}</div>}
        </div>
      )}

      {/* TAB: ANÁLISE & MELHORIAS IA */}
      {tab === "analyze" && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" /> Diagnóstico Completo de Visitas &amp; Conversão (IA)
              </div>
              <p className="text-xs text-zinc-400">
                Cruza dados ao vivo da Cloudflare ({cfTotals ? `${cfTotals.requests.toLocaleString("pt-BR")} req • ${cfTotals.cacheHitRate}% cache hit • ${cfTotals.pageViews.toLocaleString("pt-BR")} views` : "carregando..."}) + Meta Ads + catálogo de 317 produtos.
              </p>
            </div>
            <button
              onClick={runAnalysis}
              disabled={analyzing}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-black flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> {analyzing ? "Analisando..." : "Rodar Análise com IA"}
            </button>
          </div>

          {analysis && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-emerald-300">Resumo Executivo</div>
                  <div className="text-zinc-200 mt-0.5">{analysis.resumo}</div>
                </div>
                <div className="text-2xl font-black text-emerald-400 shrink-0">{analysis.score}/100</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Pontos Fortes
                  </div>
                  <ul className="space-y-1 text-zinc-300 list-disc pl-4">
                    {(analysis.pontosFortes || []).map((p: string, i: number) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400" /> O que Melhorar Agora
                  </div>
                  <div className="space-y-2">
                    {(analysis.melhorias || []).map((m: any, i: number) => (
                      <div key={i} className="p-2 rounded-lg bg-white/5">
                        <span className="font-bold text-amber-300">[{m.prioridade}] {m.area}:</span>{" "}
                        <span className="text-zinc-200">{m.acao}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {analysis.produtosSugeridos?.length > 0 && (
                <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-1.5">
                  <div className="font-bold text-sky-300">Produtos sugeridos para anunciar primeiro</div>
                  <ul className="list-disc pl-4 text-zinc-300 space-y-1">
                    {analysis.produtosSugeridos.map((p: string, i: number) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB: CRIADOR DE CAMPANHAS IA */}
      {tab === "builder" && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as "meta" | "google")}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white"
            >
              <option value="meta">Meta Ads (Instagram / Facebook)</option>
              <option value="google">Google Ads (Search / Shopping)</option>
            </select>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white"
            >
              <option value="vendas">Objetivo: Vendas no Site</option>
              <option value="whatsapp">Objetivo: Mensagens WhatsApp</option>
              <option value="remarketing">Objetivo: Remarketing 30d</option>
              <option value="catalogo">Objetivo: Catálogo Dinâmico</option>
            </select>
            <input
              type="number"
              min={10}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              placeholder="Orçamento/dia (R$)"
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white"
            />
            <input
              placeholder="Produto ou foco (ex: Projetor HY320)"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-white"
            />
          </div>

          <button
            onClick={generateCampaign}
            disabled={generating}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-black flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? "Gerando campanha com IA..." : "Gerar Campanha Completa com IA"}
          </button>

          {generated?.campaign && (
            <div className="p-4 rounded-xl bg-black/50 border border-amber-500/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-amber-300">{generated.campaign.campaignName}</div>
                  <div className="text-[11px] text-zinc-400">
                    Objetivo: {generated.campaign.objective} • R$ {generated.campaign.dailyBudget}/dia • Fonte: {generated.source}
                  </div>
                </div>
                {platform === "meta" && (
                  <button
                    onClick={publishToMeta}
                    disabled={publishing}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {publishing ? "Publicando..." : "Subir Direto na Meta (PAUSED)"}
                  </button>
                )}
              </div>

              <div className="space-y-2 text-zinc-200">
                <div><strong className="text-white">Título:</strong> {generated.campaign.headline}</div>
                <div><strong className="text-white">Copy do Anúncio:</strong> {generated.campaign.primaryText}</div>
                <div><strong className="text-white">CTA:</strong> {generated.campaign.cta}</div>
                <div><strong className="text-white">Público:</strong> {generated.campaign.audience}</div>
                {generated.campaign.keywords?.length > 0 && (
                  <div><strong className="text-white">Palavras-chave:</strong> {generated.campaign.keywords.join(", ")}</div>
                )}
                {generated.campaign.negativeKeywords?.length > 0 && (
                  <div><strong className="text-white">Negativas:</strong> {generated.campaign.negativeKeywords.join(", ")}</div>
                )}
              </div>

              {publishMsg && (
                <div
                  className={`p-3 rounded-lg border font-semibold ${
                    publishMsg.ok
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                  }`}
                >
                  {publishMsg.text}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
