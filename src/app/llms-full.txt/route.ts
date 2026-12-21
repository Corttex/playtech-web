import { NextResponse } from "next/server";
import importedProducts from "@/data/imported-products.json";

export const dynamic = "force-dynamic";

const BASE_URL = "https://playtechbr.com.br";

export async function GET() {
  const products = Array.isArray(importedProducts) ? (importedProducts as any[]) : [];

  const byCategory = new Map<string, any[]>();
  for (const p of products) {
    const cat = String(p?.category || "Outros").trim();
    if (!byCategory.has(cat)) byCategory.set(cat, []);
    byCategory.get(cat)!.push(p);
  }

  const sections = Array.from(byCategory.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([cat, list]) => {
      const lines = list
        .slice(0, 25)
        .map((p) => {
          const sku = String(p.sku || p.id).trim();
          const name = String(p.storefrontTitle || p.title || sku).trim();
          const price = Number(p.bfSalePrice || p.baseSalePrice || 0).toFixed(2);
          return `- [${name}](${BASE_URL}/?produto=${encodeURIComponent(sku)}) — R$ ${price} (SKU: ${sku})`;
        })
        .join("\n");
      return `## ${cat} (${list.length} produtos)\n${lines}`;
    })
    .join("\n\n");

  const body = `# PlayTech Brasil — Catálogo Completo (llms-full.txt)

> Loja oficial de tecnologia, áudio, projetores, gaming, smartwatches e utilidades com envio para todo o Brasil.
> Site: ${BASE_URL}
> Contato: atendimento@playtechbr.com.br | WhatsApp: +55 61 99661-3292
> B2B / Empresas: empresas@playtechbr.com.br
> Feed XML: ${BASE_URL}/api/feeds/google-merchant.xml
> Sitemap: ${BASE_URL}/sitemap.xml

Total de produtos indexados: ${products.length}

${sections}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
