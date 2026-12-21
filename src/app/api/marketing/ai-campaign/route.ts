import { NextRequest, NextResponse } from "next/server";
import importedProducts from "@/data/imported-products.json";

export const dynamic = "force-dynamic";

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const model = process.env.AI_AGENT_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body.mode === "analyze" ? "analyze" : "campaign";
    const products = Array.isArray(importedProducts) ? (importedProducts as any[]) : [];

    const topProducts = products
      .filter((p) => p && (p.storefrontTitle || p.title) && Number(p.baseSalePrice) > 0)
      .sort((a, b) => Number(b.bfSoldPercent || 0) - Number(a.bfSoldPercent || 0))
      .slice(0, 6)
      .map((p) => ({
        sku: p.sku,
        name: p.storefrontTitle || p.title,
        price: Number(p.bfSalePrice || p.baseSalePrice),
        cost: Number(p.costPrice || 0),
        category: p.category,
      }));

    if (mode === "analyze") {
      const cf = body.cloudflare || {};
      const meta = body.meta || {};

      const prompt = `Você é um especialista sênior em E-commerce, Performance, SEO e Tráfego Pago para a PlayTech Brasil (playtechbr.com.br, loja de eletrônicos, projetores, áudio, gaming retrô e smartwatches em Brasília/DF).
Analise os dados reais abaixo e retorne APENAS um JSON válido com as chaves:
{
  "score": numero de 0 a 100,
  "resumo": "frase curta com diagnóstico geral",
  "pontosFortes": ["item 1", "item 2"],
  "melhorias": [
    { "area": "Cache/Velocidade | SEO | Conversão | Tráfego Pago", "prioridade": "ALTA | MEDIA", "acao": "ação prática objetiva" }
  ],
  "produtosSugeridos": ["nome produto + por que anunciar"]
}

Dados Cloudflare (7 dias): ${JSON.stringify(cf)}
Dados Meta Ads (30 dias): ${JSON.stringify(meta)}
Top Produtos do Catálogo: ${JSON.stringify(topProducts)}`;

      const raw = await callGemini(prompt);
      if (raw) {
        try {
          return NextResponse.json({ ok: true, source: "gemini", analysis: JSON.parse(raw) });
        } catch {}
      }

      // Fallback determinístico inteligente se a API Gemini estiver indisponível
      const cacheHit = Number(cf?.cacheHitRate || 0);
      const threats = Number(cf?.threats || 0);
      return NextResponse.json({
        ok: true,
        source: "rules",
        analysis: {
          score: cacheHit >= 50 ? 84 : 68,
          resumo:
            cacheHit > 0
              ? `Cache Hit da Cloudflare está em ${cacheHit}%. Há oportunidade clara de acelerar o site e melhorar conversão.`
              : "Conecte Cloudflare e Meta Ads para diagnóstico completo em tempo real.",
          pontosFortes: [
            `Catálogo ativo com ${products.length} produtos, sitemap.xml e feed Google Merchant XML prontos.`,
            `${threats} ameaças bloqueadas automaticamente na borda pela Cloudflare.`,
          ],
          melhorias: [
            {
              area: "Cache/Velocidade",
              prioridade: "ALTA",
              acao:
                cacheHit < 40
                  ? `Subir Cache Hit de ${cacheHit}% para 60%+ criando Cache Rule na Cloudflare para imagens/assets estáticos.`
                  : "Manter regras de cache ativas e monitorar Core Web Vitals.",
            },
            {
              area: "Tráfego Pago",
              prioridade: "ALTA",
              acao: "Ativar Meta Pixel + CAPI e cadastrar o feed XML no Google Merchant Center para campanhas Shopping.",
            },
            {
              area: "Conversão",
              prioridade: "MEDIA",
              acao: "Ativar automação de carrinho abandonado e pós-entrega (avaliação) usando os novos templates de e-mail.",
            },
          ],
          produtosSugeridos: topProducts
            .slice(0, 3)
            .map((p) => `${p.name} (R$ ${p.price.toFixed(2)}) — bom apelo visual para Reels e Shopping.`),
        },
      });
    }

    // Mode: campaign
    const platform = body.platform === "google" ? "google" : "meta";
    const goal = String(body.goal || "vendas");
    const dailyBudget = Math.max(10, Number(body.dailyBudget || 50));
    const focusProduct = String(body.focus || topProducts[0]?.name || "Projetores e Eletrônicos PlayTech");

    const prompt = `Você é um gestor de tráfego sênior da PlayTech Brasil (playtechbr.com.br, eletrônicos em Brasília/DF, envio nacional via Correios, PIX e cartão).
Monte uma campanha pronta para publicar na plataforma "${platform.toUpperCase()}", objetivo "${goal}", orçamento diário R$ ${dailyBudget}, foco: "${focusProduct}".
Retorne APENAS JSON válido no formato:
{
  "campaignName": "nome da campanha",
  "objective": "OUTCOME_SALES ou OUTCOME_TRAFFIC ou OUTCOME_LEADS ou SEARCH/SHOPPING",
  "dailyBudget": ${dailyBudget},
  "headline": "título principal persuasivo",
  "primaryText": "copy completa pronta para anúncio (com chamada para ação)",
  "cta": "COMPRAR AGORA / SAIBA MAIS / ENVIAR MENSAGEM",
  "audience": "público-alvo recomendado (idade, interesses, região)",
  "googleHeadlines": ["título até 30 chars", "título 2", "título 3"],
  "keywords": ["palavra chave 1", "palavra chave 2", "palavra chave 3"],
  "negativeKeywords": ["grátis", "usado", "conserto"]
}`;

    const raw = await callGemini(prompt);
    if (raw) {
      try {
        return NextResponse.json({ ok: true, source: "gemini", platform, campaign: JSON.parse(raw) });
      } catch {}
    }

    const objectiveMap: Record<string, string> = {
      vendas: "OUTCOME_SALES",
      whatsapp: "OUTCOME_LEADS",
      remarketing: "OUTCOME_SALES",
      catalogo: "OUTCOME_SALES",
    };

    return NextResponse.json({
      ok: true,
      source: "template",
      platform,
      campaign: {
        campaignName: `[PlayTech] ${platform.toUpperCase()} - ${goal.toUpperCase()} - ${focusProduct.slice(0, 32)}`,
        objective: platform === "meta" ? objectiveMap[goal] || "OUTCOME_SALES" : "SHOPPING / SEARCH",
        dailyBudget,
        headline: `${focusProduct.slice(0, 40)} com Envio Imediato`,
        primaryText: `Garanta ${focusProduct} na PlayTech Brasil com envio rápido via Correios para todo o Brasil, nota fiscal e pagamento facilitado no PIX ou cartão. Estoque limitado — clique e confira!`,
        cta: goal === "whatsapp" ? "ENVIAR MENSAGEM" : "COMPRAR AGORA",
        audience: "Brasil (prioridade DF/Centro-Oeste/Sudeste), 20–48 anos, interesses em Tecnologia, Gadgets, Games e Casa Inteligente.",
        googleHeadlines: [
          "PlayTech Brasil Oficial",
          "Envio Rápido Correios",
          "PIX e Cartão c/ Garantia",
        ],
        keywords: [focusProduct.toLowerCase(), "comprar " + focusProduct.toLowerCase().slice(0, 20), "playtech brasil"],
        negativeKeywords: ["usado", "defeito", "conserto", "grátis", "download"],
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao gerar campanha com IA." },
      { status: 500 }
    );
  }
}
