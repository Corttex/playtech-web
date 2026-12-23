"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  KeyRound,
  User,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Sun,
  Moon,
} from "lucide-react";
import AdminDashboardView from "@/components/admin/AdminDashboardView";

export default function PainelPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLightMode, setIsLightMode] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("playtech_admin_theme");
    if (savedTheme === "dark") {
      setIsLightMode(false);
      document.documentElement.classList.remove("admin-light");
    } else {
      setIsLightMode(true);
      document.documentElement.classList.add("admin-light");
    }
    const session = localStorage.getItem("playtech_admin_session");
    if (session === "master_authenticated_ok") {
      setIsAuthenticated(true);
    }
    setIsCheckingSession(false);
    return () => {
      document.documentElement.classList.remove("admin-light");
    };
  }, []);

  const handleToggleTheme = () => {
    setIsLightMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("admin-light");
        localStorage.setItem("playtech_admin_theme", "light");
      } else {
        document.documentElement.classList.remove("admin-light");
        localStorage.setItem("playtech_admin_theme", "dark");
      }
      return next;
    });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanUser === "master" && cleanPass === "220022@") {
      setIsAuthenticated(true);
      localStorage.setItem("playtech_admin_session", "master_authenticated_ok");
    } else {
      setErrorMsg("Credenciais inválidas. Usuário ou senha incorretos.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("playtech_admin_session");
    setIsAuthenticated(false);
    setUsername("");
    setPassword("");
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen admin-morphism-backdrop flex items-center justify-center text-[#5F5E5B] text-xs font-medium">
        Carregando painel...
      </div>
    );
  }

  // TELA DE LOGIN EDITORIAL MORPHISM (/painel)
  if (!isAuthenticated) {
    return (
      <div
        className={`min-h-screen admin-morphism-backdrop flex flex-col justify-between p-4 sm:p-6 selection:bg-[#7C3AED] selection:text-white ${
          isLightMode ? "text-[#111113]" : "text-zinc-100"
        }`}
      >
        {/* Barra Superior Minimalista */}
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between py-2 gap-2">
          <Link
            href="/"
            className={`inline-flex items-center gap-2 text-xs font-semibold backdrop-blur-md px-3.5 py-2 rounded-xl shadow-sm transition ${
              isLightMode
                ? "text-[#111113] bg-white/80 hover:bg-white border border-white/70"
                : "text-zinc-100 bg-white/10 hover:bg-white/15 border border-white/15"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar para a Loja
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              title={isLightMode ? "Mudar para Modo Escuro" : "Mudar para Modo Claro"}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm transition ${
                isLightMode
                  ? "text-[#111113] bg-white/80 hover:bg-white border border-white/70"
                  : "text-zinc-100 bg-white/10 hover:bg-white/15 border border-white/15"
              }`}
            >
              {isLightMode ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span className="hidden sm:inline">{isLightMode ? "Escuro" : "Claro"}</span>
            </button>

            <div
              className={`flex items-center gap-1.5 text-xs backdrop-blur-md px-3 py-1.5 rounded-full font-semibold shadow-sm ${
                isLightMode
                  ? "text-[#111113] bg-white/75 border border-white/70"
                  : "text-zinc-100 bg-white/10 border border-white/15"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#7C3AED]" />
              <span>PlayTech OS &bull; Security Gateway</span>
            </div>
          </div>
        </div>

        {/* Card Central de Login Morphism */}
        <div className="admin-morphism-shell max-w-md w-full mx-auto my-auto p-8 rounded-[24px] relative">
          <div className="text-center space-y-3 mb-6">
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <img
                src={isLightMode ? "/logo-playtech-dark.png" : "/logo-playtech-light.png"}
                alt="PlayTech Store"
                className="h-11 w-auto object-contain"
              />
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md shadow-xs border ${
                  isLightMode
                    ? "bg-white border-[#E8E4DC] text-[#5F5E5B]"
                    : "bg-white/10 border-white/15 text-zinc-200"
                }`}
              >
                v6
              </span>
            </div>
            <p className={`text-xs ${isLightMode ? "text-[#5F5E5B]" : "text-zinc-400"}`}>
              Painel Administrativo &bull; Acesso restrito
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 mb-4 rounded-[12px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label
                className={`block font-semibold mb-1.5 flex items-center gap-1.5 ${
                  isLightMode ? "text-[#5F5E5B]" : "text-zinc-300"
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#8E8C87]" />
                Usuário
              </label>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ex: master"
                className={`w-full rounded-[12px] px-3.5 py-2.5 font-medium outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 transition border ${
                  isLightMode
                    ? "bg-white border-[#E8E4DC] text-[#111113]"
                    : "bg-white/5 border-white/15 text-white placeholder:text-zinc-500"
                }`}
              />
            </div>

            <div>
              <label
                className={`block font-semibold mb-1.5 flex items-center gap-1.5 ${
                  isLightMode ? "text-[#5F5E5B]" : "text-zinc-300"
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 text-[#8E8C87]" />
                Senha de acesso
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full rounded-[12px] px-3.5 py-2.5 font-medium outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 transition border ${
                  isLightMode
                    ? "bg-white border-[#E8E4DC] text-[#111113]"
                    : "bg-white/5 border-white/15 text-white placeholder:text-zinc-500"
                }`}
              />
            </div>

            <button
              type="submit"
              className={`w-full font-semibold py-3 rounded-[12px] text-sm transition-all duration-200 shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] ${
                isLightMode
                  ? "bg-[#0F0F12] hover:bg-[#222228] text-white"
                  : "bg-[#7C3AED] hover:bg-[#6D28D9] text-white"
              }`}
            >
              Entrar no painel
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div
            className={`pt-5 mt-6 border-t text-center text-[11px] ${
              isLightMode
                ? "border-[#E8E4DC] text-[#8E8C87]"
                : "border-white/10 text-zinc-500"
            }`}
          >
            PlayTech Brasil OS &bull; Sessão Protegida
          </div>
        </div>

        <div
          className={`text-center text-[11px] py-2 font-medium ${
            isLightMode ? "text-[#5F5E5B]" : "text-zinc-500"
          }`}
        >
          PlayTech Brasil &copy; {new Date().getFullYear()} &bull; Todos os direitos reservados.
        </div>
      </div>
    );
  }

  // TELA DO PAINEL ADMIN — SHELL EDITORIAL MORPHISM (~95% da tela, borda ~5%)
  return (
    <div className="admin-shell admin-morphism-backdrop min-h-screen w-full p-2 sm:p-3 lg:px-[2.5vw] lg:py-[2vh] transition-colors duration-200 selection:bg-[#7C3AED] selection:text-white">
      <AdminDashboardView onLogout={handleLogout} />
    </div>
  );
}
