"use client";

declare global {
  interface Window {
    dataLayer?: Record<string, any>[];
    gtag?: (...args: any[]) => void;
    fbq?: (...args: any[]) => void;
  }
}

export interface TrackItem {
  id: string;
  name: string;
  price: number;
  quantity?: number;
  category?: string;
}

function pushDataLayer(payload: Record<string, any>) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

function callGtag(eventName: string, params: Record<string, any>) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", eventName, params);
}

function callFbq(eventName: string, params?: Record<string, any>) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  if (params) {
    window.fbq("track", eventName, params);
  } else {
    window.fbq("track", eventName);
  }
}

function sendCapi(eventName: string, params: Record<string, any>) {
  if (typeof window === "undefined") return;
  fetch("/api/marketing/capi", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventName,
      eventSourceUrl: window.location.href,
      value: params.value,
      currency: "BRL",
      email: params.email,
      phone: params.phone,
    }),
  }).catch(() => {});
}

export function trackAddToCart(item: TrackItem) {
  const qty = item.quantity || 1;
  const value = Number((item.price * qty).toFixed(2));
  const gaItems = [{ item_id: item.id, item_name: item.name, price: item.price, quantity: qty, item_category: item.category }];

  pushDataLayer({ event: "add_to_cart", ecommerce: { currency: "BRL", value, items: gaItems } });
  callGtag("add_to_cart", { currency: "BRL", value, items: gaItems });
  callFbq("AddToCart", { content_ids: [item.id], content_name: item.name, content_type: "product", value, currency: "BRL" });
}

export function trackBeginCheckout(items: TrackItem[], value: number) {
  const gaItems = items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity || 1 }));
  pushDataLayer({ event: "begin_checkout", ecommerce: { currency: "BRL", value, items: gaItems } });
  callGtag("begin_checkout", { currency: "BRL", value, items: gaItems });
  callFbq("InitiateCheckout", { content_ids: items.map((i) => i.id), num_items: items.length, value, currency: "BRL" });
  sendCapi("InitiateCheckout", { value });
}

export function trackPurchase(params: {
  transactionId: string;
  value: number;
  items: TrackItem[];
  email?: string;
  phone?: string;
}) {
  const gaItems = params.items.map((i) => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.quantity || 1 }));
  pushDataLayer({
    event: "purchase",
    ecommerce: {
      transaction_id: params.transactionId,
      currency: "BRL",
      value: params.value,
      items: gaItems,
    },
  });
  callGtag("purchase", {
    transaction_id: params.transactionId,
    currency: "BRL",
    value: params.value,
    items: gaItems,
  });
  callFbq("Purchase", {
    content_ids: params.items.map((i) => i.id),
    content_type: "product",
    value: params.value,
    currency: "BRL",
  });
  sendCapi("Purchase", { value: params.value, email: params.email, phone: params.phone });
}

export function trackWhatsAppClick(href: string) {
  pushDataLayer({ event: "click_whatsapp", link_url: href });
  callGtag("click_whatsapp", { link_url: href });
  callFbq("Contact", { content_name: "WhatsApp", link_url: href });
  sendCapi("Contact", {});
}
