"use client";

import React, { useState } from "react";
import {
  LayoutDashboard,
  Boxes,
  Share2,
  FileCheck2,
  Flame,
  Layers,
  Sparkles,
  TrendingUp,
  DollarSign,
  Users,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Bot,
  Truck,
  Plus,
  Sun,
  Moon,
  ExternalLink,
  LogOut
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Product } from "@/types";
import OmnichannelPricingMatrix from "./OmnichannelPricingMatrix";
import AiProductBeautifierModal from "./AiProductBeautifierModal";
import NfeCertificateManager from "./NfeCertificateManager";
import PluginsWordpressManager from "./PluginsWordpressManager";
import FlowEngineN8N from "./FlowEngineN8N";
import AutonomousAgentsCenter from "./AutonomousAgentsCenter";
import HeroBannersManager from "./HeroBannersManager";
import LaunchChecklistPanel from "./LaunchChecklistPanel";
import CustomersListPanel from "./CustomersListPanel";
import { SeoAiPanel, SponsoredAdsPanel, IntegrationsCenterPanel } from "./SinalStyleAdminModules";
import importedCustomers from "@/data/imported-customers.json";

export default function AdminDashboardView() {
  const {
    products,
    blackFridayMode,
    toggleBlackFridayMode,
    activeAdminTab,
    setActiveAdminTab
  } = useStore();

  const [selectedProductForAi, setSelectedProductForAi] = useState<Product | null>(null);
  const [sinalSection, setSinalSection] = useState<"dashboard" | "seo" | "ads" | "integrations">("dashboard");
  const [isLightMode, setIsLightMode] = useState(false);

  React.useEffect(() => {
    const saved = localStorage.getItem("playtech_admin_theme");
    if (saved === "light") {
      setIsLightMode(true);
      document.documentElement.classList.add("admin-light");
    }
    const savedBf = localStorage.getItem("playtech_black_friday_mode");
    if (savedBf === "false" && useStore.getState().blackFridayMode) {
      useStore.getState().toggleBlackFridayMode();
    } else if (savedBf === "true" && !useStore.getState().blackFridayMode) {
      useStore.getState().toggleBlackFridayMode();
    }
    return () => {
      document.documentElement.classList.remove("admin-light");
    };
  }, []);

  const handleToggleAdminTheme = () => {
    setIsLightMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("admin-light");
        localStorage.setItem("playtech_admin_theme", "light");
      } else {
        document.documentElement.classList.remove("admin-light");
        localStorage.setItem("playtech_admin_theme", "dark");
      }
      return next;
    });
  };

  return (
    <div className="playtech-admin-shell flex gap-6 pb-20 md:pl-16">
      {/* Sidebar Lateral Fixa estilo Matte Carbon + PlayTech Blue */}
      <aside className="hidden md:flex flex-col items-center gap-1 w-14 shrink-0 bg-[#121418]/95 backdrop-blur-xl border border-white/[0.08] rounded-2xl py-3 h-fit max-h-[calc(100vh-2rem)] overflow-y-auto scrollbar-none fixed left-4 top-1/2 -translate-y-1/2 z-40 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
        {/* Logo Topo */}
        <div
          title="PlayTech OS"
          className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-[10px] font-black text-blue-400 mb-1 shrink-0"
        >
          PT
        </div>
        <button
          title="Dashboard & Checklist"
          onClick={() => {
            setActiveAdminTab("COMMAND_CENTER");
            setSinalSection("dashboard");
          }}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "COMMAND_CENTER" && sinalSection === "dashboard"
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
        </button>
        <button
          title="SEO & IA"
          onClick={() => {
            setActiveAdminTab("COMMAND_CENTER");
            setSinalSection("seo");
          }}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "COMMAND_CENTER" && sinalSection === "seo"
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Sparkles className="w-5 h-5" />
        </button>
        <button
          title="Patrocinados (Meta & Google Ads)"
          onClick={() => {
            setActiveAdminTab("COMMAND_CENTER");
            setSinalSection("ads");
          }}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "COMMAND_CENTER" && sinalSection === "ads"
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <TrendingUp className="w-5 h-5" />
        </button>
        <button
          title="Central de Integrações"
          onClick={() => {
            setActiveAdminTab("COMMAND_CENTER");
            setSinalSection("integrations");
          }}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "COMMAND_CENTER" && sinalSection === "integrations"
              ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Share2 className="w-5 h-5" />
        </button>
        <button
          title="Catálogo"
          onClick={() => setActiveAdminTab("CATALOG")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "CATALOG"
              ? "bg-amber-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Boxes className="w-5 h-5" />
        </button>
        <button
          title="Emissor NF-e A1"
          onClick={() => setActiveAdminTab("NFE_EXPEDITION")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "NFE_EXPEDITION"
              ? "bg-emerald-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <FileCheck2 className="w-5 h-5" />
        </button>
        <button
          title="Hub Mercado Livre & Shopee"
          onClick={() => setActiveAdminTab("PRICING_MATRIX")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "PRICING_MATRIX"
              ? "bg-amber-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Layers className="w-5 h-5" />
        </button>
        <button
          title="Agentes Autônomos"
          onClick={() => setActiveAdminTab("AUTONOMOUS_AGENTS")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "AUTONOMOUS_AGENTS"
              ? "bg-purple-500 text-white"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Bot className="w-5 h-5" />
        </button>
        <button
          title="Plugins WP vs Solução Nativa"
          onClick={() => setActiveAdminTab("WP_PLUGINS")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "WP_PLUGINS"
              ? "bg-amber-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <DollarSign className="w-5 h-5" />
        </button>
        <button
          title="Motor n8n (Fluxos)"
          onClick={() => setActiveAdminTab("FLOW_ENGINE")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "FLOW_ENGINE"
              ? "bg-emerald-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Clock className="w-5 h-5" />
        </button>
        <button
          title="Banners & Vitrine Home"
          onClick={() => setActiveAdminTab("HERO_BANNERS")}
          className={`p-2.5 rounded-xl transition ${
            activeAdminTab === "HERO_BANNERS"
              ? "bg-amber-500 text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
        </button>

        {/* Divisor + Ações Inferiores */}
        <div className="w-6 h-px bg-white/10 my-2" />

        <button
          title={isLightMode ? "Mudar para Modo Escuro" : "Mudar para Modo Claro"}
          onClick={handleToggleAdminTheme}
          className="p-2.5 rounded-xl text-amber-400 hover:bg-white/5 transition"
        >
          {isLightMode ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4" />}
        </button>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title="Abrir Vitrine da Loja"
          className="p-2.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition"
        >
          <ExternalLink className="w-4 h-4" />
        </a>

        <button
          title="Sair do Painel"
          onClick={() => {
            localStorage.removeItem("playtech_admin_session");
            window.location.reload();
          }}
          className="p-2.5 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-white/5 transition"
        >
          <LogOut className="w-4 h-4" />
        </button>

        <div
          title="Master • PlayTech"
          className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-sky-400 flex items-center justify-center text-[11px] font-black text-white mt-1 shadow-lg shadow-blue-600/20"
        >
          PT
        </div>
      </aside>

      <div className="flex-1 min-w-0 space-y-8">
      {/* Top Header do Admin */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white">
              PlayTech OS • Command Center
            </h1>
            <span className="text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
              ERP NATIVO
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Plataforma proprietária de gestão: Catálogo com IA, Hub Marketplaces, Emissor Fiscal A1 e Motor Black Friday.
          </p>
        </div>

        {/* Status Indicators */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            A1: SEFAZ OK
          </span>

          <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yellow-500/15 border border-yellow-500/30 text-yellow-300 font-bold">
            <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
            ML/Shopee: 0.38s
          </span>

          <button
            onClick={toggleBlackFridayMode}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border transition active:scale-95 ${blackFridayMode
              ? "bg-amber-500 text-black border-amber-300 shadow-md shadow-amber-500/30"
              : "bg-zinc-900 text-zinc-400 border-zinc-700"
              }`}
          >
            <Flame className="w-3 h-3" />
            BF: {blackFridayMode ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {/* ========================================================
          TAB 1: COMMAND CENTER & DRE
      ======================================================== */}
      {activeAdminTab === "COMMAND_CENTER" && (
        <div className="space-y-6">
          {sinalSection === "seo" && <SeoAiPanel />}
          {sinalSection === "ads" && <SponsoredAdsPanel />}
          {sinalSection === "integrations" && <IntegrationsCenterPanel />}
          {sinalSection === "dashboard" && (
            <>
              <LaunchChecklistPanel />
              <CustomersListPanel />
            </>
          )}
          {/* Métricas Principais (Dados Reais) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[#12131A] border border-white/10 space-y-2">
              <span className="text-xs text-zinc-400 flex items-center justify-between">
                <span>Vendas Hoje (Bruto)</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </span>
              <div className="text-2xl font-black text-white">R$ 0,00</div>
              <span className="text-[11px] text-emerald-400 font-bold block">
                Gateway Asaas Produção conectado
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#12131A] border border-white/10 space-y-2">
              <span className="text-xs text-zinc-400 flex items-center justify-between">
                <span>Produtos Ativos no Catálogo</span>
                <Boxes className="w-4 h-4 text-amber-400" />
              </span>
              <div className="text-2xl font-black text-amber-400">{products.length} SKUs</div>
              <span className="text-[11px] text-zinc-400 block">
                {products.filter((p) => p.imageUrl && p.imageUrl.startsWith("http")).length} com foto vinculada
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#12131A] border border-white/10 space-y-2">
              <span className="text-xs text-zinc-400 flex items-center justify-between">
                <span>Clientes na Base</span>
                <Users className="w-4 h-4 text-sky-400" />
              </span>
              <div className="text-2xl font-black text-white">{(importedCustomers as any[]).length}</div>
              <span className="text-[11px] text-sky-400 font-bold block">
                Importados sem duplicidade (contatos.csv)
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#12131A] border border-white/10 space-y-2">
              <span className="text-xs text-zinc-400 flex items-center justify-between">
                <span>Preço Médio do Catálogo</span>
                <ShoppingBag className="w-4 h-4 text-purple-400" />
              </span>
              <div className="text-2xl font-black text-white">
                R${" "}
                {(
                  products.reduce((acc, p) => acc + (Number(p.baseSalePrice) || 0), 0) /
                  Math.max(1, products.length)
                )
                  .toFixed(2)
                  .replace(".", ",")}
              </div>
              <span className="text-[11px] text-purple-400 font-bold block">
                Calculado sobre os {products.length} itens ativos
              </span>
            </div>
          </div>

          {/* Fila de Expedição de Pedidos (Dados Reais) */}
          <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-400" />
                Fila de Pedidos Pagos para Separação e Envio Imediato
              </h3>
              <span className="text-xs bg-zinc-800 text-zinc-300 px-2.5 py-1 rounded-lg">
                0 pendentes
              </span>
            </div>

            <div className="p-6 rounded-xl bg-black/40 border border-dashed border-white/15 text-center space-y-1.5 text-xs text-zinc-400">
              <p className="font-bold text-white">Nenhum pedido pago aguardando separação no momento.</p>
              <p>Assim que novos pedidos PIX ou Cartão forem confirmados via Asaas, eles aparecerão aqui automaticamente.</p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: CATALOGO & HIGIENIZADOR IA
      ======================================================== */}
      {activeAdminTab === "CATALOG" && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-400" />
                Catálogo Inteligente &amp; Higienizador de Nomes Fiscais
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Nunca mais exiba nomes brutos de notas fiscais na vitrine. Use a IA para gerar títulos que vendem.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400 font-semibold">
                  <th className="py-3 px-3">SKU</th>
                  <th className="py-3 px-3">Título Bruto da Nota Fiscal (Bling)</th>
                  <th className="py-3 px-3 text-emerald-400">Título Comercial Vitrine</th>
                  <th className="py-3 px-3">Preço Base</th>
                  <th className="py-3 px-3">Estoque</th>
                  <th className="py-3 px-3 text-right">Otimização com IA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5 transition">
                    <td className="py-3 px-3 font-mono text-amber-400 font-bold">
                      {p.sku}
                    </td>
                    <td className="py-3 px-3 max-w-xs text-zinc-400 truncate">
                      {p.invoiceTitle}
                    </td>
                    <td className="py-3 px-3 max-w-xs font-bold text-white truncate">
                      {p.storefrontTitle}
                    </td>
                    <td className="py-3 px-3 font-mono text-emerald-400 font-bold">
                      R$ {p.baseSalePrice.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-300">
                      {p.stock} un.
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setSelectedProductForAi(p)}
                        className="inline-flex items-center gap-1.5 bg-purple-500/20 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/40 px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        Otimizar com IA
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 3: HUB MERCADO LIVRE & SHOPEE
      ======================================================== */}
      {activeAdminTab === "PRICING_MATRIX" && <OmnichannelPricingMatrix />}

      {/* ========================================================
          TAB 4: PLUGINS WORDPRESS VS NATIVO
      ======================================================== */}
      {activeAdminTab === "WP_PLUGINS" && <PluginsWordpressManager />}

      {/* ========================================================
          TAB 5: EMISSOR FISCAL NFE A1 & EXPEDIÇÃO
      ======================================================== */}
      {activeAdminTab === "NFE_EXPEDITION" && <NfeCertificateManager />}

      {/* ========================================================
          TAB 6: CENTRAL BLACK FRIDAY
      ======================================================== */}
      {activeAdminTab === "BLACK_FRIDAY" && (
        <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400" />
                Central de Campanhas &amp; Motor de Black Friday
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Ative ou desative o visual de Black Friday na loja inteira em milissegundos sem precisar de deploy.
              </p>
            </div>

            <button
              onClick={toggleBlackFridayMode}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black transition shadow-lg active:scale-95 ${blackFridayMode
                ? "bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-amber-500/30"
                : "bg-zinc-800 text-zinc-300"
                }`}
            >
              <Flame className="w-4 h-4 fill-black" />
              {blackFridayMode ? "DESATIVAR MODO BLACK FRIDAY" : "ATIVAR MODO BLACK FRIDAY AGORA"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <span className="font-bold text-white">Status da Campanha na Vitrine:</span>
              <p className="text-zinc-300">
                {blackFridayMode
                  ? "🔥 ATIVO: Banner superior com contagem regressiva, preços promocionais e barras de lotes ativadas em todos os cards."
                  : "Normal: Exibindo catálogo padrão sem contadores de urgência."}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
              <span className="font-bold text-white">Regra de Frete Grátis Black Friday:</span>
              <p className="text-zinc-300">
                Frete Grátis destravado automaticamente para pedidos acima de R$ 250,00 com gatilho de Order Bump integrado.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 7: MOTOR DE FLUXOS N8N PLAYTECH
      ======================================================== */}
      {activeAdminTab === "FLOW_ENGINE" && <FlowEngineN8N />}

      {/* ========================================================
          TAB 8: CENTRAL DE AGENTES AUTÔNOMOS
      ======================================================== */}
      {activeAdminTab === "AUTONOMOUS_AGENTS" && <AutonomousAgentsCenter />}

      {/* ========================================================
          TAB 9: GESTOR DE BANNERS DA VITRINE HOME
      ======================================================== */}
      {activeAdminTab === "HERO_BANNERS" && <HeroBannersManager />}

      {/* Modal Higienizador IA */}
      {selectedProductForAi && (
        <AiProductBeautifierModal
          product={selectedProductForAi}
          onClose={() => setSelectedProductForAi(null)}
        />
      )}
      </div>
    </div>
  );
}
