"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, Globe, Search, Megaphone, Share2, ShieldCheck } from "lucide-react";

type Category = "all" | "infra" | "seo" | "google" | "meta" | "social";

interface ChecklistItem {
  id: string;
  category: Exclude<Category, "all">;
  title: string;
  subtitle: string;
}

const ITEMS: ChecklistItem[] = [
  { id: "dns", category: "infra", title: "Configurar domínio oficial e DNS", subtitle: "Apontamento A / CNAME para playtechbr.com.br" },
  { id: "ssl", category: "infra", title: "Ativar SSL (HTTPS) e redirecionamento", subtitle: "Forçar HTTPS e padronizar www / sem www" },
  { id: "env-db", category: "infra", title: "Configurar .env e banco Prisma em produção", subtitle: "Variáveis de ambiente, Asaas, SEFAZ A1 e build sem erros" },
  { id: "wpp", category: "infra", title: "Atualizar WhatsApp, CNPJ e endereço no site", subtitle: "Rodapé, contato e links pré-preenchidos" },
  { id: "lgpd", category: "infra", title: "Revisar /privacidade e /termos (LGPD)", subtitle: "Dados reais da PlayTech Store" },
  { id: "ga4", category: "infra", title: "Instalar Google Analytics 4 (GA4) + GTM", subtitle: "Eventos de clique no WhatsApp, AddToCart e Purchase" },
  { id: "gsc", category: "seo", title: "Verificar domínio no Google Search Console", subtitle: "Enviar sitemap.xml e validar robots.ts" },
  { id: "schema", category: "seo", title: "Validar Schema Markup (Product / Organization)", subtitle: "Dados estruturados JSON-LD nas páginas de produto" },
  { id: "gmb", category: "seo", title: "Otimizar Google Perfil da Empresa (Maps)", subtitle: "Categorias, fotos reais, horário e avaliações" },
  { id: "gads-link", category: "google", title: "Vincular Google Ads ao GA4 e Merchant Center", subtitle: "Importar conversões de Compra e WhatsApp" },
  { id: "gads-shopping", category: "google", title: "Subir campanhas Shopping & Pesquisa", subtitle: "Segmentação nacional / DF com palavras-chave negativas" },
  { id: "meta-domain", category: "meta", title: "Verificar domínio no Meta Business Manager", subtitle: "Configuração de eventos agregados" },
  { id: "meta-pixel", category: "meta", title: "Instalar Pixel da Meta + API de Conversões (CAPI)", subtitle: "Testar PageView, ViewContent, InitiateCheckout e Purchase" },
  { id: "meta-ads", category: "meta", title: "Subir Campanha de Catálogo + Remarketing", subtitle: "Visitantes 30d e carrinhos abandonados" },
  { id: "social-ig", category: "social", title: "Otimizar Bio, Destaques e Grade do Instagram", subtitle: "Links da loja, provas sociais e lançamentos" },
];

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode }[] = [
  { id: "all", label: "Todos", icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: "infra", label: "1. Site & Infra", icon: <Globe className="w-3.5 h-3.5" /> },
  { id: "seo", label: "2. SEO Orgânico", icon: <Search className="w-3.5 h-3.5" /> },
  { id: "google", label: "3. Google Ads", icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: "meta", label: "4. Meta Ads", icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: "social", label: "5. Redes Sociais", icon: <Share2 className="w-3.5 h-3.5" /> },
];

export default function LaunchChecklistPanel() {
  const [filter, setFilter] = useState<Category>("all");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("playtech_launch_checklist");
      if (saved) setChecked(JSON.parse(saved));
    } catch {}
  }, []);

  const toggle = (id: string) => {
    const next = { ...checked, [id]: !checked[id] };
    setChecked(next);
    try {
      localStorage.setItem("playtech_launch_checklist", JSON.stringify(next));
    } catch {}
  };

  const doneCount = ITEMS.filter((i) => checked[i.id]).length;
  const visible = filter === "all" ? ITEMS : ITEMS.filter((i) => i.category === filter);

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Checklist de Lançamento &amp; Tráfego</h2>
          <p className="text-xs text-zinc-400">
            Marque cada item conforme concluído ({doneCount} de {ITEMS.length} concluídos)
          </p>
        </div>
        <div className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300">
          Progresso: {Math.round((doneCount / ITEMS.length) * 100)}%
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visible.map((item) => {
          const isDone = Boolean(checked[item.id]);
          return (
            <button
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`text-left p-4 rounded-xl border transition flex items-start gap-3 ${
                isDone
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-black/40 border-white/10 hover:border-white/25"
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
              )}
              <div>
                <div className={`text-xs font-bold ${isDone ? "text-emerald-300 line-through" : "text-white"}`}>
                  {item.title}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">{item.subtitle}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
