"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  Users,
  Search,
  Plus,
  Download,
  MessageCircle,
  Mail,
  MapPin,
  Tag,
  X,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  Loader2,
} from "lucide-react";

interface Customer {
  id: string;
  name: string;
  document: string;
  personType: string;
  email: string;
  phone: string;
  address: {
    city: string;
    state: string;
  };
  customerSince: string;
  tags?: string[];
}

type QuickCustomerFilter = "all" | "pf" | "pj" | "whatsapp" | "vip";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function cleanPhone(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

export default function CustomersListPanel() {
  const [query, setQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickCustomerFilter>("all");
  const [selectedUf, setSelectedUf] = useState("ALL");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Form Novo Cliente
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newDoc, setNewDoc] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newState, setNewState] = useState("SP");
  const [newPersonType, setNewPersonType] = useState("Pessoa Física");
  const [newTag, setNewTag] = useState("VIP");

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    setIsLoading(true);
    fetch("/api/customers")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.customers)) {
          setCustomers(
            d.customers.map((c: any) => ({
              id: c.id,
              name: c.name,
              document: c.document || "",
              personType: c.personType || "Pessoa Física",
              email: c.email || "",
              phone: c.phone || "",
              address: {
                city: c.addressJson?.city || "",
                state: c.addressJson?.state || "",
              },
              customerSince: c.createdAt
                ? new Date(c.createdAt).toLocaleDateString("pt-BR")
                : "",
              tags: [],
            }))
          );
        } else {
          setCustomers([]);
        }
      })
      .catch(() => setCustomers([]))
      .finally(() => setIsLoading(false));
  }, []);

  const states = useMemo(() => {
    const s = new Set<string>();
    customers.forEach((c) => {
      if (c.address?.state) s.add(c.address.state.toUpperCase());
    });
    return Array.from(s).sort();
  }, [customers]);

  const allTags = useMemo(() => {
    const s = new Set<string>(["VIP", "Base CRM", "Bling", "Recorrente", "Loja Web"]);
    customers.forEach((c) => (c.tags || []).forEach((t) => s.add(t)));
    return Array.from(s);
  }, [customers]);

  const stats = useMemo(() => {
    const total = customers.length;
    const withWhatsapp = customers.filter((c) => cleanPhone(c.phone).length >= 12).length;
    const statesCount = states.length;
    const vipCount = customers.filter((c) => (c.tags || []).includes("VIP")).length;
    return { total, withWhatsapp, statesCount, vipCount };
  }, [customers, states]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (quickFilter === "pf" && !c.personType.toLowerCase().includes("física")) return false;
      if (quickFilter === "pj" && !c.personType.toLowerCase().includes("jurídica")) return false;
      if (quickFilter === "whatsapp" && cleanPhone(c.phone).length < 12) return false;
      if (quickFilter === "vip" && !(c.tags || []).includes("VIP")) return false;

      if (selectedUf !== "ALL" && (c.address?.state || "").toUpperCase() !== selectedUf)
        return false;
      if (selectedTag !== "ALL" && !(c.tags || []).includes(selectedTag)) return false;

      if (q) {
        const match =
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.document.includes(q) ||
          (c.phone || "").includes(q) ||
          (c.address?.city || "").toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [customers, query, quickFilter, selectedUf, selectedTag]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleVipTag = (id: string) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const curr = c.tags || [];
        const hasVip = curr.includes("VIP");
        return {
          ...c,
          tags: hasVip ? curr.filter((t) => t !== "VIP") : ["VIP", ...curr],
        };
      })
    );
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const created: Customer = {
      id: `cust-${Date.now()}`,
      name: newName.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim(),
      document: newDoc.trim(),
      personType: newPersonType,
      address: { city: newCity.trim(), state: newState.trim().toUpperCase() },
      customerSince: new Date().toLocaleDateString("pt-BR"),
      tags: [newTag],
    };

    setCustomers((prev) => [created, ...prev]);

    // Tenta persistir também na API de clientes caso PostgreSQL esteja ativo
    if (created.email) {
      fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          name: created.name,
          email: created.email,
          phone: created.phone,
          document: created.document,
          password: `PlayTech@${Date.now().toString().slice(-4)}`,
          address: created.address,
        }),
      }).catch(() => {});
    }

    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setNewDoc("");
    setNewCity("");
    setCreateOpen(false);
    showToast(`Cliente "${created.name}" adicionado à base!`);
  };

  const handleExportCsv = () => {
    const headers = ["Nome", "Tipo", "CPF/CNPJ", "Email", "Telefone", "Cidade", "UF", "Tags"];
    const rows = filtered.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.personType,
      c.document,
      c.email,
      c.phone,
      `"${c.address?.city || ""}"`,
      c.address?.state || "",
      `"${(c.tags || []).join(", ")}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playtech-clientes-${new Date().toISOString().slice(0, 10)}.csv`;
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
            Gestão de Clientes &amp; CRM
          </h1>
          <p className="text-[12.5px] text-[#5F5E5B] mt-0.5">
            Filtre por estado, tags CRM, dispare contato direto no WhatsApp e cadastre novos clientes.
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
            <UserPlus className="w-4 h-4" />
            Novo Cliente
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Total na Base</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#111113]">
            {stats.total}
          </div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Com WhatsApp</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#15803D]">
            {stats.withWhatsapp}
          </div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Clientes VIP</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#7C3AED]">
            {stats.vipCount}
          </div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Estados Atendidos</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#2563EB]">
            {stats.statesCount} UFs
          </div>
        </div>
      </div>

      {/* Card Principal */}
      <div className="admin-morphism-card p-5 space-y-4">
        {/* Filtros */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-[#F9F8F5] border border-[#E8E4DC] rounded-[12px] p-1 w-fit">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "vip", label: "VIP" },
                { id: "whatsapp", label: "Com WhatsApp" },
                { id: "pf", label: "Pessoa Física" },
                { id: "pj", label: "Pessoa Jurídica" },
              ] as { id: QuickCustomerFilter; label: string }[]
            ).map((pill) => (
              <button
                key={pill.id}
                onClick={() => {
                  setQuickFilter(pill.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold transition ${
                  quickFilter === pill.id
                    ? "bg-[#0F0F12] text-white shadow-xs"
                    : "text-[#5F5E5B] hover:text-[#111113]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedUf}
              onChange={(e) => {
                setSelectedUf(e.target.value);
                setPage(1);
              }}
              className="bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[12px] font-medium text-[#111113] outline-none"
            >
              <option value="ALL">Todos estados (UF)</option>
              {states.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>

            <select
              value={selectedTag}
              onChange={(e) => {
                setSelectedTag(e.target.value);
                setPage(1);
              }}
              className="bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[12px] font-medium text-[#111113] outline-none"
            >
              <option value="ALL">Todas tags CRM</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>

            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-[#8E8C87] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar nome, CPF, e-mail ou cidade..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full bg-white border border-[#E8E4DC] rounded-[11px] pl-8 pr-3 py-2 text-[12px] text-[#111113] outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>
        </div>

        {/* Tabela */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F9F8F5] text-[#8E8C87] font-semibold">
                <th className="py-2.5 px-3 rounded-l-[10px]">Cliente</th>
                <th className="py-2.5 px-3">CPF / CNPJ</th>
                <th className="py-2.5 px-3">Contato</th>
                <th className="py-2.5 px-3">Cidade / UF</th>
                <th className="py-2.5 px-3">Tags CRM</th>
                <th className="py-2.5 px-3 rounded-r-[10px] text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE7]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#8E8C87] text-xs">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
                      Carregando clientes do banco de dados...
                    </span>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#8E8C87] text-xs">
                    Nenhum cliente encontrado no banco de dados.
                  </td>
                </tr>
              ) : (
                paginated.map((c) => {
                  const waPhone = cleanPhone(c.phone);
                  const isVip = (c.tags || []).includes("VIP");

                  return (
                    <tr key={c.id} className="hover:bg-[#F9F8F5]/80 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#EDE9FE] text-[#6D28D9] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(c.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111113] truncate max-w-[200px]">
                              {c.name}
                            </div>
                            <div className="text-[11px] text-[#8E8C87]">
                              {c.personType} {c.customerSince ? `• desde ${c.customerSince}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-[12px] text-[#5F5E5B]">
                        {c.document || "—"}
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-[#111113] truncate max-w-[200px]">
                          {c.email || "—"}
                        </div>
                        <div className="text-[11px] text-[#8E8C87] font-mono">
                          {c.phone || "—"}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-[#5F5E5B]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#8E8C87]" />
                          {c.address?.city
                            ? `${c.address.city}/${c.address.state}`
                            : "—"}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {(c.tags || ["Base CRM"]).map((t) => (
                            <span
                              key={t}
                              className={`px-2 py-0.5 rounded-[7px] text-[10.5px] font-semibold ${
                                t === "VIP"
                                  ? "bg-[#FEF3C7] text-[#B45309]"
                                  : "bg-[#F3E8FF] text-[#7C3AED]"
                              }`}
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => toggleVipTag(c.id)}
                            title={isVip ? "Remover tag VIP" : "Marcar como VIP"}
                            className={`px-2 py-1 rounded-[8px] text-[11px] font-semibold border transition ${
                              isVip
                                ? "bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]"
                                : "bg-white border-[#E8E4DC] text-[#5F5E5B] hover:text-[#111113]"
                            }`}
                          >
                            <Tag className="w-3 h-3 inline mr-1" />
                            VIP
                          </button>

                          {waPhone && (
                            <a
                              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                `Olá ${c.name.split(" ")[0]}, tudo bem? Aqui é da PlayTech Brasil!`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Chamar no WhatsApp"
                              className="inline-flex items-center gap-1 bg-[#E8F8EE] hover:bg-[#16A34A] text-[#15803D] hover:text-white px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}

                          {c.email && (
                            <a
                              href={`mailto:${c.email}`}
                              title="Enviar e-mail"
                              className="p-1.5 rounded-[8px] bg-white border border-[#E8E4DC] text-[#5F5E5B] hover:text-[#111113] transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#F0EDE7] text-xs text-[#5F5E5B]">
          <div>
            Mostrando{" "}
            <strong className="text-[#111113]">
              {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)}
            </strong>{" "}
            de <strong className="text-[#111113]">{filtered.length}</strong> clientes
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-[8px] bg-white border border-[#E8E4DC] disabled:opacity-40 hover:bg-[#F9F8F5]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 py-1 rounded-[8px] bg-[#0F0F12] text-white font-semibold">
              {safePage} / {totalPages}
            </span>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-[8px] bg-white border border-[#E8E4DC] disabled:opacity-40 hover:bg-[#F9F8F5]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Novo Cliente */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <form
            onSubmit={handleCreateCustomer}
            className="admin-morphism-card w-full max-w-lg p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E8E4DC] pb-3">
              <h3 className="admin-heading-font text-base font-bold text-[#111113] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7C3AED]" />
                Cadastrar Novo Cliente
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
                <label className="block text-[#5F5E5B] font-semibold mb-1">Nome completo *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ex: Maria Clara Oliveira"
                  className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">E-mail</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="cliente@email.com"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">WhatsApp / Telefone</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">CPF / CNPJ</label>
                  <input
                    type="text"
                    value={newDoc}
                    onChange={(e) => setNewDoc(e.target.value)}
                    placeholder="000.000.000-00"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 font-mono text-[#111113] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">Tag CRM</label>
                  <select
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  >
                    <option value="VIP">VIP</option>
                    <option value="Recorrente">Recorrente</option>
                    <option value="Loja Web">Loja Web</option>
                    <option value="Lead">Lead</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[#5F5E5B] font-semibold mb-1">Cidade</label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="São Paulo"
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
                Salvar Cliente
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
