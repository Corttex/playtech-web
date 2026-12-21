"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, KeyRound, Save, Store, RefreshCw, ExternalLink } from "lucide-react";

interface ChannelStatus {
  googleMerchant: { configured: boolean; autoSync: boolean; feedUrl: string };
  mercadoLivre: { configured: boolean; autoSync: boolean };
  shopee: { configured: boolean; autoSync: boolean };
  amazon: { configured: boolean; autoSync: boolean };
}

export default function MarketplacesHubPanel() {
  const [status, setStatus] = useState<ChannelStatus | null>(null);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/marketplaces", { cache: "no-store" });
      const data = await res.json();
      if (data?.ok) setStatus(data.channels);
    } catch {}
  };

  useEffect(() => {
    load();
  }, []);

  const saveGroup = async (label: string, keys: string[]) => {
    const values: Record<string, string> = {};
    for (const k of keys) {
      const v = (inputs[k] || "").trim();
      if (v) values[k] = v;
    }
    if (!Object.keys(values).length) {
      setMsg(`Preencha ao menos um campo de ${label}.`);
      return;
    }
    setSaving(label);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/env", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values }),
      });
      const data = await res.json();
      setMsg(data.message || data.error || "Salvo!");
      if (data.ok) await load();
    } finally {
      setSaving(null);
    }
  };

  const Badge = ({ ok }: { ok?: boolean }) =>
    ok ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
        <CheckCircle2 className="w-3 h-3" /> Auto-Sync Ativo
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-bold">
        <Circle className="w-3 h-3" /> Aguardando Chaves
      </span>
    );

  return (
    <div className="p-5 rounded-2xl bg-[#12131A] border border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Store className="w-4 h-4 text-sky-400" />
            Hub Omnichannel — Mercado Livre, Shopee, Amazon &amp; Merchant XML
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Salve as credenciais no banco (PostgreSQL). Quando configuradas, o endpoint <code className="text-zinc-200">POST /api/marketplaces</code> publica automaticamente em todos os canais ativos.
          </p>
        </div>
        <button
          onClick={load}
          className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs flex items-center gap-1"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Atualizar
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* Google Merchant */}
        <div className="p-4 rounded-xl bg-black/40 border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">Google Merchant Center (XML)</span>
            <Badge ok={status?.googleMerchant?.configured ?? true} />
          </div>
          <p className="text-[11px] text-zinc-400">
            Lê automaticamente do <strong>PostgreSQL (Prisma)</strong> com fallback para o catálogo JSON.
          </p>
          <a
            href="/api/feeds/google-merchant.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-semibold"
          >
            Abrir /api/feeds/google-merchant.xml <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Mercado Livre */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-amber-400" /> Mercado Livre API
            </span>
            <Badge ok={status?.mercadoLivre?.configured} />
          </div>
          <input
            placeholder="MERCADO_LIVRE_APP_ID"
            value={inputs.MERCADO_LIVRE_APP_ID || ""}
            onChange={(e) => setInputs({ ...inputs, MERCADO_LIVRE_APP_ID: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <input
            type="password"
            placeholder="MERCADO_LIVRE_ACCESS_TOKEN (APP_USR-...)"
            value={inputs.MERCADO_LIVRE_ACCESS_TOKEN || ""}
            onChange={(e) => setInputs({ ...inputs, MERCADO_LIVRE_ACCESS_TOKEN: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <button
            onClick={() =>
              saveGroup("Mercado Livre", ["MERCADO_LIVRE_APP_ID", "MERCADO_LIVRE_ACCESS_TOKEN"])
            }
            disabled={saving === "Mercado Livre"}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" /> Salvar Mercado Livre
          </button>
        </div>

        {/* Shopee */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-orange-400" /> Shopee Open Platform v2
            </span>
            <Badge ok={status?.shopee?.configured} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="SHOPEE_PARTNER_ID"
              value={inputs.SHOPEE_PARTNER_ID || ""}
              onChange={(e) => setInputs({ ...inputs, SHOPEE_PARTNER_ID: e.target.value })}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
            <input
              placeholder="SHOPEE_SHOP_ID"
              value={inputs.SHOPEE_SHOP_ID || ""}
              onChange={(e) => setInputs({ ...inputs, SHOPEE_SHOP_ID: e.target.value })}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
          </div>
          <input
            type="password"
            placeholder="SHOPEE_PARTNER_KEY"
            value={inputs.SHOPEE_PARTNER_KEY || ""}
            onChange={(e) => setInputs({ ...inputs, SHOPEE_PARTNER_KEY: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <input
            type="password"
            placeholder="SHOPEE_ACCESS_TOKEN"
            value={inputs.SHOPEE_ACCESS_TOKEN || ""}
            onChange={(e) => setInputs({ ...inputs, SHOPEE_ACCESS_TOKEN: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <button
            onClick={() =>
              saveGroup("Shopee", [
                "SHOPEE_PARTNER_ID",
                "SHOPEE_SHOP_ID",
                "SHOPEE_PARTNER_KEY",
                "SHOPEE_ACCESS_TOKEN",
              ])
            }
            disabled={saving === "Shopee"}
            className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-black font-bold flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" /> Salvar Shopee
          </button>
        </div>

        {/* Amazon */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-sky-400" /> Amazon SP-API (Brasil)
            </span>
            <Badge ok={status?.amazon?.configured} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="AMAZON_SELLER_ID"
              value={inputs.AMAZON_SELLER_ID || ""}
              onChange={(e) => setInputs({ ...inputs, AMAZON_SELLER_ID: e.target.value })}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
            <input
              placeholder="AMAZON_CLIENT_ID"
              value={inputs.AMAZON_CLIENT_ID || ""}
              onChange={(e) => setInputs({ ...inputs, AMAZON_CLIENT_ID: e.target.value })}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
            />
          </div>
          <input
            type="password"
            placeholder="AMAZON_CLIENT_SECRET"
            value={inputs.AMAZON_CLIENT_SECRET || ""}
            onChange={(e) => setInputs({ ...inputs, AMAZON_CLIENT_SECRET: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <input
            type="password"
            placeholder="AMAZON_REFRESH_TOKEN"
            value={inputs.AMAZON_REFRESH_TOKEN || ""}
            onChange={(e) => setInputs({ ...inputs, AMAZON_REFRESH_TOKEN: e.target.value })}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-white font-mono"
          />
          <button
            onClick={() =>
              saveGroup("Amazon", [
                "AMAZON_SELLER_ID",
                "AMAZON_CLIENT_ID",
                "AMAZON_CLIENT_SECRET",
                "AMAZON_REFRESH_TOKEN",
              ])
            }
            disabled={saving === "Amazon"}
            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-black font-bold flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" /> Salvar Amazon
          </button>
        </div>
      </div>
    </div>
  );
}
