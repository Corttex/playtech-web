"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  MapPin,
  User,
  Heart,
  LogOut,
  FileText,
  Truck,
  ShieldCheck,
  Copy,
  Check,
  HelpCircle,
  MessageCircle,
  X,
  ShoppingCart,
  Trash2,
  UserPlus,
  LogIn,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import importedCustomers from "@/data/imported-customers.json";

interface CustomerAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  document: string;
  phone: string;
  password?: string;
  address: {
    zip: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
}

interface CustomerOrder {
  id: string;
  date: string;
  status: string;
  trackingCode: string;
  total: number;
  paymentMethod: string;
  nfeKey: string;
  items: { name: string; qty: number; price: number }[];
}

const SESSION_KEY = "playtech_customer_session";
const USERS_DB_KEY = "playtech_customers_db";
const ORDERS_KEY = "playtech_customer_orders";

export default function CustomerAccountModal({ isOpen, onClose }: CustomerAccountModalProps) {
  const { products, addToCart, toggleCart } = useStore();

  const [currentUser, setCurrentUser] = useState<CustomerProfile | null>(null);
  const [authMode, setAuthMode] = useState<"LOGIN" | "REGISTER">("REGISTER");
  const [authError, setAuthError] = useState<string | null>(null);

  // Login form
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regDoc, setRegDoc] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");

  const [activeTab, setActiveTab] = useState<
    "PAINEL" | "PEDIDOS" | "ENDERECO" | "DETALHES" | "WISHLIST" | "AUTOATENDIMENTO"
  >("PAINEL");

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [supportReason, setSupportReason] = useState("Garantia / Defeito");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportProtocol, setSupportProtocol] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedSession = localStorage.getItem(SESSION_KEY);
      if (savedSession) {
        const parsedUser = JSON.parse(savedSession);
        setCurrentUser(parsedUser);
        if (parsedUser?.email) {
          fetch(`/api/orders?email=${encodeURIComponent(parsedUser.email)}`)
            .then((r) => r.json())
            .then((d) => {
              if (d?.ok && Array.isArray(d.orders)) {
                setOrders(
                  d.orders.map((o: any) => ({
                    id: `PT-${o.orderNumber || o.id.slice(0, 6)}`,
                    date: new Date(o.createdAt).toLocaleDateString("pt-BR"),
                    status: o.fulfillmentStatus || o.paymentStatus || "PENDENTE",
                    trackingCode: o.trackingCode || "Aguardando postagem",
                    total: Number(o.totalAmount || 0),
                    paymentMethod: o.paymentMethod || "PIX",
                    nfeKey: o.nfeKey || "Em processamento",
                    items: [],
                  }))
                );
              }
            })
            .catch(() => {});
        }
      }
      const savedOrders = localStorage.getItem(ORDERS_KEY);
      if (savedOrders) {
        setOrders(JSON.parse(savedOrders));
      }
      const savedWish = localStorage.getItem("playtech_wishlist");
      if (savedWish) {
        setWishlistIds(JSON.parse(savedWish));
      } else if (products.length > 0) {
        setWishlistIds([products[0].id]);
      }
    } catch {}
  }, [isOpen, products]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  const persistUser = (user: CustomerProfile, syncAction: "register" | "update" = "update") => {
    setCurrentUser(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    try {
      const raw = localStorage.getItem(USERS_DB_KEY);
      const list: CustomerProfile[] = raw ? JSON.parse(raw) : [];
      const idx = list.findIndex((u) => u.email.toLowerCase() === user.email.toLowerCase());
      if (idx >= 0) list[idx] = user;
      else list.push(user);
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(list));
    } catch {}
    // Sincroniza com PostgreSQL via /api/customers em produção
    fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: syncAction,
        id: user.id,
        name: user.name,
        email: user.email,
        document: user.document,
        phone: user.phone,
        password: user.password,
        address: user.address,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d?.customer?.id && d.customer.id !== user.id) {
          const synced = { ...user, id: d.customer.id };
          setCurrentUser(synced);
          localStorage.setItem(SESSION_KEY, JSON.stringify(synced));
        }
      })
      .catch(() => {});
    window.dispatchEvent(new Event("playtech-auth-changed"));
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setAuthError("Preencha nome, e-mail e senha para criar seu cadastro.");
      return;
    }
    const newUser: CustomerProfile = {
      id: `cli-${Date.now()}`,
      name: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      document: regDoc.trim(),
      phone: regPhone.trim(),
      password: regPassword.trim(),
      address: {
        zip: "",
        street: "",
        number: "",
        complement: "",
        neighborhood: "",
        city: "",
        state: "",
      },
    };
    persistUser(newUser, "register");
    notify("Cadastro realizado com sucesso! Bem-vindo à PlayTech.");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const idClean = loginIdentifier.trim().toLowerCase();
    const docClean = loginIdentifier.replace(/\D/g, "");

    if (!idClean) {
      setAuthError("Informe seu e-mail ou CPF.");
      return;
    }

    // 1. Procura nos usuários cadastrados localmente
    try {
      const raw = localStorage.getItem(USERS_DB_KEY);
      const localUsers: CustomerProfile[] = raw ? JSON.parse(raw) : [];
      const foundLocal = localUsers.find(
        (u) =>
          u.email.toLowerCase() === idClean ||
          (docClean && u.document.replace(/\D/g, "") === docClean)
      );
      if (foundLocal) {
        if (foundLocal.password && loginPassword && foundLocal.password !== loginPassword) {
          setAuthError("Senha incorreta.");
          return;
        }
        persistUser(foundLocal);
        return;
      }
    } catch {}

    // 2. Procura na base importada de contatos.csv (clientes migrados)
    const foundImported = (importedCustomers as any[]).find(
      (c) =>
        (c.email && c.email.toLowerCase() === idClean) ||
        (docClean && c.document && c.document.replace(/\D/g, "") === docClean)
    );

    if (foundImported) {
      const profile: CustomerProfile = {
        id: foundImported.id,
        name: foundImported.name,
        email: foundImported.email || idClean,
        document: foundImported.document || "",
        phone: foundImported.phone || "",
        address: {
          zip: foundImported.address?.zip || "",
          street: foundImported.address?.street || "",
          number: foundImported.address?.number || "",
          complement: foundImported.address?.complement || "",
          neighborhood: foundImported.address?.neighborhood || "",
          city: foundImported.address?.city || "",
          state: foundImported.address?.state || "",
        },
      };
      persistUser(profile);
      notify("Conta migrada localizada! Login realizado.");
      return;
    }

    setAuthError("Conta não encontrada. Clique em 'Criar Cadastro' para se registrar.");
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
    window.dispatchEvent(new Event("playtech-auth-changed"));
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const removeWishlist = (id: string) => {
    const next = wishlistIds.filter((x) => x !== id);
    setWishlistIds(next);
    localStorage.setItem("playtech_wishlist", JSON.stringify(next));
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  // ========================================================
  // TELA DE CADASTRO / LOGIN QUANDO NÃO ESTÁ LOGADO
  // ========================================================
  if (!currentUser) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs" onClick={onClose} />
        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 z-10 space-y-5">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <UserPlus className="w-3.5 h-3.5" /> Área do Cliente PlayTech
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white pt-1">
              {authMode === "REGISTER" ? "Crie seu cadastro grátis" : "Acesse sua conta"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Acompanhe pedidos, baixe sua NF-e e salve produtos na lista de desejos.
            </p>
          </div>

          {/* Switcher Cadastro / Login */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthMode("REGISTER");
                setAuthError(null);
              }}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                authMode === "REGISTER"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Criar Cadastro
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("LOGIN");
                setAuthError(null);
              }}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                authMode === "LOGIN"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Já tenho conta
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 dark:text-rose-300 text-xs font-semibold">
              {authError}
            </div>
          )}

          {authMode === "REGISTER" ? (
            <form onSubmit={handleRegister} className="space-y-3 text-xs">
              <input
                required
                placeholder="Nome completo"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                required
                type="email"
                placeholder="Seu melhor e-mail"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="CPF (para NF-e)"
                  value={regDoc}
                  onChange={(e) => setRegDoc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  placeholder="WhatsApp"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <input
                required
                type="password"
                placeholder="Crie uma senha"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs transition"
              >
                Finalizar Cadastro e Entrar
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3 text-xs">
              <input
                required
                placeholder="E-mail ou CPF cadastrado"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="password"
                placeholder="Senha (opcional para contas migradas)"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs transition"
              >
                Entrar na Minha Conta
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ========================================================
  // ÁREA LOGADA COMPLETA DO CLIENTE
  // ========================================================
  const initialLetter = currentUser.name.charAt(0).toUpperCase() || "C";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />

      <div className="relative w-full max-w-4xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col md:flex-row h-[85vh] max-h-[720px]">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-gray-50 dark:bg-black/40 border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-800 p-4 sm:p-6 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white font-black flex items-center justify-center text-lg shrink-0">
                {initialLetter}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-gray-900 dark:text-white truncate">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                  {currentUser.email}
                </div>
                <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                  Cliente PlayTech
                </div>
              </div>
            </div>

            <nav className="space-y-1 text-xs font-semibold">
              {[
                { id: "PAINEL", label: "Painel Geral", icon: <Package className="w-4 h-4" /> },
                { id: "PEDIDOS", label: "Meus Pedidos", icon: <Truck className="w-4 h-4" />, badge: orders.length },
                { id: "ENDERECO", label: "Endereços de Entrega", icon: <MapPin className="w-4 h-4" /> },
                { id: "DETALHES", label: "Detalhes da Conta", icon: <User className="w-4 h-4" /> },
                { id: "WISHLIST", label: "Lista de Desejos", icon: <Heart className="w-4 h-4" />, badge: wishlistProducts.length },
                { id: "AUTOATENDIMENTO", label: "Autoatendimento & Trocas", icon: <HelpCircle className="w-4 h-4 text-emerald-500" /> },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition ${
                    activeTab === item.id
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-200/60 dark:hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                        activeTab === item.id ? "bg-white/20 text-white" : "bg-blue-500/20 text-blue-400"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-xs font-bold text-rose-500 hover:text-rose-400 pt-4 border-t border-gray-200 dark:border-gray-800"
          >
            <LogOut className="w-4 h-4" /> Sair da Conta
          </button>
        </aside>

        {/* Main Content */}
        <div className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-5 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>

          {saveToast && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <Check className="w-4 h-4" /> {saveToast}
            </div>
          )}

          {activeTab === "PAINEL" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-white">
                  Olá, {currentUser.name.split(" ")[0]}!
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Consulte notas fiscais, rastreios dos Correios e gerencie sua conta.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                  <div className="text-gray-500 dark:text-gray-400">Pedidos Realizados</div>
                  <div className="text-2xl font-black text-gray-900 dark:text-white mt-1">{orders.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                  <div className="text-gray-500 dark:text-gray-400">Produtos Salvos</div>
                  <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{wishlistProducts.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                  <div className="text-gray-500 dark:text-gray-400">Cidade / UF</div>
                  <div className="text-base font-bold text-gray-900 dark:text-white mt-1 truncate">
                    {currentUser.address.city ? `${currentUser.address.city}/${currentUser.address.state}` : "Não informado"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "PEDIDOS" && (
            <div className="space-y-4">
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Meus Pedidos</h3>
              {orders.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 text-center space-y-2 text-xs text-gray-500 dark:text-gray-400">
                  <Package className="w-8 h-8 mx-auto opacity-40" />
                  <p>Você ainda não tem pedidos registrados nesta conta.</p>
                </div>
              ) : (
                orders.map((ord) => (
                  <div key={ord.id} className="p-4 rounded-2xl border border-gray-200 dark:border-white/10 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-gray-900 dark:text-white">Pedido #{ord.id}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 font-bold">{ord.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-gray-500 dark:text-gray-400">
                      <span>Data: {ord.date}</span>
                      <span>Pagamento: {ord.paymentMethod}</span>
                      <span className="font-bold text-emerald-500">R$ {ord.total.toFixed(2).replace(".", ",")}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleCopy(ord.trackingCode)}
                        className="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-white/5 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        {copiedCode === ord.trackingCode ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        Rastreio: {ord.trackingCode}
                      </button>
                      <button
                        onClick={() => handleCopy(ord.nfeKey)}
                        className="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-white/5 text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" />
                        {copiedCode === ord.nfeKey ? "Chave Copiada!" : "Copiar Chave NF-e"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "ENDERECO" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistUser({ ...currentUser });
                notify("Endereço de entrega salvo com sucesso!");
              }}
              className="space-y-4 text-xs"
            >
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Endereços de Entrega</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="CEP"
                  value={currentUser.address.zip}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, zip: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="Rua / Logradouro"
                  value={currentUser.address.street}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, street: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="Número"
                  value={currentUser.address.number}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, number: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="Bairro"
                  value={currentUser.address.neighborhood}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, neighborhood: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="Cidade"
                  value={currentUser.address.city}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, city: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="UF (Ex: DF)"
                  value={currentUser.address.state}
                  onChange={(e) =>
                    setCurrentUser({ ...currentUser, address: { ...currentUser.address, state: e.target.value } })
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
              >
                Salvar Endereço
              </button>
            </form>
          )}

          {activeTab === "DETALHES" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                persistUser({ ...currentUser });
                notify("Dados da conta atualizados!");
              }}
              className="space-y-4 text-xs"
            >
              <h3 className="text-xl font-black text-gray-900 dark:text-white">Detalhes da Conta</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Nome"
                  value={currentUser.name}
                  onChange={(e) => setCurrentUser({ ...currentUser, name: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="E-mail"
                  value={currentUser.email}
                  onChange={(e) => setCurrentUser({ ...currentUser, email: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="CPF / CNPJ"
                  value={currentUser.document}
                  onChange={(e) => setCurrentUser({ ...currentUser, document: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
                <input
                  placeholder="WhatsApp"
                  value={currentUser.phone}
                  onChange={(e) => setCurrentUser({ ...currentUser, phone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
              >
                Salvar Alterações
              </button>
            </form>
          )}

          {activeTab === "WISHLIST" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-white">Produtos Salvos</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Seus produtos favoritos prontos para adicionar ao carrinho.
                </p>
              </div>
              {wishlistProducts.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 text-center text-xs text-gray-500">
                  Sua lista de desejos está vazia.
                </div>
              ) : (
                wishlistProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl border border-gray-200 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.imageUrl}
                        alt={p.storefrontTitle}
                        className="w-12 h-12 rounded-xl object-contain bg-white p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          {p.storefrontTitle}
                        </div>
                        <div className="text-xs font-black text-emerald-500">
                          R$ {(p.bfSalePrice || p.baseSalePrice).toFixed(2).replace(".", ",")}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => {
                          addToCart(p);
                          onClose();
                          toggleCart();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" /> Comprar
                      </button>
                      <button
                        onClick={() => removeWishlist(p.id)}
                        className="p-2 rounded-xl text-gray-400 hover:text-rose-500"
                        title="Remover"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "AUTOATENDIMENTO" && (
            <div className="space-y-4 text-xs">
              <div>
                <h3 className="text-xl font-black text-gray-900 dark:text-white">Autoatendimento &amp; Trocas</h3>
                <p className="text-gray-500 dark:text-gray-400">
                  Abra uma solicitação de garantia ou troca em segundos.
                </p>
              </div>
              {supportProtocol ? (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 space-y-2">
                  <div className="font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" /> Protocolo gerado: #{supportProtocol}
                  </div>
                  <p className="text-gray-600 dark:text-gray-300">
                    Nossa equipe de suporte em Brasília já recebeu sua solicitação.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSupportProtocol(`PT-${Date.now().toString().slice(-6)}`);
                  }}
                  className="space-y-3"
                >
                  <select
                    value={supportReason}
                    onChange={(e) => setSupportReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                  >
                    <option>Garantia / Defeito</option>
                    <option>Troca ou Devolução (7 dias)</option>
                    <option>Dúvida sobre Entrega / Rastreio</option>
                    <option>2ª Via de Nota Fiscal (NF-e)</option>
                  </select>
                  <textarea
                    required
                    rows={3}
                    placeholder="Descreva o número do pedido e o ocorrido..."
                    value={supportMessage}
                    onChange={(e) => setSupportMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Abrir Solicitação
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
