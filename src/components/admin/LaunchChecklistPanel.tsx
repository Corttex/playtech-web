"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Globe,
  Search,
  Megaphone,
  Share2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  KeyRound,
  Save,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

type Category = "all" | "infra" | "seo" | "google" | "meta" | "social";

interface EnvField {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  hint?: string;
}

interface ActionLink {
  label: string;
  url: string;
}

interface ChecklistItem {
  id: string;
  category: Exclude<Category, "all">;
  title: string;
  subtitle: string;
  analysis?: string;
  envFields?: EnvField[];
  links?: ActionLink[];
  testEndpoint?: string;
}

const ITEMS: ChecklistItem[] = [
  {
    id: "dns",
    category: "infra",
    title: "Configurar domínio oficial e DNS",
    subtitle: "Apontamento A / CNAME para playtechbr.com.br",
    analysis: "Gerenciado na Cloudflare. Verifique a zona e ative o token de analytics para monitorar requisições, cache hit e ameaças.",
    envFields: [
      { key: "CLOUDFLARE_ZONE_ID", label: "Cloudflare Zone ID", placeholder: "258a384fcf9a9885..." },
      { key: "CLOUDFLARE_API_TOKEN", label: "Cloudflare API Token (Analytics)", placeholder: "cfut_...", secret: true },
      { key: "NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN", label: "Cloudflare Web Analytics Token", placeholder: "Opcional (beacon Core Web Vitals)" },
    ],
    links: [{ label: "Painel Cloudflare", url: "https://dash.cloudflare.com/1cfab13e4d7d62d5ea0d99f5a6d75d17" }],
    testEndpoint: "/api/cloudflare/analytics?days=7",
  },
  {
    id: "ssl",
    category: "infra",
    title: "Ativar SSL (HTTPS) e redirecionamento",
    subtitle: "Forçar HTTPS e padronizar www / sem www",
    analysis: "Ative Always Use HTTPS e modo Full (Strict) na aba SSL/TLS da Cloudflare.",
    links: [{ label: "SSL/TLS Cloudflare", url: "https://dash.cloudflare.com/1cfab13e4d7d62d5ea0d99f5a6d75d17" }],
  },
  {
    id: "env-db",
    category: "infra",
    title: "Configurar .env, Asaas Webhook e Correios",
    subtitle: "Variáveis de ambiente, Asaas, SEFAZ A1 e Correios CWS",
    analysis: "Webhook do Asaas recebe PAYMENT_RECEIVED/CONFIRMED em /api/webhooks/asaas, muda o pedido para PAID e dispara e-mail automático.",
    envFields: [
      { key: "ASAAS_WEBHOOK_TOKEN", label: "Token Webhook Asaas (opcional)", placeholder: "Cole o token configurado no Asaas", secret: true },
      { key: "CORREIOS_USER", label: "Usuário Correios (CNPJ)", placeholder: "38746064000109" },
      { key: "CORREIOS_POSTING_CARD", label: "Nº Cartão de Postagem", placeholder: "0079090796" },
      { key: "CORREIOS_ACCESS_CODE", label: "Código de Acesso API Correios", placeholder: "GR6b...", secret: true },
    ],
    links: [
      { label: "Painel Asaas", url: "https://www.asaas.com" },
      { label: "Meu Correios", url: "https://meucorreios.correios.com.br" },
    ],
    testEndpoint: "/api/webhooks/asaas",
  },
  {
    id: "wpp",
    category: "infra",
    title: "Atualizar WhatsApp, CNPJ e endereço no site",
    subtitle: "Rodapé, contato e links pré-preenchidos",
    analysis: "E-mails oficiais padronizados em playtechbr.com.br (noreply, pedidos, atendimento, empresas, comercial).",
    envFields: [
      { key: "EMAIL_ATENDIMENTO", label: "E-mail Atendimento", placeholder: "atendimento@playtechbr.com.br" },
      { key: "EMAIL_PEDIDOS", label: "E-mail Pedidos", placeholder: "pedidos@playtechbr.com.br" },
      { key: "EMAIL_EMPRESAS", label: "E-mail Empresas (B2B)", placeholder: "empresas@playtechbr.com.br" },
      { key: "EMAIL_COMERCIAL", label: "E-mail Comercial", placeholder: "comercial@playtechbr.com.br" },
    ],
  },
  {
    id: "lgpd",
    category: "infra",
    title: "Revisar /privacidade e /termos (LGPD)",
    subtitle: "Dados reais da PlayTech Store",
    analysis: "Revise razão social, CNPJ 38.746.064/0001-09, prazo de troca/devolução (CDC 7 dias) e contato DPO (atendimento@playtechbr.com.br).",
    links: [{ label: "Abrir Loja", url: "/" }],
  },
  {
    id: "ga4",
    category: "infra",
    title: "Instalar Google Analytics 4 (GA4) + GTM",
    subtitle: "Eventos de clique no WhatsApp, AddToCart e Purchase",
    analysis: "Ao salvar os IDs abaixo, o TrackingScripts.tsx ativa automaticamente GA4 e GTM em todas as páginas da loja.",
    envFields: [
      { key: "NEXT_PUBLIC_GA4_ID", label: "ID Google Analytics 4 (GA4)", placeholder: "G-XXXXXXXXXX" },
      { key: "NEXT_PUBLIC_GTM_ID", label: "ID Google Tag Manager (GTM)", placeholder: "GTM-XXXXXXX" },
    ],
    links: [
      { label: "Google Analytics 4", url: "https://analytics.google.com" },
      { label: "Google Tag Manager", url: "https://tagmanager.google.com" },
    ],
  },
  {
    id: "gsc",
    category: "seo",
    title: "Verificar domínio no Google Search Console",
    subtitle: "Enviar sitemap.xml e validar robots.ts",
    analysis: "Sitemap completo (317 produtos), robots.txt liberando /api/feeds/ e llms.txt prontos para envio.",
    envFields: [
      { key: "GOOGLE_SITE_VERIFICATION", label: "Código de Verificação Google (DNS/Meta)", placeholder: "google-site-verification=..." },
    ],
    links: [
      { label: "Search Console", url: "https://search.google.com/search-console" },
      { label: "Ver sitemap.xml", url: "/sitemap.xml" },
      { label: "Ver robots.txt", url: "/robots.txt" },
      { label: "Ver llms.txt", url: "/llms.txt" },
    ],
    testEndpoint: "/sitemap.xml",
  },
  {
    id: "schema",
    category: "seo",
    title: "Validar Schema Markup (Product / Organization)",
    subtitle: "Dados estruturados JSON-LD nas páginas de produto",
    analysis: "Valide se o Google enxerga Organization, SearchAction e Product no site publicado.",
    links: [
      { label: "Teste Rich Results", url: "https://search.google.com/test/rich-results" },
      { label: "Schema Validator", url: "https://validator.schema.org" },
    ],
  },
  {
    id: "gmb",
    category: "seo",
    title: "Otimizar Google Perfil da Empresa (Maps)",
    subtitle: "Categorias, fotos reais, horário e avaliações",
    analysis: "Adicione categoria Eletrônicos, fotos reais da loja/estoque, horário de atendimento, WhatsApp e link para playtechbr.com.br.",
    links: [{ label: "Google Perfil da Empresa", url: "https://business.google.com" }],
  },
  {
    id: "gads-link",
    category: "google",
    title: "Vincular Google Ads ao GA4 e Merchant Center",
    subtitle: "Importar conversões de Compra e WhatsApp",
    analysis: "Cadastre o feed XML oficial no Google Merchant Center: https://playtechbr.com.br/api/feeds/google-merchant.xml",
    envFields: [
      { key: "NEXT_PUBLIC_GOOGLE_ADS_ID", label: "ID Google Ads (Conversões)", placeholder: "AW-XXXXXXXXXX" },
    ],
    links: [
      { label: "Google Ads", url: "https://ads.google.com" },
      { label: "Merchant Center", url: "https://merchants.google.com" },
      { label: "Abrir Feed XML", url: "/api/feeds/google-merchant.xml" },
    ],
    testEndpoint: "/api/feeds/google-merchant.xml",
  },
  {
    id: "gads-shopping",
    category: "google",
    title: "Subir campanhas Shopping & Pesquisa",
    subtitle: "Segmentação nacional / DF com palavras-chave negativas",
    analysis: "Após o feed XML ser aprovado no Merchant Center, crie campanha Performance Max / Shopping com foco em DF e capitais.",
    links: [{ label: "Google Ads", url: "https://ads.google.com" }],
  },
  {
    id: "meta-domain",
    category: "meta",
    title: "Verificar domínio no Meta Business Manager",
    subtitle: "Configuração de eventos agregados",
    analysis: "Adicione o registro TXT na Cloudflare para verificar playtechbr.com.br e priorizar eventos de conversão (Purchase, InitiateCheckout).",
    envFields: [
      { key: "META_DOMAIN_VERIFICATION", label: "Código Verificação Domínio Meta", placeholder: "Cole o código meta-domain-verification" },
    ],
    links: [{ label: "Meta Business Domains", url: "https://business.facebook.com/settings/owned-domains" }],
  },
  {
    id: "meta-pixel",
    category: "meta",
    title: "Instalar Pixel da Meta + API de Conversões (CAPI)",
    subtitle: "Testar PageView, ViewContent, InitiateCheckout e Purchase",
    analysis: "Salve o Pixel ID e o Token CAPI abaixo — o site ativa automaticamente o script do Pixel e o endpoint /api/marketing/capi.",
    envFields: [
      { key: "NEXT_PUBLIC_META_PIXEL_ID", label: "Meta Pixel ID", placeholder: "123456789012345" },
      { key: "META_CAPI_ACCESS_TOKEN", label: "Meta CAPI Access Token", placeholder: "EAAG...", secret: true },
    ],
    links: [{ label: "Meta Events Manager", url: "https://business.facebook.com/events_manager2" }],
  },
  {
    id: "meta-ads",
    category: "meta",
    title: "Subir Campanha de Catálogo + Remarketing",
    subtitle: "Visitantes 30d e carrinhos abandonados",
    analysis: "Use o feed XML ou catálogo sincronizado na Meta para remarketing dinâmico de visitantes dos últimos 30 dias.",
    links: [{ label: "Meta Ads Manager", url: "https://adsmanager.facebook.com" }],
  },
  {
    id: "social-ig",
    category: "social",
    title: "Otimizar Bio, Destaques e Grade do Instagram",
    subtitle: "Links da loja, provas sociais e lançamentos",
    analysis: "Inclua link para playtechbr.com.br, destaques de Envio/Rastreio, Clientes Reais, Garantias e Promoções.",
    links: [{ label: "Instagram @playtechbr", url: "https://instagram.com/playtechbr" }],
  },
  {
    id: "pagespeed",
    category: "seo",
    title: "Testar Velocidade (PageSpeed Insights / Core Web Vitals)",
    subtitle: "Medir LCP, CLS, FCP, Performance e SEO mobile/desktop",
    analysis: "Execute o SpeedTest ao vivo pela nossa API interna (/api/seo/pagespeed) ou no painel oficial do Google.",
    links: [{ label: "PageSpeed Web", url: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fplaytechbr.com.br" }],
    testEndpoint: "/api/seo/pagespeed?url=https%3A%2F%2Fplaytechbr.com.br&strategy=mobile",
  },
  {
    id: "geo-llms",
    category: "seo",
    title: "GEO / IAs: llms.txt + GPTBot / PerplexityBot / Google-Extended",
    subtitle: "Aparecer nas respostas do ChatGPT, Gemini, Perplexity e IA do Google",
    analysis: "robots.txt e llms.txt/llms-full.txt já estão configurados e liberados para os crawlers de IA.",
    links: [
      { label: "robots.txt", url: "/robots.txt" },
      { label: "llms.txt", url: "/llms.txt" },
      { label: "llms-full.txt", url: "/llms-full.txt" },
    ],
    testEndpoint: "/llms.txt",
  },
  {
    id: "meta-api",
    category: "meta",
    title: "Integrar Meta Marketing API (act_ID + System User Token)",
    subtitle: "Subir campanhas automáticas (PAUSED) direto da aba Patrocinados",
    analysis: "Salve os dados da sua conta de anúncios da PlayTech para puxar gastos/conversões ao vivo e publicar campanhas.",
    envFields: [
      { key: "META_AD_ACCOUNT_ID", label: "Meta Ad Account ID (act_...)", placeholder: "act_XXXXXXXXXXXXXXX" },
      { key: "META_ACCESS_TOKEN", label: "System User Token (ads_read, ads_management)", placeholder: "EAAG...", secret: true },
    ],
    links: [{ label: "Meta Developers", url: "https://developers.facebook.com/tools/explorer/" }],
    testEndpoint: "/api/marketing/meta",
  },
  {
    id: "gads-api",
    category: "google",
    title: "Integrar Google Ads API (Customer ID + Conversion ID)",
    subtitle: "Vincular métricas e conversões de Compra e WhatsApp",
    analysis: "Preencha o ID de conversões do Google Ads e o Customer ID da conta da PlayTech.",
    envFields: [
      { key: "NEXT_PUBLIC_GOOGLE_ADS_ID", label: "Google Ads ID (AW-...)", placeholder: "AW-XXXXXXXXXX" },
      { key: "GOOGLE_ADS_CUSTOMER_ID", label: "Customer ID (000-000-0000)", placeholder: "000-000-0000" },
    ],
    links: [{ label: "Docs Google Ads API", url: "https://developers.google.com/google-ads/api/docs/start" }],
  },
];

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode }[] = [
  { id: "all", label: "Todos", icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: "infra", label: "1. Site & Infra", icon: <Globe className="w-3.5 h-3.5" /> },
  { id: "seo", label: "2. SEO Orgânico", icon: <Search className="w-3.5 h-3.5" /> },
  { id: "google", label: "3. Google Ads", icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: "meta", label: "4. Meta Ads", icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: "social", label: "5. Redes Sociais", icon: <Share2 className="w-3.5 h-3.5" /> },
];

interface EnvKeyStatus {
  configured: boolean;
  isPublic: boolean;
  preview: string;
}

export default function LaunchChecklistPanel() {
  const [filter, setFilter] = useState<Category>("all");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [expandedId, setExpandedId] = useState<string | null>("ga4");
  const [envStatus, setEnvStatus] = useState<Record<string, EnvKeyStatus>>({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});

  const loadEnvStatus = async () => {
    try {
      const res = await fetch("/api/admin/env", { cache: "no-store" });
      const data = await res.json();
      if (data?.ok && data.keys) {
        setEnvStatus(data.keys);
      }
    } catch {}
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("playtech_launch_checklist");
      if (saved) setChecked(JSON.parse(saved));
    } catch {}
    loadEnvStatus();
  }, []);

  const toggle = (id: string) => {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    try {
      localStorage.setItem("playtech_launch_checklist", JSON.stringify(next));
    } catch {}
  };

  const handleSaveEnv = async (item: ChecklistItem) => {
    if (!item.envFields) return;
    const payload: Record<string, string> = {};
    for (const f of item.envFields) {
      const val = (formValues[f.key] || "").trim();
      if (val) payload[f.key] = val;
    }
    if (Object.keys(payload).length === 0) {
      setFeedback((prev) => ({
        ...prev,
        [item.id]: { ok: false, text: "Preencha ao menos um campo antes de salvar." },
      }));
      return;
    }
    setSavingId(item.id);
    try {
      const res = await fetch("/api/admin/env", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: payload }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setFeedback((prev) => ({
          ...prev,
          [item.id]: { ok: true, text: data.message || "Salvo com sucesso!" },
        }));
        setFormValues((prev) => {
          const next = { ...prev };
          for (const f of item.envFields || []) {
            delete next[f.key];
          }
          return next;
        });
        setChecked((prev) => {
          const next = { ...prev, [item.id]: true };
          try {
            localStorage.setItem("playtech_launch_checklist", JSON.stringify(next));
          } catch {}
          return next;
        });
        await loadEnvStatus();
      } else {
        setFeedback((prev) => ({
          ...prev,
          [item.id]: { ok: false, text: data.error || "Erro ao salvar." },
        }));
      }
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [item.id]: { ok: false, text: err instanceof Error ? err.message : "Erro ao salvar." },
      }));
    } finally {
      setSavingId(null);
    }
  };

  const handleTest = async (item: ChecklistItem) => {
    if (!item.testEndpoint) return;
    try {
      const res = await fetch(item.testEndpoint, { cache: "no-store" });
      setFeedback((prev) => ({
        ...prev,
        [item.id]: {
          ok: res.ok,
          text: res.ok
            ? `Endpoint ${item.testEndpoint} respondeu HTTP ${res.status} (OK!)`
            : `Endpoint ${item.testEndpoint} retornou HTTP ${res.status}.`,
        },
      }));
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [item.id]: { ok: false, text: err instanceof Error ? err.message : "Erro no teste." },
      }));
    }
  };

  const isItemEnvComplete = (item: ChecklistItem) => {
    if (!item.envFields || item.envFields.length === 0) return false;
    return item.envFields.every((f) => envStatus[f.key]?.configured);
  };

  const doneCount = ITEMS.filter((i) => checked[i.id] || isItemEnvComplete(i)).length;
  const visible = filter === "all" ? ITEMS : ITEMS.filter((i) => i.category === filter);

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            Central de Lançamento, Análise &amp; Chaves (.env)
          </h2>
          <p className="text-xs text-zinc-400">
            Clique em qualquer item para analisar, abrir os links oficiais ou salvar as chaves direto no <code className="text-zinc-200">.env.local</code> ({doneCount}/{ITEMS.length} concluídos).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadEnvStatus}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300"
            title="Recarregar status do .env"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
            Progresso: {Math.round((doneCount / ITEMS.length) * 100)}%
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              filter === c.id
                ? "bg-amber-500 text-black border-amber-400"
                : "bg-black/40 text-zinc-300 border-white/10 hover:border-white/25"
            }`}
          >
            {c.icon}
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
        {visible.map((item) => {
          const envComplete = isItemEnvComplete(item);
          const isDone = Boolean(checked[item.id]) || envComplete;
          const isOpen = expandedId === item.id;
          const itemFeedback = feedback[item.id];
          const hasKeys = Boolean(item.envFields && item.envFields.length > 0);

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition overflow-hidden ${
                isDone
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-black/40 border-white/10 hover:border-white/25"
              }`}
            >
              <div className="p-4 flex items-start gap-3">
                <button
                  onClick={() => toggle(item.id)}
                  className="mt-0.5 shrink-0"
                  title="Marcar / desmarcar"
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-500" />
                  )}
                </button>

                <button
                  onClick={() => setExpandedId(isOpen ? null : item.id)}
                  className="flex-1 text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold ${isDone ? "text-emerald-300" : "text-white"}`}>
                      {item.title}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasKeys && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            envComplete
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {envComplete ? "ENV OK" : "Chave"}
                        </span>
                      )}
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                      )}
                    </div>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{item.subtitle}</div>
                </button>
              </div>

              {isOpen && (
                <div className="px-4 pb-4 pt-2 border-t border-white/10 bg-black/30 space-y-3 text-xs">
                  {item.analysis && (
                    <p className="text-[11px] text-zinc-300 leading-relaxed">{item.analysis}</p>
                  )}

                  {item.links && item.links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.links.map((lk) => (
                        <a
                          key={lk.label}
                          href={lk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sky-400 text-[11px] font-semibold"
                        >
                          {lk.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                      {item.testEndpoint && (
                        <button
                          onClick={() => handleTest(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-[11px] font-semibold"
                        >
                          <RefreshCw className="w-3 h-3" /> Testar Agora
                        </button>
                      )}
                    </div>
                  )}

                  {item.envFields && item.envFields.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5" /> Salvar chaves automaticamente (PostgreSQL / .env)
                      </div>
                      {item.envFields.map((field) => {
                        const st = envStatus[field.key];
                        return (
                          <div key={field.key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-zinc-300 font-medium">{field.label}</span>
                              <span className={st?.configured ? "text-emerald-400 font-semibold" : "text-zinc-500"}>
                                {st?.configured ? `Configurado (${st.preview})` : "Não configurado"}
                              </span>
                            </div>
                            <input
                              type={field.secret ? "password" : "text"}
                              placeholder={st?.configured ? `Atual: ${st.preview} (digite para substituir)` : field.placeholder}
                              value={formValues[field.key] || ""}
                              onChange={(e) =>
                                setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className="w-full bg-zinc-900 border border-white/10 focus:border-amber-400/60 outline-none rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 font-mono"
                            />
                          </div>
                        );
                      })}
                      <button
                        onClick={() => handleSaveEnv(item)}
                        disabled={savingId === item.id}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-black text-xs transition"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingId === item.id ? "Salvando..." : "Salvar Chaves"}
                      </button>
                    </div>
                  )}

                  {itemFeedback && (
                    <div
                      className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-1.5 ${
                        itemFeedback.ok
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                      }`}
                    >
                      {itemFeedback.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{itemFeedback.text}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
