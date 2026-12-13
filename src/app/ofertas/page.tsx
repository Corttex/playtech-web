"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Flame,
  ShieldCheck,
  Truck,
  CreditCard,
  ArrowLeft,
  ShoppingCart,
  ArrowUpRight,
  Check,
} from "lucide-react";
import importedProducts from "@/data/imported-products.json";
import { useStore } from "@/store/useStore";

interface RawProduct {
  id: string;
  sku: string;
  storefrontTitle?: string;
  title: string;
  category: string;
  baseSalePrice: number;
  bfSalePrice: number;
  compareAtPrice?: number;
  imageUrl: string;
}

export default function OfertasPage() {
  const { addToCart } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");
  const [addedId, setAddedId] = useState<string | null>(null);

  const allDeals = useMemo(() => {
    const valid = (importedProducts as RawProduct[]).filter(
      (p) => p.imageUrl && p.imageUrl.startsWith("http") && p.bfSalePrice > 0
    );
    const discounted = valid.filter(
      (p) => p.compareAtPrice && p.compareAtPrice > p.bfSalePrice
    );
    return (discounted.length >= 8 ? discounted : valid).slice(0, 16);
  }, []);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(allDeals.map((p) => p.category))).slice(0, 5);
    return ["Todas", ...cats];
  }, [allDeals]);

  const spotlight = allDeals[0];
  const gridDeals = useMemo(() => {
    const rest = allDeals.slice(1);
    if (selectedCategory === "Todas") return rest.slice(0, 9);
    return rest.filter((p) => p.category === selectedCategory).slice(0, 9);
  }, [allDeals, selectedCategory]);

  const handleBuy = (p: RawProduct) => {
    addToCart(p as never);
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <div className="min-h-screen bg-[#07090F] text-zinc-100 selection:bg-amber-400 selection:text-black">
      {/* Top Navigation */}
      <header className="border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para a Vitrine
          </Link>
          <div className="flex items-center gap-2 text-[11px] font-bold tracking-wide uppercase text-amber-400">
            <Flame className="w-3.5 h-3.5" />
            Seleção Exclusiva PlayTech
          </div>
        </div>
      </header>

      {/* Asymmetric Split Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Lote Promocional • Estoque no Brasil
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-white">
              Os campeões de venda com{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400">
                desconto real no PIX.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
              Curadoria direta dos produtos mais procurados da PlayTech Store. Envio expresso, garantia oficial e até 12x sem juros no cartão.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-emerald-400" /> Frete Grátis +R$ 250
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-sky-400" /> 12x Sem Juros
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" /> Garantia Brasil
              </span>
            </div>
          </div>

          {/* Right Spotlight Deal Card */}
          {spotlight && (
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#101420] border border-white/10 p-5 shadow-2xl space-y-4">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-amber-400 uppercase tracking-wider">Destaque do Dia</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    Oferta Limitada
                  </span>
                </div>

                <div className="bg-white rounded-2xl p-5 flex items-center justify-center aspect-[4/3]">
                  <img
                    src={spotlight.imageUrl}
                    alt={spotlight.storefrontTitle || spotlight.title}
                    className="max-h-52 object-contain"
                  />
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] text-zinc-400">{spotlight.category}</div>
                  <h2 className="text-base font-bold text-white line-clamp-2">
                    {spotlight.storefrontTitle || spotlight.title}
                  </h2>
                </div>

                <div className="flex items-end justify-between gap-4 pt-1">
                  <div>
                    {spotlight.compareAtPrice && (
                      <div className="text-xs text-zinc-500 line-through">
                        R$ {spotlight.compareAtPrice.toFixed(2).replace(".", ",")}
                      </div>
                    )}
                    <div className="text-2xl font-black text-emerald-400">
                      R$ {spotlight.bfSalePrice.toFixed(2).replace(".", ",")}
                    </div>
                  </div>
                  <button
                    onClick={() => handleBuy(spotlight)}
                    className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs inline-flex items-center gap-2 transition active:scale-95"
                  >
                    {addedId === spotlight.id ? (
                      <>
                        <Check className="w-4 h-4" /> Adicionado
                      </>
                    ) : (
                      <>
                        Garantir Oferta <ArrowUpRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Filter Bar + Curated Grid */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-white">Mais Ofertas Selecionadas</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${selectedCategory === cat
                  ? "bg-white text-black border-white"
                  : "bg-white/5 text-zinc-300 border-white/10 hover:border-white/25"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gridDeals.map((p) => {
            const discount =
              p.compareAtPrice && p.compareAtPrice > p.bfSalePrice
                ? Math.round(((p.compareAtPrice - p.bfSalePrice) / p.compareAtPrice) * 100)
                : 15;

            return (
              <div
                key={p.id}
                className="group rounded-2xl bg-[#101420] border border-white/10 hover:border-white/25 overflow-hidden flex flex-col justify-between transition"
              >
                <div>
                  <div className="relative bg-white p-5 aspect-[4/3] flex items-center justify-center">
                    <span className="absolute top-3 left-3 bg-black text-white text-[10px] font-black px-2.5 py-1 rounded-full">
                      -{discount}%
                    </span>
                    <img
                      src={p.imageUrl}
                      alt={p.storefrontTitle || p.title}
                      className="max-h-44 object-contain group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <div className="text-[11px] font-semibold text-zinc-400">{p.category}</div>
                    <h4 className="text-sm font-bold text-white line-clamp-2 min-h-[2.5rem]">
                      {p.storefrontTitle || p.title}
                    </h4>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center justify-between gap-3">
                  <div>
                    {p.compareAtPrice && (
                      <div className="text-[11px] text-zinc-500 line-through">
                        R$ {p.compareAtPrice.toFixed(2).replace(".", ",")}
                      </div>
                    )}
                    <div className="text-xl font-black text-emerald-400">
                      R$ {p.bfSalePrice.toFixed(2).replace(".", ",")}
                    </div>
                  </div>
                  <button
                    onClick={() => handleBuy(p)}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-emerald-500 hover:text-black text-white font-bold text-xs inline-flex items-center gap-1.5 transition active:scale-95"
                  >
                    {addedId === p.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> No Carrinho
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-3.5 h-3.5" /> Comprar
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
