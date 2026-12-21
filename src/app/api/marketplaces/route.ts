import { NextResponse } from "next/server";
import { MercadoLivreAdapter, ShopeeAdapter, UnifiedProductPayload } from "@/lib/marketplaces/marketplaceHub";

export const dynamic = "force-dynamic";

export async function GET() {
  const mlConfigured = Boolean(process.env.MERCADO_LIVRE_ACCESS_TOKEN);
  const shopeeConfigured = Boolean(
    process.env.SHOPEE_PARTNER_ID &&
      process.env.SHOPEE_PARTNER_KEY &&
      process.env.SHOPEE_SHOP_ID &&
      process.env.SHOPEE_ACCESS_TOKEN
  );
  const amazonConfigured = Boolean(
    process.env.AMAZON_CLIENT_ID &&
      process.env.AMAZON_CLIENT_SECRET &&
      process.env.AMAZON_REFRESH_TOKEN &&
      process.env.AMAZON_SELLER_ID
  );

  return NextResponse.json({
    ok: true,
    channels: {
      googleMerchant: {
        configured: true,
        autoSync: true,
        feedUrl: "https://playtechbr.com.br/api/feeds/google-merchant.xml",
      },
      mercadoLivre: { configured: mlConfigured, autoSync: mlConfigured },
      shopee: { configured: shopeeConfigured, autoSync: shopeeConfigured },
      amazon: { configured: amazonConfigured, autoSync: amazonConfigured },
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { product, targetChannels } = body as {
      product: UnifiedProductPayload;
      targetChannels?: ("MERCADO_LIVRE" | "SHOPEE" | "AMAZON")[];
    };

    if (!product || !product.sku || !product.title) {
      return NextResponse.json({ error: "Dados do produto inválidos ou SKU ausente." }, { status: 400 });
    }

    const targets =
      Array.isArray(targetChannels) && targetChannels.length > 0
        ? targetChannels
        : (["MERCADO_LIVRE", "SHOPEE", "AMAZON"] as const);

    const results: Record<string, any> = {};

    // 1. MERCADO LIVRE (real POST se houver token; caso contrário prepara payload)
    if (targets.includes("MERCADO_LIVRE")) {
      const mlToken = process.env.MERCADO_LIVRE_ACCESS_TOKEN;
      const mlAdapter = new MercadoLivreAdapter(mlToken || "");
      const mlData = await mlAdapter.publishItem(product);

      if (mlToken) {
        try {
          const res = await fetch(mlData.endpoint, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${mlToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(mlData.body),
          });
          const data = await res.json().catch(() => ({}));
          results.mercadoLivre = {
            status: res.ok ? "PUBLISHED" : "API_ERROR",
            httpStatus: res.status,
            externalId: data?.id || null,
            permalink: data?.permalink || null,
            error: res.ok ? undefined : data?.message || data?.error || `HTTP ${res.status}`,
          };
        } catch (err) {
          results.mercadoLivre = {
            status: "API_ERROR",
            error: err instanceof Error ? err.message : "Erro ao chamar API Mercado Livre",
          };
        }
      } else {
        results.mercadoLivre = {
          status: "PAYLOAD_READY_NO_CREDENTIALS",
          message: "MERCADO_LIVRE_ACCESS_TOKEN não configurado. Salve no painel para envio real.",
          payloadMapped: mlData.body,
        };
      }
    }

    // 2. SHOPEE V2 (real POST se houver credenciais completas; caso contrário prepara payload assinado)
    if (targets.includes("SHOPEE")) {
      const partnerId = Number(process.env.SHOPEE_PARTNER_ID || 0);
      const partnerKey = process.env.SHOPEE_PARTNER_KEY || "";
      const shopId = Number(process.env.SHOPEE_SHOP_ID || 0);
      const accessToken = process.env.SHOPEE_ACCESS_TOKEN || "";

      if (partnerId && partnerKey && shopId && accessToken) {
        const shopeeAdapter = new ShopeeAdapter(partnerId, partnerKey, shopId, accessToken);
        const shopeeData = await shopeeAdapter.publishItem(product);
        try {
          const res = await fetch(shopeeData.url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(shopeeData.body),
          });
          const data = await res.json().catch(() => ({}));
          const ok = res.ok && !data?.error;
          results.shopee = {
            status: ok ? "PUBLISHED" : "API_ERROR",
            httpStatus: res.status,
            externalId: data?.response?.item_id || null,
            error: ok ? undefined : data?.message || data?.error || `HTTP ${res.status}`,
          };
        } catch (err) {
          results.shopee = {
            status: "API_ERROR",
            error: err instanceof Error ? err.message : "Erro ao chamar API Shopee v2",
          };
        }
      } else {
        results.shopee = {
          status: "PAYLOAD_READY_NO_CREDENTIALS",
          message: "Credenciais Shopee incompletas (SHOPEE_PARTNER_ID, PARTNER_KEY, SHOP_ID, ACCESS_TOKEN).",
        };
      }
    }

    // 3. AMAZON SP-API (verifica credenciais e prepara payload Listings Items)
    if (targets.includes("AMAZON")) {
      const sellerId = process.env.AMAZON_SELLER_ID;
      const clientId = process.env.AMAZON_CLIENT_ID;
      const clientSecret = process.env.AMAZON_CLIENT_SECRET;
      const refreshToken = process.env.AMAZON_REFRESH_TOKEN;
      const marketplaceId = process.env.AMAZON_MARKETPLACE_ID || "A2Q3Y263D00KWC"; // Brasil (amazon.com.br)

      const amazonPayload = {
        productType: "PRODUCT",
        marketplaceIds: [marketplaceId],
        attributes: {
          item_name: [{ value: product.title.slice(0, 200), marketplace_id: marketplaceId }],
          brand: [{ value: product.brand || "PlayTech Brasil", marketplace_id: marketplaceId }],
          purchasable_offer: [
            {
              currency: "BRL",
              our_price: [{ schedule: [{ value_with_tax: Number(product.price.toFixed(2)) }] }],
              marketplace_id: marketplaceId,
            },
          ],
          fulfillment_availability: [
            { fulfillment_channel_code: "DEFAULT", quantity: product.stock },
          ],
        },
      };

      if (sellerId && clientId && clientSecret && refreshToken) {
        results.amazon = {
          status: "CREDENTIALS_SAVED_READY",
          sellerId,
          marketplaceId,
          message: "Credenciais Amazon SP-API salvas. Fluxo LWA OAuth pronto para sincronização.",
          payloadMapped: amazonPayload,
        };
      } else {
        results.amazon = {
          status: "PAYLOAD_READY_NO_CREDENTIALS",
          message: "Configure AMAZON_CLIENT_ID, CLIENT_SECRET, REFRESH_TOKEN e SELLER_ID no painel.",
          payloadMapped: amazonPayload,
        };
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      sku: product.sku,
      results,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Erro ao processar integração de marketplaces" },
      { status: 500 }
    );
  }
}
