"use client";

import React, { useState } from "react";
import { ShieldCheck, FileText, KeyRound, Upload, CheckCircle2, AlertTriangle, Printer, Send } from "lucide-react";

export default function NfeCertificateManager() {
  const [pfxFile, setPfxFile] = useState<File | null>(null);
  const [certPassword, setCertPassword] = useState("");
  const [uf, setUf] = useState("DF");
  const [ambiente, setAmbiente] = useState<"homologacao" | "producao">("homologacao");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleTestSefaz = async () => {
    if (!pfxFile || !certPassword) {
      setFeedback({ ok: false, text: "Selecione o arquivo .pfx/.p12 e informe a senha do certificado." });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("action", "status");
      formData.append("pfx", pfxFile);
      formData.append("password", certPassword);
      formData.append("uf", uf);
      formData.append("ambiente", ambiente);

      const res = await fetch("/api/nfe", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.ok) {
        setFeedback({ ok: true, text: `SEFAZ (${uf} - ${ambiente}) Online! Status ${data.cStat}: ${data.xMotivo}` });
      } else {
        setFeedback({ ok: false, text: data.error || `SEFAZ retornou Status ${data.cStat}: ${data.xMotivo}` });
      }
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "Erro ao consultar SEFAZ" });
    } finally {
      setLoading(false);
    }
  };

  const handleEmitSampleNfe = () => {
    setFeedback({
      ok: true,
      text: "Motor NF-e 4.00 pronto. Selecione um pedido pago na aba Pedidos para emitir e assinar com o Certificado A1.",
    });
  };

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-400" />
            Motor Fiscal Nativo & Certificado Digital A1 (Adeus Bling)
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Emita Notas Fiscais Eletrônicas (NFe 55 / NFCe 65) diretamente pelo PlayTech OS, sem intermediários.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            <ShieldCheck className="w-4 h-4" /> Certificado A1 Ativo
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 animate-in fade-in ${
            feedback.ok
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Grid de Configurações Fiscais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Card 1: Certificado A1 */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-400" /> Arquivo do Certificado
            </span>
            <span className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded">.pfx / .p12</span>
          </div>
          <label className="flex items-center justify-center gap-2 border border-dashed border-white/20 hover:border-emerald-400/50 rounded-lg py-2 px-3 cursor-pointer text-zinc-300 transition">
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span className="truncate">{pfxFile ? pfxFile.name : "Selecionar .pfx / .p12"}</span>
            <input
              type="file"
              accept=".pfx,.p12"
              className="hidden"
              onChange={(e) => setPfxFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <input
            type="password"
            placeholder="Senha do Certificado A1"
            value={certPassword}
            onChange={(e) => setCertPassword(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={uf}
              onChange={(e) => setUf(e.target.value)}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
            >
              <option value="DF">DF (SVRS)</option>
              <option value="SP">SP</option>
              <option value="GO">GO</option>
              <option value="MG">MG</option>
              <option value="RJ">RJ (SVRS)</option>
              <option value="RS">RS</option>
            </select>
            <select
              value={ambiente}
              onChange={(e) => setAmbiente(e.target.value as "homologacao" | "producao")}
              className="bg-zinc-900 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white"
            >
              <option value="homologacao">Homologação</option>
              <option value="producao">Produção</option>
            </select>
          </div>
          <button
            onClick={handleTestSefaz}
            disabled={loading}
            className="w-full bg-white/10 hover:bg-white/15 disabled:opacity-50 text-white font-bold py-2 rounded-lg text-xs transition"
          >
            {loading ? "Conectando na SEFAZ..." : "Testar Conexão SEFAZ"}
          </button>
        </div>

        {/* Card 2: Regras Tributárias */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
          <span className="font-bold text-white flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-sky-400" /> Regras Tributárias Padrão
          </span>
          <div className="space-y-1.5 text-zinc-400">
            <div className="flex justify-between">
              <span>CFOP Padrão (Estadual):</span>
              <strong className="text-white">5.102</strong>
            </div>
            <div className="flex justify-between">
              <span>CFOP Inter-estadual:</span>
              <strong className="text-white">6.102</strong>
            </div>
            <div className="flex justify-between">
              <span>Regime Tributário:</span>
              <strong className="text-white">Simples Nacional (MEI/EPP)</strong>
            </div>
          </div>
          <button
            onClick={handleEmitSampleNfe}
            className="w-full bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/30 font-bold py-2 rounded-lg text-xs transition"
          >
            Emitir NFe de Teste
          </button>
        </div>

        {/* Card 3: Expedição Térmica Zebra */}
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
          <span className="font-bold text-white flex items-center gap-1.5">
            <Printer className="w-4 h-4 text-purple-400" /> Expedição Rápida 10x15
          </span>
          <p className="text-zinc-400 text-[11px] leading-relaxed">
            Impressão combinada em 1 clique: DANFE Simplificada + Etiqueta de Envio (Correios / Melhor Envio) na mesma folha térmica.
          </p>
          <div className="pt-1">
            <span className="inline-block text-[11px] text-zinc-300 bg-zinc-800/80 px-2 py-1 rounded">
              Zebra ZD220 / Elgin L42 Pro Ready
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
