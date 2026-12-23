"use client";

import React, { useMemo, useState, useEffect, useRef } from "react";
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
  ShoppingCart,
  Clock,
  AlertCircle,
  Bot,
  Truck,
  Plus,
  Sun,
  Moon,
  ExternalLink,
  LogOut,
  Search,
  Bell,
  ChevronsUpDown,
  ChevronDown,
  Download,
  SlidersHorizontal,
  ArrowUpDown,
  Info,
  Store,
  CheckCircle2,
  ClipboardCheck,
  BarChart3,
  Menu,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Database,
  MoreHorizontal,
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
import CatalogManagerPanel from "./CatalogManagerPanel";
import OrdersFulfillmentPanel from "./OrdersFulfillmentPanel";
import { SeoAiPanel, SponsoredAdsPanel, IntegrationsCenterPanel } from "./SinalStyleAdminModules";

interface AdminDashboardViewProps {
  onLogout?: () => void;
}

type PeriodKey = "today" | "week" | "month";
type SinalSection = "dashboard" | "seo" | "ads" | "integrations" | "checklist" | "customers";
type StoreChannelKey = "ALL" | "WEB" | "SHOPEE" | "AMAZON" | "ML";

const STORE_CHANNELS: Record<
  StoreChannelKey,
  {
    id: StoreChannelKey;
    label: string;
    shortLabel: string;
    subtitle: string;
    badgeBg: string;
    dotColor: string;
    strokeLight: string;
    strokeDark: string;
  }
> = {
  ALL: {
    id: "ALL",
    label: "Todas as lojas",
    shortLabel: "Todos os canais",
    subtitle: "4 canais • Brasil",
    badgeBg: "from-[#F97316] to-[#EA580C]",
    dotColor: "#22C55E",
    strokeLight: "#7C3AED",
    strokeDark: "#A78BFA",
  },
  WEB: {
    id: "WEB",
    label: "Loja WEB",
    shortLabel: "Loja WEB",
    subtitle: "playtechbr.com.br",
    badgeBg: "from-[#7C3AED] to-[#4F46E5]",
    dotColor: "#7C3AED",
    strokeLight: "#4F46E5",
    strokeDark: "#818CF8",
  },
  SHOPEE: {
    id: "SHOPEE",
    label: "Shopee",
    shortLabel: "Shopee",
    subtitle: "Shopee Brasil • API",
    badgeBg: "from-[#EE4D2D] to-[#D73211]",
    dotColor: "#EE4D2D",
    strokeLight: "#EE4D2D",
    strokeDark: "#FB7185",
  },
  AMAZON: {
    id: "AMAZON",
    label: "Amazon",
    shortLabel: "Amazon",
    subtitle: "Amazon BR • FBA/FBM",
    badgeBg: "from-[#F59E0B] to-[#D97706]",
    dotColor: "#F59E0B",
    strokeLight: "#D97706",
    strokeDark: "#FBBF24",
  },
  ML: {
    id: "ML",
    label: "Mercado Livre",
    shortLabel: "Mercado Livre",
    subtitle: "ML Full • 0.38s",
    badgeBg: "from-[#EAB308] to-[#CA8A04]",
    dotColor: "#EAB308",
    strokeLight: "#CA8A04",
    strokeDark: "#FACC15",
  },
};

interface RealOrderRow {
  id: string;
  orderNumber?: string;
  customerName: string;
  totalAmount: number;
  paymentStatus: string;
  fulfillmentStatus?: string;
  paymentGateway?: string;
  shippingAddressJson?: { city?: string; state?: string };
  createdAt?: string;
}

function inferOrderChannel(o: RealOrderRow): StoreChannelKey {
  const gw = String(o.paymentGateway || "").toUpperCase();
  if (gw.includes("SHOPEE")) return "SHOPEE";
  if (gw.includes("AMAZON")) return "AMAZON";
  if (gw.includes("ML") || gw.includes("MERCADO")) return "ML";
  return "WEB";
}

function formatBrlCurrency(val: number): string {
  return val.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatBrlCompact(val: number): string {
  if (val >= 1000) {
    return `R$ ${(val / 1000).toFixed(1).replace(".", ",")}K`;
  }
  return formatBrlCurrency(val);
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getFormattedDatePt(): string {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(now);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AdminDashboardView({ onLogout }: AdminDashboardViewProps) {
  const {
    products,
    blackFridayMode,
    toggleBlackFridayMode,
    activeAdminTab,
    setActiveAdminTab,
  } = useStore();

  const [selectedProductForAi, setSelectedProductForAi] = useState<Product | null>(null);
  const [sinalSection, setSinalSection] = useState<SinalSection>("dashboard");
  const [isLightMode, setIsLightMode] = useState(true);
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [globalSearch, setGlobalSearch] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tableSortAsc, setTableSortAsc] = useState(false);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [selectedStore, setSelectedStore] = useState<StoreChannelKey>("ALL");
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [topbarStoreMenuOpen, setTopbarStoreMenuOpen] = useState(false);
  const [realOrders, setRealOrders] = useState<RealOrderRow[]>([]);
  const [customersList, setCustomersList] = useState<
    Array<{ id: string; name: string; email?: string; phone?: string }>
  >([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const activeChannel = STORE_CHANNELS[selectedStore];

  useEffect(() => {
    const saved = localStorage.getItem("playtech_admin_theme");
    if (saved === "dark") {
      setIsLightMode(false);
      document.documentElement.classList.remove("admin-light");
    } else {
      // Padrão: Editorial Light Morphism (igual à referência Stoqo)
      setIsLightMode(true);
      document.documentElement.classList.add("admin-light");
    }

    const savedBf = localStorage.getItem("playtech_black_friday_mode");
    if (savedBf === "false" && useStore.getState().blackFridayMode) {
      useStore.getState().toggleBlackFridayMode();
    } else if (savedBf === "true" && !useStore.getState().blackFridayMode) {
      useStore.getState().toggleBlackFridayMode();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    // Busca pedidos e clientes reais do PostgreSQL (/api/orders e /api/customers)
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.orders)) {
          setRealOrders(d.orders);
        }
      })
      .catch(() => {});

    fetch("/api/customers")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.customers)) {
          setCustomersList(d.customers);
        }
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("keydown", onKeyDown);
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

  const handleLogoutClick = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem("playtech_admin_session");
      window.location.reload();
    }
  };

  const catalogStats = useMemo(() => {
    const totalSkus = products.length;
    const withPhoto = products.filter(
      (p) => p.imageUrl && (p.imageUrl.startsWith("http") || p.imageUrl.startsWith("/"))
    ).length;
    const avgPrice =
      products.reduce((acc, p) => acc + (Number(p.baseSalePrice) || 0), 0) /
      Math.max(1, totalSkus);
    const lowStock = products.filter((p) => Number(p.stock ?? 0) <= 5).length;
    const outOfStock = products.filter((p) => Number(p.stock ?? 0) <= 0).length;
    const totalInventoryValue = products.reduce(
      (acc, p) => acc + (Number(p.baseSalePrice) || 0) * Math.max(1, Number(p.stock) || 0),
      0
    );
    return { totalSkus, withPhoto, avgPrice, lowStock, outOfStock, totalInventoryValue };
  }, [products]);

  const topProducts = useMemo(() => {
    const sorted = [...products]
      .sort((a, b) => (Number(b.stock) || 0) - (Number(a.stock) || 0))
      .slice(0, 4);
    const maxStock = Math.max(1, ...sorted.map((p) => Number(p.stock) || 1));
    return sorted.map((p) => ({
      ...p,
      pct: Math.max(18, Math.round(((Number(p.stock) || 1) / maxStock) * 100)),
    }));
  }, [products]);

  // Apenas pedidos reais do banco de dados (/api/orders)
  const channelOrders = useMemo(() => {
    const now = Date.now();
    const periodMs =
      period === "today"
        ? 24 * 3600 * 1000
        : period === "week"
        ? 7 * 24 * 3600 * 1000
        : 30 * 24 * 3600 * 1000;

    return realOrders.filter((o) => {
      const ch = inferOrderChannel(o);
      if (selectedStore !== "ALL" && ch !== selectedStore) return false;
      if (o.createdAt) {
        const ts = new Date(o.createdAt).getTime();
        if (Number.isFinite(ts) && now - ts > periodMs) return false;
      }
      return true;
    });
  }, [realOrders, selectedStore, period]);

  const recentRows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const mapped = channelOrders.map((o) => {
      const ch = inferOrderChannel(o);
      const addr = o.shippingAddressJson || {};
      const st = String(o.paymentStatus || "").toUpperCase();
      return {
        code: o.orderNumber || `#${o.id.slice(0, 6).toUpperCase()}`,
        customer: o.customerName || "Cliente",
        city: addr.city ? `${addr.city}, ${addr.state || "BR"}` : "Brasil",
        channelKey: ch,
        channel: STORE_CHANNELS[ch].label,
        status:
          st === "PAID" || st === "CONFIRMED"
            ? "Pago"
            : st === "CANCELED"
            ? "Cancelado"
            : "Pendente",
        amount: Number(o.totalAmount || 0),
        checked: st === "PAID" || st === "CONFIRMED",
      };
    });

    const filtered = q
      ? mapped.filter(
          (r) =>
            r.customer.toLowerCase().includes(q) ||
            r.code.toLowerCase().includes(q) ||
            r.channel.toLowerCase().includes(q)
        )
      : mapped;

    const sorted = [...filtered].sort((a, b) =>
      tableSortAsc ? a.amount - b.amount : b.amount - a.amount
    );
    return sorted.slice(0, 5);
  }, [channelOrders, globalSearch, tableSortAsc]);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.storefrontTitle.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, globalSearch]);

  const handleExportCsv = () => {
    const headers = ["SKU", "Titulo Vitrine", "Preco Base", "Estoque"];
    const rows = products.map((p) => [
      p.sku,
      `"${(p.storefrontTitle || "").replace(/"/g, '""')}"`,
      p.baseSalePrice.toFixed(2),
      String(p.stock ?? 0),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playtech-catalogo-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const PERIOD_LABELS: Record<PeriodKey, { label: string; xLabels: string[] }> = {
    today: { label: "Hoje", xLabels: ["9h", "11h", "13h", "15h", "17h", "19h", "21h"] },
    week: { label: "Semana", xLabels: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] },
    month: { label: "Mês", xLabels: ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Proj.", "Meta", "Atual"] },
  };

  const activeSeries = useMemo(() => {
    const total = channelOrders.reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
    const ordersCount = channelOrders.length;
    const avgTicket = ordersCount > 0 ? total / ordersCount : 0;

    // Distribui pedidos reais em 12 buckets temporais (0 se não houver vendas no banco)
    const buckets = Array(12).fill(0);
    channelOrders.forEach((o, idx) => {
      const b = o.createdAt
        ? Math.min(11, Math.floor((new Date(o.createdAt).getHours() / 24) * 12))
        : idx % 12;
      buckets[b] += Number(o.totalAmount) || 0;
    });
    const maxBucket = Math.max(1, ...buckets);
    const hasData = total > 0;
    const linePoints = hasData
      ? buckets.map((v) => Math.max(6, Math.round((v / maxBucket) * 86)))
      : Array(12).fill(4);
    const bars = hasData
      ? Array.from({ length: 24 }, (_, i) => {
          const val = buckets[Math.floor(i / 2)] || 0;
          return Math.max(4, Math.round((val / maxBucket) * 88));
        })
      : Array(24).fill(4);

    const peakBarIdx = bars.reduce((best, val, i, arr) => (val > arr[best] ? i : best), 0);
    const activeIdx = hoveredBarIdx !== null ? hoveredBarIdx : peakBarIdx;
    const slotValue = hasData ? buckets[Math.floor(activeIdx / 2)] || 0 : 0;
    const xLabels = PERIOD_LABELS[period].xLabels;
    const slotLabel =
      xLabels[Math.min(xLabels.length - 1, Math.floor((activeIdx / bars.length) * xLabels.length))];

    const topScale = hasData ? maxBucket : 1000;
    const yLabels: [string, string, string, string] = [
      formatBrlCompact(topScale),
      formatBrlCompact(topScale * 0.75),
      formatBrlCompact(topScale * 0.5),
      formatBrlCompact(topScale * 0.25),
    ];

    return {
      label: PERIOD_LABELS[period].label,
      hasData,
      total,
      ordersCount,
      avgTicket,
      totalFormatted: formatBrlCurrency(total),
      totalCompact: formatBrlCompact(total),
      delta: `${ordersCount} ${ordersCount === 1 ? "pedido" : "pedidos"}`,
      comparison: hasData
        ? `Dados reais do PostgreSQL (${activeChannel.label})`
        : `Sem vendas registradas no banco para ${activeChannel.label}`,
      yLabels,
      labels: xLabels,
      linePoints,
      bars,
      stroke: isLightMode ? activeChannel.strokeLight : activeChannel.strokeDark,
      activeIdx,
      tooltipValue: formatBrlCurrency(slotValue),
      tooltipDelta: `${ordersCount} ped.`,
      tooltipTime: `${activeChannel.label} • ${slotLabel}`,
    };
  }, [channelOrders, period, hoveredBarIdx, isLightMode, activeChannel]);

  // Gera path SVG edge-to-edge (900x168) e coordenadas percentuais do ponto ativo
  const { chartPath, activeDotPct } = useMemo(() => {
    const pts = activeSeries.linePoints;
    const width = 900;
    const height = 160;
    const stepX = width / (pts.length - 1);
    const coords = pts.map((val, i) => ({
      x: i * stepX,
      y: height - (val / 100) * (height - 24) - 12,
    }));
    const d = coords.reduce((acc, pt, i, arr) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = arr[i - 1];
      const cx1 = prev.x + (pt.x - prev.x) * 0.45;
      const cx2 = pt.x - (pt.x - prev.x) * 0.45;
      return `${acc} C ${cx1} ${prev.y}, ${cx2} ${pt.y}, ${pt.x} ${pt.y}`;
    }, "");

    // Mapeia o índice da barra (0..29) para a posição correspondente na curva (0..11)
    const ratio = activeSeries.activeIdx / Math.max(1, activeSeries.bars.length - 1);
    const lineIdx = Math.min(coords.length - 1, Math.round(ratio * (coords.length - 1)));
    const pt = coords[lineIdx];
    return {
      chartPath: d,
      activeDotPct: {
        leftPct: (pt.x / width) * 100,
        topPct: (pt.y / height) * 100,
      },
    };
  }, [activeSeries]);

  const navClick = (
    tab: typeof activeAdminTab,
    section: SinalSection = "dashboard"
  ) => {
    setActiveAdminTab(tab);
    if (tab === "COMMAND_CENTER") {
      setSinalSection(section);
    }
    setMobileMenuOpen(false);
  };

  const isNavActive = (
    tab: typeof activeAdminTab,
    section?: SinalSection
  ) => {
    if (tab === "COMMAND_CENTER" && section) {
      return activeAdminTab === "COMMAND_CENTER" && sinalSection === section;
    }
    return activeAdminTab === tab;
  };

  const navItemClass = (active: boolean) =>
    `w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-[11px] text-[13px] transition-all duration-150 ${
      active
        ? "bg-white text-[#111113] font-semibold shadow-[0_1px_3px_rgba(17,17,19,0.06)] border border-[#E8E4DC]/90"
        : "text-[#5F5E5B] hover:text-[#111113] hover:bg-white/55 font-medium border border-transparent"
    }`;

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={isLightMode ? "/logo-playtech-dark.png" : "/logo-playtech-light.png"}
            alt="PlayTech Store"
            className="h-7 w-auto object-contain"
          />
          <span className="text-[10px] font-semibold bg-white/80 border border-[#E8E4DC] text-[#5F5E5B] px-1.5 py-0.5 rounded-md">
            v6
          </span>
        </div>

        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#5F5E5B] hover:bg-white/60"
          aria-label="Fechar menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Store Selector Dropdown (Todas / WEB / Shopee / Amazon / Mercado Livre) */}
      <div className="px-3 pb-3 relative">
        <button
          type="button"
          onClick={() => setStoreMenuOpen((o) => !o)}
          className="w-full bg-white/95 hover:bg-white border border-[#E8E4DC] rounded-[14px] p-2.5 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(17,17,19,0.04)] transition text-left"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-[10px] bg-gradient-to-br ${activeChannel.badgeBg} text-white flex items-center justify-center shrink-0 shadow-sm`}
            >
              <Store className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#111113] truncate leading-tight">
                {activeChannel.label}
              </div>
              <div className="text-[11px] text-[#8E8C87] truncate">
                {activeChannel.subtitle}
              </div>
            </div>
          </div>
          <ChevronsUpDown className="w-3.5 h-3.5 text-[#8E8C87] shrink-0" />
        </button>

        {storeMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setStoreMenuOpen(false)}
            />
            <div className="absolute left-3 right-3 top-[calc(100%-6px)] z-40 bg-white border border-[#E8E4DC] rounded-[14px] shadow-[0_14px_34px_-8px_rgba(17,17,19,0.22)] p-1.5 space-y-0.5">
              {(Object.keys(STORE_CHANNELS) as StoreChannelKey[]).map((key) => {
                const ch = STORE_CHANNELS[key];
                const isSelected = selectedStore === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedStore(key);
                      setStoreMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] text-left transition ${
                      isSelected
                        ? "bg-[#F5F3EE] font-semibold"
                        : "hover:bg-[#F9F8F5]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ch.dotColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[#111113] truncate">
                          {ch.label}
                        </div>
                        <div className="text-[10px] text-[#8E8C87] truncate">
                          {ch.subtitle}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-4 pb-3">
        {/* VISÃO GERAL */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#8E8C87]">
            Visão Geral
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => navClick("COMMAND_CENTER", "dashboard")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "dashboard"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Dashboard
              </span>
            </button>
          </div>
        </div>

        {/* OPERAÇÃO */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#8E8C87]">
            Operação
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => navClick("HERO_BANNERS")}
              className={navItemClass(isNavActive("HERO_BANNERS"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                Banners &amp; Vitrine
              </span>
            </button>

            <button
              onClick={() => navClick("NFE_EXPEDITION")}
              className={navItemClass(isNavActive("NFE_EXPEDITION"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <FileCheck2 className="w-4 h-4 shrink-0" />
                Pedidos &amp; NF-e
              </span>
              <span className="text-[10px] font-bold bg-[#111113] text-white px-1.5 py-0.5 rounded-md leading-none">
                A1
              </span>
            </button>

            <button
              onClick={() => navClick("BLACK_FRIDAY")}
              className={navItemClass(isNavActive("BLACK_FRIDAY"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Flame className="w-4 h-4 shrink-0" />
                Black Friday
              </span>
              {blackFridayMode && (
                <span className="text-[10px] font-bold bg-[#F59E0B] text-[#111113] px-1.5 py-0.5 rounded-md leading-none">
                  ON
                </span>
              )}
            </button>
          </div>
        </div>

        {/* CATÁLOGO */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#8E8C87]">
            Catálogo
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => navClick("CATALOG")}
              className={navItemClass(isNavActive("CATALOG"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Boxes className="w-4 h-4 shrink-0" />
                Produtos &amp; IA
              </span>
              <span className="text-[10px] font-bold bg-[#111113] text-white px-1.5 py-0.5 rounded-md leading-none">
                {catalogStats.totalSkus}
              </span>
            </button>

            <button
              onClick={() => navClick("PRICING_MATRIX")}
              className={navItemClass(isNavActive("PRICING_MATRIX"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Layers className="w-4 h-4 shrink-0" />
                Hub ML &amp; Shopee
              </span>
            </button>

            <button
              onClick={() => navClick("WP_PLUGINS")}
              className={navItemClass(isNavActive("WP_PLUGINS"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <DollarSign className="w-4 h-4 shrink-0" />
                Plugins &amp; Nativo
              </span>
            </button>
          </div>
        </div>

        {/* CRESCIMENTO & IA */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#8E8C87]">
            Crescimento
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => navClick("COMMAND_CENTER", "seo")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "seo"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Sparkles className="w-4 h-4 shrink-0" />
                SEO &amp; IA
              </span>
            </button>

            <button
              onClick={() => navClick("COMMAND_CENTER", "ads")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "ads"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <TrendingUp className="w-4 h-4 shrink-0" />
                Patrocinados
              </span>
            </button>

            <button
              onClick={() => navClick("AUTONOMOUS_AGENTS")}
              className={navItemClass(isNavActive("AUTONOMOUS_AGENTS"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Bot className="w-4 h-4 shrink-0" />
                Agentes IA
              </span>
            </button>

            <button
              onClick={() => navClick("FLOW_ENGINE")}
              className={navItemClass(isNavActive("FLOW_ENGINE"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Clock className="w-4 h-4 shrink-0" />
                Fluxos n8n
              </span>
            </button>

            <button
              onClick={() => navClick("COMMAND_CENTER", "integrations")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "integrations"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Share2 className="w-4 h-4 shrink-0" />
                Integrações
              </span>
            </button>
          </div>
        </div>

        {/* REDE & BASE */}
        <div>
          <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#8E8C87]">
            Rede &amp; Base
          </div>
          <div className="space-y-0.5">
            <button
              onClick={() => navClick("COMMAND_CENTER", "customers")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "customers"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Users className="w-4 h-4 shrink-0" />
                Clientes
              </span>
              <span className="text-[10px] font-bold bg-[#111113] text-white px-1.5 py-0.5 rounded-md leading-none">
                {customersList.length}
              </span>
            </button>

            <button
              onClick={() => navClick("COMMAND_CENTER", "checklist")}
              className={navItemClass(isNavActive("COMMAND_CENTER", "checklist"))}
            >
              <span className="flex items-center gap-2.5 truncate">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                Checklist Loja
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* Sidebar Bottom Section */}
      <div className="px-3 pb-3 pt-2 border-t border-[#E8E4DC]/90 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <button
            onClick={handleToggleAdminTheme}
            className="flex items-center gap-2 text-[12px] font-medium text-[#5F5E5B] hover:text-[#111113] py-1 px-2 rounded-lg hover:bg-white/60 transition"
          >
            {isLightMode ? (
              <>
                <Moon className="w-3.5 h-3.5" /> Modo escuro
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" /> Modo claro
              </>
            )}
          </button>

          <button
            onClick={toggleBlackFridayMode}
            title="Alternar Modo Black Friday"
            className={`text-[10.5px] font-bold px-2 py-1 rounded-lg border transition ${
              blackFridayMode
                ? "bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]"
                : "bg-white/70 text-[#5F5E5B] border-[#E8E4DC] hover:bg-white"
            }`}
          >
            BF: {blackFridayMode ? "ON" : "OFF"}
          </button>
        </div>

        {/* Auto-backup / Sync Status Card */}
        <div className="bg-white/65 border border-[#E8E4DC] rounded-[12px] p-2.5 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#111113]">
            <Database className="w-3.5 h-3.5 text-[#5F5E5B]" />
            <span>Auto-sync ativo</span>
            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
          </div>
          <p className="text-[10.5px] text-[#8E8C87]">
            SEFAZ A1 OK &bull; ML/Shopee 0.38s
          </p>
        </div>

        {/* User Profile Footer */}
        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#111113] to-[#3F3F46] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
              LP
            </div>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#111113] truncate leading-tight">
                Lucas PlayTech
              </div>
              <div className="text-[10.5px] text-[#8E8C87] truncate">
                Super admin
              </div>
            </div>
          </div>

          <button
            onClick={handleLogoutClick}
            title="Sair do painel"
            className="p-1.5 rounded-lg text-[#8E8C87] hover:text-[#DC2626] hover:bg-white/70 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="playtech-admin-shell admin-morphism-shell rounded-[24px] w-full max-w-none flex min-h-[calc(100vh-4vh)] overflow-hidden relative">
      {/* Sidebar Desktop Fixa (240px) */}
      <aside className="hidden lg:flex lg:w-[240px] shrink-0 flex-col admin-morphism-sidebar">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw] h-full admin-morphism-sidebar bg-[#EFECE6] shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar Limpa (68px) */}
        <header className="h-[68px] px-4 sm:px-6 border-b border-[#E8E4DC]/90 flex items-center justify-between gap-3 shrink-0 bg-white/35 backdrop-blur-md">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[11px] bg-white border border-[#E8E4DC] text-[#111113]"
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Busca Global Pill com ⌘ + K */}
            <div className="relative w-full max-w-[360px]">
              <div className="flex items-center gap-2 bg-white/95 border border-[#E8E4DC] rounded-[12px] px-3 py-2 shadow-[0_1px_2px_rgba(17,17,19,0.03)] focus-within:border-[#7C3AED]/60 focus-within:ring-2 focus-within:ring-[#7C3AED]/10 transition">
                <Search className="w-4 h-4 text-[#8E8C87] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Buscar pedidos, SKUs, clientes..."
                  className="w-full bg-transparent text-[13px] text-[#111113] placeholder:text-[#8E8C87] outline-none border-none !bg-transparent !border-0 p-0"
                />
                <kbd className="hidden sm:inline-flex items-center text-[10px] font-semibold text-[#5F5E5B] bg-[#F5F3EE] border border-[#E8E4DC] px-1.5 py-0.5 rounded-md shrink-0">
                  ⌘ + K
                </kbd>
              </div>

              {/* Quick Search Dropdown */}
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-white border border-[#E8E4DC] rounded-[14px] shadow-[0_12px_32px_-8px_rgba(17,17,19,0.16)] p-1.5 space-y-0.5">
                  {searchResults.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProductForAi(p);
                        setGlobalSearch("");
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] hover:bg-[#F5F3EE] text-left transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111113] truncate">
                          {p.storefrontTitle}
                        </div>
                        <div className="text-[10.5px] text-[#8E8C87] font-mono">
                          SKU: {p.sku}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#7C3AED] shrink-0">
                        R$ {p.baseSalePrice.toFixed(2).replace(".", ",")}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Topbar Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setTopbarStoreMenuOpen((o) => !o)}
                className="flex items-center gap-2 bg-white/95 hover:bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-1.5 text-[12.5px] font-medium text-[#111113] shadow-[0_1px_2px_rgba(17,17,19,0.03)] transition"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: activeChannel.dotColor }}
                />
                <span>{activeChannel.shortLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#8E8C87]" />
              </button>

              {topbarStoreMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setTopbarStoreMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-[calc(100%+6px)] w-52 z-40 bg-white border border-[#E8E4DC] rounded-[14px] shadow-[0_14px_34px_-8px_rgba(17,17,19,0.22)] p-1.5 space-y-0.5">
                    {(Object.keys(STORE_CHANNELS) as StoreChannelKey[]).map((key) => {
                      const ch = STORE_CHANNELS[key];
                      const isSelected = selectedStore === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setSelectedStore(key);
                            setTopbarStoreMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] text-left transition ${
                            isSelected ? "bg-[#F5F3EE] font-semibold" : "hover:bg-[#F9F8F5]"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-[12px] text-[#111113]">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: ch.dotColor }}
                            />
                            {ch.label}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#7C3AED]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Team Avatar Stack */}
            <div className="hidden xl:flex items-center gap-1.5 pl-1">
              <div className="flex -space-x-2">
                <div className="w-7 h-7 rounded-full bg-[#EDE9FE] border-2 border-white text-[#6D28D9] text-[10px] font-bold flex items-center justify-center">
                  LP
                </div>
                <div className="w-7 h-7 rounded-full bg-[#FFEDD5] border-2 border-white text-[#EA580C] text-[10px] font-bold flex items-center justify-center">
                  FM
                </div>
                <div className="w-7 h-7 rounded-full bg-[#E8F8EE] border-2 border-white text-[#15803D] text-[10px] font-bold flex items-center justify-center">
                  IA
                </div>
              </div>
              <span className="text-[11.5px] font-semibold text-[#5F5E5B]">+3</span>
            </div>

            <button
              onClick={() => navClick("COMMAND_CENTER", "checklist")}
              title="Notificações e checklist"
              className="relative p-2 rounded-[11px] bg-white/90 hover:bg-white border border-[#E8E4DC] text-[#111113] transition"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#EF4444]" />
            </button>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-[#0F0F12] hover:bg-[#222228] text-white rounded-[12px] px-3.5 sm:px-4 py-2 text-[12.5px] font-semibold shadow-sm transition active:scale-[0.98]"
            >
              <span className="hidden sm:inline">Abrir Vitrine</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 space-y-5 overflow-y-auto">
          {/* ========================================================
              TAB 1: COMMAND CENTER — EDITORIAL DASHBOARD (STOQO LAYOUT)
          ======================================================== */}
          {activeAdminTab === "COMMAND_CENTER" && (
            <>
              {sinalSection === "seo" && <SeoAiPanel />}
              {sinalSection === "ads" && <SponsoredAdsPanel />}
              {sinalSection === "integrations" && (
                <div className="space-y-6">
                  <NfeCertificateManager />
                  <IntegrationsCenterPanel />
                </div>
              )}
              {sinalSection === "checklist" && <LaunchChecklistPanel />}
              {sinalSection === "customers" && <CustomersListPanel />}

              {sinalSection === "dashboard" && (
                <div className="space-y-4">
                  {/* Page Greeting + Period Controls */}
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
                    <div>
                      <h1 className="admin-heading-font text-[26px] font-semibold tracking-[-0.02em] text-[#111113] leading-tight">
                        {getGreeting()}, Lucas
                      </h1>
                      <p className="text-[12.5px] text-[#5F5E5B] mt-0.5">
                        {getFormattedDatePt()} &bull;{" "}
                        {selectedStore === "ALL"
                          ? "4 de 4 canais ativos (WEB, Shopee, Amazon, ML)"
                          : `Canal selecionado: ${activeChannel.label} (${activeChannel.subtitle})`}{" "}
                        &bull; sincronizado há 1 min
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Segmented Pill: Hoje | Semana | Mês */}
                      <div className="bg-white/95 border border-[#E8E4DC] rounded-[12px] p-1 flex items-center gap-0.5 shadow-[0_1px_2px_rgba(17,17,19,0.03)]">
                        {(["today", "week", "month"] as PeriodKey[]).map((key) => {
                          const active = period === key;
                          return (
                            <button
                              key={key}
                              onClick={() => setPeriod(key)}
                              className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold transition flex items-center gap-1.5 ${
                                active
                                  ? "bg-[#0F0F12] text-white shadow-xs"
                                  : "text-[#5F5E5B] hover:text-[#111113]"
                              }`}
                            >
                              {active && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                              )}
                              {PERIOD_LABELS[key].label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 bg-white/95 hover:bg-white border border-[#E8E4DC] text-[#111113] rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold shadow-[0_1px_2px_rgba(17,17,19,0.03)] transition"
                      >
                        <Download className="w-3.5 h-3.5 text-[#5F5E5B]" />
                        Exportar
                      </button>

                      <button
                        onClick={() => navClick("CATALOG")}
                        className="inline-flex items-center gap-1.5 bg-[#0F0F12] hover:bg-[#222228] text-white rounded-[12px] px-4 py-2 text-[12.5px] font-semibold shadow-sm transition active:scale-[0.98]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Novo produto
                      </button>
                    </div>
                  </div>

                  {/* ROW 1 — 4 KPI CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {/* KPI 1: Vendas Brutas */}
                    <div className="admin-morphism-card p-5 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-[#5F5E5B] flex items-center gap-1.5">
                          Vendas brutas
                          <Info className="w-3.5 h-3.5 text-[#8E8C87]" />
                        </span>
                        <div className="w-7 h-7 rounded-[9px] bg-[#E8F8EE] text-[#16A34A] flex items-center justify-center">
                          <ShoppingBag className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="admin-heading-font text-[30px] font-bold tracking-[-0.03em] text-[#111113] leading-none">
                        {activeSeries.totalCompact}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-0.5 bg-[#E8F8EE] text-[#15803D] font-semibold px-1.5 py-0.5 rounded-[7px]">
                          <ArrowUpRight className="w-3 h-3" />
                          {activeSeries.delta}
                        </span>
                        <span className="text-[#8E8C87] truncate">
                          {activeChannel.label} &bull; {activeSeries.label}
                        </span>
                      </div>
                    </div>

                    {/* KPI 2: SKUs Ativos */}
                    <div className="admin-morphism-card p-5 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-[#5F5E5B] flex items-center gap-1.5">
                          SKUs ativos
                          <Info className="w-3.5 h-3.5 text-[#8E8C87]" />
                        </span>
                        <div className="w-7 h-7 rounded-[9px] bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center">
                          <Boxes className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="admin-heading-font text-[30px] font-bold tracking-[-0.03em] text-[#111113] leading-none">
                        {catalogStats.totalSkus}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-0.5 bg-[#E8F8EE] text-[#15803D] font-semibold px-1.5 py-0.5 rounded-[7px]">
                          <ArrowUpRight className="w-3 h-3" />
                          {catalogStats.withPhoto} fotos
                        </span>
                        <span className="text-[#8E8C87] truncate">
                          publicados na vitrine
                        </span>
                      </div>
                    </div>

                    {/* KPI 3: Ticket Médio */}
                    <div className="admin-morphism-card p-5 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-[#5F5E5B] flex items-center gap-1.5">
                          Ticket médio
                          <Info className="w-3.5 h-3.5 text-[#8E8C87]" />
                        </span>
                        <div className="w-7 h-7 rounded-[9px] bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center">
                          <ShoppingCart className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="admin-heading-font text-[30px] font-bold tracking-[-0.03em] text-[#111113] leading-none">
                        {formatBrlCurrency(activeSeries.avgTicket)}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-0.5 bg-[#EDE9FE] text-[#6D28D9] font-semibold px-1.5 py-0.5 rounded-[7px]">
                          {customersList.length} clientes
                        </span>
                        <span className="text-[#8E8C87] truncate">
                          na base CRM
                        </span>
                      </div>
                    </div>

                    {/* KPI 4: Estoque Crítico */}
                    <div className="admin-morphism-card p-5 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium text-[#5F5E5B] flex items-center gap-1.5">
                          Estoque crítico
                          <Info className="w-3.5 h-3.5 text-[#8E8C87]" />
                        </span>
                        <div className="w-7 h-7 rounded-[9px] bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="admin-heading-font text-[30px] font-bold tracking-[-0.03em] text-[#111113] leading-none">
                        {catalogStats.lowStock}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11.5px]">
                        <span className="inline-flex items-center gap-0.5 bg-[#FEE2E2] text-[#DC2626] font-semibold px-1.5 py-0.5 rounded-[7px]">
                          <ArrowDownRight className="w-3 h-3" />
                          {catalogStats.outOfStock} zerados
                        </span>
                        <span className="text-[#8E8C87] truncate">
                          SKUs com ≤ 5 un.
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ROW 2 — MAIN SPLIT 8 COLS / 4 COLS */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* LEFT (8 cols): Revenue Trends Chart atrelado ao Canal de Venda */}
                    <div className="lg:col-span-8 admin-morphism-card p-5 flex flex-col justify-between gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-[9px] bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] flex items-center justify-center">
                            <BarChart3 className="w-3.5 h-3.5" />
                          </div>
                          <h2 className="text-[15px] font-semibold text-[#111113]">
                            Tendência de receita
                          </h2>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F5F3EE] border border-[#E8E4DC] text-[#5F5E5B]">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: activeChannel.dotColor }}
                            />
                            {activeChannel.label}
                          </span>
                        </div>

                        {/* Seletor rápido de canal direto no gráfico */}
                        <div className="flex flex-wrap items-center gap-1 bg-[#F9F8F5] border border-[#E8E4DC] rounded-[10px] p-0.5">
                          {(Object.keys(STORE_CHANNELS) as StoreChannelKey[]).map((key) => {
                            const ch = STORE_CHANNELS[key];
                            const active = selectedStore === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedStore(key)}
                                className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition flex items-center gap-1.5 ${
                                  active
                                    ? "bg-[#0F0F12] text-white shadow-xs"
                                    : "text-[#5F5E5B] hover:text-[#111113]"
                                }`}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: ch.dotColor }}
                                />
                                {key === "ALL" ? "Todas" : key === "WEB" ? "WEB" : ch.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Big Metric Line */}
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="admin-heading-font text-[28px] font-bold tracking-[-0.03em] text-[#111113]">
                          {activeSeries.totalFormatted}
                        </span>
                        <span className="inline-flex items-center bg-[#A3E635] text-[#111113] text-[11px] font-bold px-2 py-0.5 rounded-full">
                          {activeSeries.delta}
                        </span>
                        <span className="text-[12px] text-[#8E8C87]">
                          {activeSeries.comparison}
                        </span>
                      </div>

                      {/* Interactive Edge-to-Edge Chart (100% largura + ponto perfeito + tooltip dinâmico) */}
                      <div className="relative pt-2">
                        <div className="flex gap-3">
                          {/* Y-Axis Labels */}
                          <div className="hidden sm:flex flex-col justify-between text-[10.5px] text-[#8E8C87] pb-6 pt-1 select-none min-w-[44px]">
                            {activeSeries.yLabels.map((yl) => (
                              <span key={yl}>{yl}</span>
                            ))}
                          </div>

                          <div className="flex-1 relative">
                            <div className="relative w-full h-[176px]">
                              <svg
                                viewBox="0 0 900 160"
                                preserveAspectRatio="none"
                                className="w-full h-full overflow-visible"
                              >
                                <defs>
                                  <linearGradient
                                    id={`channelAreaGrad-${selectedStore}`}
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                  >
                                    <stop
                                      offset="0%"
                                      stopColor={activeSeries.stroke}
                                      stopOpacity={isLightMode ? "0.20" : "0.30"}
                                    />
                                    <stop
                                      offset="100%"
                                      stopColor={activeSeries.stroke}
                                      stopOpacity="0.0"
                                    />
                                  </linearGradient>
                                </defs>

                                {/* Horizontal Gridlines */}
                                {[20, 62, 104, 146].map((y) => (
                                  <line
                                    key={y}
                                    x1="0"
                                    y1={y}
                                    x2="900"
                                    y2={y}
                                    stroke={isLightMode ? "#F0EDE7" : "rgba(255,255,255,0.07)"}
                                    strokeWidth="1"
                                  />
                                ))}

                                {/* Vertical Histogram Bars (edge-to-edge) */}
                                {activeSeries.bars.map((val, idx) => {
                                  const barX = (idx / (activeSeries.bars.length - 1)) * 888 + 4;
                                  const barH = (val / 100) * 132;
                                  const isActiveBar = idx === activeSeries.activeIdx;
                                  return (
                                    <rect
                                      key={idx}
                                      x={barX}
                                      y={156 - barH}
                                      width={isActiveBar ? 5 : 3.5}
                                      height={barH}
                                      rx="1.8"
                                      fill={
                                        isActiveBar
                                          ? activeSeries.stroke
                                          : isLightMode
                                          ? "rgba(142, 140, 135, 0.24)"
                                          : "rgba(255, 255, 255, 0.12)"
                                      }
                                      className="cursor-pointer transition-colors"
                                      onMouseEnter={() => setHoveredBarIdx(idx)}
                                      onMouseLeave={() => setHoveredBarIdx(null)}
                                    />
                                  );
                                })}

                                {/* Soft Area Fill */}
                                <path
                                  d={`${chartPath} L 900 156 L 0 156 Z`}
                                  fill={`url(#channelAreaGrad-${selectedStore})`}
                                />

                                {/* Main Smooth Curve */}
                                <path
                                  d={chartPath}
                                  fill="none"
                                  stroke={activeSeries.stroke}
                                  strokeWidth="2.8"
                                  vectorEffect="non-scaling-stroke"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>

                              {/* Ponto circular perfeito sobre a curva (sem distorção) */}
                              <div
                                className="pointer-events-none absolute w-3.5 h-3.5 rounded-full -translate-x-1/2 -translate-y-1/2 transition-all duration-150 shadow-sm"
                                style={{
                                  left: `${activeDotPct.leftPct}%`,
                                  top: `${activeDotPct.topPct}%`,
                                  backgroundColor: isLightMode ? "#FFFFFF" : "#18181F",
                                  border: `2.5px solid ${activeSeries.stroke}`,
                                }}
                              />

                              {/* Floating Glass Tooltip dinâmico */}
                              <div
                                className="hidden sm:block absolute bottom-3 bg-white/95 backdrop-blur-md border border-[#E8E4DC] rounded-[12px] px-3 py-2 shadow-[0_8px_24px_-4px_rgba(17,17,19,0.18)] pointer-events-none transition-all duration-150"
                                style={{
                                  left: `${Math.min(72, Math.max(6, activeDotPct.leftPct - 10))}%`,
                                }}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="admin-heading-font text-[13px] font-bold text-[#111113]">
                                    {activeSeries.tooltipValue}
                                  </span>
                                  <span className="text-[10px] font-bold bg-[#A3E635] text-[#111113] px-1.5 py-0.5 rounded-full">
                                    {activeSeries.tooltipDelta}
                                  </span>
                                </div>
                                <div className="text-[10.5px] text-[#8E8C87] mt-0.5">
                                  {activeSeries.tooltipTime}
                                </div>
                              </div>
                            </div>

                            {/* X-Axis Labels */}
                            <div className="flex items-center justify-between text-[10.5px] text-[#8E8C87] pt-2 px-1">
                              {activeSeries.labels.map((lbl) => (
                                <span key={lbl}>{lbl}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT (4 cols): Golden Insight Card + Needs Attention */}
                    <div className="lg:col-span-4 flex flex-col gap-4">
                      {/* Golden Gradient Insight Card */}
                      <div
                        onClick={() => navClick("CATALOG")}
                        className="admin-insight-gold rounded-[18px] p-5 flex flex-col justify-between gap-4 cursor-pointer transition hover:brightness-[0.99] min-h-[140px]"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-1.5">
                            <span className="w-6 h-6 rounded-full bg-[#0F0F12] text-white flex items-center justify-center ring-2 ring-[#FEF9E7]">
                              <Sparkles className="w-3 h-3" />
                            </span>
                            <span className="w-6 h-6 rounded-full bg-[#0F0F12] text-white flex items-center justify-center ring-2 ring-[#FEF9E7]">
                              <BarChart3 className="w-3 h-3" />
                            </span>
                          </div>
                          <span className="text-[11.5px] font-semibold text-[#111113]/80">
                            PlayTech Insight &bull; Live
                          </span>
                        </div>

                        <p className="admin-heading-font text-[19px] font-semibold leading-[1.25] tracking-[-0.02em] text-[#111113]">
                          {catalogStats.lowStock > 0
                            ? `${catalogStats.lowStock} itens do catálogo podem esgotar até sábado`
                            : "Catálogo 100% abastecido para campanha da semana"}
                        </p>
                      </div>

                      {/* Needs Attention Card */}
                      <div className="admin-morphism-card p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-[9px] bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] flex items-center justify-center">
                              <AlertCircle className="w-3.5 h-3.5" />
                            </div>
                            <h2 className="text-[15px] font-semibold text-[#111113]">
                              Requer atenção
                            </h2>
                          </div>
                          <span className="text-[11px] font-semibold bg-[#FEE2E2] text-[#DC2626] px-2 py-0.5 rounded-full">
                            3 abertos
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          <button
                            onClick={() => navClick("NFE_EXPEDITION")}
                            className="w-full flex items-center justify-between gap-2.5 p-2 rounded-[12px] hover:bg-[#F9F8F5] transition text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-[10px] bg-[#FFEDD5] text-[#EA580C] flex items-center justify-center shrink-0">
                                <Truck className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-[#111113] truncate">
                                  Fila de expedição &amp; NF-e
                                </div>
                                <div className="text-[11px] text-[#8E8C87] truncate">
                                  Certificado A1 pronto &bull; SEFAZ OK
                                </div>
                              </div>
                            </div>
                            <span className="text-[11px] text-[#8E8C87] shrink-0">4m</span>
                          </button>

                          <button
                            onClick={() => navClick("COMMAND_CENTER", "checklist")}
                            className="w-full flex items-center justify-between gap-2.5 p-2 rounded-[12px] hover:bg-[#F9F8F5] transition text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-[10px] bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                                <ClipboardCheck className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-[#111113] truncate">
                                  Checklist de lançamento
                                </div>
                                <div className="text-[11px] text-[#8E8C87] truncate">
                                  Revisar integrações e vitrine
                                </div>
                              </div>
                            </div>
                            <span className="text-[11px] text-[#8E8C87] shrink-0">22m</span>
                          </button>

                          <button
                            onClick={() => navClick("PRICING_MATRIX")}
                            className="w-full flex items-center justify-between gap-2.5 p-2 rounded-[12px] hover:bg-[#F9F8F5] transition text-left"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-[10px] bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                                <Layers className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-[#111113] truncate">
                                  Sincronia ML &amp; Shopee
                                </div>
                                <div className="text-[11px] text-[#8E8C87] truncate">
                                  Latência 0.38s &bull; {catalogStats.totalSkus} SKUs
                                </div>
                              </div>
                            </div>
                            <span className="text-[11px] text-[#8E8C87] shrink-0">1h</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ROW 3 — BOTTOM SPLIT 8 COLS / 4 COLS */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* LEFT (8 cols): Recent Orders / Customers Table */}
                    <div className="lg:col-span-8 admin-morphism-card p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-[9px] bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] flex items-center justify-center">
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </div>
                          <h2 className="text-[15px] font-semibold text-[#111113]">
                            Pedidos &amp; clientes recentes
                          </h2>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setTableSortAsc((s) => !s)}
                            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F9F8F5] border border-[#E8E4DC] text-[#111113] rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition"
                          >
                            Ordenar
                            <ArrowUpDown className="w-3.5 h-3.5 text-[#5F5E5B]" />
                          </button>
                          <button
                            onClick={() => navClick("COMMAND_CENTER", "customers")}
                            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F9F8F5] border border-[#E8E4DC] text-[#111113] rounded-[10px] px-3 py-1.5 text-[12px] font-medium transition"
                          >
                            Ver todos
                            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5F5E5B]" />
                          </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[12.5px]">
                          <thead>
                            <tr className="bg-[#F9F8F5] text-[#8E8C87] font-semibold">
                              <th className="py-2.5 px-3 rounded-l-[10px] w-8">
                                <span className="inline-block w-3.5 h-3.5 rounded-[4px] border border-[#E8E4DC] bg-white align-middle" />
                              </th>
                              <th className="py-2.5 px-3">Pedido</th>
                              <th className="py-2.5 px-3">Cliente</th>
                              <th className="py-2.5 px-3 hidden sm:table-cell">Região</th>
                              <th className="py-2.5 px-3">Canal</th>
                              <th className="py-2.5 px-3">Status</th>
                              <th className="py-2.5 px-3 rounded-r-[10px] text-right">
                                Valor
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0EDE7]">
                            {recentRows.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="py-8 text-center text-xs text-[#8E8C87]">
                                  Nenhum pedido registrado no banco de dados para {activeChannel.label}.
                                </td>
                              </tr>
                            ) : (
                              recentRows.map((row) => (
                              <tr
                                key={row.code}
                                className="hover:bg-[#F9F8F5]/80 transition"
                              >
                                <td className="py-3 px-3">
                                  {row.checked ? (
                                    <span className="inline-flex w-4 h-4 rounded-[5px] bg-[#22C55E] text-white items-center justify-center">
                                      <CheckCircle2 className="w-3 h-3" />
                                    </span>
                                  ) : (
                                    <span className="inline-block w-3.5 h-0.5 bg-[#D4D0C8] rounded-full align-middle" />
                                  )}
                                </td>
                                <td className="py-3 px-3 font-mono text-[12px] text-[#8E8C87]">
                                  {row.code}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-[10px] font-bold flex items-center justify-center shrink-0">
                                      {getInitials(row.customer)}
                                    </span>
                                    <span className="font-semibold text-[#111113] truncate max-w-[150px]">
                                      {row.customer}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-[#5F5E5B] hidden sm:table-cell truncate max-w-[130px]">
                                  {row.city}
                                </td>
                                <td className="py-3 px-3 text-[#5F5E5B]">
                                  {row.channel}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-[8px] text-[11px] font-semibold ${
                                      row.status === "Pago"
                                        ? "bg-[#E8F8EE] text-[#15803D]"
                                        : row.status === "Em envio"
                                        ? "bg-[#DBEAFE] text-[#2563EB]"
                                        : "bg-[#FEF3C7] text-[#B45309]"
                                    }`}
                                  >
                                    {row.status}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-right font-semibold text-[#111113] tabular-nums">
                                  R$ {row.amount.toFixed(2).replace(".", ",")}
                                </td>
                              </tr>
                            ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* RIGHT (4 cols): Top Products with Purple Progress Bars */}
                    <div className="lg:col-span-4 admin-morphism-card p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-[9px] bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] flex items-center justify-center">
                            <Boxes className="w-3.5 h-3.5" />
                          </div>
                          <h2 className="text-[15px] font-semibold text-[#111113]">
                            Top produtos
                          </h2>
                        </div>
                        <span className="text-[11.5px] text-[#8E8C87]">
                          Unidades em estoque
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        {topProducts.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => setSelectedProductForAi(p)}
                            className="space-y-1.5 cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-[10px] bg-[#F5F3EE] border border-[#E8E4DC] overflow-hidden shrink-0 flex items-center justify-center">
                                  {p.imageUrl ? (
                                    <img
                                      src={p.imageUrl}
                                      alt={p.storefrontTitle}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Boxes className="w-4 h-4 text-[#8E8C87]" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-[13px] font-semibold text-[#111113] group-hover:text-[#7C3AED] transition truncate">
                                    {p.storefrontTitle}
                                  </div>
                                  <div className="text-[11px] text-[#8E8C87] truncate">
                                    {p.category || "Eletrônicos"} &bull; R${" "}
                                    {p.baseSalePrice.toFixed(2).replace(".", ",")}
                                  </div>
                                </div>
                              </div>
                              <span className="admin-heading-font text-[14px] font-bold text-[#111113] shrink-0 tabular-nums">
                                {p.stock}
                              </span>
                            </div>

                            {/* Purple Progress Bar (#7C3AED) */}
                            <div className="h-[4px] w-full rounded-full bg-[#F0EDE7] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#7C3AED] transition-all duration-500"
                                style={{ width: `${p.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ========================================================
              TAB 2: CATÁLOGO INTELIGENTE, FILTROS, TAGS, SEO & CADASTRO WEB
          ======================================================== */}
          {activeAdminTab === "CATALOG" && (
            <CatalogManagerPanel
              onOptimizeAi={(p) => setSelectedProductForAi(p)}
            />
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
              TAB 5: CENTRAL DE PEDIDOS, NF-E & EXPEDIÇÃO FIM A FIM
          ======================================================== */}
          {activeAdminTab === "NFE_EXPEDITION" && <OrdersFulfillmentPanel />}

          {/* ========================================================
              TAB 6: CENTRAL BLACK FRIDAY
          ======================================================== */}
          {activeAdminTab === "BLACK_FRIDAY" && (
            <div className="admin-morphism-card p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="admin-heading-font text-lg font-bold text-[#111113] flex items-center gap-2">
                    <Flame className="w-5 h-5 text-[#F59E0B]" />
                    Central de Campanhas &amp; Motor de Black Friday
                  </h2>
                  <p className="text-xs text-[#5F5E5B] mt-1">
                    Ative ou desative o visual de Black Friday na loja inteira em milissegundos sem precisar de deploy.
                  </p>
                </div>

                <button
                  onClick={toggleBlackFridayMode}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-[12px] text-xs font-semibold transition active:scale-95 ${
                    blackFridayMode
                      ? "bg-[#F59E0B] text-[#111113] shadow-md"
                      : "bg-[#0F0F12] text-white hover:bg-[#222228]"
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  {blackFridayMode
                    ? "Desativar Modo Black Friday"
                    : "Ativar Modo Black Friday Agora"}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] space-y-1.5">
                  <span className="font-semibold text-[#111113]">
                    Status da Campanha na Vitrine
                  </span>
                  <p className="text-[#5F5E5B]">
                    {blackFridayMode
                      ? "ATIVO: Banner superior com contagem regressiva, preços promocionais e barras de lotes ativadas em todos os cards."
                      : "Normal: Exibindo catálogo padrão sem contadores de urgência."}
                  </p>
                </div>

                <div className="p-4 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] space-y-1.5">
                  <span className="font-semibold text-[#111113]">
                    Regra de Frete Grátis Black Friday
                  </span>
                  <p className="text-[#5F5E5B]">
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
        </main>
      </div>
    </div>
  );
}
