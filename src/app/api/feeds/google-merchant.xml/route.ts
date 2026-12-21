import { NextResponse } from "next/server";
import importedProducts from "@/data/imported-products.json";

export const dynamic = "force-dynamic";

const BASE_URL = "https://playtechbr.com.br";

function escapeXml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET() {
  const products = Array.isArray(importedProducts) ? (importedProducts as any[]) : [];

  const itemsXml = products
    .filter((p) => p && (p.sku || p.id) && (p.baseSalePrice || p.bfSalePrice))
    .map((p) => {
      const id = String(p.sku || p.id).trim();
      const title = stripHtml(p.storefrontTitle || p.title).slice(0, 150);
      const description = (
        stripHtml(p.shortDescription || p.description || p.storefrontTitle || p.title) || title
      ).slice(0, 5000);
      const link = `${BASE_URL}/?produto=${encodeURIComponent(id)}`;
      const imageLink = String(p.imageUrl || (Array.isArray(p.gallery) ? p.gallery[0] : "") || "").trim();
      const additionalImages = Array.isArray(p.gallery)
        ? p.gallery
            .filter((img: unknown) => typeof img === "string" && img.trim() && img !== imageLink)
            .slice(0, 5)
        : [];

      const basePrice = Number(p.compareAtPrice || p.baseSalePrice || 0);
      const salePrice = Number(p.bfSalePrice || p.baseSalePrice || 0);
      const hasSale = salePrice > 0 && basePrice > salePrice;
      const finalPrice = hasSale ? basePrice : salePrice || basePrice;
      const availability = Number(p.stockQuantity ?? 1) > 0 ? "in_stock" : "out_of_stock";
      const category = stripHtml(p.category || "Eletrônicos & Tecnologia");

      return `    <item>
      <g:id>${escapeXml(id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(description)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      ${imageLink ? `<g:image_link>${escapeXml(imageLink)}</g:image_link>` : ""}
      ${additionalImages
        .map((img: string) => `<g:additional_image_link>${escapeXml(img)}</g:additional_image_link>`)
        .join("\n      ")}
      <g:availability>${availability}</g:availability>
      <g:price>${finalPrice.toFixed(2)} BRL</g:price>
      ${hasSale ? `<g:sale_price>${salePrice.toFixed(2)} BRL</g:sale_price>` : ""}
      <g:condition>new</g:condition>
      <g:brand>PlayTech Brasil</g:brand>
      <g:mpn>${escapeXml(id)}</g:mpn>
      <g:identifier_exists>no</g:identifier_exists>
      <g:product_type>${escapeXml(category)}</g:product_type>
      <g:shipping>
        <g:country>BR</g:country>
        <g:service>Correios (SEDEX / PAC)</g:service>
      </g:shipping>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>PlayTech Brasil — Catálogo Oficial</title>
    <link>${BASE_URL}</link>
    <description>Feed oficial de produtos da PlayTech Brasil para Google Merchant Center.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
