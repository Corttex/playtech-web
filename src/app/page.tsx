"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Flame, ExternalLink, Sun, Moon } from "lucide-react";
import { useStore } from "@/store/useStore";
import PlayTechMotorolaHeader from "@/components/store/PlayTechMotorolaHeader";
import PlayTechFooterComplete from "@/components/store/PlayTechFooterComplete";
import StorefrontView from "@/components/store/StorefrontView";
import SlideOverCartGamified from "@/components/store/SlideOverCartGamified";
import CartToastNotification from "@/components/store/CartToastNotification";
import FloatingComparePill from "@/components/store/FloatingComparePill";
import MobileBottomDock from "@/components/store/MobileBottomDock";
import PlayTechSplashScreen from "@/components/store/PlayTechSplashScreen";

const LandingPageView = dynamic(() => import("@/components/store/LandingPageView"), { ssr: false });
const CheckoutView = dynamic(() => import("@/components/store/CheckoutView"), { ssr: false });
const DepartmentCatalogPage = dynamic(() => import("@/components/store/DepartmentCatalogPage"), { ssr: false });
const CompleteCatalogPage = dynamic(() => import("@/components/store/CompleteCatalogPage"), { ssr: false });
const ProductComparisonModal = dynamic(() => import("@/components/store/ProductComparisonModal"), { ssr: false });
const ProductDemoModal = dynamic(() => import("@/components/store/ProductDemoModal"), { ssr: false });

export default function HomePage() {
  const {
    activeView,
    setActiveView,
    blackFridayMode,
    toggleBlackFridayMode,
    theme,
    toggleTheme,
    setTheme,
    selectedCategory,
    setSelectedCategory,
    setSelectedProductForDetail,
    isProductLoading,
  } = useStore();

  const [isCheckout, setIsCheckout] = useState(false);
  // Loader de entrada: só aparece no desktop (>=1024px), no máximo 1,5s (1,2s + 0,3s de fade)
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    const match = document.cookie.match(/playtech_theme=(dark|light)/);
    if (match) setTheme(match[1] as "dark" | "light");
  }, [setTheme]);

  useEffect(() => {
    const handleHashChange = () => {
      setIsCheckout(window.location.hash === "#checkout");
    };
    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  return (
    <div className="min-h-screen text-gray-900 dark:text-gray-100 font-sans transition-colors duration-500">
      {/* ── LOADER DE ENTRADA (DESKTOP, MÁX. 1,5s — vitrine renderiza por baixo, sem bloquear) ── */}
      {showSplash && <PlayTechSplashScreen durationMs={1200} onFinish={handleSplashFinish} />}

      {/* ── MICRO-LOADING RÁPIDO AO CLICAR EM PRODUTOS (280ms) ── */}
      {isProductLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 dark:bg-gray-950/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="flex flex-col items-center gap-3 p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-2xl">
            <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-black text-gray-800 dark:text-gray-200 uppercase tracking-wider">
              Carregando produto...
            </span>
          </div>
        </div>
      )}

      {/* ── HEADER MOTOROLA ── */}
      {!isCheckout && <PlayTechMotorolaHeader />}

      {/* ── CONTEÚDO PRINCIPAL ── */}
      <main className="w-full">
        {isCheckout ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <CheckoutView
              onBack={() => {
                setIsCheckout(false);
                window.location.hash = "";
              }}
            />
          </div>
        ) : activeView === "CATALOG" ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <CompleteCatalogPage />
          </div>
        ) : activeView === "DEPARTMENT" ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <DepartmentCatalogPage
              category={selectedCategory}
              onBack={() => {
                setActiveView("STORE");
                setSelectedCategory("TODOS");
              }}
            />
          </div>
        ) : (
          <StorefrontView />
        )}
      </main>

      {/* ── RODAPÉ ── */}
      {!isCheckout && <PlayTechFooterComplete />}

      {/* ── DOCK MOBILE INFERIOR DE ACESSIBILIDADE ── */}
      {!isCheckout && <MobileBottomDock />}

      <SlideOverCartGamified />
      <CartToastNotification />
      <FloatingComparePill />
      <ProductComparisonModal />
      <ProductDemoModal />
    </div>
  );
}
