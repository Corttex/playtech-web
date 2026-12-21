import { NextRequest, NextResponse } from "next/server";
import { EmailTemplateName, renderTemplateByName } from "@/lib/email/templates";

export const dynamic = "force-dynamic";

const SAMPLE_DATA: Record<EmailTemplateName, Record<string, any>> = {
  welcome: { name: "Lucas Viana", email: "cliente@exemplo.com" },
  order_confirmation: {
    customerName: "Lucas Viana",
    orderNumber: "1042",
    items: [
      { title: "Mini Projetor Smart HY320 4K", qty: 1, price: 349.9 },
      { title: "Game Stick X3 Pro 50 Mil Jogos", qty: 1, price: 189.9 },
    ],
    shippingAmount: 0,
    discountAmount: 20,
    totalAmount: 519.8,
    paymentMethod: "PIX",
    pixCopyPaste: "00020126580014BR.GOV.BCB.PIX0136playtech-demo-pix-copy-paste-5204000053039865802BR",
    shippingAddress: "SCS Quadra 1, Brasília/DF — CEP 70070-010",
  },
  order_status: {
    customerName: "Lucas Viana",
    orderNumber: "1042",
    status: "SHIPPED",
    trackingCode: "AA123456789BR",
  },
  review: {
    customerName: "Lucas Viana",
    orderNumber: "1042",
    productName: "Mini Projetor Smart HY320 4K",
  },
  marketing: {
    title: "Semana Tech PlayTech: Até 40% OFF!",
    subtitle: "Seleção especial com envio imediato de Brasília para todo o Brasil.",
    couponCode: "TECH10",
    couponDiscount: "10% OFF extra em todo o site",
    products: [
      { title: "Mini Projetor HY320 4K", price: 349.9, oldPrice: 499.9, url: "https://playtechbr.com.br" },
      { title: "Game Stick X3 Pro", price: 189.9, oldPrice: 259.9, url: "https://playtechbr.com.br" },
    ],
  },
  abandoned_cart: {
    customerName: "Lucas Viana",
    items: [{ title: "Mini Projetor Smart HY320 4K", qty: 1, price: 349.9 }],
    couponCode: "VOLTE5",
  },
  nfe: {
    customerName: "Lucas Viana",
    orderNumber: "1042",
    nfeNumber: "000123",
    nfeKey: "53261238746064000109550010000001231000001234",
  },
  password_reset: {
    name: "Lucas Viana",
    resetUrl: "https://playtechbr.com.br/redefinir-senha?token=exemplo",
    expiresMinutes: 30,
  },
};

export async function GET(req: NextRequest) {
  const template = (req.nextUrl.searchParams.get("template") || "welcome") as EmailTemplateName;
  const sample = SAMPLE_DATA[template];
  if (!sample) {
    return NextResponse.json(
      { ok: false, error: "Template inválido", available: Object.keys(SAMPLE_DATA) },
      { status: 400 }
    );
  }
  const rendered = renderTemplateByName(template, sample);
  return new NextResponse(rendered.html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
