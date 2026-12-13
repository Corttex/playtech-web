"use client";

import React, { useRef, useState } from "react";
import {
  Play,
  Zap,
  FileCheck2,
  MessageSquare,
  Truck,
  Share2,
  Plus,
  RotateCcw,
  Settings2,
  X,
  Trash2,
  Bot,
  Mail,
  Clock,
  Tag,
} from "lucide-react";

type NodeKind = "webhook" | "nfe" | "whatsapp" | "truck" | "sync" | "ai" | "email" | "delay" | "coupon";

interface FlowNode {
  id: string;
  kind: NodeKind;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  status: "IDLE" | "RUNNING" | "SUCCESS";
  config: Record<string, string>;
}

interface FlowEdge {
  id: string;
  from: string;
  to: string;
}

interface FlowPreset {
  id: string;
  label: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

const PRESETS: FlowPreset[] = [
  {
    id: "pix-nfe",
    label: "⚡ Venda PIX → NFe A1 → WhatsApp → Correios",
    nodes: [
      {
        id: "n1",
        kind: "webhook",
        title: "PIX Aprovado",
        subtitle: "Webhook Gateway (1.2s)",
        x: 30,
        y: 120,
        status: "IDLE",
        config: { gateway: "Asaas / Mercado Pago", evento: "PAYMENT_CONFIRMED", endpoint: "/api/payments/webhook" },
      },
      {
        id: "n2",
        kind: "nfe",
        title: "Emitir NFe SEFAZ",
        subtitle: "Certificado A1 .pfx",
        x: 290,
        y: 45,
        status: "IDLE",
        config: { ambiente: "Homologação", serie: "1", cfop: "5102", enviarEmail: "Sim" },
      },
      {
        id: "n3",
        kind: "sync",
        title: "Sincronizar Estoque",
        subtitle: "Mercado Livre & Shopee",
        x: 290,
        y: 195,
        status: "IDLE",
        config: { canais: "Mercado Livre, Shopee", travaSeguranca: "1 unidade" },
      },
      {
        id: "n4",
        kind: "whatsapp",
        title: "Disparar WhatsApp",
        subtitle: "Template Pedido Aprovado",
        x: 550,
        y: 45,
        status: "IDLE",
        config: {
          instancia: "PlayTech Oficial (Evolution API)",
          template: "Olá {{nome}}! Seu pedido #{{pedido}} foi aprovado e a NF-e já foi emitida.",
          delaySegundos: "5",
        },
      },
      {
        id: "n5",
        kind: "truck",
        title: "Gerar Etiqueta Térmica",
        subtitle: "Correios 10x15 Zebra",
        x: 810,
        y: 45,
        status: "IDLE",
        config: { transportadora: "Correios SEDEX / PAC", formato: "Zebra 10x15 (ZPL)", impressaoAuto: "Ativada" },
      },
    ],
    edges: [
      { id: "e1", from: "n1", to: "n2" },
      { id: "e2", from: "n1", to: "n3" },
      { id: "e3", from: "n2", to: "n4" },
      { id: "e4", from: "n4", to: "n5" },
    ],
  },
  {
    id: "sac-ml",
    label: "🤖 SAC IA Mercado Livre (Perguntas → Gemini → Resposta 15s)",
    nodes: [
      {
        id: "m1",
        kind: "webhook",
        title: "Nova Pergunta ML",
        subtitle: "Webhook Mercado Livre",
        x: 40,
        y: 115,
        status: "IDLE",
        config: { gateway: "Mercado Livre API", evento: "questions", endpoint: "/api/marketplaces/ml" },
      },
      {
        id: "m2",
        kind: "ai",
        title: "Gerar Resposta IA",
        subtitle: "Gemini Flash + Specs SKU",
        x: 330,
        y: 115,
        status: "IDLE",
        config: { modelo: "Gemini 2.5 Flash", tom: "Vendedor consultivo e direto", incluirGarantia: "Sim (1 ano)" },
      },
      {
        id: "m3",
        kind: "whatsapp",
        title: "Publicar & Notificar",
        subtitle: "Responder ML + Alerta WPP",
        x: 620,
        y: 115,
        status: "IDLE",
        config: { instancia: "ML Auto-Reply + WPP Gerente", template: "{{resposta_ia}}", delaySegundos: "15" },
      },
    ],
    edges: [
      { id: "me1", from: "m1", to: "m2" },
      { id: "me2", from: "m2", to: "m3" },
    ],
  },
  {
    id: "abandoned-cart",
    label: "🛒 Recuperação de Carrinho Abandonado (15m → Cupom)",
    nodes: [
      {
        id: "c1",
        kind: "webhook",
        title: "Carrinho Abandonado",
        subtitle: "Checkout não finalizado",
        x: 30,
        y: 115,
        status: "IDLE",
        config: { gateway: "PlayTech Checkout", evento: "CART_ABANDONED", endpoint: "/api/cart/abandoned" },
      },
      {
        id: "c2",
        kind: "delay",
        title: "Aguardar 15 Minutos",
        subtitle: "Timer inteligente",
        x: 280,
        y: 115,
        status: "IDLE",
        config: { tempo: "15 minutos", cancelarSeComprou: "Sim" },
      },
      {
        id: "c3",
        kind: "coupon",
        title: "Gerar Cupom 5% OFF",
        subtitle: "VOLTA5 válido 24h",
        x: 530,
        y: 115,
        status: "IDLE",
        config: { codigo: "VOLTA5", desconto: "5%", validadeHoras: "24" },
      },
      {
        id: "c4",
        kind: "whatsapp",
        title: "Disparar WhatsApp",
        subtitle: "Link carrinho + Cupom",
        x: 780,
        y: 115,
        status: "IDLE",
        config: {
          instancia: "PlayTech Recuperação",
          template: "Oi {{nome}}, reservamos seu carrinho! Use o cupom {{cupom}} nas próximas 24h.",
          delaySegundos: "0",
        },
      },
    ],
    edges: [
      { id: "ce1", from: "c1", to: "c2" },
      { id: "ce2", from: "c2", to: "c3" },
      { id: "ce3", from: "c3", to: "c4" },
    ],
  },
];

const BLOCK_CATALOG: { kind: NodeKind; title: string; subtitle: string; defaultConfig: Record<string, string> }[] = [
  {
    kind: "webhook",
    title: "Gatilho Webhook / PIX",
    subtitle: "Recebe evento externo",
    defaultConfig: { gateway: "Asaas", evento: "PAYMENT_CONFIRMED", endpoint: "/api/webhook" },
  },
  {
    kind: "nfe",
    title: "Emitir NFe SEFAZ",
    subtitle: "Certificado A1 .pfx",
    defaultConfig: { ambiente: "Homologação", serie: "1", cfop: "5102", enviarEmail: "Sim" },
  },
  {
    kind: "whatsapp",
    title: "Disparar WhatsApp",
    subtitle: "Template automático",
    defaultConfig: { instancia: "PlayTech Oficial", template: "Olá {{nome}}, atualização do pedido #{{pedido}}.", delaySegundos: "3" },
  },
  {
    kind: "truck",
    title: "Gerar Etiqueta Térmica",
    subtitle: "Correios / Melhor Envio",
    defaultConfig: { transportadora: "Correios SEDEX", formato: "Zebra 10x15 (ZPL)", impressaoAuto: "Ativada" },
  },
  {
    kind: "email",
    title: "Enviar E-mail (Resend)",
    subtitle: "Transacional / NF-e",
    defaultConfig: { remetente: "pedidos@playtechbr.com.br", assunto: "Pedido #{{pedido}} confirmado!", anexarDanfe: "Sim" },
  },
  {
    kind: "sync",
    title: "Sincronizar Estoque",
    subtitle: "Mercado Livre & Shopee",
    defaultConfig: { canais: "Mercado Livre, Shopee", travaSeguranca: "1 unidade" },
  },
  {
    kind: "ai",
    title: "Agente IA (Gemini)",
    subtitle: "Gerar texto / resposta",
    defaultConfig: { modelo: "Gemini 2.5 Flash", tom: "Profissional e persuasivo" },
  },
  {
    kind: "delay",
    title: "Aguardar (Delay)",
    subtitle: "Pausa antes da ação",
    defaultConfig: { tempo: "15 minutos", cancelarSeComprou: "Sim" },
  },
  {
    kind: "coupon",
    title: "Gerar Cupom",
    subtitle: "Desconto automático",
    defaultConfig: { codigo: "PLAY5", desconto: "5%", validadeHoras: "24" },
  },
];

function NodeIcon({ kind }: { kind: NodeKind }) {
  switch (kind) {
    case "webhook":
      return <Zap className="w-4 h-4 text-amber-400" />;
    case "nfe":
      return <FileCheck2 className="w-4 h-4 text-sky-400" />;
    case "whatsapp":
      return <MessageSquare className="w-4 h-4 text-emerald-400" />;
    case "truck":
      return <Truck className="w-4 h-4 text-orange-400" />;
    case "ai":
      return <Bot className="w-4 h-4 text-violet-400" />;
    case "email":
      return <Mail className="w-4 h-4 text-blue-400" />;
    case "delay":
      return <Clock className="w-4 h-4 text-amber-300" />;
    case "coupon":
      return <Tag className="w-4 h-4 text-rose-400" />;
    default:
      return <Share2 className="w-4 h-4 text-purple-400" />;
  }
}

export default function FlowEngineN8N() {
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [nodes, setNodes] = useState<FlowNode[]>(PRESETS[0].nodes);
  const [edges, setEdges] = useState<FlowEdge[]>(PRESETS[0].edges);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [showAddCatalog, setShowAddCatalog] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    "Flow Engine PlayTech v2.5 pronto.",
    "Arraste blocos, conecte portas (verde → amarela) ou clique em um bloco para configurar.",
  ]);
  const [running, setRunning] = useState(false);

  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const loadPreset = (preset: FlowPreset) => {
    setActivePresetId(preset.id);
    setNodes(preset.nodes.map((n) => ({ ...n, config: { ...n.config } })));
    setEdges([...preset.edges]);
    setSelectedNodeId(null);
    setConnectingFrom(null);
    setLogs((prev) => [...prev, `Fluxo carregado: ${preset.label}`]);
  };

  const handlePointerDown = (e: React.PointerEvent, node: FlowNode) => {
    if ((e.target as HTMLElement).dataset.port) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const { id, startX, startY, origX, origY } = dragRef.current;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    setNodes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, x: Math.max(8, origX + dx), y: Math.max(8, origY + dy) } : n))
    );
  };

  const handlePointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      setSelectedNodeId(dragRef.current.id);
    }
    dragRef.current = null;
  };

  const handleConnectTo = (targetId: string) => {
    if (!connectingFrom || connectingFrom === targetId) {
      setConnectingFrom(null);
      return;
    }
    const exists = edges.some((ed) => ed.from === connectingFrom && ed.to === targetId);
    if (!exists) {
      setEdges((prev) => [...prev, { id: `e-${Date.now()}`, from: connectingFrom, to: targetId }]);
      setLogs((prev) => [...prev, `Conexão criada: ${connectingFrom} → ${targetId}`]);
    }
    setConnectingFrom(null);
  };

  const handleAddFromCatalog = (tpl: (typeof BLOCK_CATALOG)[number]) => {
    const id = `n${Date.now().toString().slice(-4)}`;
    const newNode: FlowNode = {
      id,
      kind: tpl.kind,
      title: tpl.title,
      subtitle: tpl.subtitle,
      x: 120 + (nodes.length % 4) * 50,
      y: 230,
      status: "IDLE",
      config: { ...tpl.defaultConfig },
    };
    setNodes((prev) => [...prev, newNode]);
    setShowAddCatalog(false);
    setSelectedNodeId(id);
    setLogs((prev) => [...prev, `Novo bloco adicionado: ${tpl.title}`]);
  };

  const updateSelectedNode = (patch: Partial<FlowNode>) => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.map((n) => (n.id === selectedNodeId ? { ...n, ...patch } : n)));
  };

  const updateSelectedConfig = (key: string, value: string) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId ? { ...n, config: { ...n.config, [key]: value } } : n
      )
    );
  };

  const deleteSelectedNode = () => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) => prev.filter((e) => e.from !== selectedNodeId && e.to !== selectedNodeId));
    setSelectedNodeId(null);
  };

  const handleRunTest = async () => {
    if (running) return;
    setRunning(true);
    setLogs(["Iniciando execução do fluxo..."]);
    for (const node of nodes) {
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, status: "RUNNING" } : n)));
      setLogs((prev) => [...prev, `▶ Executando: ${node.title} (${Object.values(node.config)[0] || "OK"})...`]);
      await new Promise((r) => setTimeout(r, 400));
      setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, status: "SUCCESS" } : n)));
    }
    setLogs((prev) => [...prev, "✅ Fluxo concluído com sucesso!"]);
    setRunning(false);
  };

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-5 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Share2 className="w-5 h-5 text-emerald-400" />
            PlayTech Flow Engine (n8n Nativo • Automações)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Arraste os blocos, conecte as portas (verde → amarela) e clique em qualquer bloco para configurar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowAddCatalog((v) => !v)}
            className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Bloco
          </button>
          <button
            onClick={() => {
              const p = PRESETS.find((x) => x.id === activePresetId) ?? PRESETS[0];
              loadPreset(p);
            }}
            className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Resetar
          </button>
          <button
            onClick={handleRunTest}
            disabled={running}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black text-xs font-black inline-flex items-center gap-1.5 transition"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? "Executando..." : "Executar Fluxo de Teste"}
          </button>
        </div>
      </div>

      {/* Fluxos Prontos (Presets restaurados) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-zinc-400 mr-1">Fluxos Prontos:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => loadPreset(preset)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
              activePresetId === preset.id
                ? "bg-amber-500 text-black border-amber-400 shadow-sm"
                : "bg-black/40 text-zinc-300 border-white/10 hover:border-white/25"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Catálogo n8n para Novo Bloco */}
      {showAddCatalog && (
        <div className="p-4 rounded-2xl bg-black/50 border border-blue-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">Escolha a ação do Novo Bloco (estilo n8n)</span>
            <button onClick={() => setShowAddCatalog(false)} className="text-zinc-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {BLOCK_CATALOG.map((item) => (
              <button
                key={item.kind}
                onClick={() => handleAddFromCatalog(item)}
                className="p-3 rounded-xl bg-[#141722] border border-white/10 hover:border-blue-500/50 text-left space-y-1 transition"
              >
                <div className="flex items-center gap-2">
                  <NodeIcon kind={item.kind} />
                  <span className="text-[11px] font-bold text-white truncate">{item.title}</span>
                </div>
                <div className="text-[10px] text-zinc-400 truncate">{item.subtitle}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Canvas + Painel Lateral de Configuração do Bloco */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`${selectedNode ? "lg:col-span-8" : "lg:col-span-12"} relative w-full h-[380px] rounded-2xl bg-[#090B10] border border-white/10 overflow-auto select-none`}
          style={{
            backgroundImage: "radial-gradient(rgba(148,163,184,0.2) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          {/* SVG Edges */}
          <svg className="absolute inset-0 w-[1200px] h-full pointer-events-none">
            {edges.map((edge) => {
              const fromNode = nodes.find((n) => n.id === edge.from);
              const toNode = nodes.find((n) => n.id === edge.to);
              if (!fromNode || !toNode) return null;

              const x1 = fromNode.x + 210;
              const y1 = fromNode.y + 42;
              const x2 = toNode.x;
              const y2 = toNode.y + 42;
              const cx = (x1 + x2) / 2;

              return (
                <path
                  key={edge.id}
                  d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2"
                  strokeOpacity="0.65"
                />
              );
            })}
          </svg>

          {/* Draggable Nodes */}
          {nodes.map((node) => (
            <div
              key={node.id}
              onPointerDown={(e) => handlePointerDown(e, node)}
              style={{ left: node.x, top: node.y }}
              className={`absolute w-[210px] rounded-2xl bg-[#141722] border p-3.5 cursor-grab active:cursor-grabbing shadow-xl transition-colors ${
                selectedNodeId === node.id
                  ? "border-blue-500 ring-2 ring-blue-500/30"
                  : "border-white/15 hover:border-emerald-400/50"
              }`}
            >
              {/* Input Port (Amarela) */}
              <button
                data-port="in"
                title="Conectar aqui (Entrada)"
                onClick={() => handleConnectTo(node.id)}
                className={`w-3.5 h-3.5 rounded-full absolute -left-1.5 top-1/2 -translate-y-1/2 border border-black transition ${
                  connectingFrom && connectingFrom !== node.id
                    ? "bg-amber-300 scale-125 ring-2 ring-amber-400/50"
                    : "bg-amber-400"
                }`}
              />

              {/* Output Port (Verde) */}
              <button
                data-port="out"
                title="Clique para ligar a outro bloco (Saída)"
                onClick={() => setConnectingFrom(connectingFrom === node.id ? null : node.id)}
                className={`w-3.5 h-3.5 rounded-full absolute -right-1.5 top-1/2 -translate-y-1/2 border border-black transition ${
                  connectingFrom === node.id
                    ? "bg-emerald-300 scale-125 ring-2 ring-emerald-400/50"
                    : "bg-emerald-400"
                }`}
              />

              <div className="flex items-center justify-between mb-2">
                <div className="p-1.5 rounded-lg bg-white/5">
                  <NodeIcon kind={node.kind} />
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                      node.status === "SUCCESS"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : node.status === "RUNNING"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
              </div>
              <div className="text-xs font-bold text-white truncate">{node.title}</div>
              <div className="text-[10px] text-zinc-400 truncate mt-0.5">{node.subtitle}</div>
            </div>
          ))}
        </div>

        {/* Painel de Configurações do Bloco Selecionado */}
        {selectedNode && (
          <div className="lg:col-span-4 rounded-2xl bg-black/50 border border-white/10 p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold text-white">Configurar Bloco</span>
                </div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="text-zinc-400 hover:text-white"
                  title="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Nome da Ação</label>
                <input
                  value={selectedNode.title}
                  onChange={(e) => updateSelectedNode({ title: e.target.value })}
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-zinc-400">Descrição Curta</label>
                <input
                  value={selectedNode.subtitle}
                  onChange={(e) => updateSelectedNode({ subtitle: e.target.value })}
                  className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="space-y-2 pt-1">
                <div className="text-[10px] font-bold uppercase text-blue-400">Parâmetros da Ação</div>
                {Object.entries(selectedNode.config).map(([key, val]) => (
                  <div key={key} className="space-y-1">
                    <label className="text-[10px] font-semibold text-zinc-400 capitalize">{key}</label>
                    {val.length > 45 ? (
                      <textarea
                        rows={3}
                        value={val}
                        onChange={(e) => updateSelectedConfig(key, e.target.value)}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    ) : (
                      <input
                        value={val}
                        onChange={(e) => updateSelectedConfig(key, e.target.value)}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                onClick={deleteSelectedNode}
                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 transition"
              >
                <Trash2 className="w-3.5 h-3.5" /> Excluir Bloco
              </button>
              <button
                onClick={() => {
                  setLogs((prev) => [...prev, `⚙ Configuração salva: ${selectedNode.title}`]);
                  setSelectedNodeId(null);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-black transition"
              >
                Salvar Bloco
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Console */}
      <div className="rounded-xl bg-black/60 border border-white/10 p-3 font-mono text-[11px] text-zinc-300 space-y-1 max-h-32 overflow-y-auto">
        {logs.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
}
