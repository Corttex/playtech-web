"use client";

import React, { useState } from "react";
import { Users, Search } from "lucide-react";
import importedCustomers from "@/data/imported-customers.json";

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
}

export default function CustomersListPanel() {
  const [query, setQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>((importedCustomers as Customer[]) || []);

  React.useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && Array.isArray(d.customers) && d.customers.length > 0) {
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
              customerSince: c.createdAt ? new Date(c.createdAt).toLocaleDateString("pt-BR") : "",
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const filtered = customers.filter((c) => {
    const q = query.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.document.includes(q)
    );
  });

  return (
    <div className="bg-[#12131A] border border-white/10 rounded-2xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-sky-400" />
            Clientes Importados ({customers.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Base migrada do site antigo / Bling (contatos.csv) sem duplicidades.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar nome, CPF ou e-mail..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-zinc-400">
              <th className="py-2 pr-4">Nome</th>
              <th className="py-2 pr-4">CPF / CNPJ</th>
              <th className="py-2 pr-4">E-mail</th>
              <th className="py-2 pr-4">Telefone</th>
              <th className="py-2 pr-4">Cidade/UF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-zinc-300">
            {filtered.map((c) => (
              <tr key={c.id} className="hover:bg-white/5">
                <td className="py-2.5 pr-4 font-semibold text-white">{c.name}</td>
                <td className="py-2.5 pr-4 font-mono">{c.document || "—"}</td>
                <td className="py-2.5 pr-4">{c.email || "—"}</td>
                <td className="py-2.5 pr-4">{c.phone || "—"}</td>
                <td className="py-2.5 pr-4">
                  {c.address?.city ? `${c.address.city}/${c.address.state}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
