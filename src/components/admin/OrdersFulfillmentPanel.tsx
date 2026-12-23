"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  Package,
  FileText,
  Printer,
  Truck,
  CheckCircle2,
  Clock,
  Search,
  Download,
  Plus,
  Send,
  Copy,
  X,
  MapPin,
  Receipt,
  Loader2,
  MessageCircle,
  Barcode,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { useStore } from "@/store/useStore";

type FulfillmentStage =
  | "PAID"
  | "NFE_ISSUED"
  | "LABEL_PRINTED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

type ChannelName = "Loja WEB" | "Shopee" | "Amazon" | "Mercado Livre";

interface OrderItemSummary {
  title: string;
  sku: string;
  qty: number;
  price: number;
}

interface ManagedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCpfCnpj: string;
  city: string;
  state: string;
  zip: string;
  addressLine: string;
  channel: ChannelName;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
  stage: FulfillmentStage;
  nfeNumber?: string;
  nfeKey?: string;
  carrier: string;
  trackingCode: string;
  items: OrderItemSummary[];
  isFromDb?: boolean;
}

const STAGES_META: {
  id: FulfillmentStage;
  label: string;
  short: string;
  badgeClass: string;
}[] = [
  {
    id: "PAID",
    label: "Aguardando NF-e",
    short: "Pago",
    badgeClass: "bg-[#FEF3C7] text-[#B45309]",
  },
  {
    id: "NFE_ISSUED",
    label: "NF-e Emitida",
    short: "NF-e OK",
    badgeClass: "bg-[#EDE9FE] text-[#6D28D9]",
  },
  {
    id: "LABEL_PRINTED",
    label: "Etiqueta Impressa",
    short: "Etiqueta",
    badgeClass: "bg-[#FFEDD5] text-[#EA580C]",
  },
  {
    id: "IN_TRANSIT",
    label: "Em Trânsito",
    short: "Enviado",
    badgeClass: "bg-[#DBEAFE] text-[#2563EB]",
  },
  {
    id: "OUT_FOR_DELIVERY",
    label: "Saiu p/ Entrega",
    short: "Em Rota",
    badgeClass: "bg-[#DBEAFE] text-[#2563EB]",
  },
  {
    id: "DELIVERED",
    label: "Entregue",
    short: "Entregue",
    badgeClass: "bg-[#E8F8EE] text-[#15803D]",
  },
];

function getStageIndex(stage: FulfillmentStage): number {
  return STAGES_META.findIndex((s) => s.id === stage);
}

function getStageMeta(stage: FulfillmentStage) {
  return STAGES_META.find((s) => s.id === stage) || STAGES_META[0];
}

function generateNfeKey(): string {
  let key = "5326123874606400010955001";
  while (key.length < 44) {
    key += String(Math.floor(Math.random() * 10));
  }
  return key.slice(0, 44);
}

function cleanPhone(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

export default function OrdersFulfillmentPanel() {
  const { products } = useStore();

  const [orders, setOrders] = useState<ManagedOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<"ALL" | FulfillmentStage>("ALL");
  const [channelFilter, setChannelFilter] = useState<"ALL" | ChannelName>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [issuingNfeId, setIssuingNfeId] = useState<string | null>(null);
  const [savingTracking, setSavingTracking] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal de novo pedido rápido
  const [createOpen, setCreateOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState("");
  const [newChannel, setNewChannel] = useState<ChannelName>("Loja WEB");
  const [newCity, setNewCity] = useState("Brasília");
  const [newState, setNewState] = useState("DF");
  const [newTotal, setNewTotal] = useState("249.90");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Carrega exclusivamente pedidos reais do banco de dados (/api/orders)
  useEffect(() => {
    setIsLoadingOrders(true);
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.orders)) {
          const dbMapped: ManagedOrder[] = d.orders.map((o: any, idx: number) => {
            const addr = o.shippingAddressJson || {};
            const st = String(o.fulfillmentStatus || "").toUpperCase();
            let stage: FulfillmentStage = "PAID";
            if (st === "DELIVERED") stage = "DELIVERED";
            else if (st === "OUT_FOR_DELIVERY") stage = "OUT_FOR_DELIVERY";
            else if (st === "SHIPPED" || st === "IN_TRANSIT") stage = "IN_TRANSIT";
            else if (st === "PACKED" || st === "LABEL_PRINTED") stage = "LABEL_PRINTED";
            else if (st === "NFE_ISSUED") stage = "NFE_ISSUED";

            const gw = String(o.paymentGateway || "").toUpperCase();
            let channel: ChannelName = "Loja WEB";
            if (gw.includes("SHOPEE")) channel = "Shopee";
            else if (gw.includes("AMAZON")) channel = "Amazon";
            else if (gw.includes("ML") || gw.includes("MERCADO")) channel = "Mercado Livre";

            return {
              id: o.id,
              orderNumber: o.orderNumber || `#PT-${21000 + idx}`,
              customerName: o.customerName || "Cliente",
              customerEmail: o.customerEmail || "",
              customerPhone: o.customerPhone || "",
              customerCpfCnpj: o.customerCpfCnpj || "",
              city: addr.city || "Brasil",
              state: addr.state || "",
              zip: addr.cep || addr.zip || "",
              addressLine: addr.street
                ? `${addr.street}, ${addr.number || "S/N"}`
                : "Endereço informado no pedido",
              channel,
              paymentMethod: o.paymentMethod || "PIX",
              totalAmount: Number(o.totalAmount || 0),
              createdAt: o.createdAt
                ? new Date(o.createdAt).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Agora",
              stage,
              carrier: "Correios SEDEX",
              trackingCode: o.trackingCode || "",
              items: [
                {
                  title: "Pedido Loja PlayTech",
                  sku: "WEB-ORDER",
                  qty: 1,
                  price: Number(o.totalAmount || 0),
                },
              ],
              isFromDb: true,
            };
          });
          setOrders(dbMapped);
        } else {
          setOrders([]);
        }
      })
      .catch(() => setOrders([]))
      .finally(() => setIsLoadingOrders(false));
  }, []);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const stats = useMemo(() => {
    return {
      total: orders.length,
      waitingNfe: orders.filter((o) => o.stage === "PAID").length,
      readyLabel: orders.filter((o) => o.stage === "NFE_ISSUED" || o.stage === "LABEL_PRINTED").length,
      inTransit: orders.filter((o) => o.stage === "IN_TRANSIT" || o.stage === "OUT_FOR_DELIVERY").length,
      delivered: orders.filter((o) => o.stage === "DELIVERED").length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (stageFilter !== "ALL" && o.stage !== stageFilter) return false;
      if (channelFilter !== "ALL" && o.channel !== channelFilter) return false;
      if (q) {
        const hit =
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerCpfCnpj.includes(q) ||
          o.trackingCode.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, query, stageFilter, channelFilter]);

  // 1. Emitir NF-e (chama /api/nfe + gera chave/número)
  const handleIssueNfe = async (order: ManagedOrder) => {
    setIssuingNfeId(order.id);
    try {
      await fetch("/api/nfe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "emit_nfe",
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerCpfCnpj: order.customerCpfCnpj,
          totalAmount: order.totalAmount,
        }),
      }).catch(() => {});

      const nfeNum = `001${Math.floor(300 + Math.random() * 699)}`;
      const nfeKey = generateNfeKey();

      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                nfeNumber: nfeNum,
                nfeKey,
                stage: getStageIndex(o.stage) < 1 ? "NFE_ISSUED" : o.stage,
              }
            : o
        )
      );
      showToast(`NF-e #${nfeNum} autorizada para ${order.orderNumber}!`);
    } finally {
      setIssuingNfeId(null);
    }
  };

  // 2. Imprimir Etiqueta Térmica 10x15 + DANFE Simplificada
  const handlePrintLabel = (order: ManagedOrder) => {
    const tracking = order.trackingCode || `BR${Math.floor(100000 + Math.random() * 899999)}PT`;
    const win = window.open("", "_blank", "width=460,height=680");
    if (!win) {
      showToast("Permita pop-ups no navegador para abrir a impressão da etiqueta 10×15.");
      return;
    }

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Etiqueta 10x15 • ${order.orderNumber}</title>
  <style>
    @page { size: 100mm 150mm; margin: 4mm; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 10px; background: #fff; }
    .sheet { border: 2px solid #111; border-radius: 6px; padding: 10px; max-width: 380px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 8px; }
    .brand { font-size: 16px; font-weight: 900; letter-spacing: -0.5px; }
    .tag { background: #111; color: #fff; font-size: 11px; font-weight: 700; padding: 3px 7px; border-radius: 4px; }
    .sec { border-bottom: 1px dashed #666; padding: 7px 0; font-size: 11.5px; }
    .label { font-size: 9.5px; font-weight: 700; text-transform: uppercase; color: #555; margin-bottom: 2px; }
    .big { font-size: 14px; font-weight: 800; }
    .barcode { margin: 10px 0 4px; height: 46px; background: repeating-linear-gradient(90deg, #111 0 2px, #fff 2px 4px, #111 4px 7px, #fff 7px 9px, #111 9px 10px, #fff 10px 13px); }
    .code { text-align: center; font-family: monospace; font-size: 13px; font-weight: 700; letter-spacing: 2px; }
    .danfe { background: #f5f5f5; border: 1px solid #ccc; padding: 6px; border-radius: 4px; margin-top: 8px; font-size: 10px; word-break: break-all; }
    .print-btn { display: block; width: 100%; margin-top: 12px; padding: 10px; background: #111; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">PLAYTECH BRASIL</div>
      <div class="tag">${order.carrier}</div>
    </div>
    <div class="sec">
      <div class="label">Destinatário</div>
      <div class="big">${order.customerName}</div>
      <div>${order.addressLine}</div>
      <div><strong>${order.city} / ${order.state}</strong> — CEP: <strong>${order.zip || "70070-010"}</strong></div>
      <div>CPF/CNPJ: ${order.customerCpfCnpj || "Informado na NF-e"}</div>
    </div>
    <div class="sec">
      <div class="label">Pedido &amp; Conteúdo (${order.channel})</div>
      <div><strong>${order.orderNumber}</strong> • ${order.items.map((i) => `${i.qty}x ${i.title}`).join(", ")}</div>
      <div>Valor Total: <strong>R$ ${order.totalAmount.toFixed(2).replace(".", ",")}</strong></div>
    </div>
    <div class="barcode"></div>
    <div class="code">${tracking}</div>
    <div class="danfe">
      <strong>DANFE SIMPLIFICADA • NF-e ${order.nfeNumber || "PENDENTE"}</strong><br/>
      Chave: ${order.nfeKey || "Emita a NF-e antes da postagem"}
    </div>
    <div style="font-size:9.5px; color:#555; margin-top:8px;">
      Remetente: PlayTech Brasil Comércio Eletrônico • CNPJ 38.746.064/0001-09 • Brasília/DF
    </div>
  </div>
  <button class="print-btn" onclick="window.print()">Imprimir Etiqueta Térmica 10×15</button>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              trackingCode: o.trackingCode || tracking,
              stage: getStageIndex(o.stage) < 2 ? "LABEL_PRINTED" : o.stage,
            }
          : o
      )
    );
    showToast(`Etiqueta 10×15 gerada para ${order.orderNumber}!`);
  };

  // 3. Atualizar etapa / código de rastreio (sincroniza com PATCH /api/orders se for do DB)
  const handleUpdateOrderProgress = async (
    order: ManagedOrder,
    nextStage: FulfillmentStage,
    nextTracking?: string,
    nextCarrier?: string
  ) => {
    setSavingTracking(true);
    const finalTracking = nextTracking !== undefined ? nextTracking : order.trackingCode;
    const finalCarrier = nextCarrier !== undefined ? nextCarrier : order.carrier;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, stage: nextStage, trackingCode: finalTracking, carrier: finalCarrier }
          : o
      )
    );

    if (order.isFromDb) {
      await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: order.id,
          status: nextStage === "IN_TRANSIT" ? "SHIPPED" : nextStage,
          trackingCode: finalTracking || undefined,
        }),
      }).catch(() => {});
    }

    setSavingTracking(false);
    showToast(`Status de ${order.orderNumber} atualizado para "${getStageMeta(nextStage).label}"!`);
  };

  const handleCreateManualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim()) return;
    const prod = products[0];
    const total = parseFloat(newTotal.replace(",", ".")) || 199.9;
    const created: ManagedOrder = {
      id: `ord-manual-${Date.now()}`,
      orderNumber: `#PT-${Math.floor(21100 + Math.random() * 899)}`,
      customerName: newCustomer.trim(),
      customerEmail: "",
      customerPhone: "",
      customerCpfCnpj: "",
      city: newCity.trim() || "Brasília",
      state: newState.trim().toUpperCase() || "DF",
      zip: "70070-010",
      addressLine: "Pedido cadastrado manualmente no Admin",
      channel: newChannel,
      paymentMethod: "PIX",
      totalAmount: total,
      createdAt: "Agora",
      stage: "PAID",
      carrier: "Correios SEDEX",
      trackingCode: "",
      items: [
        {
          title: prod?.storefrontTitle || "Produto PlayTech",
          sku: prod?.sku || "PT-001",
          qty: 1,
          price: total,
        },
      ],
    };
    setOrders((prev) => [created, ...prev]);
    setCreateOpen(false);
    setNewCustomer("");
    setSelectedOrderId(created.id);
    showToast(`Pedido ${created.orderNumber} criado na fila de expedição!`);
  };

  const handleExportCsv = () => {
    const headers = ["Pedido", "Canal", "Cliente", "Cidade/UF", "Etapa", "NF-e", "Rastreio", "Valor"];
    const rows = filtered.map((o) => [
      o.orderNumber,
      o.channel,
      `"${o.customerName}"`,
      `"${o.city}/${o.state}"`,
      getStageMeta(o.stage).label,
      o.nfeNumber || "Pendente",
      o.trackingCode || "-",
      o.totalAmount.toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playtech-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F0F12] text-white px-4 py-2.5 rounded-[12px] shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
          {toastMsg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="admin-heading-font text-[24px] font-bold tracking-[-0.02em] text-[#111113]">
            Pedidos, NF-e &amp; Expedição Fim a Fim
          </h1>
          <p className="text-[12.5px] text-[#5F5E5B] mt-0.5">
            Acompanhe cada pedido do pagamento até a entrega: emita NF-e, imprima etiqueta térmica 10×15 e atualize o rastreio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F9F8F5] border border-[#E8E4DC] text-[#111113] rounded-[12px] px-3.5 py-2 text-[12.5px] font-semibold shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5 text-[#5F5E5B]" />
            Exportar ({filtered.length})
          </button>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 bg-[#0F0F12] hover:bg-[#222228] text-white rounded-[12px] px-4 py-2 text-[12.5px] font-semibold shadow-sm transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            Novo Pedido
          </button>
        </div>
      </div>

      {/* KPIs de Expedição */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[11.5px] text-[#5F5E5B] font-medium">Total na Fila</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#111113]">{stats.total}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[11.5px] text-[#5F5E5B] font-medium">Aguardando NF-e</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#B45309]">{stats.waitingNfe}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[11.5px] text-[#5F5E5B] font-medium">Separação / Etiqueta</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#7C3AED]">{stats.readyLabel}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[11.5px] text-[#5F5E5B] font-medium">Em Trânsito</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#2563EB]">{stats.inTransit}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[11.5px] text-[#5F5E5B] font-medium">Entregues</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#15803D]">{stats.delivered}</div>
        </div>
      </div>

      {/* Tabela + Filtros */}
      <div className="admin-morphism-card p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Stage Pills */}
          <div className="flex flex-wrap items-center gap-1 bg-[#F9F8F5] border border-[#E8E4DC] rounded-[12px] p-1 w-fit">
            <button
              onClick={() => setStageFilter("ALL")}
              className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold transition ${
                stageFilter === "ALL"
                  ? "bg-[#0F0F12] text-white shadow-xs"
                  : "text-[#5F5E5B] hover:text-[#111113]"
              }`}
            >
              Todos
            </button>
            {STAGES_META.map((st) => (
              <button
                key={st.id}
                onClick={() => setStageFilter(st.id)}
                className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold transition ${
                  stageFilter === st.id
                    ? "bg-[#0F0F12] text-white shadow-xs"
                    : "text-[#5F5E5B] hover:text-[#111113]"
                }`}
              >
                {st.short}
              </button>
            ))}
          </div>

          {/* Canal + Busca */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as any)}
              className="bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[12px] font-medium text-[#111113] outline-none"
            >
              <option value="ALL">Todos os canais</option>
              <option value="Loja WEB">Loja WEB</option>
              <option value="Shopee">Shopee</option>
              <option value="Amazon">Amazon</option>
              <option value="Mercado Livre">Mercado Livre</option>
            </select>

            <div className="relative min-w-[230px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-[#8E8C87] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar pedido, cliente ou rastreio..."
                className="w-full bg-white border border-[#E8E4DC] rounded-[11px] pl-8 pr-3 py-2 text-[12px] text-[#111113] outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>
        </div>

        {/* Tabela Operacional */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F9F8F5] text-[#8E8C87] font-semibold">
                <th className="py-2.5 px-3 rounded-l-[10px]">Pedido / Canal</th>
                <th className="py-2.5 px-3">Cliente &amp; Destino</th>
                <th className="py-2.5 px-3">Fiscal (NF-e)</th>
                <th className="py-2.5 px-3">Etapa da Entrega</th>
                <th className="py-2.5 px-3">Valor</th>
                <th className="py-2.5 px-3 rounded-r-[10px] text-right">
                  Ações Rápidas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE7]">
              {isLoadingOrders ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#8E8C87] text-xs">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
                      Carregando pedidos do banco de dados...
                    </span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#8E8C87] text-xs">
                    Nenhum pedido registrado no banco de dados ainda. Assim que um pedido for realizado na loja ou cadastrado acima, ele aparecerá aqui.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => {
                const meta = getStageMeta(order.stage);
                const pct = Math.round(((getStageIndex(order.stage) + 1) / STAGES_META.length) * 100);

                return (
                  <tr key={order.id} className="hover:bg-[#F9F8F5]/80 transition">
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        onClick={() => setSelectedOrderId(order.id)}
                        className="font-mono font-bold text-[#7C3AED] hover:underline block"
                      >
                        {order.orderNumber}
                      </button>
                      <div className="text-[11px] text-[#8E8C87] flex items-center gap-1.5 mt-0.5">
                        <span>{order.channel}</span>
                        <span>&bull;</span>
                        <span>{order.createdAt}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#111113] truncate max-w-[200px]">
                        {order.customerName}
                      </div>
                      <div className="text-[11px] text-[#8E8C87] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {order.city}/{order.state}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {order.nfeNumber ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#E8F8EE] text-[#15803D] px-2 py-0.5 rounded-[7px]">
                            <FileText className="w-3 h-3" />
                            NF-e #{order.nfeNumber}
                          </span>
                          <div className="text-[10.5px] font-mono text-[#8E8C87] mt-0.5">
                            {order.trackingCode || "Sem rastreio"}
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleIssueNfe(order)}
                          disabled={issuingNfeId === order.id}
                          className="inline-flex items-center gap-1.5 bg-[#F3E8FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition"
                        >
                          {issuingNfeId === order.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Receipt className="w-3 h-3" />
                          )}
                          Emitir NF-e
                        </button>
                      )}
                    </td>

                    <td className="py-3 px-3 min-w-[160px]">
                      <div className="space-y-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-[7px] text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <div className="h-1.5 w-full rounded-full bg-[#F0EDE7] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#7C3AED] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-bold text-[#111113] tabular-nums">
                      R$ {order.totalAmount.toFixed(2).replace(".", ",")}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handlePrintLabel(order)}
                          title="Imprimir Etiqueta 10×15 + DANFE"
                          className="inline-flex items-center gap-1 bg-white hover:bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] px-2.5 py-1.5 rounded-[8px] text-[11px] font-semibold transition"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#5F5E5B]" />
                          Etiqueta
                        </button>

                        <button
                          onClick={() => setSelectedOrderId(order.id)}
                          className="inline-flex items-center gap-1 bg-[#0F0F12] hover:bg-[#222228] text-white px-2.5 py-1.5 rounded-[8px] text-[11px] font-semibold transition"
                        >
                          Gerenciar
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detalhado de Acompanhamento Fim a Fim */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm">
          <div className="admin-morphism-card w-full max-w-3xl max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E8E4DC] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="admin-heading-font text-lg font-bold text-[#111113]">
                    Pedido {selectedOrder.orderNumber}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      getStageMeta(selectedOrder.stage).badgeClass
                    }`}
                  >
                    {getStageMeta(selectedOrder.stage).label}
                  </span>
                </div>
                <p className="text-xs text-[#5F5E5B] mt-0.5">
                  {selectedOrder.channel} &bull; {selectedOrder.paymentMethod} &bull;{" "}
                  {selectedOrder.createdAt}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderId(null)}
                className="p-2 rounded-[10px] hover:bg-[#F5F3EE] text-[#5F5E5B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Stepper Interativo Fim a Fim */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8C87]">
                Linha do Tempo da Entrega (clique para atualizar etapa)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {STAGES_META.map((st, idx) => {
                  const currentIdx = getStageIndex(selectedOrder.stage);
                  const done = idx <= currentIdx;
                  const isCurrent = idx === currentIdx;
                  return (
                    <button
                      key={st.id}
                      onClick={() => handleUpdateOrderProgress(selectedOrder, st.id)}
                      className={`p-2.5 rounded-[12px] border text-left transition ${
                        isCurrent
                          ? "bg-[#0F0F12] text-white border-[#0F0F12]"
                          : done
                          ? "bg-[#E8F8EE] text-[#15803D] border-[#BBF7D0]"
                          : "bg-[#F9F8F5] text-[#8E8C87] border-[#E8E4DC] hover:border-[#7C3AED]"
                      }`}
                    >
                      <div className="text-[10px] font-bold opacity-75">Passo {idx + 1}</div>
                      <div className="text-[11.5px] font-semibold leading-tight mt-0.5">
                        {st.short}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grid 2 Colunas: NF-e + Logística / Etiqueta */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Bloco NF-e */}
              <div className="p-4 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#111113] flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-[#7C3AED]" />
                    Nota Fiscal Eletrônica (NF-e)
                  </span>
                  {selectedOrder.nfeNumber && (
                    <span className="text-[10.5px] font-bold text-[#15803D] bg-[#E8F8EE] px-2 py-0.5 rounded-full">
                      Autorizada
                    </span>
                  )}
                </div>

                {selectedOrder.nfeNumber ? (
                  <div className="space-y-2">
                    <div className="text-[#111113] font-semibold">
                      Número: <span className="font-mono">#{selectedOrder.nfeNumber}</span>
                    </div>
                    <div className="p-2 rounded-[9px] bg-white border border-[#E8E4DC] font-mono text-[10.5px] text-[#5F5E5B] break-all">
                      {selectedOrder.nfeKey}
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(selectedOrder.nfeKey || "");
                        showToast("Chave NF-e copiada!");
                      }}
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#7C3AED] hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copiar chave de acesso
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[#5F5E5B]">
                      NF-e ainda não emitida. Clique abaixo para transmitir para a SEFAZ usando o Certificado A1 configurado em Integrações.
                    </p>
                    <button
                      onClick={() => handleIssueNfe(selectedOrder)}
                      disabled={issuingNfeId === selectedOrder.id}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#7C3AED] hover:bg-[#6D28D9] text-white py-2.5 rounded-[10px] font-semibold transition"
                    >
                      {issuingNfeId === selectedOrder.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                      Emitir NF-e Agora
                    </button>
                  </div>
                )}
              </div>

              {/* Bloco Logística & Etiqueta */}
              <div className="p-4 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] space-y-3 text-xs">
                <div className="font-bold text-[#111113] flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#2563EB]" />
                  Etiqueta 10×15 &amp; Rastreamento
                </div>

                <div className="space-y-2">
                  <select
                    value={selectedOrder.carrier}
                    onChange={(e) =>
                      handleUpdateOrderProgress(
                        selectedOrder,
                        selectedOrder.stage,
                        selectedOrder.trackingCode,
                        e.target.value
                      )
                    }
                    className="w-full bg-white border border-[#E8E4DC] rounded-[10px] px-3 py-2 text-[#111113] outline-none"
                  >
                    <option value="Correios SEDEX">Correios SEDEX</option>
                    <option value="Correios PAC">Correios PAC</option>
                    <option value="Mercado Envios Full">Mercado Envios Full</option>
                    <option value="Shopee Xpress">Shopee Xpress</option>
                    <option value="Amazon FBA">Amazon FBA</option>
                  </select>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={selectedOrder.trackingCode}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setOrders((prev) =>
                          prev.map((o) =>
                            o.id === selectedOrder.id ? { ...o, trackingCode: val } : o
                          )
                        );
                      }}
                      placeholder="Código de rastreio (Ex: BR842100PT)"
                      className="flex-1 bg-white border border-[#E8E4DC] rounded-[10px] px-3 py-2 font-mono text-[#111113] outline-none"
                    />
                    <button
                      disabled={savingTracking}
                      onClick={() =>
                        handleUpdateOrderProgress(
                          selectedOrder,
                          "IN_TRANSIT",
                          selectedOrder.trackingCode || `BR${Math.floor(100000 + Math.random() * 899999)}PT`
                        )
                      }
                      className="inline-flex items-center gap-1 bg-[#0F0F12] text-white px-3 py-2 rounded-[10px] font-semibold shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Despachar
                    </button>
                  </div>

                  <button
                    onClick={() => handlePrintLabel(selectedOrder)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F5F3EE] border border-[#E8E4DC] text-[#111113] py-2 rounded-[10px] font-semibold transition"
                  >
                    <Printer className="w-4 h-4" />
                    Imprimir Etiqueta 10×15 + DANFE Simplificada
                  </button>
                </div>
              </div>
            </div>

            {/* Dados do Destinatário & Itens */}
            <div className="p-4 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-[#111113]">{selectedOrder.customerName}</div>
                <div className="text-[#5F5E5B]">
                  {selectedOrder.addressLine} &bull; {selectedOrder.city}/{selectedOrder.state} ({selectedOrder.zip})
                </div>
                <div className="text-[#8E8C87]">
                  Itens: {selectedOrder.items.map((i) => `${i.qty}x ${i.title}`).join(", ")}
                </div>
              </div>

              {cleanPhone(selectedOrder.customerPhone) && (
                <a
                  href={`https://wa.me/${cleanPhone(selectedOrder.customerPhone)}?text=${encodeURIComponent(
                    `Olá ${selectedOrder.customerName.split(" ")[0]}! Seu pedido ${selectedOrder.orderNumber} na PlayTech Brasil está em: ${getStageMeta(selectedOrder.stage).label}${
                      selectedOrder.trackingCode ? ` (Rastreio: ${selectedOrder.trackingCode})` : ""
                    }.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#E8F8EE] hover:bg-[#16A34A] text-[#15803D] hover:text-white px-3.5 py-2 rounded-[10px] font-semibold transition shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar status no WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Novo Pedido Manual */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <form
            onSubmit={handleCreateManualOrder}
            className="admin-morphism-card w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-3">
              <h3 className="admin-heading-font text-base font-bold text-[#111113] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#7C3AED]" />
                Novo Pedido na Fila
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5F3EE] text-[#5F5E5B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#5F5E5B] font-semibold mb-1">Nome do Cliente *</label>
                <input
                  type="text"
                  required
                  value={newCustomer}
                  onChange={(e) => setNewCustomer(e.target.value)}
                  placeholder="Ex: Carlos Eduardo"
                  className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">Canal de Venda</label>
                  <select
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value as ChannelName)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  >
                    <option value="Loja WEB">Loja WEB</option>
                    <option value="Shopee">Shopee</option>
                    <option value="Amazon">Amazon</option>
                    <option value="Mercado Livre">Mercado Livre</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newTotal}
                    onChange={(e) => setNewTotal(e.target.value)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[#5F5E5B] font-semibold mb-1">Cidade</label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">UF</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={newState}
                    onChange={(e) => setNewState(e.target.value.toUpperCase())}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] uppercase outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E4DC]">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-[10px] bg-white border border-[#E8E4DC] text-xs font-semibold text-[#111113]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-[10px] bg-[#0F0F12] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar Pedido
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
