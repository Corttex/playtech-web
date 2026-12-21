"use client";

import React, { useState } from "react";
import CloudflareAnalyticsPanel from "./CloudflareAnalyticsPanel";
import MarketingAiCommandCenter from "./MarketingAiCommandCenter";
import MarketplacesHubPanel from "./MarketplacesHubPanel";
import { Globe, Megaphone, Sparkles, Search, CheckCircle2, ExternalLink } from "lucide-react";

export function SeoAiPanel() {
  const [title, setTitle] = useState("PlayTech Store | Eletrônicos, Projetores, Áudio & Smartwatches");
  const [desc, setDesc] = useState(
    "Loja oficial PlayTech Brasil. Projetores 4K, Fones Bluetooth, Smartwatches e Acessórios com envio expresso e garantia."
  );
  const [strategy, setStrategy] = useState<"mobile" | "desktop">("mobile");
  const [psLoading, setPsLoading] = useState(false);
  const [psData, setPsData] = useState<any>(null);

  const runPageSpeed = async (s: "mobile" | "desktop") => {
    setStrategy(s);
    setPsLoading(true);
    try {
      const res = await fetch(`/api/seo/pagespeed?url=${encodeURIComponent("https://playtechbr.com.br")}&strategy=${s}`, {
        cache: "no-store",
      });
      setPsData(await res.json());
    } catch {
      setPsData({ ok: false, error: "Falha ao executar PageSpeed Insights." });
    } finally {
      setPsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Analisador Completo de SEO, GEO &amp; SpeedTest (PageSpeed Insights)
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Edite Meta Tags, simule o resultado no Google (SERP) e teste Performance, SEO, Acessibilidade e Core Web Vitals ao vivo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runPageSpeed("mobile")}
            disabled={psLoading}
            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-black"
          >
            {psLoading && strategy === "mobile" ? "Testando..." : "SpeedTest Mobile"}
          </button>
          <button
            onClick={() => runPageSpeed("desktop")}
            disabled={psLoading}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold"
          >
            {psLoading && strategy === "desktop" ? "Testando..." : "SpeedTest Desktop"}
          </button>
        </div>
      </div>

      {/* Resultado PageSpeed Insights */}
      {psData && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-4">
          {psData.ok ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Performance", value: psData.scores.performance },
                  { label: "SEO", value: psData.scores.seo },
                  { label: "Acessibilidade", value: psData.scores.accessibility },
                  { label: "Boas Práticas", value: psData.scores.bestPractices },
                ].map((m) => (
                  <div key={m.label} className="p-3 rounded-xl bg-black/40 border border-white/10 text-center">
                    <div className="text-[11px] text-zinc-400">{m.label} ({psData.strategy})</div>
                    <div
                      className={`text-2xl font-black mt-1 ${
                        m.value >= 90 ? "text-emerald-400" : m.value >= 50 ? "text-amber-400" : "text-rose-400"
                      }`}
                    >
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white/5"><span className="text-zinc-400 block text-[10px]">LCP</span><strong className="text-white">{psData.vitals.lcp}</strong></div>
                <div className="p-2.5 rounded-lg bg-white/5"><span className="text-zinc-400 block text-[10px]">CLS</span><strong className="text-white">{psData.vitals.cls}</strong></div>
                <div className="p-2.5 rounded-lg bg-white/5"><span className="text-zinc-400 block text-[10px]">FCP</span><strong className="text-white">{psData.vitals.fcp}</strong></div>
                <div className="p-2.5 rounded-lg bg-white/5"><span className="text-zinc-400 block text-[10px]">TBT</span><strong className="text-white">{psData.vitals.tbt}</strong></div>
                <div className="p-2.5 rounded-lg bg-white/5"><span className="text-zinc-400 block text-[10px]">Speed Index</span><strong className="text-white">{psData.vitals.speedIndex}</strong></div>
              </div>
            </>
          ) : (
            <div className="text-xs text-amber-300 flex items-center justify-between gap-2">
              <span>{psData.error}</span>
              <a
                href={psData.manualUrl || "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fplaytechbr.com.br"}
                target="_blank"
                rel="noreferrer"
                className="underline text-sky-400 shrink-0"
              >
                Abrir PageSpeed Web
              </a>
            </div>
          )}
        </div>
      )}

      {/* Atalhos Rápidos SEO / GEO */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          { label: "PageSpeed Web", url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fplaytechbr.com.br" },
          { label: "Rich Results Test", url: "https://search.google.com/test/rich-results" },
          { label: "robots.txt", url: "/robots.txt" },
          { label: "sitemap.xml (317 prod.)", url: "/sitemap.xml" },
          { label: "llms.txt", url: "/llms.txt" },
          { label: "llms-full.txt", url: "/llms-full.txt" },
          { label: "Feed Merchant XML", url: "/api/feeds/google-merchant.xml" },
        ].map((lk) => (
          <a
            key={lk.label}
            href={lk.url}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 hover:border-sky-400/50 text-sky-400 font-semibold flex items-center gap-1"
          >
            {lk.label} <ExternalLink className="w-3 h-3" />
          </a>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold text-zinc-400 uppercase">Simulação no Google (SERP Preview)</div>
          <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-1">
            <div className="text-[11px] text-zinc-400">https://playtechbr.com.br</div>
            <div className="text-sm font-semibold text-sky-400">{title}</div>
            <div className="text-xs text-zinc-300">{desc}</div>
          </div>
        </div>

        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold text-zinc-400 uppercase">Editar Meta Tags Globais</div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            placeholder="Meta Title"
          />
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            rows={3}
            className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white"
            placeholder="Meta Description"
          />
        </div>
      </div>
    </div>
  );
}

export function SponsoredAdsPanel() {
  return <MarketingAiCommandCenter />;
}

export function IntegrationsCenterPanel() {
  const [correiosUser, setCorreiosUser] = useState("");
  const [correiosAccessCode, setCorreiosAccessCode] = useState("");
  const [correiosPostingCard, setCorreiosPostingCard] = useState("");
  const [correiosCepOrigem, setCorreiosCepOrigem] = useState("70070-010");
  const [testCep, setTestCep] = useState("01310-100");
  const [testingCorreios, setTestingCorreios] = useState(false);
  const [correiosResult, setCorreiosResult] = useState<string | null>(null);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("playtech_correios_config");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.user) setCorreiosUser(parsed.user);
        if (parsed.accessCode) setCorreiosAccessCode(parsed.accessCode);
        if (parsed.postingCard) setCorreiosPostingCard(parsed.postingCard);
        if (parsed.cepOrigem) setCorreiosCepOrigem(parsed.cepOrigem);
      }
    } catch {}
  }, []);

  const handleSaveCorreios = () => {
    localStorage.setItem(
      "playtech_correios_config",
      JSON.stringify({
        user: correiosUser.trim(),
        accessCode: correiosAccessCode.trim(),
        postingCard: correiosPostingCard.trim(),
        cepOrigem: correiosCepOrigem.trim(),
      })
    );
    setCorreiosResult("Credenciais dos Correios salvas no painel!");
  };

  const handleTestCorreios = async () => {
    setTestingCorreios(true);
    setCorreiosResult(null);
    try {
      const res = await fetch("/api/shipping/correios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cepDestino: testCep,
          pesoGramas: 500,
          credentials: {
            user: correiosUser.trim(),
            accessCode: correiosAccessCode.trim(),
            postingCard: correiosPostingCard.trim(),
            cepOrigem: correiosCepOrigem.trim(),
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const summary = (data.quotes || [])
          .map((q: any) => `${q.serviceName}: R$ ${Number(q.price).toFixed(2)} (${q.deliveryDays}d)`)
          .join(" | ");
        setCorreiosResult(
          `${data.mode === "CORREIOS_API" ? "✅ API Oficial Correios" : "ℹ️ Modo Estimado"} → ${summary}${
            data.warning ? ` (${data.warning})` : ""
          }`
        );
      } else {
        setCorreiosResult(`Erro: ${data.error || "Falha ao calcular frete"}`);
      }
    } catch {
      setCorreiosResult("Erro de rede ao consultar /api/shipping/correios.");
    } finally {
      setTestingCorreios(false);
    }
  };

  const integrations = [
    { name: "Google Analytics 4 (GA4) & GTM", status: "Configurar ID", url: "https://analytics.google.com/" },
    { name: "Google Search Console", status: "Verificar Domínio", url: "https://search.google.com/search-console" },
    { name: "Google Ads API & Merchant Center", status: "Conectar Conta", url: "https://ads.google.com/" },
    { name: "Meta Pixel + API de Conversões (CAPI)", status: "Configurar Token", url: "https://developers.facebook.com/apps/" },
    { name: "Asaas Pagamentos (PIX / Cartão)", status: "Produção Ativa", url: "https://www.asaas.com/" },
    { name: "Resend E-mail (playtechbr.com.br)", status: "Domínio Verificado", url: "https://resend.com/domains" },
    { name: "SEFAZ NF-e 4.00 (Certificado A1)", status: "Pronto no Painel", url: "#" },
  ];

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-6">
      <div>
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Globe className="w-5 h-5 text-sky-400" />
          Central de Integrações &amp; APIs
        </h3>
        <p className="text-xs text-zinc-400">
          Conecte Correios (Contrato Prata), Google Cloud, Search Console, Google Ads, Meta CAPI, Asaas e SEFAZ.
        </p>
      </div>

      {/* Bloco Correios Contrato Prata */}
      <div className="p-5 rounded-2xl bg-black/40 border border-amber-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-white">Correios • Contrato Prata (API Oficial CWS)</h4>
            <p className="text-[11px] text-zinc-400">
              Preencha os dados do portal cws.correios.com.br para ativar o cálculo real de SEDEX (03220) e PAC (03298).
            </p>
          </div>
          <a
            href="https://cws.correios.com.br/"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-amber-400 hover:underline inline-flex items-center gap-1 font-bold"
          >
            Abrir CWS Correios <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <input
            placeholder="Usuário Meu Correios (CNPJ)"
            value={correiosUser}
            onChange={(e) => setCorreiosUser(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white"
          />
          <input
            type="password"
            placeholder="Código de Acesso API (CWS)"
            value={correiosAccessCode}
            onChange={(e) => setCorreiosAccessCode(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white"
          />
          <input
            placeholder="Nº Cartão de Postagem"
            value={correiosPostingCard}
            onChange={(e) => setCorreiosPostingCard(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white"
          />
          <input
            placeholder="CEP Origem (Ex: 70070-010)"
            value={correiosCepOrigem}
            onChange={(e) => setCorreiosCepOrigem(e.target.value)}
            className="bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={handleSaveCorreios}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black transition"
          >
            Salvar Dados Correios
          </button>
          <input
            placeholder="CEP Destino p/ teste"
            value={testCep}
            onChange={(e) => setTestCep(e.target.value)}
            className="w-40 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white"
          />
          <button
            onClick={handleTestCorreios}
            disabled={testingCorreios}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold transition"
          >
            {testingCorreios ? "Consultando..." : "Testar Frete SEDEX/PAC"}
          </button>
        </div>

        {correiosResult && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            {correiosResult}
          </div>
        )}
      </div>

      <CloudflareAnalyticsPanel />
      <MarketplacesHubPanel />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {integrations.map((item) => (
          <div
            key={item.name}
            className="p-4 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">{item.name}</div>
                <div className="text-[11px] text-zinc-400">{item.status}</div>
              </div>
            </div>
            {item.url !== "#" && (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-sky-400 hover:underline flex items-center gap-1"
              >
                Abrir <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
