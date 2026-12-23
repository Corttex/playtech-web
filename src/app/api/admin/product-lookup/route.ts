import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function inferCategory(text: string): string {
  const t = text.toLowerCase();
  if (/projetor|camera|câmera|webcam|filmadora|tripé|ring light/.test(t))
    return "Projetores & Câmeras";
  if (/fone|headphone|headset|caixa de som|speaker|soundbar|microfone|sabala|jbl|audio|áudio/.test(t))
    return "Áudio & Som";
  if (/game|stick|controle|joystick|console|retro|retrô|ps5|xbox|nintendo|gamer|teclado|mouse/.test(t))
    return "Gaming & Retrô";
  if (/watch|relógio|relogio|smartwatch|pulseira|band/.test(t))
    return "Smartwatches";
  if (/aspirador|mop|umidificador|ventilador|luminária|luminaria|casa|cozinha|led|lâmpada/.test(t))
    return "Casa & Utilidades";
  if (/cabo|carregador|suporte|power bank|fonte|adaptador|película|capa|hub/.test(t))
    return "Acessórios & Cabos";
  return "Eletrônicos";
}

function extractTags(title: string, category: string, brand?: string): string[] {
  const tags = new Set<string>();
  const t = title.toLowerCase();
  if (brand && brand.length >= 2) tags.add(brand);
  if (t.includes("bluetooth")) tags.add("Bluetooth");
  if (t.includes("4k")) tags.add("4K Ultra HD");
  if (t.includes("sem fio") || t.includes("wireless")) tags.add("Sem Fio");
  if (t.includes("rgb") || t.includes("led")) tags.add("LED RGB");
  if (t.includes("usb") || t.includes("tipo c") || t.includes("type-c")) tags.add("USB-C");
  if (t.includes("portátil") || t.includes("portatil")) tags.add("Portátil");
  if (t.includes("gamer") || t.includes("pro")) tags.add("Linha Pro");
  if (t.includes("smart") || t.includes("wi-fi") || t.includes("wifi")) tags.add("Smart Wi-Fi");
  tags.add(category.split("&")[0].trim());
  tags.add("Pronta Entrega");
  tags.add("Nota Fiscal");
  return Array.from(tags).slice(0, 6);
}

function generateSku(query: string): string {
  const clean = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.slice(0, 3).toUpperCase())
    .join("");
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PT-${clean || "PRD"}-${num}`;
}

function upgradeMlImage(url: string): string {
  if (!url) return "";
  return url
    .replace(/^http:\/\//i, "https://")
    .replace(/-I\.jpg$/i, "-O.jpg")
    .replace(/-V\.jpg$/i, "-O.jpg")
    .replace(/-I\.webp$/i, "-O.webp");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = String(body.query || "").trim();

    if (!query || query.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Digite o nome do produto para buscar." },
        { status: 400 }
      );
    }

    let source = "mercadolivre";
    let title = query;
    let brand = "";
    let price = 149.9;
    let images: string[] = [];
    let specs: Record<string, string> = {};
    let snippets: string[] = [];

    // 1. Busca principal na API pública do Mercado Livre Brasil (dados reais + fotos HD + specs)
    try {
      const mlRes = await fetch(
        `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(query)}&limit=8`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(8000),
        }
      );

      if (mlRes.ok) {
        const mlData = await mlRes.json();
        const results = Array.isArray(mlData?.results) ? mlData.results : [];

        if (results.length > 0) {
          const top = results[0];
          title = String(top.title || query).trim();

          // Mediana de preço dos primeiros resultados para preço realista
          const prices = results
            .map((r: any) => Number(r.price))
            .filter((n: number) => Number.isFinite(n) && n > 5)
            .sort((a: number, b: number) => a - b);
          if (prices.length > 0) {
            price = prices[Math.floor(prices.length / 2)];
          }

          // Extrair atributos reais (Marca, Modelo, Cor, etc.)
          const attrs = Array.isArray(top.attributes) ? top.attributes : [];
          for (const attr of attrs) {
            if (attr?.name && attr?.value_name) {
              if (attr.id === "BRAND") brand = String(attr.value_name);
              if (Object.keys(specs).length < 6) {
                specs[String(attr.name)] = String(attr.value_name);
              }
            }
          }

          // Coletar imagens em alta definição dos resultados encontrados
          const seen = new Set<string>();
          for (const item of results) {
            const img = upgradeMlImage(String(item.thumbnail || ""));
            if (img && !seen.has(img)) {
              seen.add(img);
              images.push(img);
            }
            if (images.length >= 6) break;
          }

          snippets = results.slice(0, 3).map((r: any) => String(r.title || ""));
        }
      }
    } catch {
      // Silenciosamente cai para fallback abaixo
    }

    // 2. Fallback: busca imagens/resumo via DuckDuckGo / OpenGraph se ML não retornou fotos
    if (images.length === 0) {
      source = "web-smart";
      try {
        const ddgRes = await fetch(
          `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (ddgRes.ok) {
          const ddg = await ddgRes.json();
          if (ddg?.Image && typeof ddg.Image === "string") {
            const imgUrl = ddg.Image.startsWith("http")
              ? ddg.Image
              : `https://duckduckgo.com${ddg.Image}`;
            images.push(imgUrl);
          }
          if (ddg?.AbstractText) {
            snippets.push(String(ddg.AbstractText));
          }
        }
      } catch {
        // segue com fallback curado
      }
    }

    // 3. Fallback visual curado de alta qualidade por categoria se nenhuma imagem externa respondeu
    const category = inferCategory(`${query} ${title}`);
    if (images.length === 0) {
      const categoryFallbackImages: Record<string, string[]> = {
        "Projetores & Câmeras": [
          "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1000&auto=format&fit=crop&q=85",
          "https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=1000&auto=format&fit=crop&q=85",
        ],
        "Áudio & Som": [
          "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000&auto=format&fit=crop&q=85",
          "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1000&auto=format&fit=crop&q=85",
        ],
        "Gaming & Retrô": [
          "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=1000&auto=format&fit=crop&q=85",
          "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1000&auto=format&fit=crop&q=85",
        ],
        Smartwatches: [
          "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&auto=format&fit=crop&q=85",
          "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=1000&auto=format&fit=crop&q=85",
        ],
        "Casa & Utilidades": [
          "https://images.unsplash.com/photo-1558317374-067fb5f30001?w=1000&auto=format&fit=crop&q=85",
        ],
        "Acessórios & Cabos": [
          "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=1000&auto=format&fit=crop&q=85",
        ],
        Eletrônicos: [
          "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1000&auto=format&fit=crop&q=85",
        ],
      };
      images = categoryFallbackImages[category] || categoryFallbackImages["Eletrônicos"];
    }

    const cleanTitle =
      title.length > 78 ? `${title.slice(0, 75).trim()}...` : title;
    const compareAtPrice = Number((price * 1.28).toFixed(2));
    const bfSalePrice = Number((price * 0.88).toFixed(2));
    const costPrice = Number((price * 0.52).toFixed(2));
    const tags = extractTags(cleanTitle, category, brand);
    const slug = slugify(cleanTitle);

    const seoTitle = `${cleanTitle.slice(0, 44).trim()} | PlayTech Store`;
    const seoDescription = `Compre ${cleanTitle} com Nota Fiscal, garantia e envio rápido para todo o Brasil. Parcele sem juros ou garanta desconto no PIX na PlayTech Store.`;

    const specLines = Object.entries(specs)
      .map(([k, v]) => `<li><strong>${k}:</strong> ${v}</li>`)
      .join("");

    const descriptionHtml = `<p><strong>${cleanTitle}</strong> — selecionado pela curadoria PlayTech Brasil com garantia, Nota Fiscal e envio imediato.</p>${
      specLines ? `<ul>${specLines}</ul>` : ""
    }<p>Ideal para quem busca desempenho, durabilidade e excelente custo-benefício. Estoque no Brasil com despacho em até 24h úteis.</p>`;

    return NextResponse.json({
      ok: true,
      source,
      data: {
        sku: generateSku(query),
        storefrontTitle: cleanTitle,
        invoiceTitle: cleanTitle.toUpperCase(),
        brand: brand || "PlayTech Select",
        category,
        tags,
        baseSalePrice: Number(price.toFixed(2)),
        compareAtPrice,
        bfSalePrice,
        costPrice,
        stock: 25,
        weightKg: 0.45,
        slug,
        shortHeadline: `Envio imediato • Garantia PlayTech • ${category}`,
        descriptionHtml,
        seoTitle: seoTitle.slice(0, 60),
        seoDescription: seoDescription.slice(0, 155),
        seoKeywords: [...tags, cleanTitle.split(" ").slice(0, 3).join(" "), "PlayTech Brasil"],
        specs:
          Object.keys(specs).length > 0
            ? specs
            : {
                Marca: brand || "PlayTech Select",
                Categoria: category,
                Garantia: "90 dias + Nota Fiscal",
                Envio: "Pronta Entrega Brasil",
              },
        images,
        snippets,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Erro ao buscar produto na internet",
      },
      { status: 500 }
    );
  }
}
