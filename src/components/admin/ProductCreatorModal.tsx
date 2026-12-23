"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Search,
  Sparkles,
  Loader2,
  CheckCircle2,
  Upload,
  Tag,
  Globe,
  SlidersHorizontal,
  Image as ImageIcon,
  Plus,
  Stamp,
  AlertCircle,
} from "lucide-react";
import { Product } from "@/types";
import { useStore } from "@/store/useStore";

const CATEGORIES = [
  "Projetores & Câmeras",
  "Áudio & Som",
  "Gaming & Retrô",
  "Smartwatches",
  "Casa & Utilidades",
  "Acessórios & Cabos",
  "Eletrônicos",
];

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

interface ProductCreatorModalProps {
  initialProduct?: Product | null;
  onClose: () => void;
  onSaved?: (product: Product) => void;
}

export default function ProductCreatorModal({
  initialProduct,
  onClose,
  onSaved,
}: ProductCreatorModalProps) {
  const { addProduct, updateProduct } = useStore();
  const isEditing = Boolean(initialProduct);

  const [lookupQuery, setLookupQuery] = useState(initialProduct?.storefrontTitle || "");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"geral" | "tags" | "seo">("geral");

  // Campos do produto
  const [sku, setSku] = useState(initialProduct?.sku || `PT-${Math.floor(10000 + Math.random() * 90000)}`);
  const [storefrontTitle, setStorefrontTitle] = useState(initialProduct?.storefrontTitle || "");
  const [invoiceTitle, setInvoiceTitle] = useState(initialProduct?.invoiceTitle || "");
  const [brand, setBrand] = useState(initialProduct?.brand || "PlayTech Select");
  const [category, setCategory] = useState(initialProduct?.category || "Eletrônicos");
  const [baseSalePrice, setBaseSalePrice] = useState(String(initialProduct?.baseSalePrice ?? 149.9));
  const [compareAtPrice, setCompareAtPrice] = useState(String(initialProduct?.compareAtPrice ?? 199.9));
  const [costPrice, setCostPrice] = useState(String(initialProduct?.costPrice ?? 79.9));
  const [stock, setStock] = useState(String(initialProduct?.stock ?? 20));
  const [shortHeadline, setShortHeadline] = useState(
    initialProduct?.shortHeadline || "Envio imediato • Garantia PlayTech • Nota Fiscal"
  );
  const [descriptionHtml, setDescriptionHtml] = useState(initialProduct?.descriptionHtml || "");

  // Tags & Vitrine
  const [tags, setTags] = useState<string[]>(
    initialProduct?.tags && initialProduct.tags.length > 0
      ? initialProduct.tags
      : ["Pronta Entrega", "Nota Fiscal"]
  );
  const [newTagInput, setNewTagInput] = useState("");
  const [isPublished, setIsPublished] = useState(initialProduct?.isPublished !== false);
  const [isHero, setIsHero] = useState(Boolean(initialProduct?.isHero));
  const [isBlackFridayDeal, setIsBlackFridayDeal] = useState(Boolean(initialProduct?.isBlackFridayDeal));

  // SEO
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription || "");
  const [seoKeywords, setSeoKeywords] = useState((initialProduct?.seoKeywords || []).join(", "));

  // Imagens + Carimbo de Logo PlayTech
  const [candidateImages, setCandidateImages] = useState<string[]>(
    initialProduct?.imageUrl ? [initialProduct.imageUrl] : []
  );
  const [selectedRawImage, setSelectedRawImage] = useState<string>(initialProduct?.imageUrl || "");
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [applyWatermark, setApplyWatermark] = useState(true);
  const [watermarkedDataUrl, setWatermarkedDataUrl] = useState<string>(initialProduct?.imageUrl || "");
  const [isComposingImage, setIsComposingImage] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compositor Canvas: desenha a foto do produto + logo PlayTech pequena no canto inferior direito
  const composeImageWithLogo = useCallback(
    async (rawSrc: string, withLogo: boolean) => {
      if (!rawSrc) {
        setWatermarkedDataUrl("");
        return;
      }

      setIsComposingImage(true);
      try {
        const loadImg = (src: string): Promise<HTMLImageElement> =>
          new Promise((resolve, reject) => {
            const img = new window.Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = (e) => reject(e);
            img.src = src;
          });

        const proxiedSrc =
          rawSrc.startsWith("data:") || rawSrc.startsWith("/")
            ? rawSrc
            : `/api/admin/image-proxy?url=${encodeURIComponent(rawSrc)}`;

        const productImg = await loadImg(proxiedSrc);
        const canvas = canvasRef.current || document.createElement("canvas");
        const size = 800;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Fundo branco editorial limpo
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, size, size);

        // Desenha a foto do produto centralizada mantendo proporção (contain com respiro)
        const pad = 28;
        const maxW = size - pad * 2;
        const maxH = size - pad * 2;
        const scale = Math.min(maxW / productImg.width, maxH / productImg.height);
        const drawW = productImg.width * scale;
        const drawH = productImg.height * scale;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.drawImage(productImg, dx, dy, drawW, drawH);

        // Carimbo da Logo PlayTech pequena no canto inferior direito
        if (withLogo) {
          try {
            const logoImg = await loadImg("/logo-playtech-dark.png");
            const logoTargetW = Math.round(size * 0.175); // ~140px discreta
            const logoAspect = logoImg.height / logoImg.width;
            const logoTargetH = Math.round(logoTargetW * logoAspect);
            const margin = 22;
            const badgePadX = 12;
            const badgePadY = 7;

            const boxW = logoTargetW + badgePadX * 2;
            const boxH = logoTargetH + badgePadY * 2;
            const boxX = size - boxW - margin;
            const boxY = size - boxH - margin;

            // Pill branca translúcida sutil atrás da logo para garantir leitura em qualquer foto
            ctx.save();
            ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
            ctx.shadowColor = "rgba(17, 17, 19, 0.14)";
            ctx.shadowBlur = 12;
            ctx.shadowOffsetY = 3;
            ctx.beginPath();
            ctx.roundRect(boxX, boxY, boxW, boxH, 12);
            ctx.fill();
            ctx.restore();

            // Borda fina
            ctx.strokeStyle = "rgba(232, 228, 220, 0.9)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(boxX, boxY, boxW, boxH, 12);
            ctx.stroke();

            // Logo PlayTech nítida
            ctx.drawImage(
              logoImg,
              boxX + badgePadX,
              boxY + badgePadY,
              logoTargetW,
              logoTargetH
            );
          } catch {
            // Se falhar logo, segue apenas com a foto
          }
        }

        const out = canvas.toDataURL("image/jpeg", 0.9);
        setWatermarkedDataUrl(out);
      } catch {
        // Fallback: usa URL original caso proxy falhe
        setWatermarkedDataUrl(rawSrc);
      } finally {
        setIsComposingImage(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedRawImage) {
      composeImageWithLogo(selectedRawImage, applyWatermark);
    }
  }, [selectedRawImage, applyWatermark, composeImageWithLogo]);

  // Busca automática na Internet apenas pelo nome
  const handleWebLookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = lookupQuery.trim();
    if (!q) return;

    setIsLookingUp(true);
    setLookupError(null);
    setLookupStatus("Buscando especificações, preço e fotos na internet...");

    try {
      const res = await fetch("/api/admin/product-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || "Não foi possível buscar este produto.");
      }

      const d = json.data;
      if (!isEditing) setSku(d.sku);
      setStorefrontTitle(d.storefrontTitle);
      setInvoiceTitle(d.invoiceTitle);
      setBrand(d.brand);
      setCategory(d.category);
      setBaseSalePrice(String(d.baseSalePrice));
      setCompareAtPrice(String(d.compareAtPrice));
      setCostPrice(String(d.costPrice));
      setStock(String(d.stock));
      setShortHeadline(d.shortHeadline);
      setDescriptionHtml(d.descriptionHtml);
      setTags(d.tags || []);
      setSlug(d.slug);
      setSeoTitle(d.seoTitle);
      setSeoDescription(d.seoDescription);
      setSeoKeywords((d.seoKeywords || []).join(", "));

      if (Array.isArray(d.images) && d.images.length > 0) {
        setCandidateImages(d.images);
        setSelectedRawImage(d.images[0]);
      }

      setLookupStatus(
        `Dados e ${d.images?.length || 1} foto(s) puxados da internet! Logo PlayTech aplicada automaticamente.`
      );
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Erro ao consultar internet");
      setLookupStatus(null);
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (dataUrl) {
        setCandidateImages((prev) => [dataUrl, ...prev]);
        setSelectedRawImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddTag = () => {
    const clean = newTagInput.trim();
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setNewTagInput("");
  };

  const handleSave = () => {
    const cleanTitle = storefrontTitle.trim() || lookupQuery.trim();
    if (!cleanTitle) {
      setLookupError("Informe pelo menos o nome do produto antes de publicar.");
      return;
    }

    const priceNum = Math.max(1, parseFloat(baseSalePrice.replace(",", ".")) || 99.9);
    const compareNum = Math.max(
      priceNum,
      parseFloat(compareAtPrice.replace(",", ".")) || Number((priceNum * 1.25).toFixed(2))
    );
    const costNum = Math.max(0, parseFloat(costPrice.replace(",", ".")) || Number((priceNum * 0.5).toFixed(2)));
    const stockNum = Math.max(0, parseInt(stock, 10) || 0);
    const finalSlug = slug.trim() || slugify(cleanTitle);

    const payload: Product = {
      ...(initialProduct || {}),
      id: initialProduct?.id || `pt-custom-${Date.now()}`,
      sku: sku.trim() || `PT-${Date.now().toString().slice(-5)}`,
      invoiceTitle: invoiceTitle.trim() || cleanTitle.toUpperCase(),
      storefrontTitle: cleanTitle,
      slug: finalSlug,
      brand: brand.trim() || "PlayTech Select",
      category,
      tags,
      costPrice: costNum,
      baseSalePrice: priceNum,
      compareAtPrice: compareNum,
      bfSalePrice: Number((priceNum * 0.88).toFixed(2)),
      stock: stockNum,
      weightKg: initialProduct?.weightKg || 0.45,
      shortHeadline,
      descriptionHtml,
      imageUrl: watermarkedDataUrl || selectedRawImage || initialProduct?.imageUrl,
      galleryImages: candidateImages,
      seoTitle: seoTitle.trim() || `${cleanTitle.slice(0, 44)} | PlayTech Store`,
      seoDescription:
        seoDescription.trim() ||
        `Compre ${cleanTitle} na PlayTech Brasil com Nota Fiscal, garantia e entrega rápida.`,
      seoKeywords: seoKeywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      isPublished,
      isHero,
      isBlackFridayDeal,
    };

    if (isEditing && initialProduct) {
      updateProduct(initialProduct.id, payload);
    } else {
      addProduct(payload);
    }

    onSaved?.(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-sm animate-in fade-in">
      <div className="admin-morphism-card w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8E4DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[11px] bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="admin-heading-font text-[17px] font-bold text-[#111113]">
                {isEditing ? "Editar Produto & SEO" : "Cadastro Inteligente de Produto"}
              </h2>
              <p className="text-[11.5px] text-[#5F5E5B]">
                Digite o nome do produto para puxar tudo da internet e carimbar a logo PlayTech automaticamente.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-[10px] hover:bg-[#F5F3EE] text-[#5F5E5B] transition"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra Mágica de Busca na Internet */}
        <form
          onSubmit={handleWebLookup}
          className="px-6 py-3.5 bg-[#F9F8F5] border-b border-[#E8E4DC] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E8C87] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Digite só o nome do produto... Ex: Mini Projetor HY320 4K, Fone JBL Tune 520BT"
              className="w-full bg-white border border-[#E8E4DC] rounded-[12px] pl-10 pr-4 py-2.5 text-[13px] text-[#111113] outline-none focus:border-[#7C3AED] transition"
            />
          </div>

          <button
            type="submit"
            disabled={isLookingUp || !lookupQuery.trim()}
            className="inline-flex items-center justify-center gap-2 bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-50 text-white rounded-[12px] px-4 py-2.5 text-[12.5px] font-semibold shadow-sm transition shrink-0"
          >
            {isLookingUp ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Buscando na web...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Buscar &amp; Preencher Tudo
              </>
            )}
          </button>
        </form>

        {(lookupStatus || lookupError) && (
          <div
            className={`px-6 py-2 text-xs font-semibold flex items-center gap-2 border-b border-[#E8E4DC] ${
              lookupError
                ? "bg-[#FEE2E2] text-[#DC2626]"
                : "bg-[#E8F8EE] text-[#15803D]"
            }`}
          >
            {lookupError ? (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{lookupError || lookupStatus}</span>
          </div>
        )}

        {/* Corpo em 2 colunas: Estúdio de Imagem + Formulário */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* ESQUERDA (5 cols): Estúdio de Imagem + Carimbo da Logo */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#111113] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#7C3AED]" />
                Estúdio da Imagem Final
              </span>

              <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#5F5E5B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyWatermark}
                  onChange={(e) => setApplyWatermark(e.target.checked)}
                  className="rounded accent-[#7C3AED]"
                />
                <Stamp className="w-3.5 h-3.5 text-[#7C3AED]" />
                Logo no canto inf. direito
              </label>
            </div>

            {/* Preview Principal com Carimbo */}
            <div className="relative aspect-square w-full rounded-[16px] bg-white border border-[#E8E4DC] overflow-hidden flex items-center justify-center shadow-xs">
              <canvas ref={canvasRef} className="hidden" />
              {isComposingImage && (
                <div className="absolute inset-0 bg-white/75 backdrop-blur-xs z-10 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[#5F5E5B]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#7C3AED]" />
                  Aplicando logo PlayTech...
                </div>
              )}
              {watermarkedDataUrl ? (
                <img
                  src={watermarkedDataUrl}
                  alt="Preview com logo PlayTech"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center p-6 space-y-2 text-[#8E8C87]">
                  <ImageIcon className="w-10 h-10 mx-auto opacity-40" />
                  <p className="text-xs font-medium">
                    Busque o produto acima ou envie uma foto para aplicar a logo automaticamente.
                  </p>
                </div>
              )}
            </div>

            {/* Galeria de fotos encontradas na internet */}
            {candidateImages.length > 1 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#8E8C87] uppercase tracking-wider">
                  Fotos encontradas ({candidateImages.length})
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {candidateImages.slice(0, 5).map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedRawImage(img)}
                      className={`aspect-square rounded-[10px] overflow-hidden border-2 bg-white transition ${
                        selectedRawImage === img
                          ? "border-[#7C3AED] ring-2 ring-[#7C3AED]/20"
                          : "border-[#E8E4DC] hover:border-[#8E8C87]"
                      }`}
                    >
                      <img src={img} alt={`Opção ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Upload manual ou URL */}
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 bg-white hover:bg-[#F9F8F5] border border-[#E8E4DC] text-[#111113] rounded-[10px] px-3 py-2 text-[11.5px] font-semibold transition shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload foto
              </button>

              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customImageUrl.trim()) {
                    e.preventDefault();
                    setCandidateImages((prev) => [customImageUrl.trim(), ...prev]);
                    setSelectedRawImage(customImageUrl.trim());
                    setCustomImageUrl("");
                  }
                }}
                placeholder="Ou cole URL da imagem + Enter"
                className="flex-1 bg-white border border-[#E8E4DC] rounded-[10px] px-3 py-2 text-[11.5px] text-[#111113] outline-none"
              />
            </div>
          </div>

          {/* DIREITA (7 cols): Abas Geral / Tags & Vitrine / SEO */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Segmented Tabs */}
            <div className="bg-[#F9F8F5] border border-[#E8E4DC] rounded-[12px] p-1 flex items-center gap-1 w-fit">
              {(
                [
                  { id: "geral", label: "Dados Gerais", icon: SlidersHorizontal },
                  { id: "tags", label: "Tags & Vitrine", icon: Tag },
                  { id: "seo", label: "SEO & Google", icon: Globe },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] text-[12px] font-semibold transition ${
                      active
                        ? "bg-[#0F0F12] text-white shadow-xs"
                        : "text-[#5F5E5B] hover:text-[#111113]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "geral" && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Título Comercial (Vitrine)
                  </label>
                  <input
                    type="text"
                    value={storefrontTitle}
                    onChange={(e) => {
                      setStorefrontTitle(e.target.value);
                      if (!isEditing) {
                        setSlug(slugify(e.target.value));
                      }
                    }}
                    placeholder="Ex: Mini Projetor Smart HY320 4K Android TV Wi-Fi 6"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3.5 py-2.5 text-[#111113] font-medium outline-none focus:border-[#7C3AED]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">SKU</label>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 font-mono text-[#111113] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Categoria</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Marca</label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Preço Venda (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={baseSalePrice}
                      onChange={(e) => setBaseSalePrice(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 font-semibold text-[#15803D] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Preço De (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={compareAtPrice}
                      onChange={(e) => setCompareAtPrice(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#5F5E5B] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Custo (R$)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#5F5E5B] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[#5F5E5B] font-semibold mb-1">Estoque (un.)</label>
                    <input
                      type="number"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 font-semibold text-[#111113] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Título Fiscal (NF-e / Bling)
                  </label>
                  <input
                    type="text"
                    value={invoiceTitle}
                    onChange={(e) => setInvoiceTitle(e.target.value)}
                    placeholder="Nome técnico para nota fiscal"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#5F5E5B] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Descrição Comercial (HTML / Texto)
                  </label>
                  <textarea
                    rows={4}
                    value={descriptionHtml}
                    onChange={(e) => setDescriptionHtml(e.target.value)}
                    placeholder="Descrição completa puxada automaticamente da web..."
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none resize-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "tags" && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1.5">
                    Tags do Produto (filtros e busca na loja)
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2.5">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1.5 bg-[#F3E8FF] text-[#7C3AED] px-2.5 py-1 rounded-full text-[11.5px] font-semibold"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                          className="hover:text-[#DC2626]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Adicionar nova tag (ex: Bluetooth 5.3, Lançamento)"
                      className="flex-1 bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="inline-flex items-center gap-1 bg-[#0F0F12] text-white rounded-[11px] px-3.5 py-2 font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Subtítulo / Chamada Rápida
                  </label>
                  <input
                    type="text"
                    value={shortHeadline}
                    onChange={(e) => setShortHeadline(e.target.value)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="flex items-center justify-between p-3 rounded-[12px] bg-[#F9F8F5] border border-[#E8E4DC] cursor-pointer">
                    <span className="font-semibold text-[#111113]">Publicado na Vitrine</span>
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="accent-[#7C3AED] w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-[12px] bg-[#F9F8F5] border border-[#E8E4DC] cursor-pointer">
                    <span className="font-semibold text-[#111113]">Destaque Home</span>
                    <input
                      type="checkbox"
                      checked={isHero}
                      onChange={(e) => setIsHero(e.target.checked)}
                      className="accent-[#7C3AED] w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-[12px] bg-[#F9F8F5] border border-[#E8E4DC] cursor-pointer">
                    <span className="font-semibold text-[#111113]">Oferta Black Friday</span>
                    <input
                      type="checkbox"
                      checked={isBlackFridayDeal}
                      onChange={(e) => setIsBlackFridayDeal(e.target.checked)}
                      className="accent-[#F59E0B] w-4 h-4"
                    />
                  </label>
                </div>
              </div>
            )}

            {activeTab === "seo" && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Slug da URL (playtechbr.com.br/produto/...)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 font-mono text-[#7C3AED] outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[#5F5E5B] font-semibold">Meta Title (SEO)</label>
                    <span
                      className={`text-[11px] font-semibold ${
                        seoTitle.length > 60 ? "text-[#DC2626]" : "text-[#15803D]"
                      }`}
                    >
                      {seoTitle.length}/60
                    </span>
                  </div>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder="Título otimizado para o Google"
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[#5F5E5B] font-semibold">Meta Description</label>
                    <span
                      className={`text-[11px] font-semibold ${
                        seoDescription.length > 160 ? "text-[#DC2626]" : "text-[#15803D]"
                      }`}
                    >
                      {seoDescription.length}/155
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Descrição persuasiva para aumentar cliques no Google..."
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[#5F5E5B] font-semibold mb-1">
                    Palavras-chave SEO (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    className="w-full bg-white border border-[#E8E4DC] rounded-[11px] px-3 py-2 text-[#111113] outline-none"
                  />
                </div>

                {/* Google SERP Preview */}
                <div className="p-3.5 rounded-[14px] bg-[#F9F8F5] border border-[#E8E4DC] space-y-1">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8E8C87]">
                    Preview no Google
                  </div>
                  <div className="text-[11px] text-[#5F5E5B] truncate">
                    https://playtechbr.com.br/produto/{slug || "seu-produto"}
                  </div>
                  <div className="text-[14px] font-semibold text-[#2563EB] truncate">
                    {seoTitle || storefrontTitle || "Título do Produto | PlayTech Store"}
                  </div>
                  <p className="text-[12px] text-[#5F5E5B] line-clamp-2">
                    {seoDescription ||
                      "Compre com Nota Fiscal, garantia e envio imediato para todo o Brasil na PlayTech Store."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E8E4DC] bg-[#F9F8F5] flex items-center justify-between gap-3">
          <div className="text-[11.5px] text-[#5F5E5B] hidden sm:flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>
              {applyWatermark
                ? "Imagem pronta com carimbo oficial da PlayTech no canto inferior direito"
                : "Carimbo de logo desativado para esta publicação"}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[11px] bg-white hover:bg-[#F5F3EE] border border-[#E8E4DC] text-xs font-semibold text-[#111113] transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[11px] bg-[#0F0F12] hover:bg-[#222228] text-white text-xs font-semibold shadow-sm transition active:scale-[0.98]"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isEditing ? "Salvar alterações" : "Liberar & Publicar Produto"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
