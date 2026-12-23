"use client";

import React, { useMemo, useState } from "react";
import {
  Boxes,
  Plus,
  Search,
  Sparkles,
  Download,
  Edit3,
  Trash2,
  Copy,
  Globe,
  Tag,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  SlidersHorizontal,
} from "lucide-react";
import { Product } from "@/types";
import { useStore } from "@/store/useStore";
import ProductCreatorModal from "./ProductCreatorModal";

type QuickFilter = "all" | "with_photo" | "no_photo" | "low_stock" | "seo_ok" | "hero";

function computeSeoScore(p: Product): number {
  let score = 0;
  if (p.storefrontTitle && p.storefrontTitle.length >= 18) score += 25;
  if (p.slug && p.slug.length >= 6) score += 15;
  if (p.imageUrl && (p.imageUrl.startsWith("http") || p.imageUrl.startsWith("data:") || p.imageUrl.startsWith("/")))
    score += 20;
  if (p.seoTitle || p.shortHeadline) score += 20;
  if (p.seoDescription || (p.descriptionHtml && p.descriptionHtml.length > 40)) score += 20;
  return score;
}

function deriveTags(p: Product): string[] {
  if (p.tags && p.tags.length > 0) return p.tags;
  const auto: string[] = [];
  const t = (p.storefrontTitle || "").toLowerCase();
  if (t.includes("bluetooth")) auto.push("Bluetooth");
  if (t.includes("4k")) auto.push("4K");
  if (t.includes("rgb") || t.includes("led")) auto.push("LED RGB");
  if (t.includes("sem fio") || t.includes("wireless")) auto.push("Sem Fio");
  if (t.includes("smart")) auto.push("Smart");
  if (p.category) auto.push(p.category.split("&")[0].trim());
  return auto.slice(0, 3);
}

interface CatalogManagerPanelProps {
  onOptimizeAi: (product: Product) => void;
}

export default function CatalogManagerPanel({ onOptimizeAi }: CatalogManagerPanelProps) {
  const { products, addProduct, updateProduct, deleteProduct } = useStore();

  const [query, setQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("all");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [sortBy, setSortBy] = useState<"default" | "price_asc" | "price_desc" | "stock_asc" | "seo_desc">("default");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [products]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      deriveTags(p).forEach((t) => set.add(t));
    });
    return Array.from(set).sort();
  }, [products]);

  const stats = useMemo(() => {
    const total = products.length;
    const withPhoto = products.filter(
      (p) => p.imageUrl && (p.imageUrl.startsWith("http") || p.imageUrl.startsWith("data:") || p.imageUrl.startsWith("/"))
    ).length;
    const published = products.filter((p) => p.isPublished !== false).length;
    const seoOk = products.filter((p) => computeSeoScore(p) >= 60).length;
    return { total, withPhoto, published, seoOk };
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = products.filter((p) => {
      const pTags = deriveTags(p);
      const hasPhoto = Boolean(
        p.imageUrl && (p.imageUrl.startsWith("http") || p.imageUrl.startsWith("data:") || p.imageUrl.startsWith("/"))
      );
      const seoScore = computeSeoScore(p);

      if (quickFilter === "with_photo" && !hasPhoto) return false;
      if (quickFilter === "no_photo" && hasPhoto) return false;
      if (quickFilter === "low_stock" && Number(p.stock ?? 0) > 5) return false;
      if (quickFilter === "seo_ok" && seoScore < 60) return false;
      if (quickFilter === "hero" && !p.isHero) return false;

      if (selectedCategory !== "ALL" && p.category !== selectedCategory) return false;
      if (selectedTag !== "ALL" && !pTags.includes(selectedTag)) return false;

      if (q) {
        const match =
          p.storefrontTitle.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category || "").toLowerCase().includes(q) ||
          pTags.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });

    if (sortBy === "price_asc") list = [...list].sort((a, b) => a.baseSalePrice - b.baseSalePrice);
    if (sortBy === "price_desc") list = [...list].sort((a, b) => b.baseSalePrice - a.baseSalePrice);
    if (sortBy === "stock_asc") list = [...list].sort((a, b) => (a.stock || 0) - (b.stock || 0));
    if (sortBy === "seo_desc") list = [...list].sort((a, b) => computeSeoScore(b) - computeSeoScore(a));

    return list;
  }, [products, query, quickFilter, selectedCategory, selectedTag, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSelectAllPage = () => {
    const pageIds = paginated.map((p) => p.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleBulkDelete = () => {
    selectedIds.forEach((id) => deleteProduct(id));
    showToast(`${selectedIds.length} produto(s) removido(s).`);
    setSelectedIds([]);
  };

  const handleDuplicate = (p: Product) => {
    const copy: Product = {
      ...p,
      id: `pt-copy-${Date.now()}`,
      sku: `${p.sku}-COPY`,
      storefrontTitle: `${p.storefrontTitle} (Cópia)`,
      slug: `${p.slug}-copia-${Date.now().toString().slice(-3)}`,
    };
    addProduct(copy);
    showToast(`Produto duplicado: ${copy.sku}`);
  };

  const handleExportCsv = () => {
    const headers = ["SKU", "Titulo", "Categoria", "Tags", "Preco", "Estoque", "SEO Score"];
    const rows = filtered.map((p) => [
      p.sku,
      `"${(p.storefrontTitle || "").replace(/"/g, '""')}"`,
      `"${p.category || ""}"`,
      `"${deriveTags(p).join(", ")}"`,
      p.baseSalePrice.toFixed(2),
      String(p.stock ?? 0),
      `${computeSeoScore(p)}%`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `playtech-produtos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F0F12] text-white px-4 py-2.5 rounded-[12px] shadow-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
          {toastMsg}
        </div>
      )}

      {/* Header + CTA Principal */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="admin-heading-font text-[24px] font-bold tracking-[-0.02em] text-[#111113] flex items-center gap-2.5">
            Catálogo de Produtos &amp; SEO
          </h1>
          <p className="text-[12.5px] text-[#5F5E5B] mt-0.5">
            Cadastre buscando na internet com carimbo automático da logo, organize por categorias, tags e otimize SEO.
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
            onClick={() => {
              setEditingProduct(null);
              setCreatorOpen(true);
            }}
            className="inline-flex items-center gap-2 bg-[#0F0F12] hover:bg-[#222228] text-white rounded-[12px] px-4 py-2 text-[12.5px] font-semibold shadow-sm transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Produto (Busca Web + Logo)
          </button>
        </div>
      </div>

      {/* Faixa de KPIs do Catálogo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Total de SKUs</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#111113]">{stats.total}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Publicados na Vitrine</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#15803D]">{stats.published}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">Com Foto Vinculada</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#2563EB]">{stats.withPhoto}</div>
        </div>
        <div className="admin-morphism-card p-4 space-y-1">
          <div className="text-[12px] text-[#5F5E5B] font-medium">SEO Otimizado (≥60%)</div>
          <div className="admin-heading-font text-[24px] font-bold text-[#7C3AED]">{stats.seoOk}</div>
        </div>
      </div>

      {/* Card Principal da Tabela */}
      <div className="admin-morphism-card p-5 space-y-4">
        {/* Linha de Pills Rápidos + Filtros Dropdown + Busca */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-1 bg-[#F9F8F5] border border-[#E8E4DC] rounded-[12px] p-1 w-fit">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "with_photo", label: "Com foto" },
                { id: "no_photo", label: "Sem foto" },
                { id: "low_stock", label: "Estoque baixo" },
                { id: "seo_ok", label: "SEO OK" },
                { id: "hero", label: "Destaques" },
              ] as { id: QuickFilter; label: string }[]
            ).map((pill) => {
              const active = quickFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => {
                    setQuickFilter(pill.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-[9px] text-[12px] font-semibold transition ${
                    active
                      ? "bg-[#0F0F12] text-white shadow-xs"
                      : "text-[#5F5E5B] hover:text-[#111113]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Filtros Dropdown + Busca */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[12px] font-medium text-[#111113] outline-none"
            >
              <option value="ALL">Todas categorias</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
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
              <option value="ALL">Todas tags</option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[12px] font-medium text-[#111113] outline-none"
            >
              <option value="default">Ordenar: Padrão</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              <option value="stock_asc">Menor estoque</option>
              <option value="seo_desc">Melhor SEO</option>
            </select>

            <div className="relative min-w-[210px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-[#8E8C87] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar produto, SKU ou tag..."
                className="w-full bg-white border border-[#E8E4DC] rounded-[11px] pl-8 pr-3 py-2 text-[12px] text-[#111113] outline-none focus:border-[#7C3AED]"
              />
            </div>
          </div>
        </div>

        {/* Barra de Ação em Massa */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-[12px] bg-[#F3E8FF] border border-[#E9D5FF] text-xs">
            <span className="font-semibold text-[#6D28D9]">
              {selectedIds.length} produto(s) selecionado(s)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  selectedIds.forEach((id) => updateProduct(id, { isPublished: true }));
                  showToast("Produtos publicados na vitrine.");
                  setSelectedIds([]);
                }}
                className="px-3 py-1 rounded-[8px] bg-white text-[#111113] font-semibold border border-[#E8E4DC]"
              >
                Publicar
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1 rounded-[8px] bg-[#FEE2E2] text-[#DC2626] font-semibold"
              >
                Excluir selecionados
              </button>
            </div>
          </div>
        )}

        {/* Tabela Completa */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F9F8F5] text-[#8E8C87] font-semibold">
                <th className="py-2.5 px-3 rounded-l-[10px] w-9">
                  <input
                    type="checkbox"
                    checked={
                      paginated.length > 0 &&
                      paginated.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={toggleSelectAllPage}
                    className="rounded accent-[#7C3AED]"
                  />
                </th>
                <th className="py-2.5 px-3">Produto</th>
                <th className="py-2.5 px-3">Categoria &amp; Tags</th>
                <th className="py-2.5 px-3">SEO</th>
                <th className="py-2.5 px-3">Preço / Estoque</th>
                <th className="py-2.5 px-3 text-center">Vitrine</th>
                <th className="py-2.5 px-3 rounded-r-[10px] text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F0EDE7]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#8E8C87] text-xs">
                    Nenhum produto encontrado com esses filtros.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => {
                  const pTags = deriveTags(p);
                  const seo = computeSeoScore(p);
                  const isPub = p.isPublished !== false;
                  const checked = selectedIds.includes(p.id);

                  return (
                    <tr key={p.id} className="hover:bg-[#F9F8F5]/80 transition">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              checked ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                            )
                          }
                          className="rounded accent-[#7C3AED]"
                        />
                      </td>

                      {/* Produto + Thumbnail */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 min-w-[230px]">
                          <div className="w-11 h-11 rounded-[10px] bg-[#F5F3EE] border border-[#E8E4DC] overflow-hidden shrink-0 flex items-center justify-center">
                            {p.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.storefrontTitle}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-[#8E8C87]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111113] truncate max-w-[260px]">
                              {p.storefrontTitle}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[#8E8C87] mt-0.5">
                              <span className="font-mono text-[#7C3AED] font-semibold">
                                {p.sku}
                              </span>
                              {p.isHero && (
                                <span className="bg-[#FEF3C7] text-[#B45309] px-1.5 py-0.2 rounded-md text-[10px] font-semibold">
                                  Destaque
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Categoria & Tags */}
                      <td className="py-3 px-3">
                        <div className="space-y-1">
                          <span className="inline-block text-[11px] font-semibold text-[#111113] bg-[#F5F3EE] border border-[#E8E4DC] px-2 py-0.5 rounded-[7px]">
                            {p.category || "Eletrônicos"}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {pTags.map((t) => (
                              <button
                                key={t}
                                onClick={() => {
                                  setSelectedTag(t);
                                  setPage(1);
                                }}
                                className="text-[10.5px] font-medium text-[#7C3AED] bg-[#F3E8FF] hover:bg-[#EDE9FE] px-1.5 py-0.5 rounded-md transition"
                              >
                                #{t}
                              </button>
                            ))}
                          </div>
                        </div>
                      </td>

                      {/* SEO Score */}
                      <td className="py-3 px-3 min-w-[110px]">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-semibold ${
                                seo >= 80
                                  ? "text-[#15803D]"
                                  : seo >= 60
                                  ? "text-[#B45309]"
                                  : "text-[#DC2626]"
                              }`}
                            >
                              {seo >= 80 ? "SEO Ótimo" : seo >= 60 ? "SEO Bom" : "Melhorar"}
                            </span>
                            <span className="text-[#8E8C87] font-mono">{seo}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#F0EDE7] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                seo >= 80
                                  ? "bg-[#22C55E]"
                                  : seo >= 60
                                  ? "bg-[#F59E0B]"
                                  : "bg-[#EF4444]"
                              }`}
                              style={{ width: `${seo}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Preço & Estoque */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-[#15803D] tabular-nums">
                          R$ {p.baseSalePrice.toFixed(2).replace(".", ",")}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            (p.stock || 0) <= 5 ? "text-[#DC2626]" : "text-[#8E8C87]"
                          }`}
                        >
                          {p.stock ?? 0} un. em estoque
                        </div>
                      </td>

                      {/* Toggle Vitrine */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            updateProduct(p.id, { isPublished: !isPub });
                            showToast(
                              !isPub ? "Produto publicado na vitrine" : "Produto pausado da vitrine"
                            );
                          }}
                          title={isPub ? "Ativo na vitrine" : "Pausado"}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                            isPub ? "bg-[#0F0F12]" : "bg-[#D4D0C8]"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                              isPub ? "translate-x-4.5" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </td>

                      {/* Ações */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setCreatorOpen(true);
                            }}
                            title="Editar produto, Tags e SEO"
                            className="p-1.5 rounded-[8px] hover:bg-[#F5F3EE] text-[#5F5E5B] hover:text-[#111113] transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onOptimizeAi(p)}
                            title="Otimizar título com IA"
                            className="inline-flex items-center gap-1 bg-[#F3E8FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white px-2.5 py-1 rounded-[8px] text-[11px] font-semibold transition"
                          >
                            <Sparkles className="w-3 h-3" />
                            IA
                          </button>

                          <button
                            onClick={() => handleDuplicate(p)}
                            title="Duplicar produto"
                            className="p-1.5 rounded-[8px] hover:bg-[#F5F3EE] text-[#5F5E5B] hover:text-[#111113] transition"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              deleteProduct(p.id);
                              showToast(`Produto ${p.sku} excluído.`);
                            }}
                            title="Excluir produto"
                            className="p-1.5 rounded-[8px] hover:bg-[#FEE2E2] text-[#8E8C87] hover:text-[#DC2626] transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {/* Rodapé com Paginação */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#F0EDE7] text-xs text-[#5F5E5B]">
          <div>
            Mostrando{" "}
            <strong className="text-[#111113]">
              {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filtered.length)}
            </strong>{" "}
            de <strong className="text-[#111113]">{filtered.length}</strong> produtos
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>Por página:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-white border border-[#E8E4DC] rounded-[8px] px-2 py-1 text-xs font-semibold text-[#111113]"
              >
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={50}>50</option>
              </select>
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
      </div>

      {/* Modal Estúdio de Cadastro / Edição com Busca Web + Logo */}
      {creatorOpen && (
        <ProductCreatorModal
          initialProduct={editingProduct}
          onClose={() => {
            setCreatorOpen(false);
            setEditingProduct(null);
          }}
          onSaved={(prod) =>
            showToast(
              editingProduct
                ? `Produto "${prod.storefrontTitle}" atualizado!`
                : `Produto "${prod.storefrontTitle}" publicado na loja!`
            )
          }
        />
      )}
    </div>
  );
}
